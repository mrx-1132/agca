import React, { useState, useMemo } from 'react';
import {
  X,
  Receipt,
  CreditCard,
  Banknote,
  Landmark,
  Percent,
  Check,
  BookOpen,
  Search,
  User,
  Users,
  AlertTriangle,
  UserCheck,
  ArrowRightLeft,
  Plus,
  Trash2,
  Divide,
  Scale,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentMethod, Customer, CreditSplitEntry } from '../../types';
import { PricingEngine } from '../../services/pricingEngine';
import { formatToman, getPersianDate, getTimeString, toPersianDigits, formatInputNumber, parseInputNumber } from '../../utils/formatters';

interface Props {
  sessionId: string;
}

interface CreditSplitItem {
  customerId: string;
  customerName: string;
  customerCode?: number;
  customerPhone?: string;
  currentDebt: number;
  amount: number;
}

export const CheckoutModal: React.FC<Props> = ({ sessionId }) => {
  const { closeModal, sessions, settings, checkoutSession, openModal, posDevices, customers, games } = useApp();
  const session = sessions.find((s) => s.id === sessionId);

  if (!session) return null;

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

  const storeTotal = session.items
    .filter((i) => i.type === 'product' || (i.type !== 'game' && i.type !== 'food'))
    .reduce((sum, i) => sum + i.totalPrice, 0);

  const rawSubtotal = gamesTotal + foodTotal + storeTotal;

  const activePosDevices = posDevices.filter((d) => d.isActive);
  const defaultPos = activePosDevices.find((d) => d.isDefault) || activePosDevices[0];

  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pos');
  const [selectedPosId, setSelectedPosId] = useState<string>(defaultPos?.id || '');
  const [cashAmount, setCashAmount] = useState<number>(0);
  const [posAmount, setPosAmount] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');

  // Ledger (دفتر نسیه) state
  const [creditMode, setCreditMode] = useState<'single' | 'split'>('single');
  const [ledgerCustomerId, setLedgerCustomerId] = useState<string>(session.customerId || '');
  const [ledgerSearchQuery, setLedgerSearchQuery] = useState<string>('');
  const [showLedgerCustomerPicker, setShowLedgerCustomerPicker] = useState<boolean>(!session.customerId);
  const [checkoutError, setCheckoutError] = useState<string>('');

  // Multi-person credit split state
  const [creditSplitItems, setCreditSplitItems] = useState<CreditSplitItem[]>([]);
  const [splitCustomerSearch, setSplitCustomerSearch] = useState<string>('');
  const [showSplitCustomerPicker, setShowSplitCustomerPicker] = useState<boolean>(false);

  const activeLedgerCustomer = ledgerCustomerId
    ? customers.find((c) => c.id === ledgerCustomerId)
    : session.customerId
    ? customers.find((c) => c.id === session.customerId)
    : null;

  const filteredLedgerCustomers = useMemo(() => {
    if (!ledgerSearchQuery.trim()) {
      return [...customers].sort((a, b) => b.balanceDebt - a.balanceDebt).slice(0, 8);
    }
    const q = ledgerSearchQuery.toLowerCase().trim();
    return customers.filter(
      (c) =>
        c.firstName.toLowerCase().includes(q) ||
        c.lastName.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.customerCode && String(c.customerCode).includes(q))
    );
  }, [customers, ledgerSearchQuery]);

  const effectiveDiscount = Math.min(rawSubtotal, Math.max(0, discount));
  const afterDiscount = Math.max(0, rawSubtotal - effectiveDiscount);
  const taxRate = settings.isTaxActive ? settings.taxRatePercent : 0;
  const taxAmount = Math.round((afterDiscount * taxRate) / 100);
  const finalTotal = afterDiscount + taxAmount;

  const [paidAmount, setPaidAmount] = useState<number>(finalTotal);

  // Keep paid amount updated when discount changes unless manually modified
  const handleDiscountChange = (val: number) => {
    const d = Math.max(0, val);
    setDiscount(d);
    const effDisc = Math.min(rawSubtotal, d);
    const afterDisc = Math.max(0, rawSubtotal - effDisc);
    const tax = Math.round((afterDisc * taxRate) / 100);
    const newTotal = afterDisc + tax;
    if (paymentMethod !== 'credit') {
      setPaidAmount(newTotal);
    }
  };

  const balanceDue = Math.max(0, finalTotal - paidAmount);
  const isFullyPaid = balanceDue <= 0;

  // Filter available customers for multi-person split (excluding already added)
  const filteredSplitAvailableCustomers = useMemo(() => {
    const existingIds = new Set(creditSplitItems.map((i) => i.customerId));
    const available = customers.filter((c) => !existingIds.has(c.id));
    if (!splitCustomerSearch.trim()) {
      return available.slice(0, 8);
    }
    const q = splitCustomerSearch.toLowerCase().trim();
    return available
      .filter(
        (c) =>
          c.firstName.toLowerCase().includes(q) ||
          c.lastName.toLowerCase().includes(q) ||
          (c.phone && c.phone.includes(q)) ||
          (c.customerCode && String(c.customerCode).includes(q))
      )
      .slice(0, 10);
  }, [customers, creditSplitItems, splitCustomerSearch]);

  const totalSplitAssigned = useMemo(() => {
    return creditSplitItems.reduce((sum, item) => sum + item.amount, 0);
  }, [creditSplitItems]);

  const splitDiff = balanceDue - totalSplitAssigned;

  const handleEqualSplit = (itemsToSplit = creditSplitItems, targetDebt = balanceDue) => {
    if (itemsToSplit.length === 0) return;
    const count = itemsToSplit.length;
    const baseAmount = Math.floor(targetDebt / count);
    const remainder = targetDebt - baseAmount * count;

    const updated = itemsToSplit.map((item, idx) => ({
      ...item,
      amount: idx === 0 ? baseAmount + remainder : baseAmount,
    }));
    setCreditSplitItems(updated);
    setCheckoutError('');
  };

  const initCreditSplitIfNeeded = () => {
    if (creditSplitItems.length === 0) {
      const initialList: CreditSplitItem[] = [];
      const primary = activeLedgerCustomer;
      if (primary) {
        initialList.push({
          customerId: primary.id,
          customerName: `${primary.firstName} ${primary.lastName}`.trim(),
          customerCode: primary.customerCode,
          customerPhone: primary.phone,
          currentDebt: primary.balanceDebt || 0,
          amount: balanceDue,
        });
      }
      setCreditSplitItems(initialList);
    }
  };

  const handleAddCustomerToSplit = (cust: Customer) => {
    if (creditSplitItems.some((item) => item.customerId === cust.id)) {
      return;
    }
    const newItem: CreditSplitItem = {
      customerId: cust.id,
      customerName: `${cust.firstName} ${cust.lastName}`.trim(),
      customerCode: cust.customerCode,
      customerPhone: cust.phone,
      currentDebt: cust.balanceDebt || 0,
      amount: 0,
    };
    const newList = [...creditSplitItems, newItem];
    handleEqualSplit(newList);
    setSplitCustomerSearch('');
    setShowSplitCustomerPicker(false);
    setCheckoutError('');
  };

  const handleRemoveCustomerFromSplit = (customerId: string) => {
    const remaining = creditSplitItems.filter((item) => item.customerId !== customerId);
    if (remaining.length > 0) {
      handleEqualSplit(remaining);
    } else {
      setCreditSplitItems([]);
    }
    setCheckoutError('');
  };

  const handleUpdateSplitAmount = (customerId: string, amount: number) => {
    setCreditSplitItems((prev) =>
      prev.map((item) =>
        item.customerId === customerId ? { ...item, amount: Math.max(0, amount) } : item
      )
    );
    setCheckoutError('');
  };

  const handleAutoBalanceRemainder = () => {
    if (creditSplitItems.length === 0) return;
    if (creditSplitItems.length === 1) {
      setCreditSplitItems((prev) => [{ ...prev[0], amount: balanceDue }]);
      return;
    }
    const others = creditSplitItems.slice(0, -1).reduce((sum, item) => sum + item.amount, 0);
    const lastAmount = Math.max(0, balanceDue - others);
    setCreditSplitItems((prev) => [
      ...prev.slice(0, -1),
      { ...prev[prev.length - 1], amount: lastAmount },
    ]);
    setCheckoutError('');
  };

  const handleSelectPaymentMethod = (method: PaymentMethod) => {
    setPaymentMethod(method);
    setCheckoutError('');
    if (method === 'credit') {
      setPaidAmount(0); // For credit ledger, defaults to 0 paid (entire sum on credit)
      if (!ledgerCustomerId && session.customerId) {
        setLedgerCustomerId(session.customerId);
      }
      if (creditMode === 'split') {
        initCreditSplitIfNeeded();
      }
    } else if (paymentMethod === 'credit') {
      setPaidAmount(finalTotal); // Restore full amount when returning from credit
    }
  };

  const handleCheckout = () => {
    setCheckoutError('');

    if (paymentMethod === 'credit') {
      if (creditMode === 'single') {
        if (!activeLedgerCustomer) {
          setCheckoutError('لطفاً جهت ثبت نسیه، نام مشتری بدهکار را از لیست مشتریان موجود در دفتر انتخاب کنید.');
          return;
        }
      } else {
        // Multi-person credit split validation
        if (creditSplitItems.length < 2) {
          setCheckoutError('جهت تقسیم نسیه بین چند نفر، لطفاً حداقل ۲ مشتری را به لیست تقسیم اضافه کنید.');
          return;
        }
        if (totalSplitAssigned !== balanceDue) {
          setCheckoutError(
            `جمع مبالغ تقسیم‌شده (${formatToman(totalSplitAssigned)}) با کل مبلغ نسیه (${formatToman(balanceDue)}) برابر نیست. لطفاً روی دکمه «تقسیم مساوی» یا «تراز خودکار» کلیک کنید.`
          );
          return;
        }
        if (creditSplitItems.some((item) => item.amount <= 0)) {
          setCheckoutError('مبلغ سهم هر فرد در نسیه باید بیشتر از صفر باشد.');
          return;
        }
      }
    }

    const splitDetails =
      paymentMethod === 'split'
        ? {
            cash: cashAmount,
            pos: posAmount,
            transfer: Math.max(0, paidAmount - cashAmount - posAmount),
            posDeviceId: selectedPosId,
          }
        : undefined;

    const creditSplits: CreditSplitEntry[] | undefined =
      paymentMethod === 'credit'
        ? creditMode === 'split'
          ? creditSplitItems.map((item) => ({
              customerId: item.customerId,
              customerName: item.customerName,
              customerCode: item.customerCode,
              customerPhone: item.customerPhone,
              amount: item.amount,
            }))
          : activeLedgerCustomer
          ? [
              {
                customerId: activeLedgerCustomer.id,
                customerName: `${activeLedgerCustomer.firstName} ${activeLedgerCustomer.lastName}`.trim(),
                customerCode: activeLedgerCustomer.customerCode,
                customerPhone: activeLedgerCustomer.phone,
                amount: balanceDue,
              },
            ]
          : undefined
        : undefined;

    const effectiveNotes = notes.trim()
      ? notes.trim()
      : creditSplits && creditSplits.length > 1
      ? `تقسیم نسیه بین ${creditSplits.length} نفر: ${creditSplits.map((cs) => `${cs.customerName}: ${formatToman(cs.amount)}`).join(' | ')}`
      : undefined;

    const invoice = checkoutSession(
      sessionId,
      effectiveDiscount,
      paymentMethod,
      paidAmount,
      splitDetails,
      effectiveNotes,
      paymentMethod === 'pos' ? selectedPosId : undefined,
      creditMode === 'single' ? ledgerCustomerId || session.customerId : (creditSplitItems[0]?.customerId || session.customerId),
      creditSplits
    );

    closeModal();
    // Prompt print modal
    openModal('print_invoice', { invoiceId: invoice.id });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">تسویه نهایی و صدور صورتحساب</h2>
            <p className="text-xs text-slate-400">
              مشتری: <span className="text-amber-400 font-semibold">{session.customerName}</span> · جلسه #{session.sessionIdNumber}
            </p>
          </div>
        </div>

        {/* Breakdown content */}
        <div className="overflow-y-auto flex-1 space-y-4 pr-1 text-xs">
          {/* Metadata row */}
          <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-xl text-slate-300 text-center">
            <div>
              <span className="text-slate-500 block text-[11px]">تاریخ:</span>
              <span className="font-semibold">{getPersianDate()}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">زمان شروع:</span>
              <span className="font-semibold font-mono">{getTimeString(new Date(session.startTime))}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">زمان پایان:</span>
              <span className="font-semibold font-mono">{getTimeString(new Date())}</span>
            </div>
          </div>

          {/* Items breakdown list */}
          <div className="border border-slate-800/80 rounded-xl overflow-hidden bg-slate-950/40">
            <div className="bg-slate-800/50 px-3 py-2 font-bold text-slate-300 text-[11px] flex justify-between">
              <span>شرح خدمت یا محصول</span>
              <span>مبلغ کل</span>
            </div>
            <div className="divide-y divide-slate-800/60 max-h-44 overflow-y-auto">
              {session.items.map((item) => (
                <div key={item.id} className="px-3 py-2 flex items-center justify-between text-slate-200">
                  <div>
                    <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                      <span>{item.name}</span>
                      {item.type === 'product' && (
                        <span className="text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-1 py-0.2 rounded font-sans">
                          فروشگاه
                        </span>
                      )}
                      {item.type === 'food' && (
                        <span className="text-[9px] bg-amber-500/15 text-amber-400 border border-amber-500/20 px-1 py-0.2 rounded font-sans">
                          بوفه
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {item.quantity} {item.unit} × {formatToman(item.unitPriceSnapshot)}
                      {item.appliedTariffName && ` (${item.appliedTariffName})`}
                    </div>
                  </div>
                  <div className="font-mono font-bold text-amber-400">{formatToman(item.totalPrice)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Subtotals & Discounts */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex justify-between text-slate-400">
              <span>جمع هزینه‌های بازی‌ها:</span>
              <span className="font-mono font-semibold text-slate-200">{formatToman(gamesTotal)}</span>
            </div>
            {foodTotal > 0 && (
              <div className="flex justify-between text-slate-400">
                <span>جمع بوفه و خوراکی:</span>
                <span className="font-mono font-semibold text-slate-200">{formatToman(foodTotal)}</span>
              </div>
            )}
            {storeTotal > 0 && (
              <div className="flex justify-between text-slate-400">
                <span>جمع کالاهای فروشگاه:</span>
                <span className="font-mono font-semibold text-emerald-400">{formatToman(storeTotal)}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="flex items-center gap-1 text-slate-300 font-medium">
                <Percent className="w-3.5 h-3.5 text-amber-400" />
                تخفیف به مشتری (تومان):
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={formatInputNumber(discount)}
                  onChange={(e) => handleDiscountChange(parseInputNumber(e.target.value))}
                  placeholder="۰"
                  className="w-32 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-left text-xs font-mono font-bold text-rose-400 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {settings.isTaxActive && (
              <div className="flex justify-between text-slate-400">
                <span>مالیات ارزش افزوده ({taxRate}%):</span>
                <span className="font-mono font-semibold text-slate-200">{formatToman(taxAmount)}</span>
              </div>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-sm font-bold text-slate-100">
              <span>مبلغ نهایی قابل پرداخت:</span>
              <span className="text-base font-mono text-emerald-400">{formatToman(finalTotal)}</span>
            </div>
          </div>

          {/* Payment Method selector */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              روش پرداخت:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: 'pos', label: 'کارتخوان', icon: CreditCard },
                { id: 'cash', label: 'نقدی', icon: Banknote },
                { id: 'transfer', label: 'کارت به کارت', icon: Landmark },
                { id: 'split', label: 'ترکیبی', icon: Receipt },
                { id: 'credit', label: 'نسیه (دفتری)', icon: BookOpen },
              ].map((m) => {
                const Icon = m.icon;
                const isSelected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectPaymentMethod(m.id as PaymentMethod)}
                    className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                      isSelected
                        ? m.id === 'credit'
                          ? 'bg-rose-500/15 border-rose-500 text-rose-300 font-bold ring-1 ring-rose-500/30'
                          : 'bg-amber-500/10 border-amber-500/50 text-amber-400 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[11px]">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LEDGER / CREDIT SECTION: دفتر نسیه از مشتری های موجود و تقسیم بین چند نفر */}
          {paymentMethod === 'credit' && (
            <div className="p-3.5 bg-slate-950/90 border border-rose-500/40 rounded-xl space-y-3 animate-in fade-in">
              {/* Header and Mode Selector */}
              <div className="space-y-2 pb-2.5 border-b border-slate-800/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-rose-300">دفتر نسیه و مانده حساب مشتریان</h4>
                      <p className="text-[10px] text-slate-400">ثبت بدهی فاکتور در حساب دفتری یک یا چند مشتری</p>
                    </div>
                  </div>

                  <span className="text-[11px] font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                    مبلغ نسیه: {formatToman(balanceDue)}
                  </span>
                </div>

                {/* Single vs Multi-Customer Split Toggle */}
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setCreditMode('single');
                      setCheckoutError('');
                    }}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      creditMode === 'single'
                        ? 'bg-rose-500 text-slate-950 shadow-md shadow-rose-500/20'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>نسیه به حساب یک مشتری (تکی)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCreditMode('split');
                      initCreditSplitIfNeeded();
                      setCheckoutError('');
                    }}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      creditMode === 'split'
                        ? 'bg-rose-500 text-slate-950 shadow-md shadow-rose-500/20'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>تقسیم نسیه بین چند نفر (دنگی)</span>
                  </button>
                </div>
              </div>

              {/* MODE 1: SINGLE CUSTOMER CREDIT */}
              {creditMode === 'single' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-300 font-medium">مشتری بدهکار در دفتر:</span>
                    {activeLedgerCustomer && (
                      <button
                        type="button"
                        onClick={() => setShowLedgerCustomerPicker(!showLedgerCustomerPicker)}
                        className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium transition-colors"
                      >
                        <ArrowRightLeft className="w-3 h-3" />
                        <span>{showLedgerCustomerPicker ? 'بستن لیست' : 'انتخاب مشتری دیگر'}</span>
                      </button>
                    )}
                  </div>

                  {/* Active Ledger Customer Display */}
                  {activeLedgerCustomer ? (
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-800 text-slate-200 flex items-center justify-center font-bold text-xs">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-100 flex items-center gap-2">
                              <span>{activeLedgerCustomer.firstName} {activeLedgerCustomer.lastName}</span>
                              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 rounded font-mono font-bold">
                                کد: #{toPersianDigits(activeLedgerCustomer.customerCode)}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {activeLedgerCustomer.phone ? toPersianDigits(activeLedgerCustomer.phone) : 'بدون تلفن'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Debt calculation preview */}
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/60 text-center text-[11px]">
                        <div className="p-1.5 rounded bg-slate-950/80">
                          <span className="text-slate-400 block text-[10px]">بدهی قبلی دفتر:</span>
                          <span className="font-mono font-bold text-slate-200">
                            {formatToman(activeLedgerCustomer.balanceDebt)}
                          </span>
                        </div>
                        <div className="p-1.5 rounded bg-rose-500/10 border border-rose-500/20">
                          <span className="text-rose-400 block text-[10px] font-semibold">+ نسیه این فاکتور:</span>
                          <span className="font-mono font-bold text-rose-300">
                            {formatToman(balanceDue)}
                          </span>
                        </div>
                        <div className="p-1.5 rounded bg-slate-950/80">
                          <span className="text-slate-400 block text-[10px]">مجموع بدهی نهایی:</span>
                          <span className="font-mono font-bold text-rose-400">
                            {formatToman(activeLedgerCustomer.balanceDebt + balanceDue)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>این جلسه برای مشتری گذری است. لطفاً مشتری بدهکار را از لیست مشتریان موجود در زیر انتخاب کنید:</span>
                    </div>
                  )}

                  {/* Customer Selector / Search from existing customers */}
                  {(showLedgerCustomerPicker || !activeLedgerCustomer) && (
                    <div className="space-y-2 pt-1 border-t border-slate-800/80">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={ledgerSearchQuery}
                          onChange={(e) => setLedgerSearchQuery(e.target.value)}
                          placeholder="جستجوی سریع مشتری در دفتر با نام، کد اشتراک یا شماره..."
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500"
                        />
                      </div>

                      <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                        {filteredLedgerCustomers.map((cust) => {
                          const isSelected = activeLedgerCustomer?.id === cust.id;
                          return (
                            <div
                              key={cust.id}
                              onClick={() => {
                                setLedgerCustomerId(cust.id);
                                setShowLedgerCustomerPicker(false);
                                setCheckoutError('');
                              }}
                              className={`p-2 rounded-lg border cursor-pointer transition-all flex items-center justify-between text-xs ${
                                isSelected
                                  ? 'bg-rose-500/15 border-rose-500 text-rose-200 ring-1 ring-rose-500/30'
                                  : 'bg-slate-900 border-slate-800/80 hover:border-slate-700 text-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-100">{cust.firstName} {cust.lastName}</span>
                                <span className="text-[10px] bg-slate-800 text-slate-300 border border-slate-700 px-1 rounded font-mono">
                                  کد: #{toPersianDigits(cust.customerCode)}
                                </span>
                                {cust.phone && (
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {toPersianDigits(cust.phone)}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {cust.balanceDebt > 0 ? (
                                  <span className="text-[10px] bg-rose-500/15 text-rose-400 border border-rose-500/30 px-1.5 py-0.5 rounded font-mono font-bold">
                                    بدهی: {formatToman(cust.balanceDebt)}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                    تسویه
                                  </span>
                                )}
                                {isSelected && <Check className="w-3.5 h-3.5 text-rose-400" />}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MODE 2: MULTI-CUSTOMER CREDIT SPLIT (تقسیم نسیه بین چند نفر) */}
              {creditMode === 'split' && (
                <div className="space-y-3">
                  {/* Action Bar: Add Customer & Equal Split */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setShowSplitCustomerPicker(!showSplitCustomerPicker)}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showSplitCustomerPicker ? 'بستن فرم انتخاب' : 'افزودن مشتری به لیست تقسیم'}</span>
                    </button>

                    {creditSplitItems.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => handleEqualSplit()}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Divide className="w-3.5 h-3.5" />
                        <span>تقسیم مساوی بین {toPersianDigits(creditSplitItems.length)} نفر</span>
                      </button>
                    )}
                  </div>

                  {/* Customer Picker Dropdown for Split */}
                  {showSplitCustomerPicker && (
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2 animate-in fade-in">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-200">انتخاب مشتری برای افزودن به نسیه:</span>
                        <span className="text-[10px] text-slate-400">از بین اعضای باشگاه مشتریان</span>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={splitCustomerSearch}
                          onChange={(e) => setSplitCustomerSearch(e.target.value)}
                          placeholder="جستجو با نام، کد اشتراک یا شماره تماس..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500"
                        />
                      </div>

                      <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                        {filteredSplitAvailableCustomers.length === 0 ? (
                          <div className="text-center py-3 text-slate-500 text-xs">
                            مشتری جدیدی یافت نشد.
                          </div>
                        ) : (
                          filteredSplitAvailableCustomers.map((cust) => (
                            <div
                              key={cust.id}
                              onClick={() => handleAddCustomerToSplit(cust)}
                              className="p-2 rounded-lg bg-slate-950/80 hover:bg-rose-500/10 border border-slate-800/80 hover:border-rose-500/40 cursor-pointer transition-all flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-200">{cust.firstName} {cust.lastName}</span>
                                <span className="text-[10px] bg-slate-800 text-slate-300 border border-slate-700 px-1 rounded font-mono">
                                  #{toPersianDigits(cust.customerCode)}
                                </span>
                                {cust.phone && (
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {toPersianDigits(cust.phone)}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-slate-400 font-mono">
                                  بدهی قبلی: {formatToman(cust.balanceDebt)}
                                </span>
                                <span className="text-[11px] font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/30">
                                  + افزودن
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* Selected Customers Split List */}
                  {creditSplitItems.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 text-center space-y-1.5">
                      <Users className="w-6 h-6 text-slate-600 mx-auto" />
                      <p className="text-xs text-slate-400 font-medium">
                        هیچ مشتری‌ای برای تقسیم نسیه انتخاب نشده است.
                      </p>
                      <p className="text-[10px] text-slate-500">
                        روی دکمه «افزودن مشتری به لیست تقسیم» در بالا کلیک کنید تا سهم هر شخص را مشخص نمایید.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {creditSplitItems.map((item, idx) => {
                        const newDebt = item.currentDebt + item.amount;
                        return (
                          <div
                            key={item.customerId}
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-300 font-mono font-bold text-[10px] flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <div>
                                  <div className="font-bold text-slate-100 flex items-center gap-1.5">
                                    <span>{item.customerName}</span>
                                    {item.customerCode && (
                                      <span className="text-[10px] bg-slate-800 text-slate-300 px-1 rounded font-mono">
                                        #{toPersianDigits(item.customerCode)}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                    بدهی قبلی: {formatToman(item.currentDebt)}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="text-left">
                                  <label className="text-[10px] text-slate-400 block">سهم از نسیه (تومان):</label>
                                  <input
                                    type="text"
                                    value={formatInputNumber(item.amount)}
                                    onChange={(e) =>
                                      handleUpdateSplitAmount(
                                        item.customerId,
                                        parseInputNumber(e.target.value)
                                      )
                                    }
                                    placeholder="۰"
                                    className="w-28 bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-lg px-2 py-1 text-left font-mono font-bold text-xs text-rose-300 focus:outline-none"
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomerFromSplit(item.customerId)}
                                  className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition-colors mt-3"
                                  title="حذف از لیست تقسیم"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/60 text-[10px] text-slate-400">
                              <span>مجموع بدهی نهایی این شخص در دفتر:</span>
                              <span className="font-mono font-bold text-rose-400">
                                {formatToman(newDebt)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Summary & Balancing Box */}
                  {creditSplitItems.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">کل نسیه صورتحساب:</span>
                        <span className="font-mono font-bold text-slate-200">
                          {formatToman(balanceDue)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">
                          مجموع سهم‌های ثبت‌شده ({toPersianDigits(creditSplitItems.length)} نفر):
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            totalSplitAssigned === balanceDue ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {formatToman(totalSplitAssigned)}
                        </span>
                      </div>

                      {/* Discrepancy / Balancing Indicator */}
                      {totalSplitAssigned !== balanceDue ? (
                        <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                          <span className="text-amber-400 font-medium">
                            {totalSplitAssigned < balanceDue
                              ? `مبلغ ${formatToman(balanceDue - totalSplitAssigned)} هنوز تعیین تکلیف نشده`
                              : `مبلغ ${formatToman(totalSplitAssigned - balanceDue)} مازاد بر نسیه ثبت شده`}
                          </span>

                          <button
                            type="button"
                            onClick={handleAutoBalanceRemainder}
                            className="text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer"
                          >
                            تراز خودکار مابه‌التفاوت
                          </button>
                        </div>
                      ) : (
                        <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-emerald-400 font-semibold">
                          <span className="flex items-center gap-1">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>مبالغ نسیه دقیقاً تراز شده‌اند.</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {toPersianDigits(creditSplitItems.length)} حساب دفتری
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Quick Preset Buttons for credit amount */}
              <div className="flex items-center gap-2 pt-1 flex-wrap border-t border-slate-800/80">
                <span className="text-[11px] text-slate-400">تنظیم سریع نسیه:</span>
                <button
                  type="button"
                  onClick={() => {
                    setPaidAmount(0);
                    if (creditMode === 'split' && creditSplitItems.length > 0) {
                      handleEqualSplit(creditSplitItems, finalTotal);
                    }
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] border font-medium transition-colors ${
                    paidAmount === 0
                      ? 'bg-rose-500 text-slate-950 font-bold border-rose-500'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  تمام مبلغ نسیه شود (پرداخت ۰)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const half = Math.round(finalTotal / 2);
                    setPaidAmount(half);
                    if (creditMode === 'split' && creditSplitItems.length > 0) {
                      handleEqualSplit(creditSplitItems, finalTotal - half);
                    }
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] border font-medium transition-colors ${
                    paidAmount === Math.round(finalTotal / 2) && paidAmount > 0
                      ? 'bg-amber-500 text-slate-950 font-bold border-amber-500'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  ۵۰٪ نقد، مابقی نسیه
                </button>
              </div>
            </div>
          )}

          {/* POS Device Selection */}
          {(paymentMethod === 'pos' || paymentMethod === 'split') && activePosDevices.length > 0 && (
            <div className="p-3 bg-slate-950/90 border border-amber-500/30 rounded-xl space-y-2 animate-in fade-in">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-400 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" />
                  <span>انتخاب دستگاه کارتخوان:</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  {toPersianDigits(activePosDevices.length)} دستگاه فعال
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activePosDevices.map((pos) => {
                  const isPosSelected = selectedPosId === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setSelectedPosId(pos.id)}
                      className={`p-2.5 rounded-lg border text-right transition-all flex items-center justify-between gap-2 ${
                        isPosSelected
                          ? 'bg-amber-500/15 border-amber-500 text-slate-100 font-bold ring-1 ring-amber-500/40'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-col text-right">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs">{pos.name}</span>
                          {pos.isDefault && (
                            <span className="text-[9px] bg-amber-500/20 text-amber-400 px-1 py-0.2 rounded font-normal">
                              پیش‌فرض
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {pos.bankName} {pos.terminalId && `· تر: ${pos.terminalId}`}
                        </span>
                      </div>
                      {isPosSelected ? (
                        <div className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-slate-700 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Paid amount & Debt balance */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950 border border-slate-800 rounded-xl">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                مبلغ دریافتی نقدی/کارتخوان (تومان):
              </label>
              <input
                type="number"
                min="0"
                max={finalTotal}
                step="10000"
                value={paidAmount}
                onChange={(e) => setPaidAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-left text-xs font-mono font-bold text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <span className="block text-[11px] font-semibold text-slate-300 mb-1">
                وضعیت تسویه / نسیه:
              </span>
              <div className="py-1.5 px-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                {isFullyPaid ? (
                  <span className="text-emerald-400 font-bold text-xs flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    تسویه کامل
                  </span>
                ) : (
                  <div className="text-right">
                    <span className="text-rose-400 font-bold text-[11px]">
                      {paymentMethod === 'credit' ? 'مانده نسیه دفتری:' : 'مانده بدهی:'}
                    </span>
                    <span className="font-mono text-xs font-bold text-rose-400 block">
                      {formatToman(balanceDue)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Error Message if any */}
          {checkoutError && (
            <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{checkoutError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-slate-800 shrink-0 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={closeModal}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleCheckout}
            className="px-5 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm flex items-center gap-2"
          >
            <Receipt className="w-4 h-4" />
            <span>ثبت نهایی و چاپ صورتحساب</span>
          </button>
        </div>
      </div>
    </div>
  );
};
