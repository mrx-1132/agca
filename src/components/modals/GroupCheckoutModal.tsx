import React, { useState, useMemo } from 'react';
import {
  X,
  Receipt,
  CreditCard,
  Banknote,
  ArrowRightLeft,
  Percent,
  Check,
  Printer,
  Users,
  AlertTriangle,
  Sparkles,
  Search,
  CheckCircle2,
  DollarSign,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentMethod, Session, Invoice } from '../../types';
import { PricingEngine } from '../../services/pricingEngine';
import { formatToman, getPersianDate, getTimeString, toPersianDigits, formatInputNumber, parseInputNumber } from '../../utils/formatters';

interface GroupCheckoutModalProps {
  initialSessionIds?: string[];
}

export const GroupCheckoutModal: React.FC<GroupCheckoutModalProps> = ({ initialSessionIds }) => {
  const {
    sessions,
    games,
    settings,
    posDevices,
    checkoutSession,
    closeModal,
    showToast,
    addLog,
  } = useApp();

  // Active sessions only
  const activeSessions = useMemo(
    () => sessions.filter((s) => s.status === 'ACTIVE'),
    [sessions]
  );

  const [selectedSessionIds, setSelectedSessionIds] = useState<string[]>(() => {
    if (initialSessionIds && initialSessionIds.length > 0) {
      return initialSessionIds.filter((id) => activeSessions.some((s) => s.id === id));
    }
    return activeSessions.map((s) => s.id); // Default to selecting all active
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [groupDiscount, setGroupDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pos');

  const activePosDevices = useMemo(() => posDevices.filter((d) => d.isActive), [posDevices]);
  const defaultPos = activePosDevices.find((d) => d.isDefault) || activePosDevices[0];
  const [selectedPosId, setSelectedPosId] = useState<string>(defaultPos?.id || '');

  // Split payment amounts
  const [cashPart, setCashPart] = useState<number>(0);
  const [posPart, setPosPart] = useState<number>(0);

  const [groupNotes, setGroupNotes] = useState<string>('تسویه گروهی همزمان');

  // Completed State & Generated Invoices
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [generatedInvoices, setGeneratedInvoices] = useState<Invoice[]>([]);
  const [groupSummarySnapshot, setGroupSummarySnapshot] = useState<{
    date: string;
    time: string;
    sessionsCount: number;
    rawSubtotal: number;
    discount: number;
    tax: number;
    grandTotal: number;
    customerNames: string[];
    paymentMethodTitle: string;
    posDeviceName?: string;
  } | null>(null);

  // Filtered sessions
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return activeSessions;
    const q = searchQuery.toLowerCase().trim();
    return activeSessions.filter(
      (s) =>
        s.customerName.toLowerCase().includes(q) ||
        String(s.sessionIdNumber).includes(q) ||
        (s.customerPhone && s.customerPhone.includes(q))
    );
  }, [activeSessions, searchQuery]);

  const toggleSession = (id: string) => {
    setSelectedSessionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isAllSelected =
    filteredSessions.length > 0 &&
    filteredSessions.every((s) => selectedSessionIds.includes(s.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const visibleIds = new Set(filteredSessions.map((s) => s.id));
      setSelectedSessionIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const newIds = new Set([...selectedSessionIds, ...filteredSessions.map((s) => s.id)]);
      setSelectedSessionIds(Array.from(newIds));
    }
  };

  // Calculate live amount for each session
  const sessionCalculations = useMemo(() => {
    return selectedSessionIds.map((id) => {
      const session = activeSessions.find((s) => s.id === id);
      if (!session) return { id, session: null, rawTotal: 0, itemsCount: 0 };

      const gamesTotal = session.items
        .filter((i) => i.type === 'game')
        .reduce((sum, i) => {
          if (i.isTimerRunning) {
            const game = games.find((g) => g.id === i.itemId);
            const { livePrice } = PricingEngine.getLiveItemPrice(i, game);
            return sum + livePrice;
          }
          return sum + i.totalPrice;
        }, 0);

      const foodTotal = session.items
        .filter((i) => i.type === 'food')
        .reduce((sum, i) => sum + i.totalPrice, 0);

      const otherTotal = session.items
        .filter((i) => i.type !== 'game' && i.type !== 'food')
        .reduce((sum, i) => sum + i.totalPrice, 0);

      const rawTotal = gamesTotal + foodTotal + otherTotal;
      return {
        id,
        session,
        rawTotal,
        itemsCount: session.items.length,
      };
    });
  }, [selectedSessionIds, activeSessions, games]);

  // Overall Financials
  const combinedRawSubtotal = useMemo(() => {
    return sessionCalculations.reduce((sum, item) => sum + item.rawTotal, 0);
  }, [sessionCalculations]);

  const effectiveDiscount = Math.min(combinedRawSubtotal, Math.max(0, groupDiscount));
  const afterDiscount = Math.max(0, combinedRawSubtotal - effectiveDiscount);
  const taxRate = settings.isTaxActive ? settings.taxRatePercent : 0;
  const taxAmount = Math.round((afterDiscount * taxRate) / 100);
  const grandTotal = afterDiscount + taxAmount;

  // Sync split payment default
  const handlePaymentMethodChange = (method: PaymentMethod) => {
    setPaymentMethod(method);
    if (method === 'split') {
      const half = Math.round(grandTotal / 2);
      setPosPart(half);
      setCashPart(grandTotal - half);
    }
  };

  const handleApplyPresetDiscount = (percent: number) => {
    const calculated = Math.round((combinedRawSubtotal * percent) / 100);
    setGroupDiscount(calculated);
  };

  const handleFinalizeGroupCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSessionIds.length === 0) {
      showToast('لطفاً حداقل یک جلسه را برای تسویه انتخاب کنید.', 'warning');
      return;
    }

    const chosenPosDevice = posDevices.find((d) => d.id === selectedPosId);
    const posDeviceName = chosenPosDevice ? chosenPosDevice.name : undefined;

    // Distribute group discount proportionally among sessions
    const createdInvoices: Invoice[] = [];
    const customerNames: string[] = [];

    sessionCalculations.forEach((item) => {
      if (!item.session) return;
      customerNames.push(item.session.customerName);

      // Proportional discount for this session
      const sessionDiscount =
        combinedRawSubtotal > 0
          ? Math.round((item.rawTotal / combinedRawSubtotal) * effectiveDiscount)
          : 0;

      const sessionAfterDisc = Math.max(0, item.rawTotal - sessionDiscount);
      const sessionTax = Math.round((sessionAfterDisc * taxRate) / 100);
      const sessionPayable = sessionAfterDisc + sessionTax;

      let splitDetails;
      if (paymentMethod === 'split') {
        const ratio = grandTotal > 0 ? sessionPayable / grandTotal : 0;
        splitDetails = {
          cash: Math.round(cashPart * ratio),
          pos: Math.round(posPart * ratio),
          posDeviceId: selectedPosId,
        };
      }

      try {
        const inv = checkoutSession(
          item.id,
          sessionDiscount,
          paymentMethod,
          sessionPayable,
          splitDetails,
          groupNotes.trim() || 'تسویه گروهی',
          selectedPosId
        );
        createdInvoices.push(inv);
      } catch (err) {
        console.error('Error checking out session in group', err);
      }
    });

    const paymentMethodTitles: Record<PaymentMethod, string> = {
      cash: 'نقدی',
      pos: 'کارتخوان (POS)',
      transfer: 'کارت‌به‌کارت / شبا',
      split: 'ترکیبی (نقد + کارتخوان)',
      credit: 'اعتباری / نسیه',
      other: 'سایر روش‌ها',
    };

    setGroupSummarySnapshot({
      date: getPersianDate(),
      time: getTimeString(),
      sessionsCount: selectedSessionIds.length,
      rawSubtotal: combinedRawSubtotal,
      discount: effectiveDiscount,
      tax: taxAmount,
      grandTotal,
      customerNames,
      paymentMethodTitle: paymentMethodTitles[paymentMethod] || 'پرداخت شده',
      posDeviceName,
    });

    setGeneratedInvoices(createdInvoices);
    setIsCompleted(true);

    addLog(
      'checkout',
      'تسویه حساب گروهی',
      'invoices',
      'فاکتورها و تسویه',
      `group-${Date.now()}`,
      `تسویه گروهی برای ${toPersianDigits(selectedSessionIds.length)} جلسه به مبلغ کل ${formatToman(
        grandTotal
      )} ثبت گردید.`
    );

    showToast(
      `تسویه گروهی ${toPersianDigits(selectedSessionIds.length)} جلسه با موفقیت ثبت شد.`,
      'success'
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-100 flex items-center gap-2">
                تسویه حساب و پرداخت گروهی
                <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  چند جلسه همزمان
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                محاسبه مجموع صورتحساب چند مشتری یا گروه، اعمال تخفیف جمعی و پرداخت یکجا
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

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {!isCompleted ? (
            activeSessions.length === 0 ? (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-8 text-center space-y-3">
                <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
                <h3 className="text-sm font-bold text-amber-200">هیچ جلسه فعالی برای تسویه وجود ندارد</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  تمامی جلسات قبلاً تسویه شده‌اند یا هنوز جلسه‌ای در سیستم ایجاد نشده است.
                </p>
              </div>
            ) : (
              <form onSubmit={handleFinalizeGroupCheckout} id="group-checkout-form" className="space-y-6">
                {/* Step 1: Select Sessions for Group Checkout */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-4 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-800/80">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[11px] font-bold">
                        ۱
                      </span>
                      <span className="font-bold text-slate-200 text-xs">جلسات گروه را انتخاب کنید:</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-emerald-400 font-mono text-[11px] font-bold">
                        {toPersianDigits(selectedSessionIds.length)} جلسه انتخاب شد
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={toggleSelectAll}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        {isAllSelected ? 'لغو انتخاب همه' : 'انتخاب همه جلسات'}
                      </button>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="جستجوی نام یا کد..."
                          className="bg-slate-900 border border-slate-700/80 rounded-lg pr-8 pl-3 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-500 w-36 sm:w-44"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sessions Selection Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-1">
                    {filteredSessions.map((s) => {
                      const isSelected = selectedSessionIds.includes(s.id);
                      const calc = sessionCalculations.find((c) => c.id === s.id);
                      const liveSubtotal = calc ? calc.rawTotal : 0;

                      return (
                        <div
                          key={s.id}
                          onClick={() => toggleSession(s.id)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 select-none ${
                            isSelected
                              ? 'bg-emerald-950/40 border-emerald-500/60 shadow-md ring-1 ring-emerald-500/30 text-slate-100'
                              : 'bg-slate-900/60 border-slate-800 hover:bg-slate-850 hover:border-slate-700 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className={`w-4 h-4 rounded-md flex items-center justify-center border transition-colors ${
                                  isSelected
                                    ? 'bg-emerald-600 border-emerald-500 text-white'
                                    : 'border-slate-700 bg-slate-950'
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                              <span className="font-bold text-xs truncate text-slate-200">
                                {s.customerName}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              #{toPersianDigits(s.sessionIdNumber)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[11px]">
                            <span className="text-slate-400">
                              {toPersianDigits(s.items.length)} فعالیت
                            </span>
                            <span className="font-mono font-bold text-emerald-400">
                              {formatToman(liveSubtotal)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Breakdown & Calculations Table */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[11px] font-bold">
                        ۲
                      </span>
                      <span className="font-bold text-slate-200 text-xs">ریز محاسبات و تخفیف گروهی:</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400">تخفیف سریع:</span>
                      {[0, 5, 10, 15, 20].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => handleApplyPresetDiscount(p)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono font-bold transition-colors cursor-pointer"
                        >
                          {p}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Left: Table of selected sessions */}
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {sessionCalculations.map((item, idx) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between bg-slate-900/60 p-2 rounded-lg border border-slate-800 text-[11px]"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-slate-500 font-mono">{idx + 1}.</span>
                            <span className="font-semibold text-slate-200 truncate">
                              {item.session?.customerName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              ({toPersianDigits(item.itemsCount)} آیتم)
                            </span>
                          </div>
                          <span className="font-mono text-slate-100 font-bold">
                            {formatToman(item.rawTotal)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Right: Calculations Form */}
                    <div className="space-y-3 bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">جمع کل ناخالص جلسات:</span>
                        <span className="text-slate-200 font-mono font-bold">
                          {formatToman(combinedRawSubtotal)}
                        </span>
                      </div>

                      {/* Group Discount Input */}
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-slate-400 shrink-0">تخفیف گروهی (تومان):</span>
                        <div className="relative w-40">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={groupDiscount ? formatInputNumber(groupDiscount) : ''}
                            onChange={(e) => {
                              const val = parseInputNumber(e.target.value);
                              setGroupDiscount(Math.min(combinedRawSubtotal, val));
                            }}
                            placeholder="۰"
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-left text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>

                      {settings.isTaxActive && (
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-400">مالیات و عوارض ({settings.taxRatePercent}%):</span>
                          <span className="text-slate-300 font-mono">+{formatToman(taxAmount)}</span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-200">مبلغ نهایی قابل پرداخت گروه:</span>
                        <span className="text-base font-black text-emerald-400 font-mono">
                          {formatToman(grandTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 3: Payment Method Selection */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-4 space-y-3.5">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-800/80">
                    <span className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[11px] font-bold">
                      ۳
                    </span>
                    <span className="font-bold text-slate-200 text-xs">روش پرداخت صورتحساب را انتخاب کنید:</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handlePaymentMethodChange('pos')}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        paymentMethod === 'pos'
                          ? 'bg-sky-950/50 border-sky-500 text-sky-200 shadow-md ring-1 ring-sky-500/30'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <CreditCard className="w-5 h-5 text-sky-400" />
                      <span className="font-bold text-xs">کارتخوان (POS)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePaymentMethodChange('cash')}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        paymentMethod === 'cash'
                          ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200 shadow-md ring-1 ring-emerald-500/30'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Banknote className="w-5 h-5 text-emerald-400" />
                      <span className="font-bold text-xs">نقد / دخل</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePaymentMethodChange('transfer')}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        paymentMethod === 'transfer'
                          ? 'bg-purple-950/50 border-purple-500 text-purple-200 shadow-md ring-1 ring-purple-500/30'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <ArrowRightLeft className="w-5 h-5 text-purple-400" />
                      <span className="font-bold text-xs">کارت به کارت</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePaymentMethodChange('split')}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                        paymentMethod === 'split'
                          ? 'bg-amber-950/50 border-amber-500 text-amber-200 shadow-md ring-1 ring-amber-500/30'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Percent className="w-5 h-5 text-amber-400" />
                      <span className="font-bold text-xs">پرداخت ترکیبی</span>
                    </button>
                  </div>

                  {/* POS Device picker if POS or Split */}
                  {(paymentMethod === 'pos' || paymentMethod === 'split') && (
                    <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="text-slate-300 font-medium">دستگاه کارتخوان مقصد:</span>
                      <select
                        value={selectedPosId}
                        onChange={(e) => setSelectedPosId(e.target.value)}
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      >
                        {activePosDevices.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.bankName})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Split payment inputs */}
                  {paymentMethod === 'split' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800">
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">مبلغ نقدی (تومان):</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={cashPart ? formatInputNumber(cashPart) : ''}
                          onChange={(e) => {
                            const val = parseInputNumber(e.target.value);
                            setCashPart(val);
                            setPosPart(Math.max(0, grandTotal - val));
                          }}
                          placeholder="۰"
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">مبلغ پوز / کارتخوان (تومان):</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={posPart ? formatInputNumber(posPart) : ''}
                          onChange={(e) => {
                            const val = parseInputNumber(e.target.value);
                            setPosPart(val);
                            setCashPart(Math.max(0, grandTotal - val));
                          }}
                          placeholder="۰"
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono font-bold"
                        />
                      </div>
                    </div>
                  )}

                  {/* Group Notes */}
                  <div>
                    <input
                      type="text"
                      value={groupNotes}
                      onChange={(e) => setGroupNotes(e.target.value)}
                      placeholder="توضیحات و یادداشت تسویه گروهی (اختیاری)..."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </form>
            )
          ) : (
            /* Success View & Printable Group Bill */
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black text-slate-100">تسویه حساب گروهی با موفقیت انجام شد</h3>
                <p className="text-xs text-slate-400">
                  تعداد {toPersianDigits(groupSummarySnapshot?.sessionsCount || 0)} جلسه بسته شد و صورتحساب‌ها صادر گردیدند.
                </p>
              </div>

              {/* Printable Combined Group Receipt */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs font-sans max-w-lg mx-auto">
                <div className="text-center border-b border-dashed border-slate-800 pb-3">
                  <span className="font-black text-sm text-slate-100 block">{settings.parkName}</span>
                  <span className="text-[11px] text-emerald-400 font-bold mt-0.5 block">
                    صورتحساب و رسید تسویه گروهی
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono mt-1 block">
                    {groupSummarySnapshot?.date} · ساعت {groupSummarySnapshot?.time}
                  </span>
                </div>

                <div className="space-y-2 border-b border-slate-800 pb-3">
                  <span className="text-[11px] text-slate-400 block font-medium">مشتریان حاضر در فاکتور:</span>
                  <div className="flex flex-wrap gap-1">
                    {groupSummarySnapshot?.customerNames.map((name, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-200 text-[11px]"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 border-b border-slate-800 pb-3">
                  <div className="flex justify-between text-slate-400">
                    <span>جمع کل ناخالص:</span>
                    <span className="text-slate-200 font-mono">{formatToman(groupSummarySnapshot?.rawSubtotal || 0)}</span>
                  </div>
                  {groupSummarySnapshot && groupSummarySnapshot.discount > 0 && (
                    <div className="flex justify-between text-rose-400">
                      <span>تخفیف گروهی:</span>
                      <span className="font-mono">-{formatToman(groupSummarySnapshot.discount)}</span>
                    </div>
                  )}
                  {groupSummarySnapshot && groupSummarySnapshot.tax > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>مالیات و عوارض:</span>
                      <span className="text-slate-300 font-mono">+{formatToman(groupSummarySnapshot.tax)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-400">
                    <span>روش پرداخت:</span>
                    <span className="text-slate-200 font-bold">{groupSummarySnapshot?.paymentMethodTitle}</span>
                  </div>
                  {groupSummarySnapshot?.posDeviceName && (
                    <div className="flex justify-between text-slate-400">
                      <span>دستگاه کارتخوان:</span>
                      <span className="text-sky-400">{groupSummarySnapshot.posDeviceName}</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center bg-slate-900 p-3 rounded-xl font-bold">
                  <span className="text-slate-200">مبلغ کل پرداخت‌شده:</span>
                  <span className="text-emerald-400 font-mono text-base font-black">
                    {formatToman(groupSummarySnapshot?.grandTotal || 0)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between gap-3 shrink-0">
          {!isCompleted ? (
            <>
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                انصراف
              </button>

              <button
                type="submit"
                form="group-checkout-form"
                disabled={selectedSessionIds.length === 0}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs transition-all shadow-lg shadow-emerald-600/25 flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>
                  تایید و تسویه گروهی ({toPersianDigits(selectedSessionIds.length)} جلسه)
                </span>
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between w-full gap-3">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-emerald-400" />
                <span>چاپ رسید تجمیعی گروه</span>
              </button>

              <button
                type="button"
                onClick={closeModal}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-colors cursor-pointer"
              >
                بستن و بازگشت به داشبورد
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
