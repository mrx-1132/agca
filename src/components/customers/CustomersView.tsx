import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Phone,
  Calendar,
  CreditCard,
  Clock,
  ChevronLeft,
  X,
  AlertTriangle,
  Gift,
  Award,
  Sparkles,
  Gamepad2,
  CheckCircle2,
  Plus,
  Trophy,
  Star,
  RefreshCw,
  Flame,
  Check,
  Tag,
  Receipt,
  FileText,
  MessageSquare,
  Smartphone,
  Send,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FileSpreadsheet,
  Tags,
  Wallet,
  PlusCircle,
  MinusCircle,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import { formatToman, toPersianDigits, getPersianDate, getTimeString } from '../../utils/formatters';
import { SendCustomerSmsModal } from './SendCustomerSmsModal';
import { getCategoryBadgeClasses } from './ManageCustomerCategoriesModal';
import { CustomerBalanceModal } from './CustomerBalanceModal';

// Helper to analyze a customer's loyalty card
export function getLoyaltyCardAnalysis(customer: Customer) {
  const card = customer.loyaltyCard || {
    currentCycleActivities: [],
    earnedRewards: [],
  };

  const activities = card.currentCycleActivities || [];
  const totalCount = activities.length;
  const cycleTen = activities.slice(0, 10);

  // Group by game to find the most played game
  const counts: Record<string, { count: number; gameId: string; gameName: string }> = {};
  cycleTen.forEach((act) => {
    const key = act.gameId || act.gameName;
    if (!counts[key]) {
      counts[key] = { count: 0, gameId: act.gameId, gameName: act.gameName };
    }
    counts[key].count += 1;
  });

  const sortedGames = Object.values(counts).sort((a, b) => b.count - a.count);
  const topGame = sortedGames[0] || null;

  // Active unredeemed reward (if 10 activities hit or pre-generated)
  const unredeemedReward = card.earnedRewards?.find((r) => !r.isRedeemed);
  const isRewardReady = totalCount >= 10 || !!unredeemedReward;

  const currentRewardGameName = unredeemedReward?.gameName || topGame?.gameName || 'بازی پرطرفدار';
  const currentRewardCount = unredeemedReward?.topGameCount || topGame?.count || 0;

  return {
    totalCount,
    cycleTen,
    sortedGames,
    topGame,
    isRewardReady,
    unredeemedReward,
    currentRewardGameName,
    currentRewardCount,
    earnedRewards: card.earnedRewards || [],
    currentCycleNumber: (card.earnedRewards?.length || 0) + 1,
  };
}

export const CustomersView: React.FC = () => {
  const {
    customers,
    customerCategories,
    updateCustomer,
    openModal,
    invoices,
    sessions,
    transactions,
    games,
    addLoyaltyActivity,
    redeemLoyaltyReward,
    currentUser,
    smsSettings,
    smsLogs,
    smsCredit,
    deleteCustomer,
    showConfirmDialog,
  } = useApp();

  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'loyalty' | 'invoices' | 'sessions' | 'sms' | 'ledger'>('loyalty');
  const [filterType, setFilterType] = useState<'all' | 'reward_ready' | 'almost_there' | 'has_debt' | 'has_credit'>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [codeSortOrder, setCodeSortOrder] = useState<'asc' | 'desc'>('asc');

  // Customer Balance Adjustment Modal State (+ / -)
  const [balanceModalCustomer, setBalanceModalCustomer] = useState<{
    customer: Customer;
    initialAction?: 'credit' | 'debit';
  } | null>(null);

  // SMS Modal State
  const [smsModalCustomer, setSmsModalCustomer] = useState<{
    customer: Customer;
    type: 'welcome' | 'loyalty' | 'custom';
  } | null>(null);

  // Manual stamp modal/form inside loyalty tab
  const [showAddStampForm, setShowAddStampForm] = useState(false);
  const [manualGameId, setManualGameId] = useState('');
  const [manualQuantity, setManualQuantity] = useState(1);

  // Keep selectedCustomer strictly reactive
  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  // Delete Customer Handler with Confirmation Dialog
  const handleDeleteCustomer = (customer: Customer, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    showConfirmDialog({
      title: 'حذف مشتری از باشگاه',
      message: `آیا از حذف کامل مشتری «${customer.firstName} ${customer.lastName}» (کد اشتراک: #${toPersianDigits(customer.customerCode)}) اطمینان دارید؟${
        customer.balanceDebt > 0
          ? `\n⚠️ توجه: این مشتری دارای مانده بدهی به مبلغ ${formatToman(customer.balanceDebt)} است.`
          : ''
      }`,
      confirmText: 'بله، حذف مشتری',
      cancelText: 'انصراف',
      isDestructive: true,
      onConfirm: () => {
        const ok = deleteCustomer(customer.id);
        if (ok && selectedCustomerId === customer.id) {
          setSelectedCustomerId(null);
        }
      },
    });
  };

  const filtered = useMemo(() => {
    const list = customers.filter((c) => {
      // Category filter
      if (selectedCategoryFilter !== 'all') {
        if (c.categoryId !== selectedCategoryFilter) return false;
      }

      // Loyalty filter
      const analysis = getLoyaltyCardAnalysis(c);
      if (filterType === 'reward_ready' && !analysis.isRewardReady) return false;
      if (filterType === 'almost_there' && (analysis.totalCount < 7 || analysis.totalCount >= 10)) return false;
      if (filterType === 'has_debt' && c.balanceDebt <= 0) return false;
      if (filterType === 'has_credit' && c.balanceDebt >= 0) return false;

      // Search filter
      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      const fullName = `${c.firstName} ${c.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.customerCode && String(c.customerCode).includes(q)) ||
        (c.categoryTitle && c.categoryTitle.toLowerCase().includes(q)) ||
        (c.notes && c.notes.toLowerCase().includes(q))
      );
    });

    // مرتب‌سازی بر اساس کد اشتراک (صعودی یا نزولی)
    return list.sort((a, b) => {
      const codeA = a.customerCode || 0;
      const codeB = b.customerCode || 0;
      return codeSortOrder === 'asc' ? codeA - codeB : codeB - codeA;
    });
  }, [customers, search, filterType, selectedCategoryFilter, codeSortOrder]);

  // Statistics for top filter badges
  const stats = useMemo(() => {
    let readyCount = 0;
    let almostCount = 0;
    let debtCount = 0;
    let creditCount = 0;
    customers.forEach((c) => {
      const a = getLoyaltyCardAnalysis(c);
      if (a.isRewardReady) readyCount++;
      if (a.totalCount >= 7 && a.totalCount < 10) almostCount++;
      if (c.balanceDebt > 0) debtCount++;
      if (c.balanceDebt < 0) creditCount++;
    });
    return { readyCount, almostCount, debtCount, creditCount };
  }, [customers]);

  // Past invoices for selected customer (including where customer is part of credit split)
  const customerInvoices = useMemo(() => {
    if (!selectedCustomer) return [];
    return invoices.filter(
      (inv) =>
        inv.customerId === selectedCustomer.id ||
        inv.creditSplits?.some((cs) => cs.customerId === selectedCustomer.id)
    );
  }, [invoices, selectedCustomer]);

  const customerTransactions = useMemo(() => {
    if (!selectedCustomer) return [];
    return transactions.filter((t) => t.customerId === selectedCustomer.id);
  }, [transactions, selectedCustomer]);

  const customerSessions = useMemo(() => {
    if (!selectedCustomer) return [];
    return sessions.filter((s) => s.customerId === selectedCustomer.id);
  }, [sessions, selectedCustomer]);

  const customerSmsLogs = useMemo(() => {
    if (!selectedCustomer) return [];
    const phone = selectedCustomer.phone?.trim();
    const name = `${selectedCustomer.firstName} ${selectedCustomer.lastName}`.trim();
    return smsLogs.filter((log) => {
      if (phone && log.mobile && (log.mobile.includes(phone) || phone.includes(log.mobile))) {
        return true;
      }
      if (log.customerName && log.customerName.includes(name)) {
        return true;
      }
      return false;
    });
  }, [smsLogs, selectedCustomer]);

  const selectedAnalysis = selectedCustomer ? getLoyaltyCardAnalysis(selectedCustomer) : null;

  const handleAddManualStamp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !manualGameId) return;
    const targetGame = games.find((g) => g.id === manualGameId);
    if (!targetGame) return;

    const willCompleteLoyalty = (selectedAnalysis?.totalCount || 0) + manualQuantity >= 10;
    addLoyaltyActivity(selectedCustomer.id, targetGame.id, targetGame.name, manualQuantity);
    setShowAddStampForm(false);
    setManualGameId('');
    setManualQuantity(1);

    // اگر کارت وفاداری با این تمبر به ۱۰ فعالیت رسید، پنجره ارسال پیامک هدیه با متن قابل تغییر باز شود
    if (willCompleteLoyalty && selectedCustomer.phone) {
      setTimeout(() => {
        setSmsModalCustomer({ customer: selectedCustomer, type: 'loyalty' });
      }, 400);
    }
  };

  return (
    <div className="space-y-5">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-400" />
            باشگاه مشتریان و کارت‌های وفاداری
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            سیستم کارت وفاداری ۱۰ فعالیته شهربازی، دسته‌بندی مشتریان، پرونده مالی و ورود اطلاعات از اکسل
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => openModal('import_customers_excel')}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ورود از فایل اکسل</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('manage_customer_categories')}
            className="px-3.5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Tags className="w-4 h-4" />
            <span>دسته‌بندی مشتریان</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('add_customer')}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>ثبت مشتری جدید</span>
          </button>
        </div>
      </div>

      {/* Loyalty System Rule Banner */}
      <div className="bg-gradient-to-r from-amber-500/10 via-slate-900 to-emerald-500/10 border border-amber-500/30 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-md">
        <div className="flex items-start md:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-amber-300">
                قانون کارت وفاداری ۱۰ فعالیته مشتریان
              </span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-sans">
                هوشمند بر اساس سوابق
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
              هر ۱۰ فعالیت یک جایزه رایگان دارد. جایزه به بازی‌ای تعلق می‌گیرد که مشتری بیشترین بار بازی کرده است (مثال: ۲ ماشین کوبنده + ۸ ایرهاکی ➔ ۱ دست رایگان ایرهاکی 🎁).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-slate-300">
            <span className="text-slate-400 text-[10px] block">جوایز آماده اهدا:</span>
            <span className="font-bold font-mono text-emerald-400">{toPersianDigits(stats.readyCount)} جایزه</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-slate-300">
            <span className="text-slate-400 text-[10px] block">نزدیک به تکمیل:</span>
            <span className="font-bold font-mono text-amber-400">{toPersianDigits(stats.almostCount)} مشتری</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی نام، کد اشتراک، شماره تلفن، دسته‌بندی یا یادداشت..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Quick Filter Badges */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer shrink-0 ${
                filterType === 'all'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              همه ({toPersianDigits(customers.length)})
            </button>

            <button
              type="button"
              onClick={() => setFilterType('reward_ready')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                filterType === 'reward_ready'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-950 border border-slate-800 text-emerald-400 hover:bg-slate-800'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>جایزه آماده ({toPersianDigits(stats.readyCount)})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('almost_there')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                filterType === 'almost_there'
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'bg-slate-950 border border-slate-800 text-sky-400 hover:bg-slate-800'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>نزدیک به تکمیل ({toPersianDigits(stats.almostCount)})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('has_debt')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                filterType === 'has_debt'
                  ? 'bg-rose-500 text-slate-950 font-bold'
                  : 'bg-slate-950 border border-slate-800 text-rose-400 hover:bg-slate-800'
              }`}
            >
              <span>بدهکاران ({toPersianDigits(stats.debtCount)})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('has_credit')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                filterType === 'has_credit'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-950 border border-slate-800 text-emerald-400 hover:bg-slate-800'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>دارای شارژ مثبت ({toPersianDigits(stats.creditCount)})</span>
            </button>
          </div>
        </div>

        {/* Category Filter Chips Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-t border-slate-800/80 pt-2.5">
          <span className="text-[11px] text-slate-400 font-medium shrink-0 flex items-center gap-1 ml-1">
            <Tags className="w-3.5 h-3.5 text-purple-400" />
            <span>دسته‌بندی:</span>
          </span>

          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
              selectedCategoryFilter === 'all'
                ? 'bg-purple-600 text-white font-bold shadow-xs'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            همه دسته‌ها ({toPersianDigits(customers.length)})
          </button>

          {customerCategories.map((cat) => {
            const count = customers.filter((c) => c.categoryId === cat.id).length;
            const isSelected = selectedCategoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryFilter(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-purple-600 text-white font-bold shadow-xs'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span>{cat.name}</span>
                {cat.discountPercent && cat.discountPercent > 0 ? (
                  <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 py-0.2 rounded font-mono">
                    {toPersianDigits(cat.discountPercent)}٪
                  </span>
                ) : null}
                <span className="text-[10px] opacity-75 font-mono">({toPersianDigits(count)})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Customers Table with Loyalty Card & Category Column */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 select-none">
              <tr>
                <th
                  onClick={() => setCodeSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                  className="py-3 px-4 font-semibold cursor-pointer hover:text-amber-400 transition-colors select-none group"
                  title="کلیک کنید تا ترتیب کد اشتراک صعودی/نزولی شود"
                >
                  <div className="flex items-center gap-1.5">
                    <span>کد اشتراک</span>
                    {codeSortOrder === 'asc' ? (
                      <ArrowUp className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 text-amber-400" />
                    )}
                  </div>
                </th>
                <th className="py-3 px-4 font-semibold">نام و نام خانوادگی</th>
                <th className="py-3 px-4 font-semibold">دسته‌بندی</th>
                <th className="py-3 px-4 font-semibold">کارت وفاداری (۱۰ فعالیته)</th>
                <th className="py-3 px-4 font-semibold">شماره موبایل</th>
                <th className="py-3 px-4 font-semibold">تعداد مراجعات</th>
                <th className="py-3 px-4 font-semibold">مجموع خرید</th>
                <th className="py-3 px-4 font-semibold">وضعیت حساب (+ / -)</th>
                <th className="py-3 px-4 font-semibold text-center">عملیات و پرونده</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    مشتری‌ای مطابق با فیلترهای انتخابی یافت نشد.
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => {
                  const analysis = getLoyaltyCardAnalysis(customer);
                  const matchedCat = customerCategories.find((c) => c.id === customer.categoryId);
                  const badgeClass = getCategoryBadgeClasses(matchedCat?.color);

                  return (
                    <tr key={customer.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center justify-center font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg text-xs shadow-xs">
                          #{toPersianDigits(customer.customerCode)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-100">
                          {customer.firstName} {customer.lastName}
                        </div>
                        {customer.notes && (
                          <div className="text-[10px] text-slate-400 line-clamp-1">{customer.notes}</div>
                        )}
                      </td>

                      {/* Customer Category Badge */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}
                        >
                          <span>{customer.categoryTitle || matchedCat?.name || 'عادی (عمومی)'}</span>
                          {matchedCat?.discountPercent && matchedCat.discountPercent > 0 ? (
                            <span className="opacity-80 text-[9px] font-mono">
                              ({toPersianDigits(matchedCat.discountPercent)}٪)
                            </span>
                          ) : null}
                        </span>
                      </td>

                      {/* Loyalty Card Column */}
                      <td className="py-3 px-4">
                        {analysis.isRewardReady ? (
                          <div
                            onClick={() => {
                              setSelectedCustomerId(customer.id);
                              setActiveTab('loyalty');
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold cursor-pointer hover:bg-emerald-500/25 transition-all animate-pulse shadow-sm"
                            title="برای تحویل جایزه کلیک کنید"
                          >
                            <Gift className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="text-[11px]">
                              جایزه آماده: ۱ دست {analysis.currentRewardGameName}
                            </span>
                          </div>
                        ) : analysis.totalCount > 0 ? (
                          <div
                            onClick={() => {
                              setSelectedCustomerId(customer.id);
                              setActiveTab('loyalty');
                            }}
                            className="inline-flex flex-col gap-1 cursor-pointer hover:opacity-90"
                            title="مشاهده کارت وفاداری"
                          >
                            <div className="flex items-center gap-1.5">
                              <div className="flex gap-0.5">
                                {Array.from({ length: 10 }).map((_, i) => (
                                  <div
                                    key={i}
                                    className={`w-1.5 h-3 rounded-full transition-all ${
                                      i < analysis.totalCount
                                        ? i === 9
                                          ? 'bg-emerald-400 ring-1 ring-emerald-400'
                                          : 'bg-amber-400'
                                        : 'bg-slate-800'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="font-mono text-[11px] font-bold text-amber-300">
                                {toPersianDigits(analysis.totalCount)}/۱۰
                              </span>
                            </div>
                            {analysis.topGame && (
                              <span className="text-[10px] text-slate-400 truncate max-w-[140px] block">
                                پیشتاز: {analysis.topGame.gameName} ({toPersianDigits(analysis.topGame.count)})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span
                            onClick={() => {
                              setSelectedCustomerId(customer.id);
                              setActiveTab('loyalty');
                            }}
                            className="text-[10px] text-slate-500 hover:text-slate-300 cursor-pointer"
                          >
                            بدون فعالیت در دوره (۰/۱۰)
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-300">
                        {customer.phone ? toPersianDigits(customer.phone) : '-'}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-200">
                        {toPersianDigits(customer.totalVisits)} بار
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                        {formatToman(customer.totalSpent)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold">
                        {customer.balanceDebt > 0 ? (
                          <button
                            type="button"
                            onClick={() => setBalanceModalCustomer({ customer, initialAction: 'credit' })}
                            className="inline-flex items-center gap-1 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-0.5 rounded border border-rose-500/20 transition-colors cursor-pointer group"
                            title="کلیک برای تسویه بدهی یا شارژ (+)"
                          >
                            <span>{formatToman(customer.balanceDebt)}</span>
                            <span className="text-[10px] text-rose-300 font-sans font-normal">(بدهکار)</span>
                          </button>
                        ) : customer.balanceDebt < 0 ? (
                          <button
                            type="button"
                            onClick={() => setBalanceModalCustomer({ customer, initialAction: 'credit' })}
                            className="inline-flex items-center gap-1 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/20 transition-colors cursor-pointer group"
                            title="کلیک برای افزایش یا کسر از شارژ (+/-)"
                          >
                            <span>+{formatToman(Math.abs(customer.balanceDebt))}</span>
                            <span className="text-[10px] text-emerald-300 font-sans font-normal">(شارژ/بستانکار)</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setBalanceModalCustomer({ customer, initialAction: 'credit' })}
                            className="text-slate-500 hover:text-slate-300 text-[11px] hover:underline cursor-pointer inline-flex items-center gap-1"
                            title="کلیک برای شارژ یا ثبت بدهی"
                          >
                            <span>تسویه کامل (۰)</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Quick Balance Adjustment Button */}
                          <button
                            type="button"
                            title="تعدیل حساب: شارژ (+) یا ثبت بدهی (-)"
                            onClick={() =>
                              setBalanceModalCustomer({
                                customer,
                                initialAction: customer.balanceDebt > 0 ? 'credit' : 'credit',
                              })
                            }
                            className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-colors cursor-pointer inline-flex items-center gap-1 font-bold text-[11px]"
                          >
                            <span className="font-mono text-xs font-black">+/-</span>
                            <span className="hidden xl:inline">تعدیل حساب</span>
                          </button>

                          {customer.phone && (
                            <button
                              type="button"
                              title={
                                analysis.isRewardReady
                                  ? 'ارسال پیامک تبریک کارت وفاداری (SMS.ir)'
                                  : 'ارسال پیامک به مشتری (SMS.ir)'
                              }
                              onClick={() =>
                                setSmsModalCustomer({
                                  customer,
                                  type: analysis.isRewardReady ? 'loyalty' : 'custom',
                                })
                              }
                              className={`p-1.5 rounded-lg text-[11px] font-semibold transition-all inline-flex items-center gap-1 cursor-pointer ${
                                analysis.isRewardReady
                                  ? 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 border border-indigo-500/40 ring-1 ring-indigo-500/30'
                                  : 'bg-slate-800 hover:bg-slate-700 text-indigo-400 hover:text-indigo-300'
                              }`}
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              {analysis.isRewardReady && <span className="text-[10px] hidden xl:inline">پیامک جایزه</span>}
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setSelectedCustomerId(customer.id);
                              setActiveTab('loyalty');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-amber-300 font-semibold text-[11px] transition-colors inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5 text-amber-400" />
                            <span>مشاهده کارت</span>
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            title="حذف مشتری از باشگاه"
                            onClick={(e) => handleDeleteCustomer(customer, e)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border border-transparent hover:border-rose-500/30 transition-colors cursor-pointer inline-flex items-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Profile & Loyalty Side Drawer Modal */}
      {selectedCustomer && selectedAnalysis && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border-r border-slate-800 w-full max-w-xl h-full p-6 shadow-2xl overflow-y-auto flex flex-col justify-between">
            <div className="space-y-4">
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-100">
                      {selectedCustomer.firstName} {selectedCustomer.lastName}
                    </h3>
                    <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-bold">
                      کد اشتراک: #{toPersianDigits(selectedCustomer.customerCode)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-slate-400 font-mono">
                      شماره تماس: {selectedCustomer.phone ? toPersianDigits(selectedCustomer.phone) : 'بدون شماره ثبت‌شده'}
                    </p>
                    {selectedCustomer.phone && (
                      <button
                        type="button"
                        onClick={() =>
                          setSmsModalCustomer({
                            customer: selectedCustomer,
                            type: selectedAnalysis.isRewardReady ? 'loyalty' : 'custom',
                          })
                        }
                        className="px-2 py-0.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>ارسال پیامک</span>
                      </button>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setSelectedCustomerId(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Customer Category & Discount Info */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                    <Tags className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">عضویت و دسته‌بندی:</span>
                    <span className="font-bold text-slate-200">
                      {selectedCustomer.categoryTitle || 'عادی (عمومی)'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="text-[11px] text-slate-400 hidden sm:inline">تغییر دسته:</label>
                  <select
                    value={selectedCustomer.categoryId || ''}
                    onChange={(e) => {
                      const newCatId = e.target.value;
                      const cat = customerCategories.find((c) => c.id === newCatId);
                      updateCustomer({
                        ...selectedCustomer,
                        categoryId: newCatId,
                        categoryTitle: cat?.name || 'عادی',
                      });
                    }}
                    className="bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    {customerCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.discountPercent ? `(${toPersianDigits(c.discountPercent)}٪ تخفیف)` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Stats Highlights */}
              <div className="grid grid-cols-3 gap-2.5 text-xs text-center">
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">تعداد جلسات:</span>
                  <span className="text-sm font-bold text-slate-100 font-mono mt-0.5 block">
                    {toPersianDigits(selectedCustomer.totalVisits)}
                  </span>
                </div>
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">مجموع پرداخت:</span>
                  <span className="text-xs font-bold text-emerald-400 font-mono mt-0.5 block">
                    {formatToman(selectedCustomer.totalSpent)}
                  </span>
                </div>
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex flex-col justify-between">
                  <div>
                    <span className="text-slate-400 block text-[10px]">وضعیت حساب:</span>
                    <span className="text-xs font-bold font-mono mt-0.5 block">
                      {selectedCustomer.balanceDebt > 0 ? (
                        <span className="text-rose-400">{formatToman(selectedCustomer.balanceDebt)} بدهکار</span>
                      ) : selectedCustomer.balanceDebt < 0 ? (
                        <span className="text-emerald-400">+{formatToman(Math.abs(selectedCustomer.balanceDebt))} شارژ/بستانکار</span>
                      ) : (
                        <span className="text-slate-400">تسویه کامل (۰)</span>
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setBalanceModalCustomer({
                        customer: selectedCustomer,
                        initialAction: selectedCustomer.balanceDebt > 0 ? 'credit' : 'credit',
                      })
                    }
                    className="mt-1.5 py-1 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold text-[10px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3 h-3 text-emerald-400" />
                    <span>تعدیل حساب (+ / -)</span>
                  </button>
                </div>
              </div>

              {/* Tabs within Drawer */}
              <div className="grid grid-cols-5 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab('loyalty')}
                  className={`py-1.5 px-1 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                    activeTab === 'loyalty'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">وفاداری</span>
                  {selectedAnalysis.isRewardReady && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('invoices')}
                  className={`py-1.5 px-1 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                    activeTab === 'invoices'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">فاکتور ({toPersianDigits(customerInvoices.length)})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('sessions')}
                  className={`py-1.5 px-1 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                    activeTab === 'sessions'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">جلسات ({toPersianDigits(customerSessions.length)})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('ledger')}
                  className={`py-1.5 px-1 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                    activeTab === 'ledger'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">گردش ({toPersianDigits(customerTransactions.length)})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('sms')}
                  className={`py-1.5 px-1 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                    activeTab === 'sms'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">پیامک ({toPersianDigits(customerSmsLogs.length)})</span>
                </button>
              </div>

              {/* TAB 1: LOYALTY CARD SYSTEM (کارت وفاداری مشتری) */}
              {activeTab === 'loyalty' && (
                <div className="space-y-4">
                  {/* VIP Physical Loyalty Card Graphic */}
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/40 border border-amber-500/30 p-4 shadow-xl space-y-3.5">
                    {/* Metallic glow overlay */}
                    <div className="absolute -right-16 -top-16 w-36 h-36 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

                    <div className="flex items-center justify-between border-b border-amber-500/20 pb-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
                          <Trophy className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-black text-amber-300">Atom Game Club — کارت وفاداری</div>
                          <div className="text-[10px] text-slate-400">هر ۱۰ فعالیت = ۱ جایزه رایگان از بیشترین بازی انجام‌شده</div>
                        </div>
                      </div>

                      <div className="text-left">
                        <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-bold block">
                          دوره #{toPersianDigits(selectedAnalysis.currentCycleNumber)}
                        </span>
                      </div>
                    </div>

                    {/* The 10 Stamp Slots */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-300 mb-2 font-semibold">
                        <span>تمبرها و مهرهای دوره فعلی:</span>
                        <span className="font-mono text-amber-400">
                          {toPersianDigits(Math.min(10, selectedAnalysis.totalCount))}/۱۰ فعالیت ثبت‌شده
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-2">
                        {Array.from({ length: 10 }).map((_, index) => {
                          const isStampFilled = index < selectedAnalysis.totalCount;
                          const stampActivity = selectedAnalysis.cycleTen[index];
                          const isTenthRewardSlot = index === 9;

                          if (isTenthRewardSlot) {
                            // 10th slot: Special Reward Slot
                            return (
                              <div
                                key={index}
                                className={`col-span-1 rounded-xl p-2 border flex flex-col items-center justify-center text-center transition-all min-h-[64px] ${
                                  selectedAnalysis.isRewardReady
                                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 ring-2 ring-emerald-500/40 animate-pulse shadow-lg shadow-emerald-500/20'
                                    : 'bg-slate-950/80 border-dashed border-amber-500/40 text-amber-400/80'
                                }`}
                              >
                                <Gift className="w-5 h-5 mb-0.5 shrink-0" />
                                <span className="text-[10px] font-black leading-tight">
                                  {selectedAnalysis.isRewardReady ? 'جایزه فعال!' : 'جایزه ۱۰'}
                                </span>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={index}
                              className={`rounded-xl p-1.5 border flex flex-col items-center justify-center text-center transition-all min-h-[64px] ${
                                isStampFilled
                                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-300 shadow-sm'
                                  : 'bg-slate-950/60 border-dashed border-slate-800 text-slate-600'
                              }`}
                            >
                              {isStampFilled ? (
                                <>
                                  <div className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center mb-0.5">
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  </div>
                                  <span className="text-[9px] font-bold text-slate-200 truncate max-w-[50px] block" title={stampActivity?.gameName}>
                                    {stampActivity?.gameName || 'بازی'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="font-mono text-xs font-bold text-slate-500">
                                    {toPersianDigits(index + 1)}
                                  </span>
                                  <span className="text-[9px] text-slate-600">خالی</span>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-2.5">
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full transition-all duration-300"
                            style={{
                              width: `${Math.min(100, (selectedAnalysis.totalCount / 10) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* REWARD STATUS & CALCULATION SPOTLIGHT */}
                  {selectedAnalysis.isRewardReady ? (
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border-2 border-emerald-500/50 space-y-3 shadow-lg shadow-emerald-500/10">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                            <Gift className="w-6 h-6 stroke-[2.5]" />
                          </div>
                          <div>
                            <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wide">
                              🎉 جایزه وفاداری تعلق گرفت!
                            </span>
                            <h4 className="text-sm font-black text-emerald-300">
                              ۱ دست بازی رایگان: «{selectedAnalysis.currentRewardGameName}»
                            </h4>
                          </div>
                        </div>

                        <span className="text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                          {toPersianDigits(selectedAnalysis.currentRewardCount)} دست بازی‌شده
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
                        مشتری در این دوره ۱۰ فعالیته، بیشترین تعداد بازی را روی{' '}
                        <strong className="text-amber-300">«{selectedAnalysis.currentRewardGameName}»</strong>{' '}
                        ({toPersianDigits(selectedAnalysis.currentRewardCount)} دست) انجام داده است و طبق قانون کارت
                        وفاداری، ۱ جلسه رایگان از همین بازی به ایشان تعلق گرفت!
                      </p>

                      {/* SMS Loyalty Notification Action (با متن قابل تغییر) */}
                      <div className="pt-2 border-t border-emerald-500/20 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300 font-bold flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                            <span>اطلاع‌رسانی پیامکی جایزه (سامانه SMS.ir)</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {selectedCustomer.phone ? toPersianDigits(selectedCustomer.phone) : 'بدون شماره ثبت‌شده'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setSmsModalCustomer({
                              customer: selectedCustomer,
                              type: 'loyalty',
                            })
                          }
                          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-600 hover:from-indigo-500 hover:to-indigo-400 text-white font-black text-xs transition-all shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4 text-white" />
                          <span>ارسال پیامک تبریک تکمیل کارت وفاداری (با متن قابل تغییر) 📩</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          redeemLoyaltyReward(selectedCustomer.id, selectedAnalysis.unredeemedReward?.id)
                        }
                        className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Gift className="w-4 h-4" />
                        <span>ثبت تحویل جایزه به مشتری و شروع دوره بعدی</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-400" />
                          <span>تحلیل بازی‌های انجام‌شده در این دوره:</span>
                        </span>
                        <span className="text-[11px] text-amber-400 font-medium">
                          {toPersianDigits(10 - selectedAnalysis.totalCount)} فعالیت تا دریافت جایزه
                        </span>
                      </div>

                      {selectedAnalysis.sortedGames.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2 text-center">
                          هنوز فعالیتی در دوره فعلی ثبت نشده است. با انجام بازی‌ها تمبرهای کارت پر خواهد شد.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {selectedAnalysis.sortedGames.map((item, idx) => {
                            const isWinner = idx === 0;
                            const percent = Math.round((item.count / selectedAnalysis.totalCount) * 100);
                            return (
                              <div
                                key={item.gameId || idx}
                                className={`p-2 rounded-xl border text-xs flex items-center justify-between ${
                                  isWinner
                                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-200 font-bold'
                                    : 'bg-slate-900 border-slate-800/80 text-slate-300'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  {isWinner ? (
                                    <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                  ) : (
                                    <Gamepad2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                  )}
                                  <span>{item.gameName}</span>
                                  {isWinner && (
                                    <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-sans">
                                      پیشتاز جایزه 🏆
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 font-mono">
                                  <span>{toPersianDigits(item.count)} دست</span>
                                  <span className="text-[10px] text-slate-500">({toPersianDigits(percent)}%)</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Manual Stamp Action (ثبت دستی فعالیت/مهر روی کارت) */}
                  <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-bold text-xs text-slate-200 flex items-center gap-1.5">
                          <Plus className="w-3.5 h-3.5 text-amber-400" />
                          <span>ثبت دستی فعالیت روی کارت وفاداری</span>
                        </h5>
                        <p className="text-[10px] text-slate-400">
                          علاوه بر ثبت خودکار در فاکتورها، می‌توانید به صورت مستقیم کارت مشتری را تمبر بزنید
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowAddStampForm(!showAddStampForm)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-400 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {showAddStampForm ? 'بستن فرم' : '+ ثبت تمبر'}
                      </button>
                    </div>

                    {showAddStampForm && (
                      <form onSubmit={handleAddManualStamp} className="pt-2 border-t border-slate-800 space-y-2.5">
                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2">
                            <label className="text-[10px] text-slate-400 block mb-1">انتخاب بازی:</label>
                            <select
                              value={manualGameId}
                              onChange={(e) => setManualGameId(e.target.value)}
                              required
                              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                            >
                              <option value="">-- انتخاب بازی --</option>
                              {games.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">تعداد دست/دور:</label>
                            <input
                              type="number"
                              min="1"
                              max="10"
                              value={manualQuantity}
                              onChange={(e) => setManualQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-100 font-mono text-center focus:outline-none focus:border-amber-500"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={!manualGameId}
                          className="w-full py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                        >
                          ثبت تمبر و اعمال در کارت وفاداری
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Previous Rewards History (سوابق جوایز قبلی) */}
                  <div className="space-y-2">
                    <h5 className="font-bold text-xs text-slate-300 flex items-center justify-between">
                      <span>سوابق جوایز دریافت‌شده قبلی ({toPersianDigits(selectedAnalysis.earnedRewards.length)})</span>
                    </h5>

                    {selectedAnalysis.earnedRewards.length === 0 ? (
                      <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/60 text-center text-xs text-slate-500">
                        تاکنون جایزه‌ای در دوره‌های قبلی برای این مشتری ثبت نشده است.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {selectedAnalysis.earnedRewards.map((reward) => (
                          <div
                            key={reward.id}
                            className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                                <Award className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="font-bold text-slate-200">
                                  دوره #{toPersianDigits(reward.cycleNumber)}: ۱ دست رایگان «{reward.gameName}»
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                  تاریخ تعلق: {reward.earnedDate}
                                  {reward.redeemedDate && ` · تحویل: ${reward.redeemedDate}`}
                                  {reward.redeemedBy && ` (توسط ${reward.redeemedBy})`}
                                </div>
                              </div>
                            </div>

                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                reward.isRedeemed
                                  ? 'bg-slate-800 text-slate-400'
                                  : 'bg-emerald-500/20 text-emerald-400'
                              }`}
                            >
                              {reward.isRedeemed ? 'استفاده شده ✓' : 'آماده تحویل'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: INVOICES LIST */}
              {activeTab === 'invoices' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-200 text-xs flex items-center justify-between">
                    <span>سوابق فاکتورهای صادرشده ({toPersianDigits(customerInvoices.length)})</span>
                  </h4>

                  {customerInvoices.length === 0 ? (
                    <div className="text-center py-6 text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800/60">
                      فاکتوری برای این مشتری ثبت نشده است.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {customerInvoices.map((inv) => {
                        const splitShare = inv.creditSplits?.find((cs) => cs.customerId === selectedCustomer.id);
                        return (
                          <div
                            key={inv.id}
                            className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between"
                          >
                            <div>
                              <div className="font-bold text-slate-200">
                                فاکتور #{toPersianDigits(inv.invoiceNumber)}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                                {inv.date} · {inv.paymentMethodTitle}
                              </div>
                              {splitShare && (
                                <div className="text-[10px] text-rose-400 font-medium mt-1 flex items-center gap-1">
                                  <span className="bg-rose-500/10 px-1.5 py-0.2 rounded border border-rose-500/20 font-mono font-bold">
                                    سهم نسیه: {formatToman(splitShare.amount)}
                                  </span>
                                  {inv.creditSplits && inv.creditSplits.length > 1 && (
                                    <span className="text-[9px] text-slate-400">
                                      (تقسیم بین {toPersianDigits(inv.creditSplits.length)} نفر)
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="text-left">
                              <div className="font-mono font-bold text-emerald-400">
                                {formatToman(inv.paidAmount)}
                              </div>
                              <span
                                className={`text-[10px] font-bold ${
                                  inv.status === 'PAID' ? 'text-emerald-500' : 'text-rose-400'
                                }`}
                              >
                                {inv.status === 'PAID' ? 'تسویه شد' : 'دارای مانده'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: SESSIONS LIST */}
              {activeTab === 'sessions' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-200 text-xs flex items-center justify-between">
                    <span>جلسات بازی مشتری ({toPersianDigits(customerSessions.length)})</span>
                  </h4>

                  {customerSessions.length === 0 ? (
                    <div className="text-center py-6 text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800/60">
                      جلسه‌ای برای این مشتری ثبت نشده است.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {customerSessions.map((sess) => (
                        <div
                          key={sess.id}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-200">
                              جلسه #{toPersianDigits(sess.sessionIdNumber)}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                sess.status === 'ACTIVE'
                                  ? 'bg-amber-500/20 text-amber-400'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {sess.status === 'ACTIVE' ? 'در حال بازی' : 'پایان یافته'}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-400">
                            {sess.items.length} آیتم ثبت شده: {sess.items.map((i) => i.name).join('، ')}
                          </div>

                          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/60">
                            <span className="text-slate-500">اپراتور: {sess.operatorName}</span>
                            <span className="font-mono font-bold text-amber-400">
                              {formatToman(sess.finalAmount || sess.totalAmount)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: FINANCIAL LEDGER & BALANCE HISTORY (گردش حساب و دفتر کل) */}
              {activeTab === 'ledger' && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                        <Wallet className="w-4 h-4 text-amber-400" />
                        <span>گردش حساب و دفتر مالی مشتری ({toPersianDigits(customerTransactions.length)})</span>
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        سوابق شارژ کیف پول، واریزی‌ها، تسویه‌ها و ثبت بدهی‌های دستی
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setBalanceModalCustomer({ customer: selectedCustomer, initialAction: 'credit' })
                        }
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>+ شارژ / بستانکاری</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setBalanceModalCustomer({ customer: selectedCustomer, initialAction: 'debit' })
                        }
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                      >
                        <MinusCircle className="w-3.5 h-3.5" />
                        <span>- ثبت بدهی</span>
                      </button>
                    </div>
                  </div>

                  {customerTransactions.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800/60 space-y-3">
                      <Wallet className="w-8 h-8 text-slate-600 mx-auto opacity-40" />
                      <p>گردش حسابی تاکنون برای این مشتری در دفتر کل ثبت نشده است.</p>
                      <button
                        type="button"
                        onClick={() =>
                          setBalanceModalCustomer({ customer: selectedCustomer, initialAction: 'credit' })
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-400 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>اولین شارژ یا واریزی را ثبت کنید</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {customerTransactions.map((tx) => {
                        const isCreditTx =
                          tx.type === 'payment' ||
                          tx.type === 'debt_settlement' ||
                          tx.type === 'deposit';

                        return (
                          <div
                            key={tx.id}
                            className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2 hover:border-slate-700 transition-colors"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div
                                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                                    isCreditTx
                                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                      : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                  }`}
                                >
                                  {isCreditTx ? (
                                    <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                                  ) : (
                                    <ArrowUpRight className="w-4 h-4 text-rose-400" />
                                  )}
                                </div>
                                <div>
                                  <div className="font-bold text-slate-200 flex items-center gap-1.5">
                                    <span>{tx.typeTitle || 'تراکنش حساب'}</span>
                                    <span className="font-mono text-[10px] text-slate-500">
                                      #{toPersianDigits(tx.transactionNumber)}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                    {tx.date} · {tx.time}
                                    {tx.posDeviceName && ` · ${tx.posDeviceName}`}
                                  </div>
                                </div>
                              </div>

                              <div className="text-left font-mono">
                                <div
                                  className={`font-bold text-xs ${
                                    isCreditTx ? 'text-emerald-400' : 'text-rose-400'
                                  }`}
                                >
                                  {isCreditTx ? '+' : '-'}
                                  {formatToman(tx.amount)}
                                </div>
                                <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                                  {tx.paymentMethod === 'pos'
                                    ? 'کارتخوان'
                                    : tx.paymentMethod === 'cash'
                                    ? 'نقدی'
                                    : tx.paymentMethod === 'transfer'
                                    ? 'کارت‌به‌کارت'
                                    : tx.paymentMethod === 'credit'
                                    ? 'سند دفتری'
                                    : 'سایر'}
                                </span>
                              </div>
                            </div>

                            {tx.description && (
                              <p className="text-[11px] text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800/80 font-sans">
                                {tx.description}
                              </p>
                            )}

                            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
                              <span>ثبت‌کننده: {tx.recordedBy}</span>
                              {tx.invoiceId && (
                                <span className="font-mono text-amber-400/90">
                                  فاکتور: #{toPersianDigits(tx.invoiceId.replace('inv-', ''))}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: SMS MESSAGES HISTORY (تاریخچه پیامک‌های مشتری) */}
              {activeTab === 'sms' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4 text-indigo-400" />
                      <span>پیامک‌های ارسال‌شده به این مشتری ({toPersianDigits(customerSmsLogs.length)})</span>
                    </h4>

                    {selectedCustomer.phone && (
                      <button
                        type="button"
                        onClick={() =>
                          setSmsModalCustomer({
                            customer: selectedCustomer,
                            type: selectedAnalysis?.isRewardReady ? 'loyalty' : 'custom',
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                      >
                        <Send className="w-3 h-3" />
                        <span>+ ارسال پیامک جدید</span>
                      </button>
                    )}
                  </div>

                  {customerSmsLogs.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800/60 space-y-2">
                      <MessageSquare className="w-8 h-8 text-slate-600 mx-auto opacity-40" />
                      <p>تاکنون پیامکی برای این مشتری در سامانه SMS.ir ثبت نشده است.</p>
                      {selectedCustomer.phone && (
                        <button
                          type="button"
                          onClick={() =>
                            setSmsModalCustomer({
                              customer: selectedCustomer,
                              type: selectedAnalysis?.isRewardReady ? 'loyalty' : 'welcome',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-indigo-400 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 mt-1"
                        >
                          <Send className="w-3 h-3" />
                          <span>ارسال پیامک خوش‌آمدگویی یا هدیه</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                      {customerSmsLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 font-bold text-slate-200">
                              <span className="w-2 h-2 rounded-full bg-indigo-400" />
                              <span>{log.typeTitle || 'پیامک مشتری'}</span>
                            </div>

                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                log.status === 'success'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-rose-500/20 text-rose-400'
                              }`}
                            >
                              {log.status === 'success' ? 'ارسال موفق ✓' : 'ناموفق'}
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80 font-sans">
                            {log.message}
                          </p>

                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-800/60">
                            <span>{log.date} · {log.time}</span>
                            {log.messageId && (
                              <span>شناسه: {toPersianDigits(log.messageId)}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => setSelectedCustomerId(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
              >
                بستن پرونده
              </button>

              <button
                type="button"
                onClick={() => handleDeleteCustomer(selectedCustomer)}
                className="px-3.5 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف این مشتری</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Customer SMS Modal */}
      {smsModalCustomer && (
        <SendCustomerSmsModal
          customer={smsModalCustomer.customer}
          initialType={smsModalCustomer.type}
          onClose={() => setSmsModalCustomer(null)}
        />
      )}

      {/* Customer Balance Adjustment Modal (+ / -) */}
      {balanceModalCustomer && (
        <CustomerBalanceModal
          customer={balanceModalCustomer.customer}
          initialAction={balanceModalCustomer.initialAction || 'credit'}
          onClose={() => setBalanceModalCustomer(null)}
        />
      )}
    </div>
  );
};
