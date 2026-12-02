import React, { useState } from 'react';
import {
  UserPlus,
  Zap,
  Users,
  Calendar,
  DollarSign,
  Gamepad2,
  AlertTriangle,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  HardDrive,
  Receipt,
  Layers,
  ShoppingBag,
  History,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SessionCard } from './SessionCard';
import { formatToman, getPersianDate, toPersianDigits } from '../../utils/formatters';

export const HomeView: React.FC = () => {
  const {
    sessions,
    invoices,
    transactions,
    openModal,
    startWalkInSession,
    searchQuery,
    games,
    currentUser,
    isShiftCompletedToday,
    setActiveView,
    shiftReports,
    activeReopenedShift,
  } = useApp();
  const [filterType, setFilterType] = useState<'all' | 'regular' | 'walkin'>('all');

  const isSystemAdmin = currentUser.role === 'admin';

  const todayStr = getPersianDate();

  // Active Sessions
  const activeSessions = sessions.filter((s) => s.status === 'ACTIVE');

  // Filtered by local search or global search + type filter
  const displayedSessions = activeSessions.filter((s) => {
    if (filterType === 'regular' && s.isWalkIn) return false;
    if (filterType === 'walkin' && !s.isWalkIn) return false;

    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      s.customerName.toLowerCase().includes(query) ||
      (s.customerPhone && s.customerPhone.includes(query)) ||
      String(s.sessionIdNumber).includes(query) ||
      s.items.some((i) => i.name.toLowerCase().includes(query))
    );
  });

  // Calculate Home Statistics
  const todaySessions = sessions.filter(
    (s) => getPersianDate(new Date(s.createdAt)) === todayStr
  );

  const todayInvoices = invoices.filter((i) => i.date === todayStr);
  const todayInvoicesPaid = todayInvoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);

  // Collections, debt settlements or invoice adjustments recorded TODAY on past invoices (date !== todayStr)
  const todayPastInvoiceCollections = transactions
    .filter((t) => t.date === todayStr && (t.type === 'debt_settlement' || t.type === 'invoice_adjustment' || t.type === 'payment'))
    .filter((t) => {
      if (!t.invoiceId) return false;
      const inv = invoices.find((i) => i.id === t.invoiceId);
      return inv && inv.date !== todayStr;
    })
    .reduce((sum, t) => sum + t.amount, 0);

  // Direct debt settlements or balance adjustments recorded today not tied to an invoice
  const todayDirectSettlements = transactions
    .filter((t) => t.date === todayStr && t.type === 'debt_settlement' && !t.invoiceId)
    .reduce((sum, t) => sum + t.amount, 0);

  // Today's refunds
  const todayRefunds = transactions
    .filter((t) => t.date === todayStr && t.type === 'refund')
    .reduce((sum, t) => sum + t.amount, 0);

  const todayAdjustmentsTotal = todayPastInvoiceCollections + todayDirectSettlements;
  const todaySales = Math.max(0, todayInvoicesPaid + todayAdjustmentsTotal - todayRefunds);

  const inPlayCount = activeSessions.filter((s) =>
    s.items.some((i) => i.isTimerRunning)
  ).length;

  const unpaidInvoices = invoices.filter((i) => i.status === 'DUE');
  const unpaidTotal = unpaidInvoices.reduce((sum, i) => sum + i.balanceDue, 0);

  // High-frequency games for quick reference
  const frequentGames = games.filter((g) => g.isFrequent && g.isActive);

  return (
    <div className="space-y-6">
      {/* Top Action Bar: Big clear buttons */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-100 flex items-center gap-2">
            داشبورد عملیات شهربازی
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            مدیریت جلسات زنده، افزودن سریع بازی‌ها و پذیرش مشتریان
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* افزودن فعالیت جمعی */}
          <button
            onClick={() => openModal('batch_activity')}
            disabled={activeSessions.length === 0}
            className="flex-1 sm:flex-none px-3.5 py-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-900 border border-indigo-200 hover:border-indigo-300 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 dark:text-indigo-300 dark:hover:text-indigo-200 dark:border-indigo-500/30 dark:hover:border-indigo-500/60 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              activeSessions.length === 0
                ? 'جلسه فعالی برای افزودن فعالیت گروهی وجود ندارد'
                : 'افزودن همزمان یک بازی یا خوراکی برای چند نفر یا کل جلسات فعال'
            }
          >
            <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform" />
            <span>افزودن فعالیت جمعی</span>
            {activeSessions.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-indigo-200/70 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300 font-mono text-[10px] font-bold">
                {toPersianDigits(activeSessions.length)}
              </span>
            )}
          </button>

          {/* تسویه گروهی */}
          <button
            onClick={() => openModal('group_checkout')}
            disabled={activeSessions.length === 0}
            className="flex-1 sm:flex-none px-3.5 py-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 hover:text-teal-950 border border-teal-200 hover:border-teal-300 dark:bg-teal-950/40 dark:hover:bg-teal-900/50 dark:text-teal-300 dark:hover:text-teal-200 dark:border-teal-500/30 dark:hover:border-teal-500/60 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              activeSessions.length === 0
                ? 'جلسه فعالی برای تسویه گروهی وجود ندارد'
                : 'محاسبه، تخفیف گروهی و تسویه یکجای چند جلسه فعال'
            }
          >
            <Receipt className="w-4 h-4 text-teal-600 dark:text-teal-400 group-hover:scale-110 transition-transform" />
            <span>تسویه گروهی</span>
            {activeSessions.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-teal-200/70 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300 font-mono text-[10px] font-bold">
                {toPersianDigits(activeSessions.length)}
              </span>
            )}
          </button>

          {/* پایان شیفت و تحویل صندوق */}
          <button
            onClick={() => openModal('end_shift')}
            className={`flex-1 sm:flex-none px-3.5 py-3 rounded-xl border text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer ${
              isShiftCompletedToday
                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-500/40'
                : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200 dark:bg-slate-800/90 dark:hover:bg-slate-700/90 dark:text-rose-300 dark:border-rose-500/30'
            }`}
            title={
              isShiftCompletedToday
                ? 'شیفت امروز قبلاً بسته شده و فایل پشتیبان ذخیره شده است (یک‌بار در روز). جهت مشاهده رسید یا بازگشایی کلیک کنید.'
                : 'بستن شیفت کاری امروز، پشتیبان‌گیری خودکار از دیتابیس و چاپ رسید تسویه (یک‌بار در روز)'
            }
          >
            {isShiftCompletedToday ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
            ) : (
              <Clock className="w-4 h-4 text-rose-600 dark:text-rose-400 group-hover:scale-110 transition-transform" />
            )}
            <span>{isShiftCompletedToday ? 'شیفت امروز بسته شد' : 'پایان شیفت'}</span>
          </button>

          {/* فروشگاه و مرجوعی */}
          <button
            onClick={() => setActiveView('store')}
            className="flex-1 sm:flex-none px-3.5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer"
            title="ورود به بخش فروشگاه، اسباب‌بازی‌ها و ثبت مرجوعی"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
            <span>فروشگاه و مرجوعی</span>
          </button>

          {/* مشتری گذری سریع */}
          <button
            onClick={() => startWalkInSession()}
            className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer"
          >
            <Zap className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
            <span>مشتری گذری سریع</span>
          </button>

          {/* شروع جلسه جدید */}
          <button
            onClick={() => openModal('new_session')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 scale-100 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-slate-950" />
            <span>شروع جلسه جدید</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className={`grid grid-cols-2 ${isSystemAdmin ? 'lg:grid-cols-5' : 'lg:grid-cols-3'} gap-3.5`}>
        {/* مشتریان فعال */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">مشتریان فعال</span>
            <span className="text-xl font-extrabold text-slate-100 font-mono mt-0.5 block">
              {toPersianDigits(activeSessions.length)}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
        </div>

        {/* جلسات امروز */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">جلسات امروز</span>
            <span className="text-xl font-extrabold text-slate-100 font-mono mt-0.5 block">
              {toPersianDigits(todaySessions.length)}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
        </div>

        {/* فروش امروز (فقط مدیر سیستم) */}
        {isSystemAdmin && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">فروش امروز</span>
              <span className="text-sm font-extrabold text-emerald-400 font-mono mt-0.5 block">
                {formatToman(todaySales)}
              </span>
              {todayAdjustmentsTotal > 0 && (
                <span className="text-[9px] text-emerald-300/80 font-sans block mt-0.5" title="شامل کسر بدهی و تسویه مانده فاکتورها">
                  +{formatToman(todayAdjustmentsTotal)} کسر مانده فاکتورها
                </span>
              )}
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
        )}

        {/* مشتریان در حال بازی */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">در حال بازی (تایمر)</span>
            <span className="text-xl font-extrabold text-amber-400 font-mono mt-0.5 block">
              {toPersianDigits(inPlayCount)}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <Gamepad2 className="w-4 h-4" />
          </div>
        </div>

        {/* صورتحساب‌های پرداخت‌نشده (فقط مدیر سیستم) */}
        {isSystemAdmin && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between col-span-2 lg:col-span-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">صورتحساب بدهکار</span>
              <span className="text-xs font-extrabold text-rose-400 font-mono mt-0.5 block">
                {unpaidInvoices.length > 0 ? formatToman(unpaidTotal) : '۰ تومان'}
              </span>
            </div>
            <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
        )}
      </div>

      {/* Active Sessions Grid Header & Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-100">
              جلسات فعال مشتریان ({toPersianDigits(displayedSessions.length)})
            </h3>
            <span className="text-xs text-slate-400">· به‌روزرسانی لحظه‌ای</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  filterType === 'all'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                همه ({toPersianDigits(activeSessions.length)})
              </button>
              <button
                onClick={() => setFilterType('regular')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  filterType === 'regular'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ثبت‌نامی ({toPersianDigits(activeSessions.filter((s) => !s.isWalkIn).length)})
              </button>
              <button
                onClick={() => setFilterType('walkin')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  filterType === 'walkin'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                گذری ({toPersianDigits(activeSessions.filter((s) => s.isWalkIn).length)})
              </button>
            </div>
          </div>
        </div>

        {/* Sessions Cards Grid */}
        {displayedSessions.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-800/80 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Users className="w-7 h-7" />
            </div>
            <h4 className="text-sm font-bold text-slate-200 mb-1">جلسه فعالی در حال حاضر وجود ندارد</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
              برای ثبت ورود مشتری جدید یا مشتری گذری، از دکمه‌های بالای صفحه استفاده کنید.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => startWalkInSession()}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700"
              >
                + مشتری گذری سریع
              </button>
              <button
                onClick={() => openModal('new_session')}
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400"
              >
                + شروع جلسه جدید
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedSessions.map((session) => (
              <SessionCard key={session.id} session={session} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
