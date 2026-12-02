import React, { useState } from 'react';
import {
  X,
  AlertCircle,
  RefreshCw,
  Undo2,
  CreditCard,
  Tag,
  DollarSign,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatToman, formatInputNumber, parseInputNumber, toPersianDigits } from '../../utils/formatters';
import { PaymentMethod } from '../../types';

interface Props {
  invoiceId: string;
  defaultMode?: 'settle_debt' | 'discount' | 'refund';
}

export const InvoiceAdjustmentModal: React.FC<Props> = ({ invoiceId, defaultMode }) => {
  const { closeModal, invoices, adjustInvoice, currentUser, posDevices } = useApp();
  const invoice = invoices.find((inv) => inv.id === invoiceId);

  if (!invoice) return null;

  const hasDebt = invoice.balanceDue > 0;

  // Determine initial action type
  const initialAction: 'settle_debt' | 'discount' | 'refund' =
    defaultMode || (hasDebt ? 'settle_debt' : 'refund');

  const [actionType, setActionType] = useState<'settle_debt' | 'discount' | 'refund'>(initialAction);
  const [adjustmentAmount, setAdjustmentAmount] = useState<number>(() => {
    if (initialAction === 'settle_debt') return invoice.balanceDue;
    if (initialAction === 'discount') return hasDebt ? invoice.balanceDue : 0;
    return invoice.paidAmount > 0 ? invoice.paidAmount : 0;
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() => {
    if (invoice.paymentMethod === 'pos' || invoice.paymentMethod === 'transfer') {
      return invoice.paymentMethod;
    }
    return 'cash';
  });

  const [posDeviceId, setPosDeviceId] = useState<string>(() => {
    const defaultPos = posDevices.find((p) => p.isDefault && p.isActive);
    return defaultPos?.id || posDevices.find((p) => p.isActive)?.id || '';
  });

  const [reason, setReason] = useState<string>(() => {
    if (hasDebt) return 'کسر و تسویه بدهی فاکتور توسط مشتری';
    return '';
  });

  const [error, setError] = useState<string>('');

  const handleActionChange = (mode: 'settle_debt' | 'discount' | 'refund') => {
    setActionType(mode);
    setError('');
    if (mode === 'settle_debt') {
      setAdjustmentAmount(invoice.balanceDue);
      if (!reason || reason === 'تخفیف روی فاکتور' || reason.includes('بازپرداخت')) {
        setReason('کسر و تسویه بدهی فاکتور توسط مشتری');
      }
    } else if (mode === 'discount') {
      setAdjustmentAmount(hasDebt ? invoice.balanceDue : Math.min(20000, invoice.totalAmount));
      if (!reason || reason === 'کسر و تسویه بدهی فاکتور توسط مشتری' || reason.includes('بازپرداخت')) {
        setReason('اعمال تخفیف و توافق با مدیریت');
      }
    } else {
      setAdjustmentAmount(invoice.paidAmount > 0 ? invoice.paidAmount : 0);
      if (!reason || reason.includes('تسویه') || reason.includes('تخفیف')) {
        setReason('عودت و بازپرداخت وجه به مشتری به دلیل عدم استفاده');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (adjustmentAmount <= 0) {
      setError('لطفاً مبلغی بزرگتر از صفر وارد کنید.');
      return;
    }

    if (!reason.trim()) {
      setError('ذکر علت و توضیحات ثبت عملیات الزامی است.');
      return;
    }

    if (actionType === 'settle_debt' && adjustmentAmount > invoice.balanceDue) {
      setError(`مبلغ کسر بدهی نمی‌تواند بیشتر از مانده بدهی فاکتور (${formatToman(invoice.balanceDue)}) باشد.`);
      return;
    }

    if (actionType === 'discount' && adjustmentAmount > invoice.totalAmount) {
      setError(`مبلغ تخفیف نمی‌تواند بیشتر از کل فاکتور (${formatToman(invoice.totalAmount)}) باشد.`);
      return;
    }

    if (actionType === 'refund' && adjustmentAmount > invoice.paidAmount) {
      setError(`مبلغ بازپرداخت نمی‌تواند بیشتر از مبلغ دریافتی فاکتور (${formatToman(invoice.paidAmount)}) باشد.`);
      return;
    }

    adjustInvoice(
      invoice.id,
      reason.trim(),
      adjustmentAmount,
      actionType === 'refund',
      actionType,
      paymentMethod,
      paymentMethod === 'pos' ? posDeviceId : undefined
    );

    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-sm ${
              actionType === 'settle_debt'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                : actionType === 'discount'
                ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
            }`}
          >
            {actionType === 'settle_debt' ? (
              <CreditCard className="w-5 h-5" />
            ) : actionType === 'discount' ? (
              <Tag className="w-5 h-5" />
            ) : (
              <Undo2 className="w-5 h-5" />
            )}
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {actionType === 'settle_debt'
                ? 'کسر و تسویه بدهی فاکتور (دریافت وجه)'
                : actionType === 'discount'
                ? 'اعمال تخفیف روی فاکتور'
                : 'بازپرداخت و عودت به مشتری (Refund)'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              فاکتور #{toPersianDigits(invoice.invoiceNumber)} · {invoice.customerName}
            </p>
          </div>
        </div>

        {/* Operation Mode Selector Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl mb-4">
          {hasDebt && (
            <button
              type="button"
              onClick={() => handleActionChange('settle_debt')}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
                actionType === 'settle_debt'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span>کسر بدهی (دریافت وجه)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleActionChange('discount')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
              actionType === 'discount'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5 shrink-0" />
            <span>تخفیف روی فاکتور</span>
          </button>

          <button
            type="button"
            onClick={() => handleActionChange('refund')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
              actionType === 'refund'
                ? 'bg-rose-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Undo2 className="w-3.5 h-3.5 shrink-0" />
            <span>بازپرداخت (عودت)</span>
          </button>
        </div>

        {/* Informative Banner */}
        {actionType === 'settle_debt' ? (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5">
            <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>افزودن خودکار به فروش امروز:</strong> مبلغ دریافتی بابت کسر بدهی این فاکتور به عنوان دریافتی امروز ثبت شده و بلافاصله به کارت <strong>«فروش امروز»</strong> در داشبورد اصلی اضافه می‌گردد.
            </div>
          </div>
        ) : actionType === 'discount' ? (
          <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              تخفیف مبلغ کل فاکتور را کاهش داده و مانده بدهی را تسویه می‌کند، اما پولی به صندوق اضافه نمی‌شود.
            </div>
          </div>
        ) : (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              مبلغ عودت از دریافتی فاکتور کسر شده و سند بازپرداخت در حسابداری ثبت می‌شود.
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Invoice Summary Box */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5">
            <div className="flex justify-between text-slate-400">
              <span>مبلغ کل فاکتور:</span>
              <span className="font-mono text-slate-200">{formatToman(invoice.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>مبلغ پرداخت‌شده تا کنون:</span>
              <span className="font-mono text-emerald-400 font-bold">{formatToman(invoice.paidAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>مانده بدهی فعلی:</span>
              <span className="font-mono text-rose-400 font-bold">{formatToman(invoice.balanceDue)}</span>
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-slate-300 font-medium">
                {actionType === 'settle_debt'
                  ? 'مبلغ کسر از بدهی / دریافتی (تومان):'
                  : actionType === 'discount'
                  ? 'مبلغ تخفیف (تومان):'
                  : 'مبلغ بازپرداخت (تومان):'}
              </label>
              {adjustmentAmount > 0 && (
                <span
                  className={`text-xs font-mono font-bold ${
                    actionType === 'settle_debt'
                      ? 'text-emerald-400'
                      : actionType === 'discount'
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {formatToman(adjustmentAmount)}
                </span>
              )}
            </div>

            <div className="relative">
              <input
                type="text"
                value={formatInputNumber(adjustmentAmount)}
                onChange={(e) => setAdjustmentAmount(parseInputNumber(e.target.value))}
                placeholder="مثال: ۵۰,۰۰۰"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-xs font-mono font-bold text-slate-100 focus:outline-none focus:border-amber-500 pl-14"
              />
              <span className="absolute left-3 top-2.5 text-slate-500 text-[11px]">تومان</span>
            </div>

            {/* Quick Amount Buttons */}
            {actionType === 'settle_debt' && hasDebt && (
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setAdjustmentAmount(invoice.balanceDue)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-emerald-400 border border-emerald-500/30 cursor-pointer"
                >
                  کل مانده بدهی ({formatToman(invoice.balanceDue)})
                </button>
                {invoice.balanceDue > 20000 && (
                  <button
                    type="button"
                    onClick={() => setAdjustmentAmount(Math.round(invoice.balanceDue / 2))}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-300 border border-slate-700 cursor-pointer"
                  >
                    ۵۰٪ بدهی ({formatToman(Math.round(invoice.balanceDue / 2))})
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Payment Method Selector (Only for settle_debt) */}
          {actionType === 'settle_debt' && (
            <div className="space-y-2">
              <label className="block text-slate-300 font-medium">
                نحوه دریافت وجه <span className="text-emerald-400">*</span>:
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    paymentMethod === 'cash'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-xs'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>نقدی</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('pos')}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    paymentMethod === 'pos'
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 shadow-xs'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>کارتخوان POS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('transfer')}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    paymentMethod === 'transfer'
                      ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40 shadow-xs'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>کارت به کارت</span>
                </button>
              </div>

              {/* POS Device Dropdown if POS selected */}
              {paymentMethod === 'pos' && posDevices.length > 0 && (
                <div className="mt-2 p-2.5 bg-slate-950 border border-slate-800 rounded-lg space-y-1">
                  <label className="text-[11px] text-slate-400 block font-medium">
                    دستگاه کارتخوان مبدأ:
                  </label>
                  <select
                    value={posDeviceId}
                    onChange={(e) => setPosDeviceId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    {posDevices
                      .filter((p) => p.isActive)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.bankName}){p.isDefault ? ' - پیش‌فرض' : ''}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Reason Input */}
          <div>
            <label className="block text-slate-300 font-medium mb-1">
              علت و توضیحات سند <span className="text-rose-400">*</span>:
            </label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: تسویه حضوری مانده فاکتور توسط مشتری با کارتخوان شماره ۱"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          {/* Modal Footer Buttons */}
          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              انصراف
            </button>

            <button
              type="submit"
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer ${
                actionType === 'settle_debt'
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30'
                  : actionType === 'discount'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-900/30'
                  : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/30'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {actionType === 'settle_debt'
                  ? 'تأیید کسر بدهی و ثبت در فروش امروز'
                  : actionType === 'discount'
                  ? 'ثبت تخفیف روی فاکتور'
                  : 'تأیید و ثبت بازپرداخت'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
