import React, { useState } from 'react';
import { X, Printer, Download, Copy, Check, FileText, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatToman, toPersianDigits } from '../../utils/formatters';

interface Props {
  invoiceId: string;
}

export const InvoicePrintModal: React.FC<Props> = ({ invoiceId }) => {
  const { closeModal, invoices, settings, showToast } = useApp();
  const invoice = invoices.find((inv) => inv.id === invoiceId) || invoices[0];

  const [paperFormat, setPaperFormat] = useState<'thermal' | 'a5'>('thermal');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  if (!invoice) return null;

  const handleDownloadHtml = () => {
    const isThermal = paperFormat === 'thermal';
    const receiptEl = document.getElementById('printable-receipt');
    if (!receiptEl) return;

    const receiptContent = receiptEl.innerHTML;
    const fullHtml = `<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
  <meta charset="utf-8">
  <title>فاکتور #${invoice.invoiceNumber} - ${invoice.customerName}</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page {
      size: ${isThermal ? '80mm auto' : 'A5 portrait'};
      margin: 2mm;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Vazirmatn', Tahoma, 'Segoe UI', sans-serif;
      direction: rtl;
      text-align: right;
      width: ${isThermal ? '76mm' : '135mm'};
      max-width: 100%;
      margin: 15px auto;
      padding: 10px;
      font-size: 11px;
      line-height: 1.4;
      color: #000;
      background: #fff;
      border: 1px solid #ddd;
    }
    @media print {
      body {
        border: none;
        margin: 0 auto;
        padding: 4px;
        width: 100%;
      }
      .no-print {
        display: none !important;
      }
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .text-left { text-align: left; }
    .flex { display: flex; }
    .justify-between { justify-content: space-between; }
    .items-center { align-items: center; }
    .items-start { align-items: flex-start; }
    .font-bold { font-weight: 700; }
    .font-extrabold { font-weight: 800; }
    .font-mono { font-family: monospace, Courier, monospace; }
    .border-b { border-bottom: 1px solid #ccc; }
    .border-t { border-top: 1px solid #ccc; }
    .border-dashed { border-style: dashed; }
    .pb-1 { padding-bottom: 4px; }
    .pb-2 { padding-bottom: 8px; }
    .pb-3 { padding-bottom: 12px; }
    .pt-1 { padding-top: 4px; }
    .pt-2 { padding-top: 8px; }
    .py-1 { padding-top: 4px; padding-bottom: 4px; }
    .py-2 { padding-top: 8px; padding-bottom: 8px; }
    .mb-1 { margin-bottom: 4px; }
    .mb-2 { margin-bottom: 8px; }
    .mt-0\\.5 { margin-top: 2px; }
    .mt-1 { margin-top: 4px; }
    .space-y-1 > * + * { margin-top: 4px; }
    .space-y-1\\.5 > * + * { margin-top: 6px; }
    .text-xs { font-size: 11px; }
    .text-sm { font-size: 13px; }
    .text-\\[10px\\] { font-size: 10px; }
    .text-\\[11px\\] { font-size: 11px; }
    .bg-slate-100 { background: #f1f5f9; }
    .bg-rose-50 { background: #fff1f2; }
    .rounded { border-radius: 4px; }
  </style>
</head>
<body onload="window.print()">
  <div style="text-align: center; margin-bottom: 8px;" class="no-print">
    <button onclick="window.print()" style="padding: 6px 14px; font-family: inherit; font-size: 12px; font-weight: bold; background: #f59e0b; color: #000; border: none; border-radius: 6px; cursor: pointer;">
      🖨️ چاپ فاکتور (Print)
    </button>
  </div>
  ${receiptContent}
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `factor-${invoice.invoiceNumber}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`فایل چاپی فاکتور #${invoice.invoiceNumber} با موفقیت دانلود شد.`);
  };

  const handlePrint = () => {
    // 1. Copy receipt into #print-root for CSS @media print
    const printRoot = document.getElementById('print-root');
    const receiptEl = document.getElementById('printable-receipt');
    if (printRoot && receiptEl) {
      printRoot.innerHTML = receiptEl.innerHTML;
    }

    try {
      window.print();
      showToast('دستور چاپ به پرینتر ارسال شد.');
    } catch (err) {
      console.warn('Direct window.print() failed:', err);
      handleDownloadHtml();
      showToast('به دلیل محدودیت محیط مرورگر، فایل چاپی فاکتور دانلود گردید.', 'info');
    }
  };

  const handleCopyText = () => {
    const textLines = [
      `🧾 ${settings.parkName}`,
      `${settings.parkTagline || ''}`,
      `تلفن: ${settings.parkPhone || ''}`,
      `---------------------------------`,
      `شماره فاکتور: #${invoice.invoiceNumber}`,
      `شماره جلسه: #${invoice.sessionId.replace('s-', '')}`,
      `مشتری: ${invoice.customerName}${invoice.customerCode ? ` (کد: ${invoice.customerCode})` : ''}`,
      invoice.customerPhone ? `موبایل: ${invoice.customerPhone}` : '',
      `تاریخ و ساعت: ${invoice.date} - ${invoice.time}`,
      `صندوقدار: ${invoice.cashierName}`,
      `---------------------------------`,
      `اقلام فاکتور:`,
      ...invoice.itemsSnapshot.map(
        (item) => `• ${item.name}: ${item.quantity} ${item.unit} = ${formatToman(item.totalPrice, false)}`
      ),
      `---------------------------------`,
      `مبلغ کل فاکتور: ${formatToman(invoice.totalAmount, false)}`,
      `مبلغ پرداخت‌شده: ${formatToman(invoice.paidAmount, false)} (${invoice.paymentMethodTitle})`,
      invoice.balanceDue > 0 ? `مانده بدهی (نسیه): ${formatToman(invoice.balanceDue, false)}` : `وضعیت: تسویه کامل انجام شد`,
      `---------------------------------`,
      settings.receiptFooterText || 'با تشکر از حضور شما',
    ].filter(Boolean).join('\n');

    navigator.clipboard.writeText(textLines).then(() => {
      setIsCopied(true);
      showToast('متن کامل فاکتور در کلیپ‌بورد کپی شد.');
      setTimeout(() => setIsCopied(false), 2500);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl relative max-h-[90vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={closeModal}
          className="no-print absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="no-print flex items-center justify-between pb-3 border-b border-slate-800 mb-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">پیش‌نمایش و چاپ فاکتور</h2>
              <p className="text-[11px] text-slate-400">فاکتور #{toPersianDigits(invoice.invoiceNumber)}</p>
            </div>
          </div>

          {/* Paper Format Selector */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px]">
            <button
              type="button"
              onClick={() => setPaperFormat('thermal')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                paperFormat === 'thermal'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              فیش حرارتی (80mm)
            </button>
            <button
              type="button"
              onClick={() => setPaperFormat('a5')}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                paperFormat === 'a5'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              برگه اداری (A5/A4)
            </button>
          </div>
        </div>

        {/* Scrollable Receipt Area */}
        <div className="overflow-y-auto flex-1 bg-white text-slate-900 rounded-xl p-4 font-sans text-xs border border-slate-200 shadow-inner select-text">
          <div id="printable-receipt" className="receipt-container">
            {/* Header */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h3 className="font-extrabold text-sm text-slate-900">{settings.parkName}</h3>
              {settings.parkTagline && (
                <p className="text-[10px] text-slate-500 mt-0.5">{settings.parkTagline}</p>
              )}
              {settings.parkAddress && (
                <p className="text-[10px] text-slate-500">{settings.parkAddress}</p>
              )}
              {settings.parkPhone && (
                <p className="text-[10px] text-slate-500 font-mono">تلفن: {settings.parkPhone}</p>
              )}
              {settings.receiptHeaderNotice && (
                <div className="mt-1 text-[11px] font-bold text-slate-700 bg-slate-100 py-0.5 rounded">
                  {settings.receiptHeaderNotice}
                </div>
              )}
            </div>

            {/* Invoice Meta */}
            <div className="py-2 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">شماره فاکتور:</span>
                <span className="font-bold font-mono">#{toPersianDigits(invoice.invoiceNumber)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">شماره جلسه:</span>
                <span className="font-mono">#{invoice.sessionId.replace('s-', '')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">مشتری:</span>
                <span className="font-bold flex items-center gap-1">
                  <span>{invoice.customerName}</span>
                  {invoice.customerCode && (
                    <span className="text-[10px] font-mono text-slate-600 font-normal">
                      (کد: #{toPersianDigits(invoice.customerCode)})
                    </span>
                  )}
                </span>
              </div>
              {invoice.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-500">موبایل:</span>
                  <span className="font-mono font-bold">{toPersianDigits(invoice.customerPhone)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">تاریخ و ساعت:</span>
                <span className="font-mono">{invoice.date} - {invoice.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">صندوقدار:</span>
                <span>{invoice.cashierName}</span>
              </div>
            </div>

            {/* Items Table */}
            <div className="py-2 border-b border-dashed border-slate-300">
              <div className="font-bold text-[10px] text-slate-500 pb-1 mb-1 border-b border-slate-200 flex justify-between">
                <span>شرح بازی / کالا</span>
                <span>مبلغ کل</span>
              </div>
              <div className="space-y-1.5">
                {invoice.itemsSnapshot.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-start text-[11px]">
                    <div>
                      <div className="font-semibold text-slate-800">{item.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {item.quantity} {item.unit} × {formatToman(item.unitPriceSnapshot, false)}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-slate-900 shrink-0">
                      {formatToman(item.totalPrice, false)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Totals */}
            <div className="py-2 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-600">
                <span>جمع بازی‌ها:</span>
                <span className="font-mono">{formatToman(invoice.subtotalGames, false)}</span>
              </div>
              {invoice.subtotalFood > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>جمع بوفه:</span>
                  <span className="font-mono">{formatToman(invoice.subtotalFood, false)}</span>
                </div>
              )}
              {invoice.subtotalOther > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>جمع کالاهای فروشگاه:</span>
                  <span className="font-mono">{formatToman(invoice.subtotalOther, false)}</span>
                </div>
              )}
              {invoice.discount > 0 && (
                <div className="flex justify-between text-rose-600 font-medium">
                  <span>تخفیف:</span>
                  <span className="font-mono">- {formatToman(invoice.discount, false)}</span>
                </div>
              )}
              {invoice.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>مالیات ارزش افزوده:</span>
                  <span className="font-mono">{formatToman(invoice.taxAmount, false)}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-1 font-extrabold text-xs text-slate-900 border-t border-slate-200">
                <span>مبلغ کل فاکتور:</span>
                <span className="font-mono text-sm">{formatToman(invoice.totalAmount, false)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>روش پرداخت:</span>
                <span>
                  {invoice.paymentMethodTitle}
                  {invoice.posDeviceName && ` (${invoice.posDeviceName})`}
                </span>
              </div>
              <div className="flex justify-between font-bold text-emerald-700">
                <span>مبلغ پرداخت‌شده:</span>
                <span className="font-mono">{formatToman(invoice.paidAmount, false)}</span>
              </div>
              {invoice.balanceDue > 0 ? (
                <div className="space-y-1 bg-rose-50 p-1.5 rounded border border-rose-200">
                  <div className="flex justify-between font-bold text-rose-700">
                    <span>مانده بدهی (نسیه):</span>
                    <span className="font-mono">{formatToman(invoice.balanceDue, false)}</span>
                  </div>
                  {invoice.creditSplits && invoice.creditSplits.length > 1 && (
                    <div className="pt-1 mt-1 border-t border-rose-200/80 space-y-0.5 text-[10px] text-rose-900">
                      <div className="font-bold text-[9px] text-rose-700 mb-0.5">
                        تقسیم نسیه بین {toPersianDigits(invoice.creditSplits.length)} نفر:
                      </div>
                      {invoice.creditSplits.map((cs, idx) => (
                        <div key={idx} className="flex justify-between items-center pr-1">
                          <span>
                            • {cs.customerName}
                            {cs.customerCode && (
                              <span className="text-[9px] text-rose-600 font-mono"> (#{toPersianDigits(cs.customerCode)})</span>
                            )}:
                          </span>
                          <span className="font-mono font-bold">{formatToman(cs.amount, false)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center font-bold text-emerald-600 text-[10px] pt-1">
                  ✓ تسویه کامل انجام شد
                </div>
              )}
            </div>

            {/* Footer note */}
            {settings.receiptFooterText && (
              <div className="pt-2 text-center text-[10px] text-slate-500">
                <p>{settings.receiptFooterText}</p>
              </div>
            )}
          </div>
        </div>

        {/* Sandbox Print Notice & Direct Download helper */}
        <div className="no-print mt-2 p-2 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>چنانچه پنجره پرینت مرورگر باز نشد:</span>
          </span>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 hover:underline cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>دانلود برگه آماده چاپ</span>
          </button>
        </div>

        {/* Modal Footer Buttons */}
        <div className="no-print mt-3 pt-3 border-t border-slate-800 shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={closeModal}
              className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              بستن
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="کپی متن فاکتور جهت ارسال پیامکی یا واتساپ"
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی متن</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/20 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="دانلود فایل فاکتور HTML جهت چاپ مستقیم با یک کلیک"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>فایل چاپ</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ فاکتور</span>
          </button>
        </div>
      </div>
    </div>
  );
};
