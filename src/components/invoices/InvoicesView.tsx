import React, { useState, useMemo } from 'react';
import {
  Receipt,
  Search,
  Printer,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Calendar,
  Clock,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  User,
  Gamepad2,
  Coffee,
  ShoppingBag,
  CreditCard,
  Tag,
  Sparkles,
  Filter,
  RotateCcw,
  Eye,
  Check,
  X,
  Building2,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatToman,
  toPersianDigits,
  exportToCSV,
  getPersianDate,
  shiftPersianDate,
  parseTimeToMinutes,
} from '../../utils/formatters';
import { Invoice, SessionItem } from '../../types';
import { getCategoryBadgeClasses } from '../customers/ManageCustomerCategoriesModal';

export const InvoicesView: React.FC = () => {
  const { invoices, customers, customerCategories, openModal, canAccess } = useApp();

  // Date filtering state - default to Today
  const todayStr = getPersianDate();
  const yesterdayStr = shiftPersianDate(todayStr, -1);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [dateFilterMode, setDateFilterMode] = useState<'single' | 'all'>('single');

  // Time-range filtering state (e.g. 08:00 to 10:00)
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');

  // Status & text search
  const [statusFilter, setStatusFilter] = useState<'all' | 'PAID' | 'DUE'>('all');
  const [search, setSearch] = useState('');

  // Expanded row ID for in-line customer activity breakdown
  const [expandedInvoiceId, setExpandedInvoiceId] = useState<string | null>(null);

  // Modal for full invoice activity details
  const [detailedInvoice, setDetailedInvoice] = useState<Invoice | null>(null);

  // Available unique dates in invoices for quick picker
  const availableDates = useMemo(() => {
    const datesSet = new Set<string>();
    datesSet.add(todayStr);
    datesSet.add(yesterdayStr);
    invoices.forEach((inv) => {
      if (inv.date) datesSet.add(inv.date);
    });
    return Array.from(datesSet).sort().reverse();
  }, [invoices, todayStr, yesterdayStr]);

  // Filter invoices based on Date, Time Range, Status, and Search
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      // 1. Date filter
      if (dateFilterMode === 'single') {
        if (inv.date !== selectedDate) return false;
      }

      // 2. Status filter
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;

      // 3. Time-range filter
      if (startTime || endTime) {
        const invMinutes = parseTimeToMinutes(inv.time);
        if (startTime) {
          const startMin = parseTimeToMinutes(startTime);
          if (invMinutes < startMin) return false;
        }
        if (endTime) {
          const endMin = parseTimeToMinutes(endTime);
          if (invMinutes > endMin) return false;
        }
      }

      // 4. Text search (Customer name, code, phone, invoice number, items)
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const customerNameMatch = inv.customerName.toLowerCase().includes(q);
        const invoiceNumMatch = String(inv.invoiceNumber).includes(q);
        const phoneMatch = inv.customerPhone ? inv.customerPhone.includes(q) : false;
        const cashierMatch = inv.cashierName ? inv.cashierName.toLowerCase().includes(q) : false;
        const notesMatch = inv.notes ? inv.notes.toLowerCase().includes(q) : false;

        // Search inside items breakdown (e.g. searching "ایرهاکی" or "پاپ‌کورن")
        const itemMatch = inv.itemsSnapshot?.some((item) =>
          item.name.toLowerCase().includes(q)
        );

        if (!customerNameMatch && !invoiceNumMatch && !phoneMatch && !cashierMatch && !notesMatch && !itemMatch) {
          return false;
        }
      }

      return true;
    });
  }, [invoices, dateFilterMode, selectedDate, statusFilter, startTime, endTime, search]);

  // Statistics for the filtered view
  const stats = useMemo(() => {
    const totalCount = filteredInvoices.length;
    const totalRevenue = filteredInvoices.reduce((sum, i) => sum + i.totalAmount, 0);
    const totalPaid = filteredInvoices.reduce((sum, i) => sum + i.paidAmount, 0);
    const totalDebt = filteredInvoices.reduce((sum, i) => sum + i.balanceDue, 0);
    const gamesRevenue = filteredInvoices.reduce((sum, i) => sum + (i.subtotalGames || 0), 0);
    const foodRevenue = filteredInvoices.reduce((sum, i) => sum + (i.subtotalFood || 0) + (i.subtotalOther || 0), 0);

    return { totalCount, totalRevenue, totalPaid, totalDebt, gamesRevenue, foodRevenue };
  }, [filteredInvoices]);

  // Quick Time Interval Buttons handler
  const handleSetTimePreset = (start: string, end: string) => {
    setStartTime(start);
    setEndTime(end);
  };

  const handleClearTimeFilter = () => {
    setStartTime('');
    setEndTime('');
  };

  const handleExportCSV = () => {
    const headers = [
      'شماره فاکتور',
      'مشتری',
      'کد اشتراک',
      'شماره همراه',
      'تاریخ',
      'ساعت',
      'مبلغ بازی‌ها',
      'مبلغ بوفه و کالا',
      'تخفیف',
      'مالیات',
      'مبلغ کل',
      'پرداختی',
      'مانده بدهی',
      'وضعیت',
      'روش پرداخت',
      'صندوقدار',
      'ریز اقلام و فعالیت‌ها',
    ];
    const rows = filteredInvoices.map((inv) => [
      inv.invoiceNumber,
      inv.customerName,
      inv.customerCode || '',
      inv.customerPhone || '',
      inv.date,
      inv.time,
      inv.subtotalGames,
      (inv.subtotalFood || 0) + (inv.subtotalOther || 0),
      inv.discount,
      inv.taxAmount,
      inv.totalAmount,
      inv.paidAmount,
      inv.balanceDue,
      inv.status === 'PAID' ? 'پرداخت شده' : 'دارای مانده',
      inv.paymentMethodTitle,
      inv.cashierName,
      inv.itemsSnapshot?.map((item) => `${item.name} (${item.quantity} عدد)`).join(' | ') || '',
    ]);
    const fileSuffix = dateFilterMode === 'single' ? selectedDate.replace(/\//g, '-') : 'all-dates';
    exportToCSV(`invoices-${fileSuffix}`, headers, rows);
  };

  return (
    <div className="space-y-5">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-amber-400" />
            صورتحساب‌ها و ریز فاکتورهای فروش
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            مشاهده روزانه فاکتورها، ریز جزئیات فعالیت‌ها و خریدهای مشتریان، فیلتر بازه ساعتی و چاپ فیش
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700 shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>خروجی اکسل فاکتورهای انتخابی</span>
          </button>
        </div>
      </div>

      {/* Date Navigator Bar («فاکتور مال همون روز باشه یعنی فاکتور 1405/08/02») */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 shadow-md space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 ml-1">
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>انتخاب تاریخ فاکتورها:</span>
            </span>

            {/* Quick Date Switchers */}
            <button
              type="button"
              onClick={() => {
                setSelectedDate(todayStr);
                setDateFilterMode('single');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                dateFilterMode === 'single' && selectedDate === todayStr
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span>امروز ({toPersianDigits(todayStr)})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedDate(yesterdayStr);
                setDateFilterMode('single');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                dateFilterMode === 'single' && selectedDate === yesterdayStr
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span>دیروز</span>
            </button>

            {/* Previous / Next Day Arrows */}
            {dateFilterMode === 'single' && (
              <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                <button
                  type="button"
                  title="روز قبل"
                  onClick={() => setSelectedDate((prev) => shiftPersianDate(prev, -1))}
                  className="p-1 hover:bg-slate-800 text-slate-300 rounded transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                <span className="font-mono text-xs px-2 text-amber-300 font-bold">
                  {toPersianDigits(selectedDate)}
                </span>

                <button
                  type="button"
                  title="روز بعد"
                  onClick={() => setSelectedDate((prev) => shiftPersianDate(prev, 1))}
                  className="p-1 hover:bg-slate-800 text-slate-300 rounded transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Dropdown of available dates in database */}
            <select
              value={dateFilterMode === 'all' ? 'all' : selectedDate}
              onChange={(e) => {
                if (e.target.value === 'all') {
                  setDateFilterMode('all');
                } else {
                  setSelectedDate(e.target.value);
                  setDateFilterMode('single');
                }
              }}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <optgroup label="تاریخ‌های دارای فاکتور">
                {availableDates.map((d) => (
                  <option key={d} value={d}>
                    {d === todayStr ? `امروز (${toPersianDigits(d)})` : toPersianDigits(d)}
                  </option>
                ))}
              </optgroup>
              <option value="all">تمام تاریخ‌ها (بدون فیلتر روز)</option>
            </select>

            <button
              type="button"
              onClick={() => setDateFilterMode('all')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                dateFilterMode === 'all'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>همه روزها</span>
            </button>
          </div>

          {/* Current Date Badge */}
          <div className="flex items-center gap-2 self-start lg:self-auto text-xs">
            <span className="text-slate-400">محدوده نمایش:</span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold font-mono">
              {dateFilterMode === 'single' ? `روز ${toPersianDigits(selectedDate)}` : 'آرشیو تمام روزها'}
            </span>
          </div>
        </div>

        {/* Daily Stats Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800/80 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">تعداد فاکتورها:</span>
            <span className="text-base font-bold text-slate-100 font-mono mt-0.5 block">
              {toPersianDigits(stats.totalCount)} فاکتور
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">مجموع کل فروش و پذیرش:</span>
            <span className="text-base font-bold text-amber-400 font-mono mt-0.5 block">
              {formatToman(stats.totalRevenue)}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">وصولی نقدی و کارتخوان:</span>
            <span className="text-base font-bold text-emerald-400 font-mono mt-0.5 block">
              {formatToman(stats.totalPaid)}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-[10px] text-slate-400 block">مانده بدهی و نسیه دفتری:</span>
            <span className="text-base font-bold text-rose-400 font-mono mt-0.5 block">
              {stats.totalDebt > 0 ? formatToman(stats.totalDebt) : '۰ تومان'}
            </span>
          </div>
        </div>
      </div>

      {/* Time-Range Filter & Search Bar («قابلیت سرچ داخل اون روزداشته باشه مثلا از بازه 8 صبح تا 10 صبح») */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3 shadow-md text-xs">
        {/* Row 1: Search Input & Status Buttons */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی نام مشتری (علی رضایی)، کد، بازی یا کالا..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1.5 self-start md:self-auto overflow-x-auto">
            {[
              { id: 'all', label: 'همه فاکتورها' },
              { id: 'PAID', label: 'تسویه‌شده (کامل)' },
              { id: 'DUE', label: 'دارای مانده بدهی' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors cursor-pointer shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Time Interval Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-800/80">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1 ml-1">
              <Clock className="w-3.5 h-3.5 text-sky-400" />
              <span>فیلتر بازه زمانی (ساعت):</span>
            </span>

            {/* Time Presets */}
            <button
              type="button"
              onClick={() => handleSetTimePreset('08:00', '10:00')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1 ${
                startTime === '08:00' && endTime === '10:00'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span>صبحگاهی (۰۸:۰۰ تا ۱۰:۰۰)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSetTimePreset('10:00', '14:00')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                startTime === '10:00' && endTime === '14:00'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span>ظهر (۱۰:۰۰ تا ۱۴:۰۰)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSetTimePreset('14:00', '18:00')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                startTime === '14:00' && endTime === '18:00'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span>عصر (۱۴:۰۰ تا ۱۸:۰۰)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSetTimePreset('18:00', '23:59')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                startTime === '18:00' && endTime === '23:59'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span>شب (۱۸:۰۰ تا ۲۴:۰۰)</span>
            </button>

            {/* Custom Time Pickers */}
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2 py-0.5">
              <span className="text-[10px] text-slate-400">از ساعت:</span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="bg-transparent text-slate-100 font-mono text-xs focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 mr-1">تا:</span>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="bg-transparent text-slate-100 font-mono text-xs focus:outline-none"
              />
            </div>

            {(startTime || endTime) && (
              <button
                type="button"
                onClick={handleClearTimeFilter}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-400 hover:text-rose-300 text-[11px] font-medium transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>تمام ساعات</span>
              </button>
            )}
          </div>

          {/* Active Time Banner */}
          {(startTime || endTime) && (
            <div className="text-[11px] text-sky-300 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1.5 font-sans">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
              <span>
                در بازه ساعتی {toPersianDigits(startTime || '۰۰:۰۰')} تا {toPersianDigits(endTime || '۲۴:۰۰')}:{' '}
                <strong className="text-white font-bold">{toPersianDigits(filteredInvoices.length)} فاکتور</strong> یافت شد.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Invoices Table with Detailed Breakdown */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/90 text-slate-400 border-b border-slate-800 select-none text-[11px]">
              <tr>
                <th className="py-3 px-4 font-semibold w-24">شماره فاکتور</th>
                <th className="py-3 px-4 font-semibold">مشتری</th>
                <th className="py-3 px-4 font-semibold">ساعت و تاریخ</th>
                <th className="py-3 px-4 font-semibold">خلاصه فعالیت‌ها و اقلام</th>
                <th className="py-3 px-4 font-semibold">مبلغ کل</th>
                <th className="py-3 px-4 font-semibold">پرداختی</th>
                <th className="py-3 px-4 font-semibold">مانده بدهی</th>
                <th className="py-3 px-4 font-semibold">وضعیت</th>
                <th className="py-3 px-4 font-semibold text-center">ریز جزئیات و فیش</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500 space-y-2">
                    <Receipt className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-xs font-medium text-slate-400">
                      هیچ فاکتوری در این تاریخ یا بازه ساعتی یافت نشد.
                    </p>
                    <p className="text-[11px] text-slate-500">
                      می‌توانید تاریخ دیگری را انتخاب کنید یا بازه زمانی را به «تمام ساعات» تغییر دهید.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const isExpanded = expandedInvoiceId === inv.id;
                  const games = inv.itemsSnapshot?.filter((i) => i.type === 'game') || [];
                  const foodsAndStore = inv.itemsSnapshot?.filter((i) => i.type !== 'game') || [];
                  const customerObj = customers.find((c) => c.id === inv.customerId);
                  const categoryObj = customerCategories.find((cc) => cc.id === customerObj?.categoryId);
                  const badgeClass = getCategoryBadgeClasses(categoryObj?.color);

                  return (
                    <React.Fragment key={inv.id}>
                      <tr
                        className={`hover:bg-slate-800/40 transition-colors cursor-pointer ${
                          isExpanded ? 'bg-amber-500/[0.04] border-b-0' : ''
                        }`}
                        onClick={() => setExpandedInvoiceId(isExpanded ? null : inv.id)}
                      >
                        {/* Invoice Number */}
                        <td className="py-3 px-4 font-mono font-bold text-amber-400">
                          <div className="flex items-center gap-1.5">
                            <span>#{toPersianDigits(inv.invoiceNumber)}</span>
                            {inv.isAdjusted && (
                              <span className="text-[9px] text-sky-400 bg-sky-500/10 border border-sky-500/20 px-1 py-0.2 rounded font-sans">
                                اصلاح
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Customer Info */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-100">{inv.customerName}</span>
                            {inv.customerCode && (
                              <span className="text-[9px] bg-slate-800 text-amber-300 font-mono px-1 py-0.2 rounded border border-slate-700">
                                #{toPersianDigits(inv.customerCode)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400">
                            {customerObj?.categoryTitle && (
                              <span className={`px-1.5 py-0.2 rounded font-semibold border ${badgeClass}`}>
                                {customerObj.categoryTitle}
                              </span>
                            )}
                            <span className="text-slate-400 font-sans">{inv.paymentMethodTitle}</span>
                          </div>
                        </td>

                        {/* Date & Time */}
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-slate-200 block">
                            {toPersianDigits(inv.time)}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {toPersianDigits(inv.date)}
                          </span>
                        </td>

                        {/* Quick summary of items */}
                        <td className="py-3 px-4 max-w-xs">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {games.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/20 px-1.5 py-0.5 rounded">
                                <Gamepad2 className="w-3 h-3" />
                                <span>{toPersianDigits(games.length)} بازی</span>
                              </span>
                            )}
                            {foodsAndStore.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                                <Coffee className="w-3 h-3" />
                                <span>{toPersianDigits(foodsAndStore.length)} کالا/بوفه</span>
                              </span>
                            )}
                            <span className="text-[11px] text-slate-300 truncate max-w-[170px] block">
                              {inv.itemsSnapshot?.[0]?.name}
                              {(inv.itemsSnapshot?.length || 0) > 1 && ` و ...`}
                            </span>
                          </div>
                        </td>

                        {/* Total Amount */}
                        <td className="py-3 px-4 font-mono font-bold text-slate-200">
                          {formatToman(inv.totalAmount)}
                        </td>

                        {/* Paid Amount */}
                        <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                          {formatToman(inv.paidAmount)}
                        </td>

                        {/* Balance Due */}
                        <td className="py-3 px-4 font-mono">
                          {inv.balanceDue > 0 ? (
                            <span className="font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded text-[11px]">
                              {formatToman(inv.balanceDue)}
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[11px]">تسویه کامل</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                              inv.status === 'PAID'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {inv.status === 'PAID' ? (
                              <>
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                <span>پرداخت شد</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-2.5 h-2.5" />
                                <span>دارای بدهی</span>
                              </>
                            )}
                          </span>
                        </td>

                        {/* Action buttons */}
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            {inv.balanceDue > 0 && canAccess(['admin', 'manager']) && (
                              <button
                                type="button"
                                onClick={() =>
                                  openModal('adjust_invoice', {
                                    invoiceId: inv.id,
                                    defaultMode: 'settle_debt',
                                  })
                                }
                                className="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                                title="کسر بدهی و تسویه مانده فاکتور (افزودن به فروش امروز)"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>کسر بدهی</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setExpandedInvoiceId(isExpanded ? null : inv.id)}
                              className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                isExpanded
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-amber-400'
                              }`}
                              title="مشاهده ریز فعالیت‌های مشتری"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>ریز جزئیات</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => openModal('print_invoice', { invoiceId: inv.id })}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                              title="چاپ فیش فاکتور"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {canAccess(['admin', 'manager']) && (
                              <button
                                type="button"
                                onClick={() => openModal('adjust_invoice', { invoiceId: inv.id })}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-950/40 text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
                                title="اصلاح یا تعدیل فاکتور"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* IN-LINE EXPANDED ROW: Complete Customer Activity Breakdown («علی رضایی اون روز چکار کرد») */}
                      {isExpanded && (
                        <tr className="bg-slate-950/90 border-y border-amber-500/30">
                          <td colSpan={9} className="p-4 sm:p-5">
                            <div className="space-y-4">
                              {/* Header Card */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center font-bold">
                                    <Layers className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <h4 className="text-xs font-bold text-slate-100 flex items-center gap-2">
                                      <span>ریز فعالیت‌ها و مصارف مشتری:</span>
                                      <span className="text-amber-400">{inv.customerName}</span>
                                      {inv.customerCode && (
                                        <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-1.5 py-0.2 rounded">
                                          اشتراک #{toPersianDigits(inv.customerCode)}
                                        </span>
                                      )}
                                    </h4>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                      ثبت شده در تاریخ {toPersianDigits(inv.date)} ساعت{' '}
                                      {toPersianDigits(inv.time)} توسط اپراتور {inv.cashierName}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                                  {inv.balanceDue > 0 && canAccess(['admin', 'manager']) && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openModal('adjust_invoice', {
                                          invoiceId: inv.id,
                                          defaultMode: 'settle_debt',
                                        })
                                      }
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                                    >
                                      <CreditCard className="w-3.5 h-3.5" />
                                      <span>کسر و تسویه بدهی ({formatToman(inv.balanceDue)})</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openModal('print_invoice', { invoiceId: inv.id })}
                                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-[11px] transition-colors flex items-center gap-1.5 cursor-pointer border border-amber-500/20"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>چاپ رسید رسمی</span>
                                  </button>
                                </div>
                              </div>

                              {/* Breakdown Grid: Games Played & Canteen/Store Purchased */}
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                                {/* Section A: Games & Rides (بازی‌ها و سانس‌ها) */}
                                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                                    <span className="font-bold text-slate-200 flex items-center gap-1.5 text-xs">
                                      <Gamepad2 className="w-4 h-4 text-amber-400" />
                                      <span>بازی‌ها و سانس‌های استفاده‌شده:</span>
                                    </span>
                                    <span className="text-[10px] text-amber-400 font-mono font-bold">
                                      جمع بازی‌ها: {formatToman(inv.subtotalGames)}
                                    </span>
                                  </div>

                                  {games.length === 0 ? (
                                    <p className="text-slate-500 text-[11px] py-2">
                                      هیچ بازی‌ای در این فاکتور ثبت نشده است (صرفاً خرید کالا/بوفه).
                                    </p>
                                  ) : (
                                    <div className="space-y-2">
                                      {games.map((g, idx) => (
                                        <div
                                          key={idx}
                                          className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between text-xs"
                                        >
                                          <div>
                                            <span className="font-bold text-slate-200 block">
                                              {g.name}
                                            </span>
                                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                                              <span>
                                                تعداد/مدت: {toPersianDigits(g.quantity)} {g.unit || 'دست'}
                                              </span>
                                              {g.appliedTariffName && (
                                                <>
                                                  <span>•</span>
                                                  <span className="text-amber-300">
                                                    {g.appliedTariffName}
                                                  </span>
                                                </>
                                              )}
                                              <span>•</span>
                                              <span>
                                                نرخ واحد: {formatToman(g.unitPriceSnapshot)}
                                              </span>
                                            </div>
                                          </div>
                                          <span className="font-bold font-mono text-slate-100">
                                            {formatToman(g.totalPrice)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Section B: Canteen & Store Products (بوفه و فروشگاه) */}
                                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                                    <span className="font-bold text-slate-200 flex items-center gap-1.5 text-xs">
                                      <Coffee className="w-4 h-4 text-emerald-400" />
                                      <span>اقلام بوفه و فروشگاه خریده‌شده:</span>
                                    </span>
                                    <span className="text-[10px] text-emerald-400 font-mono font-bold">
                                      جمع بوفه و کالا: {formatToman((inv.subtotalFood || 0) + (inv.subtotalOther || 0))}
                                    </span>
                                  </div>

                                  {foodsAndStore.length === 0 ? (
                                    <p className="text-slate-500 text-[11px] py-2">
                                      هیچ محصولی از بوفه یا فروشگاه در این فاکتور خریداری نشده است.
                                    </p>
                                  ) : (
                                    <div className="space-y-2">
                                      {foodsAndStore.map((f, idx) => (
                                        <div
                                          key={idx}
                                          className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between text-xs"
                                        >
                                          <div>
                                            <span className="font-bold text-slate-200 block">
                                              {f.name}
                                            </span>
                                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                                              <span>
                                                تعداد: {toPersianDigits(f.quantity)} {f.unit || 'عدد'}
                                              </span>
                                              <span>•</span>
                                              <span>
                                                نرخ واحد: {formatToman(f.unitPriceSnapshot)}
                                              </span>
                                            </div>
                                          </div>
                                          <span className="font-bold font-mono text-slate-100">
                                            {formatToman(f.totalPrice)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Section C: Financial Calculation and Settlement Breakdown */}
                              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 text-[11px]">
                                    <span className="text-slate-400">روش و وضعیت پرداخت:</span>
                                    <span className="font-bold text-slate-200">
                                      {inv.paymentMethodTitle}
                                    </span>
                                    {inv.posDeviceName && (
                                      <span className="text-[10px] text-sky-400 bg-sky-500/10 px-1.5 py-0.2 rounded font-mono">
                                        ({inv.posDeviceName})
                                      </span>
                                    )}
                                  </div>

                                  {inv.notes && (
                                    <p className="text-[11px] text-slate-400">
                                      توضیحات فاکتور: {inv.notes}
                                    </p>
                                  )}

                                  {inv.creditSplits && inv.creditSplits.length > 0 && (
                                    <div className="text-[11px] text-rose-300 bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                                      <span className="font-bold block mb-1">
                                        تقسیم نسیه بین مشتریان:
                                      </span>
                                      <div className="flex gap-2 flex-wrap">
                                        {inv.creditSplits.map((cs, i) => (
                                          <span key={i} className="bg-slate-900 px-2 py-0.5 rounded">
                                            {cs.customerName}: {formatToman(cs.amount)}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-3 text-right">
                                  {inv.discount > 0 && (
                                    <div className="text-center px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                                      <span className="text-[10px] text-amber-400 block">تخفیف:</span>
                                      <span className="font-bold text-amber-300 font-mono">
                                        {formatToman(inv.discount)}
                                      </span>
                                    </div>
                                  )}

                                  <div className="text-center px-3 py-1 bg-slate-950 border border-slate-800 rounded-lg">
                                    <span className="text-[10px] text-slate-400 block">مبلغ نهایی:</span>
                                    <span className="font-bold text-slate-100 font-mono">
                                      {formatToman(inv.totalAmount)}
                                    </span>
                                  </div>

                                  <div className="text-center px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                    <span className="text-[10px] text-emerald-400 block">پرداخت شده:</span>
                                    <span className="font-bold text-emerald-400 font-mono">
                                      {formatToman(inv.paidAmount)}
                                    </span>
                                  </div>

                                  {inv.balanceDue > 0 && (
                                    <div className="text-center px-3 py-1 bg-rose-500/10 border border-rose-500/20 rounded-lg">
                                      <span className="text-[10px] text-rose-400 block">مانده بدهی:</span>
                                      <span className="font-bold text-rose-400 font-mono">
                                        {formatToman(inv.balanceDue)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
