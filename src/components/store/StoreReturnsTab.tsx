import React, { useState, useMemo } from 'react';
import {
  RotateCcw,
  Plus,
  Search,
  Filter,
  Printer,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Package,
  Calendar,
  DollarSign,
  User,
  FileText,
  Check,
  X,
  CreditCard,
  Banknote,
  Landmark,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StoreReturn, ReturnReason, PaymentMethod, Product, Invoice, SessionItem } from '../../types';
import { formatToman, getPersianDate, getTimeString, toPersianDigits, formatInputNumber, parseInputNumber } from '../../utils/formatters';

export const StoreReturnsTab: React.FC = () => {
  const {
    storeReturns,
    addStoreReturn,
    deleteStoreReturn,
    products,
    customers,
    invoices,
    posDevices,
    openModal,
    showConfirmDialog,
    showToast,
    canAccess,
  } = useApp();

  // Search & Filter state for returns table
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReasonFilter, setSelectedReasonFilter] = useState<string>('all');

  // New Return Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [returnSourceType, setReturnSourceType] = useState<'invoice' | 'direct'>('invoice');

  // Form Fields
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [customRefundAmount, setCustomRefundAmount] = useState<number>(0);
  const [isAmountManuallySet, setIsAmountManuallySet] = useState<boolean>(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [guestCustomerName, setGuestCustomerName] = useState<string>('');
  const [guestCustomerPhone, setGuestCustomerPhone] = useState<string>('');
  const [reason, setReason] = useState<ReturnReason>('customer_regret');
  const [reasonDescription, setReasonDescription] = useState<string>('');
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>('cash');
  const [selectedPosDeviceId, setSelectedPosDeviceId] = useState<string>('');
  const [restockInventory, setRestockInventory] = useState<boolean>(true);

  // Store merchandise products
  const storeProducts = useMemo(() => {
    return products.filter(
      (p) =>
        p.department === 'store' ||
        ['toys', 'figures', 'boardgames', 'accessories'].includes(p.category)
    );
  }, [products]);

  // Set of Store Product IDs & lower-case names for precise checking
  const storeProductIds = useMemo(() => {
    return new Set(storeProducts.map((p) => p.id));
  }, [storeProducts]);

  const storeProductNames = useMemo(() => {
    return new Set(storeProducts.map((p) => p.name.trim().toLowerCase()));
  }, [storeProducts]);

  // Helper: check if a specific SessionItem is a store merchandise item (and definitely NOT canteen food or game)
  const isStoreItem = (item: SessionItem) => {
    if (item.type === 'food' || item.type === 'game') {
      return false;
    }
    if (item.type === 'product') {
      return true;
    }
    if (item.itemId && storeProductIds.has(item.itemId)) {
      return true;
    }
    if (item.name && storeProductNames.has(item.name.trim().toLowerCase())) {
      return true;
    }
    return false;
  };

  // Helper: check if an invoice is related to the Store (contains store merchandise, not pure buffet/game)
  const isStoreInvoice = (inv: Invoice) => {
    // If it has direct store session ID
    if (inv.sessionId?.startsWith('store-') || inv.notes?.includes('فروشگاه')) {
      return true;
    }
    // Must contain at least one store product in its items
    return inv.itemsSnapshot.some((item) => isStoreItem(item));
  };

  // Today string for stats
  const todayStr = getPersianDate();

  // Calculations for Stats Bar
  const totalReturnsCount = storeReturns.length;
  const totalItemsReturned = storeReturns.reduce((sum, r) => sum + r.quantity, 0);
  const totalRefundAmount = storeReturns.reduce((sum, r) => sum + r.totalRefundAmount, 0);
  const todayReturns = storeReturns.filter((r) => r.date === todayStr);
  const todayRefundAmount = todayReturns.reduce((sum, r) => sum + r.totalRefundAmount, 0);
  const restockedUnitsCount = storeReturns
    .filter((r) => r.restockInventory)
    .reduce((sum, r) => sum + r.quantity, 0);

  // Filtered returns table
  const filteredReturns = useMemo(() => {
    return storeReturns.filter((r) => {
      // Reason filter
      if (selectedReasonFilter !== 'all' && r.reason !== selectedReasonFilter) {
        return false;
      }

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const matchesNumber = String(r.returnNumber).includes(q);
        const matchesInv = r.invoiceNumber ? String(r.invoiceNumber).includes(q) : false;
        const matchesProduct =
          r.productName.toLowerCase().includes(q) ||
          r.productCode.toLowerCase().includes(q);
        const matchesCustomer =
          (r.customerName && r.customerName.toLowerCase().includes(q)) ||
          (r.customerPhone && r.customerPhone.includes(q));

        return matchesNumber || matchesInv || matchesProduct || matchesCustomer;
      }

      return true;
    });
  }, [storeReturns, selectedReasonFilter, searchTerm]);

  // Invoices specifically related to Store products (excluding pure buffet and pure game invoices)
  const storeInvoices = useMemo(() => {
    return invoices.filter((inv) => isStoreInvoice(inv));
  }, [invoices, storeProducts, storeProductIds, storeProductNames]);

  // Matching store invoices for source selection
  const matchingInvoices = useMemo(() => {
    if (!invoiceSearchQuery.trim()) {
      return storeInvoices.slice(0, 15);
    }
    const q = invoiceSearchQuery.toLowerCase().trim();
    return storeInvoices
      .filter((inv) => {
        const numMatch = String(inv.invoiceNumber).includes(q);
        const custMatch = inv.customerName.toLowerCase().includes(q);
        const phoneMatch = inv.customerPhone ? inv.customerPhone.includes(q) : false;
        const itemMatch = inv.itemsSnapshot
          .filter(isStoreItem)
          .some((item) => item.name.toLowerCase().includes(q));
        return numMatch || custMatch || phoneMatch || itemMatch;
      })
      .slice(0, 15);
  }, [storeInvoices, invoiceSearchQuery, storeProducts, storeProductIds, storeProductNames]);

  // Selected invoice details
  const selectedInvoice = useMemo(() => {
    if (!selectedInvoiceId) return null;
    return invoices.find((inv) => inv.id === selectedInvoiceId) || null;
  }, [selectedInvoiceId, invoices]);

  // Selected product details
  const selectedProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return products.find((p) => p.id === selectedProductId) || null;
  }, [selectedProductId, products]);

  // Automatically update suggested refund amount when product or quantity changes
  const computedUnitPrice = useMemo(() => {
    if (selectedInvoice && selectedProductId) {
      const invItem = selectedInvoice.itemsSnapshot.find(
        (i) => i.itemId === selectedProductId || i.name === selectedProduct?.name
      );
      if (invItem) return invItem.unitPriceSnapshot || invItem.totalPrice / (invItem.quantity || 1);
    }
    return selectedProduct?.price || 0;
  }, [selectedInvoice, selectedProductId, selectedProduct]);

  const defaultTotalAmount = computedUnitPrice * quantity;
  const effectiveRefundAmount = isAmountManuallySet ? customRefundAmount : defaultTotalAmount;

  // Reasons mapping
  const reasonTitles: Record<ReturnReason, { title: string; color: string }> = {
    defective: { title: 'خرابی یا عیب فنی کالا', color: 'bg-rose-500/10 text-rose-400 border-rose-500/30' },
    customer_regret: { title: 'انصراف یا تغییر نظر مشتری', color: 'bg-amber-500/10 text-amber-400 border-amber-500/30' },
    exchange: { title: 'تعویض با کالای دیگر', color: 'bg-blue-500/10 text-blue-400 border-blue-500/30' },
    wrong_entry: { title: 'اشتباه در ثبت صندوق / تعداد', color: 'bg-purple-500/10 text-purple-400 border-purple-500/30' },
    other: { title: 'سایر دلایل', color: 'bg-slate-700/50 text-slate-300 border-slate-600' },
  };

  const paymentMethodTitles: Record<PaymentMethod, string> = {
    cash: 'نقدی (صندوق)',
    pos: 'کارتخوان (POS)',
    transfer: 'کارت به کارت / شبا',
    credit: 'کسر از بدهی / بستانکاری',
    split: 'ترکیبی',
    other: 'سایر',
  };

  // Open modal & reset form
  const handleOpenNewReturn = () => {
    setSelectedInvoiceId('');
    setInvoiceSearchQuery('');
    setSelectedProductId(storeProducts[0]?.id || '');
    setQuantity(1);
    setIsAmountManuallySet(false);
    setCustomRefundAmount(storeProducts[0]?.price || 0);
    setSelectedCustomerId('');
    setGuestCustomerName('');
    setGuestCustomerPhone('');
    setReason('customer_regret');
    setReasonDescription('');
    setRefundMethod('cash');
    setSelectedPosDeviceId(posDevices.find((p) => p.isDefault)?.id || posDevices[0]?.id || '');
    setRestockInventory(true);
    setShowAddModal(true);
  };

  // When an invoice is selected, populate customer and pick first available product
  const handleSelectInvoice = (inv: typeof invoices[0]) => {
    setSelectedInvoiceId(inv.id);
    if (inv.customerId) {
      setSelectedCustomerId(inv.customerId);
    }
    setGuestCustomerName(inv.customerName);
    setGuestCustomerPhone(inv.customerPhone || '');

    // Pick first store merchandise item from invoice (not food or game)
    const storeItem = inv.itemsSnapshot.find(isStoreItem) || inv.itemsSnapshot[0];
    if (storeItem) {
      const matchedProd = products.find(
        (p) => p.id === storeItem.itemId || p.name === storeItem.name
      );
      if (matchedProd) {
        setSelectedProductId(matchedProd.id);
      }
      setQuantity(1);
    }
    setIsAmountManuallySet(false);
  };

  // Submit New Store Return
  const handleSubmitReturn = (andPrintReceipt = false) => {
    if (!selectedProductId) {
      showToast('لطفاً کالای مورد نظر را انتخاب نمایید.', 'warning');
      return;
    }

    if (quantity <= 0) {
      showToast('تعداد مرجوعی باید حداقل ۱ باشد.', 'warning');
      return;
    }

    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) {
      showToast('کالای انتخابی یافت نشد.', 'error');
      return;
    }

    // Determine customer info
    const customer = selectedCustomerId
      ? customers.find((c) => c.id === selectedCustomerId)
      : null;
    const finalCustName = customer
      ? `${customer.firstName} ${customer.lastName}`
      : guestCustomerName.trim() || 'مشتری آزاد';
    const finalCustPhone = customer?.phone || guestCustomerPhone.trim() || undefined;

    const selectedPosDevice = posDevices.find((p) => p.id === selectedPosDeviceId);

    try {
      const createdReturn = addStoreReturn({
        invoiceId: selectedInvoice ? selectedInvoice.id : undefined,
        invoiceNumber: selectedInvoice ? selectedInvoice.invoiceNumber : undefined,
        productId: prod.id,
        productName: prod.name,
        productCode: prod.code,
        quantity,
        unitPrice: computedUnitPrice,
        totalRefundAmount: effectiveRefundAmount,
        customerId: customer?.id,
        customerName: finalCustName,
        customerPhone: finalCustPhone,
        refundMethod,
        refundMethodTitle: paymentMethodTitles[refundMethod] || 'نقدی',
        posDeviceId: refundMethod === 'pos' ? selectedPosDevice?.id : undefined,
        posDeviceName: refundMethod === 'pos' ? selectedPosDevice?.name : undefined,
        reason,
        reasonTitle: reasonTitles[reason].title,
        reasonDescription: reasonDescription.trim() || undefined,
        restockInventory,
      });

      setShowAddModal(false);

      if (andPrintReceipt) {
        openModal('print_return_receipt', { returnId: createdReturn.id });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در ثبت مرجوعی';
      showToast(msg, 'error');
    }
  };

  const handleDeleteReturnConfirm = (ret: StoreReturn) => {
    showConfirmDialog({
      title: 'ابطال سند مرجوعی',
      message: `آیا از ابطال سند مرجوعی #${ret.returnNumber} مربوط به کالای «${ret.productName}» اطمینان دارید؟${
        ret.restockInventory ? ' (تعداد به موجودی انبار کسر خواهد شد)' : ''
      }`,
      confirmText: 'بله، ابطال شود',
      isDestructive: true,
      onConfirm: () => {
        deleteStoreReturn(ret.id);
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Action Bar & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">مدیریت مرجوعی کالا و استرداد وجه فروشگاه</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                ثبت مرجوعی اسباب‌بازی و هدایا، استرداد وجه نقد یا پوز، برگشت خودکار به انبار و چاپ رسید
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleOpenNewReturn}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white font-bold text-xs transition-all shadow-md shadow-rose-500/20 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>ثبت مرجوعی جدید</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* کل مرجوعی‌ها */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">تعداد کل مرجوعی‌ها</span>
            <span className="text-lg font-bold text-slate-100 font-mono mt-0.5 block">
              {toPersianDigits(totalReturnsCount)} <span className="text-[11px] font-normal text-slate-400">سند</span>
            </span>
            <span className="text-[10px] text-slate-500 block">
              ({toPersianDigits(totalItemsReturned)} قلم کالا)
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0">
            <RotateCcw className="w-4 h-4" />
          </div>
        </div>

        {/* کل مبلغ استرداد شده */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">مجموع مبالغ مسترد شده</span>
            <span className="text-sm font-extrabold text-rose-400 font-mono mt-0.5 block">
              {formatToman(totalRefundAmount)}
            </span>
            <span className="text-[10px] text-slate-500 block">کل دوره‌ها</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>

        {/* مرجوعی‌های امروز */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">مرجوعی‌های امروز</span>
            <span className="text-lg font-bold text-amber-400 font-mono mt-0.5 block">
              {toPersianDigits(todayReturns.length)} <span className="text-[11px] font-normal text-slate-400">مورد</span>
            </span>
            <span className="text-[10px] text-slate-500 block">
              {todayReturns.length > 0 ? formatToman(todayRefundAmount) : 'بدون مرجوعی'}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
        </div>

        {/* بازگشت داده‌شده به انبار */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">برگشت داده‌شده به انبار</span>
            <span className="text-lg font-bold text-emerald-400 font-mono mt-0.5 block">
              {toPersianDigits(restockedUnitsCount)} <span className="text-[11px] font-normal text-slate-400">عدد کالا</span>
            </span>
            <span className="text-[10px] text-emerald-500 block">موجودی مجدداً احیا شد</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="جستجو در مرجوعی‌ها (کد سند، نام کالا، مشتری، کد کالا)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-rose-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-xs text-slate-400 whitespace-nowrap">علت مرجوعی:</span>
          <select
            value={selectedReasonFilter}
            onChange={(e) => setSelectedReasonFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500 transition-colors cursor-pointer"
          >
            <option value="all">همه دلایل</option>
            <option value="defective">خرابی یا عیب کالا</option>
            <option value="customer_regret">انصراف یا تغییر نظر مشتری</option>
            <option value="exchange">تعویض با کالای دیگر</option>
            <option value="wrong_entry">اشتباه در ثبت صندوق</option>
            <option value="other">سایر دلایل</option>
          </select>
        </div>
      </div>

      {/* Returns Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[11px]">
              <tr>
                <th className="py-3 px-3.5 font-bold">شماره سند</th>
                <th className="py-3 px-3.5 font-bold">تاریخ و ساعت</th>
                <th className="py-3 px-3.5 font-bold">کالای مرجوعی</th>
                <th className="py-3 px-3.5 font-bold text-center">تعداد</th>
                <th className="py-3 px-3.5 font-bold">مبلغ استرداد</th>
                <th className="py-3 px-3.5 font-bold">مشتری</th>
                <th className="py-3 px-3.5 font-bold">علت مرجوعی</th>
                <th className="py-3 px-3.5 font-bold">روش استرداد</th>
                <th className="py-3 px-3.5 font-bold text-center">انبار</th>
                <th className="py-3 px-3.5 font-bold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredReturns.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <div className="w-12 h-12 rounded-xl bg-slate-800/80 text-slate-500 flex items-center justify-center mx-auto mb-2">
                      <RotateCcw className="w-6 h-6" />
                    </div>
                    <div className="font-bold text-slate-300">سند مرجوعی با این مشخصات یافت نشد</div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      برای ثبت مرجوعی جدید، از دکمه «ثبت مرجوعی جدید» در بالای صفحه استفاده کنید.
                    </div>
                  </td>
                </tr>
              ) : (
                filteredReturns.map((ret) => {
                  const reasonInfo = reasonTitles[ret.reason] || {
                    title: ret.reasonTitle,
                    color: 'bg-slate-800 text-slate-300 border-slate-700',
                  };

                  return (
                    <tr key={ret.id} className="hover:bg-slate-800/40 transition-colors">
                      {/* شماره سند */}
                      <td className="py-3 px-3.5 font-mono font-bold text-rose-400 whitespace-nowrap">
                        #RET-{toPersianDigits(ret.returnNumber)}
                        {ret.invoiceNumber && (
                          <span className="block text-[10px] text-slate-500 font-mono">
                            فاکتور #{toPersianDigits(ret.invoiceNumber)}
                          </span>
                        )}
                      </td>

                      {/* تاریخ و زمان */}
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className="font-mono text-slate-300">{toPersianDigits(ret.date)}</span>
                        <span className="block text-[10px] text-slate-500 font-mono">{toPersianDigits(ret.time)}</span>
                      </td>

                      {/* کالا */}
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-slate-100 max-w-[180px] truncate" title={ret.productName}>
                          {ret.productName}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">کد: {ret.productCode}</div>
                      </td>

                      {/* تعداد */}
                      <td className="py-3 px-3.5 text-center font-mono font-bold text-slate-200">
                        {toPersianDigits(ret.quantity)} عدد
                      </td>

                      {/* مبلغ استرداد */}
                      <td className="py-3 px-3.5 font-mono font-extrabold text-rose-400 whitespace-nowrap">
                        {formatToman(ret.totalRefundAmount)}
                      </td>

                      {/* مشتری */}
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className="font-medium text-slate-200 block truncate max-w-[120px]">
                          {ret.customerName || 'مشتری آزاد'}
                        </span>
                        {ret.customerPhone && (
                          <span className="text-[10px] font-mono text-slate-400 block">
                            {toPersianDigits(ret.customerPhone)}
                          </span>
                        )}
                      </td>

                      {/* علت */}
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${reasonInfo.color}`}
                          title={ret.reasonDescription}
                        >
                          {reasonInfo.title}
                        </span>
                      </td>

                      {/* روش استرداد */}
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className="text-slate-300 block">{ret.refundMethodTitle}</span>
                        {ret.posDeviceName && (
                          <span className="text-[10px] text-slate-500 block truncate max-w-[110px]">
                            {ret.posDeviceName}
                          </span>
                        )}
                      </td>

                      {/* وضعیت انبار */}
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        {ret.restockInventory ? (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full"
                            title="تعداد مرجوعی به موجودی انبار بازگردانده شده است"
                          >
                            <Check className="w-3 h-3" />
                            <span>برگشت به انبار</span>
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded-full"
                            title="کالا اسقاطی بوده و به موجودی اضافه نشده است"
                          >
                            <span>اسقاط / بدون انبار</span>
                          </span>
                        )}
                      </td>

                      {/* عملیات */}
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openModal('print_return_receipt', { returnId: ret.id })}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
                            title="چاپ رسید مرجوعی"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {canAccess(['admin', 'manager']) && (
                            <button
                              onClick={() => handleDeleteReturnConfirm(ret)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                              title="ابطال سند مرجوعی"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      {/* New Return Modal Dialog */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] flex flex-col">
            {/* Close Button */}
            <button
              onClick={() => setShowAddModal(false)}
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
                <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                  <span>ثبت مرجوعی کالا و استرداد وجه</span>
                  <span className="px-2 py-0.5 text-[10px] rounded-full bg-rose-500/20 text-rose-300 font-normal border border-rose-500/30">
                    بخش فروشگاه
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  انتخاب فاکتور فروشگاه یا انتخاب مستقیم کالا، محاسبه مبلغ استرداد و بازگشت به انبار
                </p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {/* Return Source Switcher */}
              <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setReturnSourceType('invoice')}
                  className={`py-2 px-3 rounded-lg font-bold transition-colors cursor-pointer ${
                    returnSourceType === 'invoice'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  مرجوعی بر اساس فاکتور فروشگاه
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReturnSourceType('direct');
                    setSelectedInvoiceId('');
                  }}
                  className={`py-2 px-3 rounded-lg font-bold transition-colors cursor-pointer ${
                    returnSourceType === 'direct'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  مرجوعی مستقیم از کاتالوگ کالاها
                </button>
              </div>

              {/* Invoice Selection Mode */}
              {returnSourceType === 'invoice' && (
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
                  <label className="block text-xs font-bold text-slate-200">
                    جستجو و انتخاب فاکتور فروشگاه:
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="جستجوی فاکتورهای فروشگاه (شماره فاکتور، نام مشتری یا نام کالا)..."
                      value={invoiceSearchQuery}
                      onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {matchingInvoices.length === 0 ? (
                      <div className="text-center py-4 text-xs text-slate-500">
                        فاکتور فروشگاهی با این مشخصات یافت نشد (فاکتورهای صرفاً بوفه یا بازی در این بخش نمایش داده نمی‌شوند).
                      </div>
                    ) : (
                      matchingInvoices.map((inv) => {
                        const isSelected = selectedInvoiceId === inv.id;
                        const storeItems = inv.itemsSnapshot.filter(isStoreItem);
                        return (
                          <div
                            key={inv.id}
                            onClick={() => handleSelectInvoice(inv)}
                            className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between ${
                              isSelected
                                ? 'bg-rose-950/30 border-rose-500/50 text-white ring-1 ring-rose-500/30'
                                : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700 text-slate-300'
                            }`}
                          >
                            <div>
                              <div className="font-bold flex items-center gap-2">
                                <span className="font-mono text-amber-400">#{toPersianDigits(inv.invoiceNumber)}</span>
                                <span>{inv.customerName}</span>
                                {inv.customerCode && (
                                  <span className="text-[10px] text-slate-400 font-mono">(کد: {toPersianDigits(inv.customerCode)})</span>
                                )}
                                <span className="text-[10px] bg-rose-500/15 text-rose-300 border border-rose-500/30 px-1.5 py-0.2 rounded font-sans font-medium">
                                  فروشگاه
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                اقلام فروشگاه: {storeItems.map((i) => `${i.name} (${toPersianDigits(i.quantity)})`).join('، ')}
                              </div>
                            </div>

                            <div className="text-left font-mono shrink-0">
                              <span className="text-emerald-400 font-bold block">{formatToman(inv.paidAmount)}</span>
                              <span className="text-[10px] text-slate-500">{toPersianDigits(inv.date)}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {selectedInvoice && (
                    <div className="pt-2 border-t border-slate-800">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-slate-200">
                          انتخاب کالای فروشگاه از این فاکتور برای مرجوعی:
                        </label>
                        <span className="text-[10px] text-amber-400 font-mono">
                          {toPersianDigits(selectedInvoice.itemsSnapshot.filter(isStoreItem).length)} قلم فروشگاهی
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedInvoice.itemsSnapshot.filter(isStoreItem).map((item) => {
                          const matchedProduct = products.find(
                            (p) => p.id === item.itemId || p.name === item.name
                          );
                          const isItemSelected = selectedProductId === (matchedProduct?.id || item.itemId);

                          return (
                            <div
                              key={item.id}
                              onClick={() => {
                                if (matchedProduct) {
                                  setSelectedProductId(matchedProduct.id);
                                }
                                setIsAmountManuallySet(false);
                              }}
                              className={`p-2 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between ${
                                isItemSelected
                                  ? 'bg-rose-900/30 border-rose-500 text-white shadow-sm'
                                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <div>
                                <div className="font-bold truncate max-w-[150px]">{item.name}</div>
                                <div className="text-[10px] text-slate-400">
                                  خریداری شده: {toPersianDigits(item.quantity)} عدد
                                </div>
                              </div>
                              <div className="font-mono text-amber-400 font-bold">
                                {formatToman(item.unitPriceSnapshot || item.totalPrice / item.quantity)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Direct Product Selection Mode */}
              {returnSourceType === 'direct' && (
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      انتخاب کالا از کاتالوگ فروشگاه:
                    </label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => {
                        setSelectedProductId(e.target.value);
                        setIsAmountManuallySet(false);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
                    >
                      {storeProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.code}) — {formatToman(p.price)} — موجودی انبار: {toPersianDigits(p.stockQuantity)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Customer info for direct return */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        مشتری ثبت‌نامی (اختیاری):
                      </label>
                      <select
                        value={selectedCustomerId}
                        onChange={(e) => {
                          setSelectedCustomerId(e.target.value);
                          const cust = customers.find((c) => c.id === e.target.value);
                          if (cust) {
                            setGuestCustomerName(`${cust.firstName} ${cust.lastName}`);
                            setGuestCustomerPhone(cust.phone);
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
                      >
                        <option value="">-- مشتری آزاد / ثبت‌نام نشده --</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.firstName} {c.lastName} (کد: {toPersianDigits(c.customerCode)}) - {toPersianDigits(c.phone)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        نام مشتری / مراجع آزاد:
                      </label>
                      <input
                        type="text"
                        placeholder="نام و نام خانوادگی مشتری..."
                        value={guestCustomerName}
                        onChange={(e) => setGuestCustomerName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Quantity & Refund Amount Calculation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    تعداد مرجوعی:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => {
                        const val = Math.max(1, parseInt(e.target.value) || 1);
                        setQuantity(val);
                        setIsAmountManuallySet(false);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-rose-500 font-bold"
                    />
                    <span className="text-xs text-slate-400 whitespace-nowrap">عدد</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-200">
                      مبلغ کل استرداد وجه (تومان):
                    </label>
                    {isAmountManuallySet && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAmountManuallySet(false);
                          setCustomRefundAmount(defaultTotalAmount);
                        }}
                        className="text-[10px] text-amber-400 hover:underline cursor-pointer"
                      >
                        بازنشانی به نرخ کالا
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formatInputNumber(effectiveRefundAmount)}
                    onChange={(e) => {
                      setIsAmountManuallySet(true);
                      setCustomRefundAmount(parseInputNumber(e.target.value));
                    }}
                    placeholder="۰"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-rose-400 focus:outline-none focus:border-rose-500 font-extrabold text-left"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    نرخ هر عدد: {formatToman(computedUnitPrice)}
                  </span>
                </div>
              </div>

              {/* Reason & Details */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      علت مرجوعی کالا:
                    </label>
                    <select
                      value={reason}
                      onChange={(e) => setReason(e.target.value as ReturnReason)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
                    >
                      <option value="customer_regret">انصراف یا تغییر نظر مشتری ↩️</option>
                      <option value="defective">خرابی یا عیب فنی کالا 🛠️</option>
                      <option value="exchange">تعویض با کالای دیگر 🔄</option>
                      <option value="wrong_entry">اشتباه در ثبت صندوق ⚠️</option>
                      <option value="other">سایر دلایل 📝</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      روش پرداخت استرداد وجه:
                    </label>
                    <select
                      value={refundMethod}
                      onChange={(e) => setRefundMethod(e.target.value as PaymentMethod)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
                    >
                      <option value="cash">نقدی (پرداخت از صندوق) 💵</option>
                      <option value="pos">کارتخوان (POS) 💳</option>
                      <option value="transfer">کارت به کارت / انتقال بانکی 🏦</option>
                      <option value="credit">بستانکاری / کسر از بدهی مشتری 📑</option>
                    </select>
                  </div>
                </div>

                {refundMethod === 'pos' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      دستگاه کارتخوان:
                    </label>
                    <select
                      value={selectedPosDeviceId}
                      onChange={(e) => setSelectedPosDeviceId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
                    >
                      {posDevices.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.bankName})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    توضیحات و جزئیات علت مرجوعی (اختیاری):
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: دکمه کنترل ماشین شارژی کار نمی‌کرد، کالا با جعبه سالم بازگردانده شد..."
                    value={reasonDescription}
                    onChange={(e) => setReasonDescription(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500"
                  />
                </div>

                {/* Restock checkbox */}
                <div className="pt-2 border-t border-slate-800">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={restockInventory}
                      onChange={(e) => setRestockInventory(e.target.checked)}
                      className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 bg-slate-900 border-slate-700"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-100 block">
                        افزودن مجدد کالا به موجودی انبار فروشگاه (+{toPersianDigits(quantity)} عدد)
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        در صورت اسقاطی یا خراب بودن کالا که قابل فروش مجدد نیست، این تیک را بردارید.
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                انصراف
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSubmitReturn(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>ثبت مرجوعی</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitReturn(true)}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-md shadow-rose-600/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>ثبت و چاپ رسید</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
