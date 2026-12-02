import React, { useState } from 'react';
import { X, Printer, Download, Copy, Check, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatToman, toPersianDigits } from '../../utils/formatters';

interface Props {
  returnId: string;
}

export const ReturnReceiptModal: React.FC<Props> = ({ returnId }) => {
  const { closeModal, storeReturns, settings, showToast } = useApp();
  const returnRecord = storeReturns.find((r) => r.id === returnId) || storeReturns[0];

  const [paperFormat, setPaperFormat] = useState<'thermal' | 'a5'>('thermal');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  if (!returnRecord) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtml = () => {
    const isThermal = paperFormat === 'thermal';
    const receiptEl = document.getElementById('printable-return-receipt');
    if (!receiptEl) return;

    const receiptContent = receiptEl.innerHTML;
    const fullHtml = `<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
  <meta charset="utf-8">
  <title>رسید مرجوعی #${returnRecord.returnNumber} - ${returnRecord.productName}</title>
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
    .font-bold { font-weight: 700; }
    .font-extrabold { font-weight: 800; }
    .font-mono { font-family: monospace, Courier, monospace; }
    .border-b { border-bottom: 1px solid #ccc; }
    .border-t { border-top: 1px solid #ccc; }
    .border-dashed { border-style: dashed; }
    .py-1 { padding-top: 4px; padding-bottom: 4px; }
    .my-2 { margin-top: 8px; margin-bottom: 8px; }
  </style>
</head>
<body>
  ${receiptContent}
  <script>
    window.onload = function() { window.print(); }
  </script>
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Return_Receipt_${returnRecord.returnNumber}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('فایل رسید مرجوعی با موفقیت دانلود شد.', 'success');
  };

  const handleCopyText = () => {
    const text = `
-----------------------------------------
رسید رسمی استرداد و مرجوعی کالا
${settings.parkName || 'Atom Game Club'}
شماره سند مرجوعی: #${returnRecord.returnNumber}
تاریخ: ${returnRecord.date} - ${returnRecord.time}
مشتری: ${returnRecord.customerName || 'مشتری آزاد'} ${returnRecord.customerPhone ? `(${returnRecord.customerPhone})` : ''}
${returnRecord.invoiceNumber ? `شماره فاکتور مرجع: #${returnRecord.invoiceNumber}` : ''}
-----------------------------------------
کالای مرجوعی: ${returnRecord.productName} (${returnRecord.productCode})
تعداد: ${returnRecord.quantity} عدد
قیمت واحد: ${returnRecord.unitPrice.toLocaleString()} تومان
مبلغ کل استرداد شده: ${returnRecord.totalRefundAmount.toLocaleString()} تومان
روش استرداد: ${returnRecord.refundMethodTitle}
علت مرجوعی: ${returnRecord.reasonTitle}
${returnRecord.reasonDescription ? `توضیحات: ${returnRecord.reasonDescription}` : ''}
وضعیت انبار: ${returnRecord.restockInventory ? 'برگشت به موجودی انبار' : 'اسقاط / بدون تغییر موجودی'}
اپراتور: ${returnRecord.operatorName}
-----------------------------------------
    `.trim();

    navigator.clipboard.writeText(text);
    setIsCopied(true);
    showToast('متن رسید مرجوعی در کلیپ‌بورد کپی شد.', 'info');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const isThermal = paperFormat === 'thermal';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4 shrink-0 pr-1">
          <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shadow-inner shrink-0">
            <RotateCcw className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span>رسید مرجوعی و استرداد کالا</span>
              <span className="font-mono text-amber-400 font-bold">#{toPersianDigits(returnRecord.returnNumber)}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              چاپ یا دانلود رسید استرداد وجه برای مشتری و بایگانی حسابداری
            </p>
          </div>
        </div>

        {/* Format Selector */}
        <div className="flex items-center justify-between gap-3 mb-3 shrink-0 bg-slate-950/70 p-2 rounded-xl border border-slate-800">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 ml-1">قالب چاپ:</span>
            <button
              onClick={() => setPaperFormat('thermal')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                paperFormat === 'thermal'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              فیش پرینتر حرارتی (۸۰mm)
            </button>
            <button
              onClick={() => setPaperFormat('a5')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                paperFormat === 'a5'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              کاغذ A5 / اداری
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopyText}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              title="کپی متن فیش"
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{isCopied ? 'کپی شد' : 'کپی'}</span>
            </button>
            <button
              onClick={handleDownloadHtml}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              title="دانلود فایل HTML قابل چاپ"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود</span>
            </button>
          </div>
        </div>

        {/* Printable Receipt Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-950 p-4 rounded-xl border border-slate-800/80 flex justify-center">
          <div
            id="printable-return-receipt"
            className={`bg-white text-slate-950 p-5 rounded-lg shadow-lg font-sans text-xs ${
              isThermal ? 'w-[320px]' : 'w-[420px]'
            }`}
            style={{ direction: 'rtl', minHeight: '350px' }}
          >
            {/* Header */}
            <div className="text-center border-b border-dashed border-slate-300 pb-3 mb-3">
              <h3 className="font-extrabold text-sm text-slate-900">{settings.parkName || 'Atom Game Club'}</h3>
              <p className="text-[11px] text-slate-600 mt-0.5">{settings.parkTagline || 'باشگاه بازی و سرگرمی'}</p>
              <div className="mt-2 inline-block bg-rose-100 text-rose-800 px-3 py-0.5 rounded-full text-[11px] font-bold">
                رسید رسمی مرجوعی و استرداد وجه کالا
              </div>
            </div>

            {/* Info Grid */}
            <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-3 mb-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">شماره سند مرجوعی:</span>
                <span className="font-mono font-bold">#{toPersianDigits(returnRecord.returnNumber)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">تاریخ و ساعت:</span>
                <span className="font-mono">{toPersianDigits(returnRecord.date)} - {toPersianDigits(returnRecord.time)}</span>
              </div>
              {returnRecord.invoiceNumber && (
                <div className="flex justify-between">
                  <span className="text-slate-500">شماره فاکتور مرجع:</span>
                  <span className="font-mono">#{toPersianDigits(returnRecord.invoiceNumber)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">نام مشتری:</span>
                <span className="font-bold">{returnRecord.customerName || 'مشتری آزاد فروشگاه'}</span>
              </div>
              {returnRecord.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-500">تلفن همراه:</span>
                  <span className="font-mono">{toPersianDigits(returnRecord.customerPhone)}</span>
                </div>
              )}
            </div>

            {/* Returned Item Details */}
            <div className="border-b border-dashed border-slate-300 pb-3 mb-3 text-[11px]">
              <div className="font-bold text-slate-800 mb-1.5">کالای مرجوع شده:</div>
              <div className="bg-slate-50 p-2 rounded border border-slate-200">
                <div className="flex justify-between font-bold text-slate-900 mb-1">
                  <span>{returnRecord.productName}</span>
                  <span className="font-mono text-[10px] text-slate-500">({returnRecord.productCode})</span>
                </div>
                <div className="flex justify-between text-slate-600 text-[10px]">
                  <span>تعداد مرجوعی: {toPersianDigits(returnRecord.quantity)} عدد</span>
                  <span>نرخ واحد: {formatToman(returnRecord.unitPrice)}</span>
                </div>
              </div>
            </div>

            {/* Financial & Reason */}
            <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-3 mb-3 text-[11px]">
              <div className="flex justify-between font-extrabold text-sm text-slate-950 pt-1">
                <span>مبلغ کل استرداد شده:</span>
                <span className="font-mono text-rose-600">{formatToman(returnRecord.totalRefundAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">روش پرداخت استرداد:</span>
                <span className="font-bold">{returnRecord.refundMethodTitle}</span>
              </div>
              {returnRecord.posDeviceName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">دستگاه کارتخوان:</span>
                  <span className="font-medium">{returnRecord.posDeviceName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">علت مرجوعی:</span>
                <span className="font-bold text-amber-700">{returnRecord.reasonTitle}</span>
              </div>
              {returnRecord.reasonDescription && (
                <div className="text-[10px] text-slate-600 bg-slate-50 p-1.5 rounded mt-1">
                  توضیح: {returnRecord.reasonDescription}
                </div>
              )}
              <div className="flex justify-between text-[10px] text-slate-500 pt-1">
                <span>وضعیت موجودی انبار:</span>
                <span className={returnRecord.restockInventory ? 'text-emerald-700 font-bold' : 'text-slate-600'}>
                  {returnRecord.restockInventory ? '✓ به انبار بازگشت داده شد' : 'اسقاطی / بدون تغییر انبار'}
                </span>
              </div>
            </div>

            {/* Signatures & Footer */}
            <div className="pt-2 text-center text-[10px] text-slate-500 space-y-3">
              <div className="flex justify-between px-2 pt-4">
                <div className="text-center">
                  <div>امضای تحویل‌گیرنده (اپراتور):</div>
                  <div className="font-bold text-slate-800 mt-1">{returnRecord.operatorName}</div>
                </div>
                <div className="text-center">
                  <div>امضا و تأیید مشتری:</div>
                  <div className="h-6"></div>
                </div>
              </div>
              <div className="border-t border-slate-200 pt-2 text-[9px] text-slate-400">
                این برگه سند معتبر استرداد وجه کالا می‌باشد · از همکاری شما سپاسگزاریم
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={closeModal}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            بستن
          </button>
          <button
            onClick={handlePrint}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-950" />
            <span>چاپ رسید مرجوعی</span>
          </button>
        </div>
      </div>
    </div>
  );
};
