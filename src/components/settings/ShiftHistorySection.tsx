import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  RotateCcw,
  Printer,
  Download,
  Search,
  Receipt,
  CreditCard,
  Banknote,
  ArrowRightLeft,
  DollarSign,
  ChevronDown,
  ChevronUp,
  FileText,
  User,
  ShoppingBag,
  Gamepad2,
  Coffee,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatToman, toPersianDigits, getPersianDate } from '../../utils/formatters';
import { ShiftReport, Invoice } from '../../types';

export const ShiftHistorySection: React.FC = () => {
  const {
    shiftReports,
    reopenShift,
    activeReopenedShift,
    showConfirmDialog,
    showToast,
    exportDatabaseJSON,
    openModal,
    invoices,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedShiftId, setExpandedShiftId] = useState<string | null>('shift-14050812'); // default expanded for 12/08/1405

  // Filter shifts
  const filteredReports = shiftReports.filter((r) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      r.endDate.includes(q) ||
      r.startDate.includes(q) ||
      String(r.shiftNumber).includes(q) ||
      r.operatorName.toLowerCase().includes(q) ||
      (r.notes && r.notes.toLowerCase().includes(q))
    );
  });

  const handleReopen = (report: ShiftReport) => {
    showConfirmDialog({
      title: 'بازگشت و بازگشایی شیفت کاری قبلی',
      message: `آیا اطمینان دارید که می‌خواهید به شیفت کاری تاریخ «${report.endDate}» (شماره #${report.shiftNumber}) بازگردید؟ با این کار قفل پایان شیفت برداشته شده و امکان اعمال تغییرات یا ثبت مجدد فاکتورها فعال می‌شود.`,
      confirmText: 'بله، بازگشت به این شیفت',
      isDestructive: false,
      onConfirm: () => {
        reopenShift(report.id);
      },
    });
  };

  const handlePrintReport = (report: ShiftReport) => {
    window.print();
  };

  // Get itemized invoices for a report (from embedded snapshot or fallback to date matching in invoices)
  const getShiftInvoices = (report: ShiftReport): Invoice[] => {
    if (report.invoicesSnapshot && report.invoicesSnapshot.length > 0) {
      return report.invoicesSnapshot;
    }
    const matched = invoices.filter(
      (inv) => inv.date === report.endDate || inv.date === report.startDate
    );
    return matched;
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-100 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-400" />
              آرشیو و سوابق پایان شیفت کاری روزهای گذشته (صندوق و ریز فاکتورها)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              مشاهده درآمد روزانه، <strong>ریز فاکتورهای هر شیفت</strong>، تفکیک کارتخوان‌ها، چاپ رسید و <strong>بازگشت به شیفت‌های قبلی (مثلاً ۱۲/۰۸/۱۴۰۵)</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-700 font-mono">
              مجموع: <strong>{toPersianDigits(shiftReports.length)}</strong> شیفت بایگانی‌شده
            </span>
          </div>
        </div>

        {/* Search & Fast Date Chips */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی تاریخ (مثلاً 12/08/1405)، متصدی یا شماره شیفت..."
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-2 text-slate-400 hover:text-slate-200 text-xs"
              >
                ×
              </button>
            )}
          </div>

          {/* Quick Date Chips */}
          <div className="flex items-center gap-1.5 flex-wrap self-start sm:self-center">
            <span className="text-[11px] text-slate-400">تاریخ‌های شاخص:</span>
            {['12/08/1405', '11/08/1405', '10/08/1405'].map((dt) => (
              <button
                key={dt}
                type="button"
                onClick={() => setSearchQuery(dt)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                  searchQuery === dt
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-500/50'
                }`}
              >
                {dt}
              </button>
            ))}
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs cursor-pointer"
              >
                نمایش همه
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Active Reopened Shift Notice */}
      {activeReopenedShift && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-amber-300 shadow-lg shadow-amber-500/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <span className="font-extrabold text-amber-200 block text-sm">
                شیفت کاری تاریخ <span className="font-mono underline font-bold">{activeReopenedShift.endDate}</span> بازگشایی شده است!
              </span>
              <p className="text-[11px] text-slate-300 mt-0.5">
                شما به این شیفت بازگشته‌اید. قفل آن برداشته شده و کلیه بخش‌ها جهت اصلاح یا تسویه مجدد آماده است.
              </p>
            </div>
          </div>
          <button
            onClick={() => openModal('end_shift', { initialTab: 'today' })}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs hover:bg-amber-400 transition-colors cursor-pointer shadow-md"
          >
            بستن و ثبت نهایی این شیفت
          </button>
        </div>
      )}

      {/* Shifts List */}
      {filteredReports.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
          <Clock className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-slate-300 mb-1">شیفت کاری یافت نشد</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            موردی مطابق با جستجوی شما پیدا نشد. برای بازگشت به تمام سوابق، عبارت جستجو را پاک کنید.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const isExpanded = expandedShiftId === report.id;
            const shiftInvoicesList = getShiftInvoices(report);

            return (
              <div
                key={report.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl transition-all hover:border-slate-700"
              >
                {/* Shift Card Header */}
                <div className="p-5 border-b border-slate-800/80 bg-slate-900/90 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 flex flex-col items-center justify-center font-mono shrink-0 shadow-inner">
                      <Calendar className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        {/* Prominent Date Display (e.g. 12/08/1405) */}
                        <span className="font-mono font-black text-amber-400 text-base tracking-wide bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                          {report.endDate}
                        </span>
                        <span className="text-xs font-bold text-slate-300 font-mono bg-slate-800 px-2 py-0.5 rounded">
                          شیفت #{toPersianDigits(report.shiftNumber)}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                          بسته و تحویل شده
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        متصدی: <strong className="text-slate-200">{report.operatorName}</strong> ({report.operatorRole}) | ساعت: {report.startTime} تا {report.endTime}
                      </p>
                    </div>
                  </div>

                  {/* Top Shift Buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Return/Reopen Shift Button */}
                    <button
                      type="button"
                      onClick={() => handleReopen(report)}
                      className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 hover:text-amber-200 border border-amber-500/30 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="بازگشت و بازگشایی شیفت این روز جهت ویرایش و ثبت مجدد فاکتورها"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>بازگشت به این شیفت</span>
                    </button>

                    {/* Toggle Itemized Invoices */}
                    <button
                      type="button"
                      onClick={() => setExpandedShiftId(isExpanded ? null : report.id)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isExpanded
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/20'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      }`}
                    >
                      <Receipt className="w-4 h-4 text-amber-400" />
                      <span>ریز فاکتورهای شیفت</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-slate-950/40 text-[10px] font-mono">
                        {toPersianDigits(shiftInvoicesList.length)}
                      </span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {/* Print shift receipt */}
                    <button
                      type="button"
                      onClick={() => handlePrintReport(report)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 border border-slate-700 transition-colors cursor-pointer"
                      title="چاپ رسید پایان شیفت"
                    >
                      <Printer className="w-4 h-4 text-amber-400" />
                    </button>

                    {/* Download JSON backup */}
                    <button
                      type="button"
                      onClick={() =>
                        exportDatabaseJSON(
                          `amusement-park-backup-${report.endDate.replace(/\//g, '-')}.json`
                        )
                      }
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 border border-slate-700 transition-colors cursor-pointer"
                      title="دانلود فایل بکاپ JSON این روز"
                    >
                      <Download className="w-4 h-4 text-sky-400" />
                    </button>
                  </div>
                </div>

                {/* Financial Overview Metrics */}
                <div className="p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs bg-slate-950/30">
                  <div className="bg-slate-950/80 border border-slate-800/80 p-3 rounded-xl">
                    <span className="text-slate-400 text-[11px] block">فروش کل شیفت:</span>
                    <strong className="text-emerald-400 font-mono text-sm font-extrabold mt-1 block">
                      {formatToman(report.totalRevenue)}
                    </strong>
                    <span className="text-[10px] text-slate-500">{toPersianDigits(report.invoicesCount)} فاکتور صادر شده</span>
                  </div>

                  <div className="bg-slate-950/80 border border-slate-800/80 p-3 rounded-xl">
                    <span className="text-slate-400 text-[11px] flex items-center gap-1">
                      <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                      نقد دریافتی دخل:
                    </span>
                    <strong className="text-slate-100 font-mono text-sm font-extrabold mt-1 block">
                      {formatToman(report.totalCash)}
                    </strong>
                    <span className="text-[10px] text-slate-500">ورودی نقدی به کشو</span>
                  </div>

                  <div className="bg-slate-950/80 border border-slate-800/80 p-3 rounded-xl">
                    <span className="text-slate-400 text-[11px] flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                      کارتخوان (POS):
                    </span>
                    <strong className="text-sky-400 font-mono text-sm font-extrabold mt-1 block">
                      {formatToman(report.totalPos)}
                    </strong>
                    <span className="text-[10px] text-slate-500">تراکنش‌های پایانه بانکی</span>
                  </div>

                  <div className="bg-slate-950/80 border border-slate-800/80 p-3 rounded-xl">
                    <span className="text-slate-400 text-[11px] flex items-center gap-1">
                      <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
                      کارت‌به‌کارت:
                    </span>
                    <strong className="text-slate-200 font-mono text-sm font-extrabold mt-1 block">
                      {formatToman(report.totalTransfer)}
                    </strong>
                    <span className="text-[10px] text-slate-500">انتقال مستقیم بانکی</span>
                  </div>

                  <div className="bg-slate-950/80 border border-slate-800/80 p-3 rounded-xl">
                    <span className="text-slate-400 text-[11px] block">هزینه‌های تنخواه:</span>
                    <strong className="text-rose-400 font-mono text-sm font-extrabold mt-1 block">
                      -{formatToman(report.totalExpenses)}
                    </strong>
                    <span className="text-[10px] text-slate-500">{toPersianDigits(report.expensesCount)} ردیف مخارج</span>
                  </div>

                  <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl">
                    <span className="text-amber-300 text-[11px] font-bold block">تحویل نهایی صندوق:</span>
                    <strong className="text-amber-400 font-mono text-sm font-black mt-1 block">
                      {formatToman(report.actualCashInDrawer ?? report.netCashBalance)}
                    </strong>
                    <span className="text-[10px] text-amber-200/70">موجودی شمارش‌شده نقد</span>
                  </div>
                </div>

                {/* POS Devices Breakdown & Notes */}
                {(report.posBreakdown && report.posBreakdown.length > 0) || report.notes ? (
                  <div className="px-5 py-3 border-t border-slate-800/60 bg-slate-950/50 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                    {report.posBreakdown && report.posBreakdown.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-slate-400 text-[11px] font-bold flex items-center gap-1">
                          <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                          تفکیک پایانه‌های کارتخوان:
                        </span>
                        {report.posBreakdown.map((pos, pidx) => (
                          <span
                            key={pidx}
                            className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg text-[11px] text-slate-300 font-mono"
                          >
                            {pos.posName}: <strong className="text-sky-400">{formatToman(pos.amount)}</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    {report.notes && (
                      <div className="text-slate-400 text-[11px] italic bg-slate-900/60 px-3 py-1 rounded-lg border border-slate-800">
                        توضیحات پایان شیفت: «{report.notes}»
                      </div>
                    )}
                  </div>
                ) : null}

                {/* EXPANDABLE ITEMIZE INVOICES (ریز فاکتورهای این شیفت) */}
                {isExpanded && (
                  <div className="p-5 border-t border-slate-800 bg-slate-950/70 space-y-4 animate-in fade-in duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800/80 gap-2">
                      <div className="flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-indigo-400" />
                        <h4 className="font-extrabold text-sm text-slate-100">
                          ریز فاکتورهای صادر شده در شیفت تاریخ {report.endDate}
                        </h4>
                        <span className="text-xs text-slate-400 font-mono">
                          ({toPersianDigits(shiftInvoicesList.length)} فاکتور)
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        شامل جزئیات کامل بازی‌ها، تنقلات بوفه، روش پرداخت و مشخصات مشتری
                      </span>
                    </div>

                    {shiftInvoicesList.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/50 rounded-xl">
                        هیچ فاکتوری برای این تاریخ ثبت نشده یا فاکتورها بازنشانی شده‌اند.
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-800">
                        <table className="w-full text-right text-xs">
                          <thead className="bg-slate-900 text-slate-400 text-[11px] font-bold border-b border-slate-800">
                            <tr>
                              <th className="py-2.5 px-3">شماره فاکتور</th>
                              <th className="py-2.5 px-3">ساعت</th>
                              <th className="py-2.5 px-3">مشتری</th>
                              <th className="py-2.5 px-3">ریز اقلام و خدمات</th>
                              <th className="py-2.5 px-3">روش پرداخت</th>
                              <th className="py-2.5 px-3">تخفیف</th>
                              <th className="py-2.5 px-3">مبلغ پرداختی</th>
                              <th className="py-2.5 px-3 text-center">عملیات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60 bg-slate-950/90 text-slate-200">
                            {shiftInvoicesList.map((inv) => (
                              <tr key={inv.id} className="hover:bg-slate-900/60 transition-colors">
                                <td className="py-3 px-3 font-mono font-bold text-amber-400">
                                  #{toPersianDigits(inv.invoiceNumber)}
                                </td>
                                <td className="py-3 px-3 font-mono text-slate-400 text-[11px]">
                                  {inv.time}
                                </td>
                                <td className="py-3 px-3">
                                  <strong className="block text-slate-200 font-bold">{inv.customerName}</strong>
                                  {inv.customerPhone && (
                                    <span className="text-[10px] text-slate-500 font-mono">{inv.customerPhone}</span>
                                  )}
                                </td>
                                <td className="py-3 px-3 max-w-xs">
                                  <div className="space-y-1">
                                    {inv.itemsSnapshot && inv.itemsSnapshot.length > 0 ? (
                                      inv.itemsSnapshot.map((item, itIdx) => (
                                        <div
                                          key={itIdx}
                                          className="text-[11px] flex items-center justify-between gap-2 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800/60"
                                        >
                                          <span className="truncate text-slate-300">
                                            {item.name} {item.quantity > 1 ? `(${toPersianDigits(item.quantity)} عدد)` : ''}
                                          </span>
                                          <span className="font-mono text-slate-400 text-[10px] shrink-0">
                                            {formatToman(item.totalPrice)}
                                          </span>
                                        </div>
                                      ))
                                    ) : (
                                      <span className="text-slate-500 text-[11px]">-</span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                      inv.paymentMethod === 'pos'
                                        ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                        : inv.paymentMethod === 'cash'
                                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                        : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                    }`}
                                  >
                                    {inv.paymentMethod === 'pos' ? (
                                      <CreditCard className="w-3 h-3" />
                                    ) : inv.paymentMethod === 'cash' ? (
                                      <Banknote className="w-3 h-3" />
                                    ) : (
                                      <ArrowRightLeft className="w-3 h-3" />
                                    )}
                                    <span>{inv.paymentMethodTitle || inv.paymentMethod}</span>
                                  </span>
                                  {inv.posDeviceName && (
                                    <span className="text-[10px] text-slate-500 block mt-0.5 truncate max-w-[120px]">
                                      {inv.posDeviceName}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-3 font-mono text-amber-400 text-[11px]">
                                  {inv.discount > 0 ? formatToman(inv.discount) : '-'}
                                </td>
                                <td className="py-3 px-3 font-mono font-black text-emerald-400 text-xs">
                                  {formatToman(inv.paidAmount)}
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => openModal('print_invoice', { invoiceId: inv.id })}
                                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                    title="چاپ فاکتور"
                                  >
                                    <Printer className="w-3 h-3 text-amber-400" />
                                    <span>رسید</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
