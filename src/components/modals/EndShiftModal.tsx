import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  CreditCard,
  Banknote,
  ArrowRightLeft,
  DollarSign,
  Printer,
  Sparkles,
  UserCheck,
  TrendingUp,
  FileText,
  X,
  ShieldAlert,
  Info,
  Lock,
  HardDrive,
  Download,
  RotateCcw,
  Calendar,
  History,
  Search,
  ExternalLink,
  ChevronLeft,
  CalendarDays,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatToman, getPersianDate, getTimeString, toPersianDigits, formatInputNumber, parseInputNumber } from '../../utils/formatters';
import { ShiftReport } from '../../types';

interface EndShiftModalProps {
  onClose?: () => void;
  initialTab?: 'today' | 'history';
  focusShiftId?: string;
}

export const EndShiftModal: React.FC<EndShiftModalProps> = ({
  initialTab = 'today',
  focusShiftId,
}) => {
  const {
    currentUser,
    invoices,
    sessions,
    expenses,
    transactions,
    posDevices,
    settings,
    closeModal,
    showToast,
    addLog,
    exportDatabaseJSON,
    completeShift,
    shiftReports,
    isShiftCompletedToday,
    reopenTodayShift,
    reopenShift,
    activeReopenedShift,
    setActiveReopenedShift,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'today' | 'history'>(initialTab);
  const [historySearchQuery, setHistorySearchQuery] = useState<string>('');
  const [selectedHistoryShift, setSelectedHistoryShift] = useState<ShiftReport | null>(() => {
    if (focusShiftId) {
      return shiftReports.find((s) => s.id === focusShiftId) || null;
    }
    return null;
  });

  const todayStr = getPersianDate();
  const currentTimeStr = getTimeString();

  // Find if a shift report exists for today
  const existingTodayReport = shiftReports.find((r) => r.endDate === todayStr) || null;

  const [actualCash, setActualCash] = useState<string>('');
  const [shiftNotes, setShiftNotes] = useState<string>('');
  const [isCompleted, setIsCompleted] = useState<boolean>(!!existingTodayReport);
  const [savedReport, setSavedReport] = useState<ShiftReport | null>(existingTodayReport);

  const isSystemAdmin = currentUser.role === 'admin';

  // Find invoices made today
  const todayInvoices = invoices.filter((i) => i.date === todayStr);

  // Filter invoices for current cashier or today's shift
  const shiftInvoices = todayInvoices.filter(
    (i) => i.cashierName === currentUser.name || currentUser.role === 'admin'
  );

  // Payment Breakdown
  let totalCash = 0;
  let totalPos = 0;
  let totalTransfer = 0;

  const posBreakdownMap: { [posName: string]: number } = {};

  shiftInvoices.forEach((inv) => {
    if (inv.paymentMethod === 'cash') {
      totalCash += inv.paidAmount;
    } else if (inv.paymentMethod === 'pos') {
      totalPos += inv.paidAmount;
      const posName = inv.posDeviceName || 'کارتخوان عمومی';
      posBreakdownMap[posName] = (posBreakdownMap[posName] || 0) + inv.paidAmount;
    } else if (inv.paymentMethod === 'transfer') {
      totalTransfer += inv.paidAmount;
    } else if (inv.paymentMethod === 'split' && inv.paymentDetails) {
      if (inv.paymentDetails.cash) totalCash += inv.paymentDetails.cash;
      if (inv.paymentDetails.pos) {
        totalPos += inv.paymentDetails.pos;
        const posName = inv.paymentDetails.posDeviceName || 'کارتخوان عمومی';
        posBreakdownMap[posName] = (posBreakdownMap[posName] || 0) + inv.paymentDetails.pos;
      }
      if (inv.paymentDetails.transfer) totalTransfer += inv.paymentDetails.transfer;
    } else {
      totalCash += inv.paidAmount;
    }
  });

  // Additional collections / settlements made today on past invoices or customer balances
  const shiftDebtSettlementTxs = transactions.filter(
    (t) =>
      t.date === todayStr &&
      (t.type === 'debt_settlement' || t.type === 'invoice_adjustment') &&
      (t.recordedBy === currentUser.name || currentUser.role === 'admin') &&
      (!t.invoiceId || invoices.find((i) => i.id === t.invoiceId)?.date !== todayStr)
  );

  shiftDebtSettlementTxs.forEach((tx) => {
    if (tx.paymentMethod === 'cash') {
      totalCash += tx.amount;
    } else if (tx.paymentMethod === 'pos') {
      totalPos += tx.amount;
      const posName = tx.posDeviceName || 'کارتخوان عمومی';
      posBreakdownMap[posName] = (posBreakdownMap[posName] || 0) + tx.amount;
    } else if (tx.paymentMethod === 'transfer') {
      totalTransfer += tx.amount;
    } else {
      totalCash += tx.amount;
    }
  });

  const totalDebtCollections = shiftDebtSettlementTxs.reduce((sum, t) => sum + t.amount, 0);

  // Financial calculations
  const totalRevenue = shiftInvoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0) + totalDebtCollections;
  const totalDiscount = shiftInvoices.reduce((sum, inv) => sum + (inv.discount || 0), 0);
  const totalTax = shiftInvoices.reduce((sum, inv) => sum + (inv.taxAmount || 0), 0);

  // Today's expenses
  const todayExpenses = expenses.filter((e) => e.date === todayStr);
  const shiftExpenses = todayExpenses.filter(
    (e) => e.recordedBy === currentUser.name || currentUser.role === 'admin'
  );
  const totalExpenses = shiftExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Net Cash Expected in Drawer (Cash revenue minus cash expenses)
  const cashExpenses = shiftExpenses
    .filter((e) => e.paymentMethod === 'cash')
    .reduce((sum, e) => sum + e.amount, 0);
  const expectedCashInDrawer = Math.max(0, totalCash - cashExpenses);

  // Active Sessions right now
  const activeSessionsCount = sessions.filter((s) => s.status === 'ACTIVE').length;
  const completedSessionsToday = sessions.filter(
    (s) => s.status === 'COMPLETED' && getPersianDate(new Date(s.createdAt)) === todayStr
  ).length;

  // Actual cash difference
  const parsedActualCash = actualCash.trim() ? parseInputNumber(actualCash) : null;
  const cashDifference = parsedActualCash !== null ? parsedActualCash - expectedCashInDrawer : 0;

  const handleFinishShift = () => {
    const report: ShiftReport = {
      id: `shift_${Date.now()}`,
      shiftNumber: Math.floor(1000 + Math.random() * 9000),
      startDate: todayStr,
      startTime: 'شروع شیفت کاری',
      endDate: todayStr,
      endTime: currentTimeStr,
      operatorId: currentUser.id,
      operatorName: currentUser.name,
      operatorRole: currentUser.roleTitle,
      totalRevenue,
      totalCash,
      totalPos,
      totalTransfer,
      totalDiscount,
      totalTax,
      totalExpenses,
      netCashBalance: expectedCashInDrawer,
      invoicesCount: shiftInvoices.length,
      sessionsCompletedCount: completedSessionsToday,
      sessionsActiveCount: activeSessionsCount,
      expensesCount: shiftExpenses.length,
      posBreakdown: Object.entries(posBreakdownMap).map(([posName, amount]) => ({
        posName,
        amount,
      })),
      actualCashInDrawer: parsedActualCash ?? expectedCashInDrawer,
      cashDifference,
      notes: shiftNotes.trim(),
      invoicesSnapshot: shiftInvoices,
      createdAt: new Date().toISOString(),
    };

    // Save report & trigger automatic JSON backup download
    completeShift(report);
    setSavedReport(report);
    setIsCompleted(true);
    showToast(`شیفت کاری با موفقیت بسته شد و فایل پشتیبان دانلود گردید`, 'success');
  };

  const handlePrint = (reportToPrint?: ShiftReport | null) => {
    window.print();
  };

  const handleReopenPastShift = (shift: ShiftReport) => {
    reopenShift(shift.id);
    setSelectedHistoryShift(null);
    setActiveTab('today');
  };

  // Filter historical reports
  const filteredHistoryReports = shiftReports.filter((r) => {
    if (!historySearchQuery) return true;
    const q = historySearchQuery.toLowerCase().trim();
    return (
      r.endDate.includes(q) ||
      r.startDate.includes(q) ||
      String(r.shiftNumber).includes(q) ||
      r.operatorName.toLowerCase().includes(q) ||
      (r.notes && r.notes.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/95 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shadow-inner">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-100 flex items-center gap-2">
                مدیریت و پایان شیفت کاری
                <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                  صندوق روزانه
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                اپراتور: <strong className="text-slate-200">{currentUser.name}</strong> ({currentUser.roleTitle}) | تاریخ امروز: <span className="font-mono text-amber-400">{todayStr}</span>
              </p>
            </div>
          </div>
          <button
            onClick={closeModal}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-800 bg-slate-950/40 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('today');
              setSelectedHistoryShift(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'today'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>تحویل و بستن شیفت امروز</span>
            {isShiftCompletedToday && (
              <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${activeTab === 'today' ? 'bg-slate-950 text-emerald-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                بسته شد
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('history');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
            }`}
          >
            <History className="w-4 h-4" />
            <span>سوابق و پایان شیفت روزهای قبلی</span>
            <span className={`px-2 py-0.5 text-[10px] rounded-full font-mono font-bold ${activeTab === 'history' ? 'bg-slate-950 text-amber-300' : 'bg-slate-800 text-slate-300'}`}>
              {toPersianDigits(shiftReports.length)} روز
            </span>
          </button>
        </div>

        {/* Reopened Shift Active Banner */}
        {activeReopenedShift && (
          <div className="px-6 py-2.5 bg-amber-500/10 border-b border-amber-500/25 flex items-center justify-between text-xs text-amber-300 shrink-0">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-400 animate-spin-slow shrink-0" />
              <span>
                <strong>توجه:</strong> شما شیفت کاری روز گذشته به تاریخ <span className="font-mono font-bold underline">{activeReopenedShift.endDate}</span> (شماره #{toPersianDigits(activeReopenedShift.shiftNumber)}) را بازگشایی کرده‌اید و به آن بازگشته‌اید.
              </span>
            </div>
            <button
              onClick={() => setActiveReopenedShift(null)}
              className="text-[11px] text-amber-400 hover:text-amber-200 underline font-medium cursor-pointer"
            >
              رد شدن از این پیام
            </button>
          </div>
        )}

        {/* Body Container */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'today' ? (
            /* TAB 1: TODAY'S SHIFT */
            !isCompleted ? (
              <div className="space-y-5">
                {/* Automatic Backup Banner */}
                <div className="bg-sky-500/10 border border-sky-500/25 rounded-xl p-3.5 flex items-start gap-3 text-xs text-sky-300">
                  <HardDrive className="w-5 h-5 shrink-0 text-sky-400 mt-0.5" />
                  <div className="flex-1">
                    <strong className="font-bold block text-sky-200">
                      بکاپ‌گیری خودکار دیتابیس (یک‌بار در روز):
                    </strong>
                    <span className="text-slate-300 block mt-0.5 leading-relaxed">
                      با تایید بستن شیفت، فایل نسخه پشتیبان (JSON Backup) از کلیه اطلاعات امروز شامل فاکتورها، تراکنش‌ها، مشتریان و لاگ‌ها به صورت خودکار دانلود و ذخیره خواهد شد.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => exportDatabaseJSON(`manual-backup-${todayStr.replace(/\//g, '-')}.json`)}
                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/30 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="دانلود دستی فایل بکاپ"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود سریع بکاپ</span>
                  </button>
                </div>

                {/* Warning if sessions are still active */}
                {activeSessionsCount > 0 && (
                  <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-300">
                    <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                    <div>
                      <strong className="font-bold block text-amber-200">
                        توجه: {toPersianDigits(activeSessionsCount)} جلسه فعال در حال حاضر در مجموعه باز است!
                      </strong>
                      <span>
                        این جلسات همچنان باز خواهند ماند و تسویه‌حساب آن‌ها در شیفت بعدی یا توسط اپراتور بعدی ثبت خواهد شد.
                      </span>
                    </div>
                  </div>
                )}

                {/* Financial Summary Grid - Restricted to Admin */}
                {isSystemAdmin ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
                      <span className="text-[11px] text-slate-400 block">فروش کل شیفت</span>
                      <span className="text-sm sm:text-base font-extrabold text-emerald-400 font-mono mt-1 block">
                        {formatToman(totalRevenue)}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">
                        {toPersianDigits(shiftInvoices.length)} فاکتور صادر شده
                      </span>
                    </div>

                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                        نقدی دریافتی
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-slate-100 font-mono mt-1 block">
                        {formatToman(totalCash)}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">ورودی نقد به دخل</span>
                    </div>

                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                        کارتخوان (POS)
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-sky-400 font-mono mt-1 block">
                        {formatToman(totalPos)}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">مستقیم به حساب بانکی</span>
                    </div>

                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
                        کارت‌به‌کارت
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-slate-200 font-mono mt-1 block">
                        {formatToman(totalTransfer)}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">انتقال بانکی مستقیم</span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                        <Lock className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-slate-300 font-bold block">ریز آمار مالی و درآمد شیفت (مختص مدیر)</span>
                        <span className="text-[11px] text-slate-500">
                          تعداد فاکتورهای شما در این شیفت: {toPersianDigits(shiftInvoices.length)} عدد (مشاهده مبالغ ریالی تنها برای مدیر مجاز است)
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-1 rounded bg-slate-800 text-slate-400">محرمانه</span>
                  </div>
                )}

                {/* Expenses & Discounts Row - Restricted to Admin */}
                {isSystemAdmin && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
                      <div>
                        <span className="text-slate-400 block font-medium">هزینه‌های تنخواه و خروجی صندوق</span>
                        <span className="text-rose-400 font-bold font-mono text-sm mt-0.5 block">
                          {formatToman(totalExpenses)}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {toPersianDigits(shiftExpenses.length)} ردیف هزینه ثبت شده
                        </span>
                      </div>
                      <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold">
                        -
                      </div>
                    </div>

                    <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
                      <div>
                        <span className="text-slate-400 block font-medium">کل تخفیفات داده شده</span>
                        <span className="text-amber-400 font-bold font-mono text-sm mt-0.5 block">
                          {formatToman(totalDiscount)}
                        </span>
                        <span className="text-[10px] text-slate-500">کسر شده از فاکتورها</span>
                      </div>
                      <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold">
                        %
                      </div>
                    </div>
                  </div>
                )}

                {/* POS Terminals Breakdown */}
                {isSystemAdmin && Object.keys(posBreakdownMap).length > 0 && (
                  <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3.5 space-y-2">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                      تفکیک تراکنش پایانه‌های کارتخوان:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {Object.entries(posBreakdownMap).map(([posName, amount]) => (
                        <div
                          key={posName}
                          className="bg-slate-900 border border-slate-800/90 rounded-lg p-2.5 flex items-center justify-between"
                        >
                          <span className="text-slate-300">{posName}</span>
                          <span className="font-mono font-bold text-sky-400">{formatToman(amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Drawer Cash Verification Section */}
                <div className="bg-gradient-to-r from-emerald-950/20 via-slate-900 to-slate-900 border border-emerald-500/30 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                    <div>
                      <h4 className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
                        <Banknote className="w-4 h-4" />
                        موجودی نقد سیستمی دخل (انتظار صندوق):
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        (نقد دریافتی {formatToman(totalCash)} منهای هزینه‌های نقدی {formatToman(cashExpenses)})
                      </p>
                    </div>
                    <div className="text-right sm:text-left">
                      <span className="text-base sm:text-lg font-black text-emerald-300 font-mono">
                        {formatToman(expectedCashInDrawer)}
                      </span>
                    </div>
                  </div>

                  {/* Physical cash count input */}
                  <div className="pt-1">
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      مبلغ شمارش‌شده فیزیکی در دخل (تومان):
                      <span className="text-[11px] font-normal text-slate-400 mr-1.5">
                        (جهت مغایرت‌گیری و کشف کسری یا مازاد)
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder={`پیش‌فرض: ${formatInputNumber(expectedCashInDrawer)}`}
                        value={actualCash}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setActualCash(raw ? formatInputNumber(raw) : '');
                        }}
                        className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl px-4 py-2.5 text-slate-100 text-sm font-mono text-left focus:outline-none transition-colors"
                      />
                      <span className="absolute left-3 top-2.5 text-xs text-slate-500">تومان</span>
                    </div>

                    {parsedActualCash !== null && (
                      <div
                        className={`mt-2 p-2.5 rounded-lg text-xs font-bold flex items-center justify-between ${
                          cashDifference === 0
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : cashDifference > 0
                            ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        <span>
                          {cashDifference === 0
                            ? '✓ صندوق کاملاً منطبق و بدون کسری است'
                            : cashDifference > 0
                            ? '▲ مازاد نقدی در دخل:'
                            : '▼ کسری نقدی در دخل:'}
                        </span>
                        <span className="font-mono text-sm">
                          {cashDifference === 0 ? '۰ تومان' : `${formatToman(Math.abs(cashDifference))}`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      یادداشت و توضیحات پایان شیفت (اختیاری):
                    </label>
                    <textarea
                      rows={2}
                      value={shiftNotes}
                      onChange={(e) => setShiftNotes(e.target.value)}
                      placeholder="مثال: تحویل کامل به شیفت شب، ۵۰ هزار تومان خرد در صندوق باقی ماند..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Shift Closure Success Receipt View */
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-black text-slate-100">
                    {existingTodayReport ? 'شیفت کاری امروز قبلاً بسته شده است' : 'شیفت کاری با موفقیت بسته شد'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    گزارش پایان شیفت شماره #{toPersianDigits(savedReport?.shiftNumber || 0)} در سیستم بایگانی شد و فایل بکاپ ذخیره گردید.
                  </p>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>عملیات پایان شیفت در هر روز فقط یک‌بار مجاز است</span>
                  </div>
                </div>

                {/* Printable summary card */}
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3.5 text-xs font-sans">
                  <div className="text-center border-b border-dashed border-slate-800 pb-3">
                    <span className="font-bold text-sm text-slate-200 block">{settings.parkName}</span>
                    <span className="text-[11px] text-slate-400 mt-0.5 block">رسید تسویه و پایان شیفت صندوق</span>
                    <span className="text-[10px] text-slate-500 font-mono mt-1 block">
                      {savedReport?.endDate} - ساعت {savedReport?.endTime}
                    </span>
                  </div>

                  <div className="space-y-1.5 border-b border-slate-800 pb-3">
                    <div className="flex justify-between text-slate-400">
                      <span>صندوق‌دار:</span>
                      <span className="text-slate-200 font-bold">{savedReport?.operatorName}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>تعداد فاکتورها:</span>
                      <span className="text-slate-200 font-mono">{toPersianDigits(savedReport?.invoicesCount || 0)} عدد</span>
                    </div>
                    {isSystemAdmin && (
                      <>
                        <div className="flex justify-between text-slate-400">
                          <span>کل فروش و دریافتی:</span>
                          <span className="text-emerald-400 font-mono font-bold">{formatToman(savedReport?.totalRevenue || 0)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>نقد دخل:</span>
                          <span className="text-slate-200 font-mono">{formatToman(savedReport?.totalCash || 0)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>کارتخوان (POS):</span>
                          <span className="text-sky-400 font-mono">{formatToman(savedReport?.totalPos || 0)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>خروجی هزینه‌ها:</span>
                          <span className="text-rose-400 font-mono">-{formatToman(savedReport?.totalExpenses || 0)}</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded-xl font-bold">
                    <span className="text-slate-300">موجودی نهایی تحویل صندوق:</span>
                    <span className="text-amber-400 font-mono text-sm">
                      {formatToman(savedReport?.actualCashInDrawer || 0)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap items-center gap-2.5">
                  <button
                    onClick={() =>
                      exportDatabaseJSON(
                        `amusement-park-backup-${savedReport?.endDate?.replace(/\//g, '-') || todayStr.replace(/\//g, '-')}.json`
                      )
                    }
                    className="w-full sm:flex-1 py-2.5 rounded-xl bg-sky-950/60 hover:bg-sky-900/80 text-sky-200 border border-sky-800/80 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    title="دانلود مجدد فایل کامل بکاپ JSON"
                  >
                    <Download className="w-4 h-4 text-sky-400" />
                    <span>دانلود مجدد فایل بکاپ</span>
                  </button>
                  <button
                    onClick={() => handlePrint(savedReport)}
                    className="w-full sm:flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-amber-400" />
                    <span>چاپ رسید پایان شیفت</span>
                  </button>
                  {isSystemAdmin && existingTodayReport && (
                    <button
                      type="button"
                      onClick={() => {
                        reopenTodayShift();
                        closeModal();
                      }}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      title="لغو پایان شیفت و بازگشایی مجدد جهت ثبت بازی‌ها و فاکتورها"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>بازگشایی و لغو پایان شیفت</span>
                    </button>
                  )}
                  <button
                    onClick={closeModal}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    بستن و بازگشت
                  </button>
                </div>
              </div>
            )
          ) : (
            /* TAB 2: HISTORICAL SHIFTS ARCHIVE (روزهای قبلی مثلاً 12/08/1405) */
            <div className="space-y-4">
              {/* If a past shift is selected to view details */}
              {selectedHistoryShift ? (
                <div className="space-y-4">
                  {/* Back to history list header */}
                  <div className="flex items-center justify-between bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setSelectedHistoryShift(null)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 rotate-180" />
                      <span>بازگشت به لیست کلیه شیفت‌های قبلی</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">شیفت انتخابی:</span>
                      <span className="font-mono font-bold text-amber-400 text-xs bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                        {selectedHistoryShift.endDate} (شیفت #{toPersianDigits(selectedHistoryShift.shiftNumber)})
                      </span>
                    </div>
                  </div>

                  {/* Detailed shift view card */}
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800/80 gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <CalendarDays className="w-5 h-5 text-amber-400" />
                          <h3 className="text-base font-extrabold text-slate-100">
                            رسید پایان شیفت کاری تاریخ <span className="text-amber-400 font-mono">{selectedHistoryShift.endDate}</span>
                          </h3>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          شماره شیفت: <strong className="font-mono text-slate-200">#{toPersianDigits(selectedHistoryShift.shiftNumber)}</strong> | ساعت ثبت: {selectedHistoryShift.startTime} الی {selectedHistoryShift.endTime}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Reopen button */}
                        <button
                          type="button"
                          onClick={() => handleReopenPastShift(selectedHistoryShift)}
                          className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-colors shadow-md shadow-amber-500/20 cursor-pointer"
                          title="بازگشایی این شیفت کاری و بازگشت به آن جهت اعمال تغییرات"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>بازگشت و بازگشایی این شیفت</span>
                        </button>
                      </div>
                    </div>

                    {/* Operator and Counts */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="bg-slate-900/90 border border-slate-800/80 p-3 rounded-xl">
                        <span className="text-slate-400 block text-[11px]">صندوق‌دار / متصدی:</span>
                        <strong className="text-slate-100 block mt-1 font-bold">{selectedHistoryShift.operatorName}</strong>
                        <span className="text-[10px] text-slate-500">{selectedHistoryShift.operatorRole}</span>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800/80 p-3 rounded-xl">
                        <span className="text-slate-400 block text-[11px]">فاکتورهای صادره:</span>
                        <strong className="text-slate-100 block mt-1 font-mono text-sm">{toPersianDigits(selectedHistoryShift.invoicesCount)} عدد</strong>
                        <span className="text-[10px] text-slate-500">{toPersianDigits(selectedHistoryShift.sessionsCompletedCount)} جلسه تسویه‌شده</span>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800/80 p-3 rounded-xl">
                        <span className="text-slate-400 block text-[11px]">فروش کل این شیفت:</span>
                        <strong className="text-emerald-400 block mt-1 font-mono text-sm">{formatToman(selectedHistoryShift.totalRevenue)}</strong>
                        <span className="text-[10px] text-slate-500">درآمد قطعی ناخالص</span>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800/80 p-3 rounded-xl">
                        <span className="text-slate-400 block text-[11px]">تحویل نهایی صندوق:</span>
                        <strong className="text-amber-400 block mt-1 font-mono text-sm">{formatToman(selectedHistoryShift.actualCashInDrawer ?? selectedHistoryShift.netCashBalance)}</strong>
                        <span className="text-[10px] text-slate-500">موجودی نقد دخل</span>
                      </div>
                    </div>

                    {/* Breakdown */}
                    <div className="bg-slate-900/50 border border-slate-800/80 p-3.5 rounded-xl space-y-2.5 text-xs">
                      <h4 className="font-bold text-slate-200">جزئیات مالی و روش‌های پرداخت شیفت:</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="bg-slate-950 p-2.5 rounded-lg flex items-center justify-between">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                            نقد دریافتی:
                          </span>
                          <span className="font-mono font-bold text-slate-100">{formatToman(selectedHistoryShift.totalCash)}</span>
                        </div>
                        <div className="bg-slate-950 p-2.5 rounded-lg flex items-center justify-between">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                            کارتخوان (POS):
                          </span>
                          <span className="font-mono font-bold text-sky-400">{formatToman(selectedHistoryShift.totalPos)}</span>
                        </div>
                        <div className="bg-slate-950 p-2.5 rounded-lg flex items-center justify-between">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
                            کارت‌به‌کارت:
                          </span>
                          <span className="font-mono font-bold text-slate-200">{formatToman(selectedHistoryShift.totalTransfer)}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        <div className="bg-slate-950 p-2.5 rounded-lg flex items-center justify-between">
                          <span className="text-slate-400">هزینه‌های تنخواه کسرشده:</span>
                          <span className="font-mono font-bold text-rose-400">-{formatToman(selectedHistoryShift.totalExpenses)}</span>
                        </div>
                        <div className="bg-slate-950 p-2.5 rounded-lg flex items-center justify-between">
                          <span className="text-slate-400">تخفیفات اعطایی:</span>
                          <span className="font-mono font-bold text-amber-400">{formatToman(selectedHistoryShift.totalDiscount)}</span>
                        </div>
                      </div>
                    </div>

                    {/* POS Breakdown if available */}
                    {selectedHistoryShift.posBreakdown && selectedHistoryShift.posBreakdown.length > 0 && (
                      <div className="bg-slate-900/50 border border-slate-800/80 p-3.5 rounded-xl space-y-2 text-xs">
                        <span className="font-bold text-slate-300 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                          تفکیک کارتخوان‌های این شیفت:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {selectedHistoryShift.posBreakdown.map((p, idx) => (
                            <div key={idx} className="bg-slate-950 p-2 rounded-lg flex items-center justify-between">
                              <span className="text-slate-300">{p.posName}</span>
                              <span className="font-mono font-bold text-sky-400">{formatToman(p.amount)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Notes */}
                    {selectedHistoryShift.notes && (
                      <div className="bg-slate-900/50 border border-slate-800/80 p-3 rounded-xl text-xs">
                        <span className="text-slate-400 block font-medium mb-1">یادداشت ثبت شده در پایان شیفت:</span>
                        <p className="text-slate-200 leading-relaxed">{selectedHistoryShift.notes}</p>
                      </div>
                    )}

                    {/* Bottom Actions for Selected Shift */}
                    <div className="pt-2 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handlePrint(selectedHistoryShift)}
                        className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Printer className="w-4 h-4 text-amber-400" />
                        <span>چاپ رسید پایان شیفت {selectedHistoryShift.endDate}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          exportDatabaseJSON(
                            `amusement-park-backup-${selectedHistoryShift.endDate.replace(/\//g, '-')}.json`
                          )
                        }
                        className="flex-1 py-2.5 rounded-xl bg-sky-950/60 hover:bg-sky-900/80 text-sky-200 border border-sky-800/80 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-sky-400" />
                        <span>دانلود بکاپ اختصاصی روز ({selectedHistoryShift.endDate})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReopenPastShift(selectedHistoryShift)}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors shadow-md shadow-amber-500/20 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>بازگشت و بازگشایی شیفت ({selectedHistoryShift.endDate})</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* History List View */
                <div className="space-y-4">
                  {/* Top Intro & Search */}
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-extrabold text-slate-100 flex items-center gap-2">
                          <CalendarDays className="w-4 h-4 text-amber-400" />
                          آرشیو پایان شیفت روزهای گذشته
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          جهت مشاهده درآمد، چاپ رسید، دانلود فایل پشتیبان روز و <strong>امکان بازگشت به هر شیفت کاری</strong>
                        </p>
                      </div>

                      {/* Search Input */}
                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
                        <input
                          type="text"
                          value={historySearchQuery}
                          onChange={(e) => setHistorySearchQuery(e.target.value)}
                          placeholder="جستجوی تاریخ (مثلاً 12/08/1405)..."
                          className="w-full bg-slate-900 border border-slate-700 focus:border-amber-500 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none transition-colors"
                        />
                        {historySearchQuery && (
                          <button
                            onClick={() => setHistorySearchQuery('')}
                            className="absolute left-2.5 top-2 text-slate-400 hover:text-slate-200 text-xs"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Quick date filter chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                      <span className="text-slate-400 text-[10px]">دسترسی سریع به تاریخ‌ها:</span>
                      {['12/08/1405', '11/08/1405', '10/08/1405'].map((dt) => (
                        <button
                          key={dt}
                          type="button"
                          onClick={() => setHistorySearchQuery(dt)}
                          className={`px-2 py-0.5 rounded-lg border font-mono transition-colors cursor-pointer ${
                            historySearchQuery === dt
                              ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-500/50'
                          }`}
                        >
                          {dt}
                        </button>
                      ))}
                      {historySearchQuery && (
                        <button
                          type="button"
                          onClick={() => setHistorySearchQuery('')}
                          className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 text-[10px]"
                        >
                          نمایش همه
                        </button>
                      )}
                    </div>
                  </div>

                  {/* List of Previous Shifts */}
                  {filteredHistoryReports.length === 0 ? (
                    <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-8 text-center">
                      <Clock className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                      <p className="text-xs text-slate-400 font-medium">
                        شیفت کاری مطابق با جستجوی شما یافت نشد.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredHistoryReports.map((report) => (
                        <div
                          key={report.id}
                          className="bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 rounded-xl p-4 transition-all duration-150 shadow-sm hover:shadow-md space-y-3"
                        >
                          {/* Card Header with prominent date */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/70 pb-2.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 flex items-center justify-center font-mono font-bold text-xs shrink-0">
                                <Calendar className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-black text-amber-400 text-sm tracking-wide">
                                    {report.endDate}
                                  </span>
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 font-mono">
                                    شیفت #{toPersianDigits(report.shiftNumber)}
                                  </span>
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                    بسته و تحویل شده
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  صندوق‌دار: <strong className="text-slate-200">{report.operatorName}</strong> | ساعت کاری: {report.startTime} تا {report.endTime}
                                </p>
                              </div>
                            </div>

                            {/* Reopen Action Button */}
                            <div className="flex items-center gap-2 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => handleReopenPastShift(report)}
                                className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 hover:text-amber-200 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                title="بازگشت و بازگشایی این شیفت کاری جهت ویرایش، ثبت و تغییرات"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>بازگشت به این شیفت</span>
                              </button>
                            </div>
                          </div>

                          {/* Stats Row */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                            <div className="bg-slate-900/70 p-2 rounded-lg">
                              <span className="text-slate-400 text-[10px] block">فروش کل شیفت:</span>
                              <span className="font-mono font-bold text-emerald-400 text-xs mt-0.5 block">
                                {formatToman(report.totalRevenue)}
                              </span>
                            </div>
                            <div className="bg-slate-900/70 p-2 rounded-lg">
                              <span className="text-slate-400 text-[10px] block">کارتخوان (POS):</span>
                              <span className="font-mono font-bold text-sky-400 text-xs mt-0.5 block">
                                {formatToman(report.totalPos)}
                              </span>
                            </div>
                            <div className="bg-slate-900/70 p-2 rounded-lg">
                              <span className="text-slate-400 text-[10px] block">نقد دریافتی دخل:</span>
                              <span className="font-mono font-bold text-slate-100 text-xs mt-0.5 block">
                                {formatToman(report.totalCash)}
                              </span>
                            </div>
                            <div className="bg-slate-900/70 p-2 rounded-lg">
                              <span className="text-slate-400 text-[10px] block">نقد نهایی تحویل صندوق:</span>
                              <span className="font-mono font-bold text-amber-400 text-xs mt-0.5 block">
                                {formatToman(report.actualCashInDrawer ?? report.netCashBalance)}
                              </span>
                            </div>
                          </div>

                          {/* Note if any */}
                          {report.notes && (
                            <p className="text-[11px] text-slate-400 bg-slate-900/40 p-2 rounded-lg italic">
                              « {report.notes} »
                            </p>
                          )}

                          {/* Card Footer Actions */}
                          <div className="flex items-center justify-between pt-1 gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedHistoryShift(report)}
                              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <span>مشاهده ریز تراکنش‌ها و جزئیات شیفت</span>
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handlePrint(report)}
                                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[11px] font-semibold flex items-center gap-1 border border-slate-800 transition-colors cursor-pointer"
                                title="چاپ رسید تسویه"
                              >
                                <Printer className="w-3.5 h-3.5 text-amber-400" />
                                <span>چاپ رسید</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  exportDatabaseJSON(
                                    `amusement-park-backup-${report.endDate.replace(/\//g, '-')}.json`
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[11px] font-semibold flex items-center gap-1 border border-slate-800 transition-colors cursor-pointer"
                                title="دانلود بکاپ JSON این تاریخ"
                              >
                                <Download className="w-3.5 h-3.5 text-sky-400" />
                                <span>بکاپ JSON</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        {activeTab === 'today' && !isCompleted ? (
          <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleFinishShift}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 via-amber-600 to-emerald-600 hover:brightness-110 text-white font-extrabold text-xs transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تایید نهایی، دانلود بکاپ و بستن شیفت</span>
            </button>
          </div>
        ) : activeTab === 'history' ? (
          <div className="px-6 py-3 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between gap-3 shrink-0">
            <span className="text-[11px] text-slate-400">
              کل شیفت‌های ثبت‌شده: <strong className="font-mono text-slate-200">{toPersianDigits(shiftReports.length)}</strong> روز کاری
            </span>
            <button
              type="button"
              onClick={closeModal}
              className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              بستن پنجره
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
};
