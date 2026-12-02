import React, { useState, useMemo } from 'react';
import {
  X,
  PlusCircle,
  MinusCircle,
  CreditCard,
  Banknote,
  ArrowRightLeft,
  FileText,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Zap,
  Receipt,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer, PaymentMethod } from '../../types';
import { formatToman, toPersianDigits, formatNumber, formatInputNumber, parseInputNumber } from '../../utils/formatters';

interface CustomerBalanceModalProps {
  customer: Customer;
  onClose: () => void;
  initialAction?: 'credit' | 'debit';
}

export const CustomerBalanceModal: React.FC<CustomerBalanceModalProps> = ({
  customer,
  onClose,
  initialAction = 'credit',
}) => {
  const { adjustCustomerBalance, posDevices, currentUser, invoices } = useApp();

  const [action, setAction] = useState<'credit' | 'debit'>(initialAction);
  const [amountStr, setAmountStr] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pos');
  const [posDeviceId, setPosDeviceId] = useState<string>(() => {
    const defaultPos = posDevices.find((p) => p.isDefault && p.isActive);
    return defaultPos?.id || posDevices[0]?.id || '';
  });
  const [notes, setNotes] = useState<string>('');
  const [targetInvoiceId, setTargetInvoiceId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Parse numeric amount
  const rawAmount = useMemo(() => {
    return parseInputNumber(amountStr);
  }, [amountStr]);

  const currentDebt = customer.balanceDebt || 0;

  // Calculate new balance
  // In our model: balanceDebt > 0 is Debt (بدهکار), balanceDebt < 0 is Credit (بستانکار / شارژ)
  // action === 'credit' -> net debt decreases: currentDebt - rawAmount
  // action === 'debit' -> net debt increases: currentDebt + rawAmount
  const simulatedNewDebt = useMemo(() => {
    if (action === 'credit') {
      return currentDebt - rawAmount;
    } else {
      return currentDebt + rawAmount;
    }
  }, [currentDebt, rawAmount, action]);

  const presetAmounts = [50000, 100000, 200000, 500000, 1000000, 2000000];

  const quickReasons = useMemo(() => {
    if (action === 'credit') {
      return [
        'واریز علی‌الحساب و شارژ کیف پول',
        'تسویه نقدی بدهی قبلی',
        'شارژ هدیه و تشویقی باشگاه',
        'اصلاح و تعدیل بستانکاری',
      ];
    } else {
      return [
        'ثبت نسیه دستی و بدهی',
        'خرید اعتباری خارج از سیستم',
        'کسر بابت خسارت یا خدمات اضافی',
        'تعدیل و اصلاح بدهی دفتری',
      ];
    }
  }, [action]);

  // Unpaid due invoices for this customer
  const customerDueInvoices = useMemo(() => {
    return invoices.filter(
      (inv) =>
        (inv.customerId === customer.id || inv.creditSplits?.some((cs) => cs.customerId === customer.id)) &&
        inv.balanceDue > 0 &&
        inv.status !== 'CANCELLED'
    );
  }, [invoices, customer.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rawAmount <= 0) return;

    setIsSubmitting(true);
    try {
      adjustCustomerBalance({
        customerId: customer.id,
        action,
        amount: rawAmount,
        paymentMethod: action === 'credit' ? paymentMethod : 'credit',
        posDeviceId: action === 'credit' && paymentMethod === 'pos' ? posDeviceId : undefined,
        notes: notes.trim() || undefined,
        targetInvoiceId: targetInvoiceId || undefined,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shadow-sm ${
                action === 'credit'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              }`}
            >
              {action === 'credit' ? '+' : '-'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-100 text-sm sm:text-base">
                  تعدیل حساب: {customer.firstName} {customer.lastName}
                </h3>
                <span className="text-[11px] bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-bold">
                  #{toPersianDigits(customer.customerCode)}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1 text-xs">
                <span className="text-slate-400">وضعیت فعلی حساب:</span>
                {currentDebt > 0 ? (
                  <span className="font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                    بدهکار: {formatToman(currentDebt)}
                  </span>
                ) : currentDebt < 0 ? (
                  <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    بستانکار / شارژ: +{formatToman(Math.abs(currentDebt))}
                  </span>
                ) : (
                  <span className="text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                    تسویه کامل (بی‌حساب)
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* Action Tabs: Credit (+) vs Debit (-) */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 border border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setAction('credit')}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                action === 'credit'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <PlusCircle className="w-4 h-4 shrink-0 text-emerald-300" />
              <div className="text-right">
                <div>افزایش شارژ / بستانکاری (+)</div>
                <div className="text-[10px] opacity-80 font-normal">واریز، شارژ کیف پول، تسویه بدهی</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setAction('debit')}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                action === 'debit'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <MinusCircle className="w-4 h-4 shrink-0 text-rose-300" />
              <div className="text-right">
                <div>ثبت بدهی / نسیه (-)</div>
                <div className="text-[10px] opacity-80 font-normal">بدهکار کردن مشتری، کسر از شارژ</div>
              </div>
            </button>
          </div>

          {/* Amount Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200">
                مبلغ مورد نظر (تومان): <span className="text-rose-400">*</span>
              </label>
              {rawAmount > 0 && (
                <span className="text-xs font-bold font-mono text-amber-400">
                  {formatToman(rawAmount)}
                </span>
              )}
            </div>

            <div className="relative">
              <input
                type="text"
                required
                value={amountStr}
                onChange={(e) => {
                  const val = e.target.value;
                  setAmountStr(val ? formatInputNumber(val) : '');
                }}
                placeholder="مثال: ۵۰۰,۰۰۰"
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 font-mono text-left focus:outline-none transition-colors"
                autoFocus
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
                تومان
              </span>
            </div>

            {/* Quick Amount Chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {/* Smart chip if customer has debt and action is credit */}
              {action === 'credit' && currentDebt > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAmountStr(formatInputNumber(currentDebt));
                    setTargetInvoiceId(null);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Zap className="w-3 h-3 text-amber-400" />
                  <span>تسویه کامل کل بدهی ({formatToman(currentDebt)})</span>
                </button>
              )}

              {presetAmounts.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountStr(formatInputNumber(preset))}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer border ${
                    rawAmount === preset
                      ? 'bg-amber-500 text-slate-950 font-bold border-amber-500'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {formatNumber(preset)}
                </button>
              ))}
            </div>
          </div>

          {/* Connected Invoices Section: Unpaid due invoices that will be settled/reduced */}
          {action === 'credit' && customerDueInvoices.length > 0 && (
            <div className="p-3 bg-slate-950 border border-amber-500/30 rounded-xl space-y-2.5 text-xs animate-in fade-in">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
                <span className="font-bold text-amber-300 flex items-center gap-1.5 text-[11px]">
                  <Receipt className="w-3.5 h-3.5 text-amber-400" />
                  <span>فاکتورهای بدهی‌دار در بخش فاکتورها ({toPersianDigits(customerDueInvoices.length)} فاکتور)</span>
                </span>
                <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>کسر خودکار از فاکتور</span>
                </span>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                {customerDueInvoices.map((inv) => {
                  let shareDebt = inv.balanceDue;
                  const mySplit = inv.creditSplits?.find((cs) => cs.customerId === customer.id);
                  if (mySplit) {
                    shareDebt = Math.min(inv.balanceDue, mySplit.amount);
                  }

                  const isTargeted = targetInvoiceId === inv.id;
                  const deductionForThis = Math.min(rawAmount, shareDebt);
                  const willBeFullySettled = rawAmount >= shareDebt;
                  const projectedRemaining = Math.max(0, shareDebt - deductionForThis);

                  return (
                    <div
                      key={inv.id}
                      className={`p-2.5 rounded-lg border flex items-center justify-between text-xs transition-colors ${
                        isTargeted
                          ? 'bg-amber-500/10 border-amber-500/60 ring-1 ring-amber-500/30'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-100 font-mono">
                            فاکتور #{toPersianDigits(inv.invoiceNumber)}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{inv.date}</span>
                          {inv.creditSplits && inv.creditSplits.length > 1 && (
                            <span className="text-[9px] bg-slate-800 text-slate-400 px-1 rounded">
                              نسیه اشتراکی
                            </span>
                          )}
                          {isTargeted && (
                            <span className="text-[9px] bg-amber-500/20 text-amber-300 font-bold px-1 rounded">
                              اولویت تسویه
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-rose-400">
                          مانده بدهی فاکتور: {formatToman(shareDebt)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {rawAmount > 0 ? (
                          willBeFullySettled ? (
                            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>تسویه کامل فاکتور</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded font-mono">
                              مانده: {formatToman(projectedRemaining)}
                            </span>
                          )
                        ) : null}

                        <button
                          type="button"
                          onClick={() => {
                            setAmountStr(formatInputNumber(shareDebt));
                            setTargetInvoiceId(inv.id);
                          }}
                          className={`px-2.5 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer border ${
                            isTargeted
                              ? 'bg-amber-500 text-slate-950 border-amber-500'
                              : 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
                          }`}
                          title="انتخاب مبلغ و اولویت این فاکتور برای تسویه"
                        >
                          تسویه این فاکتور
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-[10px] text-slate-400 bg-slate-900/60 p-1.5 rounded-lg border border-slate-800/60 flex items-center gap-1">
                <span>💡</span>
                <span>
                  با ثبت این فرم، بدهی این فاکتور(ها) در «بخش فاکتورها» نیز مستقیماً کسر یا تسویه کامل می‌شود.
                </span>
              </div>
            </div>
          )}

          {/* Payment Method (Only when adding positive balance / credit) */}
          {action === 'credit' ? (
            <div className="space-y-2 pt-1 border-t border-slate-800/80">
              <label className="text-xs font-bold text-slate-200 block">
                روش دریافت وجه / شارژ:
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('pos')}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'pos'
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>کارتخوان (POS)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'cash'
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>نقدی (صندوق)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('transfer')}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'transfer'
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  <span>کارت‌به‌کارت</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('credit')}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'credit'
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                  title="سند دفتری بدون دریافت وجه نقدی، مانند هدیه یا تسویه توافقی"
                >
                  <FileText className="w-4 h-4" />
                  <span>سند دفتری</span>
                </button>
              </div>

              {/* POS Device Dropdown if POS selected */}
              {paymentMethod === 'pos' && posDevices.length > 0 && (
                <div className="pt-1">
                  <label className="text-[11px] text-slate-400 block mb-1">
                    انتخاب دستگاه کارتخوان:
                  </label>
                  <select
                    value={posDeviceId}
                    onChange={(e) => setPosDeviceId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none cursor-pointer"
                  >
                    {posDevices.map((pos) => (
                      <option key={pos.id} value={pos.id}>
                        {pos.name} - {pos.bankName} {pos.isDefault ? '(پیش‌فرض)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>
                با این عملیات، بدهی مشتری به مبلغ فوق افزایش یافته و به صورت نسیه در پرونده دفتری ثبت می‌شود.
              </span>
            </div>
          )}

          {/* Description & Quick Reasons */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
            <label className="text-xs font-bold text-slate-200 block">
              توضیحات و بابت (اختیاری):
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: شارژ علی‌الحساب جهت استفاده در روزهای تعطیل..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
            {/* Quick reason suggestions */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {quickReasons.map((reason, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setNotes(reason)}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors cursor-pointer"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>

          {/* Live Balance Summary / Simulation Box */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
            <div className="font-bold text-slate-300 flex items-center gap-1.5 text-[11px]">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>پیش‌نمایش تغییر مانده حساب:</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-slate-800/60 font-mono">
              <div className="bg-slate-900/80 p-2 rounded-lg">
                <span className="text-[10px] text-slate-400 block font-sans">مانده فعلی:</span>
                <span
                  className={`font-bold text-xs mt-0.5 block ${
                    currentDebt > 0
                      ? 'text-rose-400'
                      : currentDebt < 0
                      ? 'text-emerald-400'
                      : 'text-slate-400'
                  }`}
                >
                  {currentDebt === 0
                    ? '۰ تومان'
                    : currentDebt > 0
                    ? `${formatToman(currentDebt)} (بدهی)`
                    : `+${formatToman(Math.abs(currentDebt))} (شارژ)`}
                </span>
              </div>

              <div className="bg-slate-900/80 p-2 rounded-lg">
                <span className="text-[10px] text-slate-400 block font-sans">تغییر حساب:</span>
                <span
                  className={`font-bold text-xs mt-0.5 block ${
                    action === 'credit' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {rawAmount > 0
                    ? `${action === 'credit' ? '+' : '-'}${formatToman(rawAmount)}`
                    : '۰'}
                </span>
              </div>

              <div
                className={`p-2 rounded-lg border ${
                  simulatedNewDebt > 0
                    ? 'bg-rose-500/10 border-rose-500/30'
                    : simulatedNewDebt < 0
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <span className="text-[10px] text-slate-400 block font-sans">مانده جدید نهایی:</span>
                <span
                  className={`font-bold text-xs mt-0.5 block ${
                    simulatedNewDebt > 0
                      ? 'text-rose-400'
                      : simulatedNewDebt < 0
                      ? 'text-emerald-400'
                      : 'text-slate-200'
                  }`}
                >
                  {simulatedNewDebt === 0
                    ? 'تسویه کامل (۰)'
                    : simulatedNewDebt > 0
                    ? `${formatToman(simulatedNewDebt)} بدهکار`
                    : `+${formatToman(Math.abs(simulatedNewDebt))} شارژ/بستانکار`}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              انصراف
            </button>

            <button
              type="submit"
              disabled={rawAmount <= 0 || isSubmitting}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                action === 'credit'
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {action === 'credit'
                  ? customerDueInvoices.length > 0
                    ? 'ثبت و کسر بدهی از فاکتورها (+)'
                    : 'ثبت و شارژ حساب (+)'
                  : 'ثبت بدهی به حساب (-)'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
