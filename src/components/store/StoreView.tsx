import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Plus,
  Edit,
  Trash2,
  Package,
  AlertTriangle,
  Search,
  ShoppingCart,
  CreditCard,
  Banknote,
  Landmark,
  BookOpen,
  User,
  Check,
  X,
  Printer,
  Sparkles,
  Layers,
  ArrowRight,
  Minus,
  Percent,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, ProductCategory, PaymentMethod } from '../../types';
import { formatToman, toPersianDigits, formatInputNumber, parseInputNumber } from '../../utils/formatters';
import { StoreReturnsTab } from './StoreReturnsTab';

export const StoreView: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    customers,
    posDevices,
    quickDirectSale,
    storeReturns,
    openModal,
    showConfirmDialog,
    showToast,
    canAccess,
  } = useApp();

  // Tab state: 'catalog' | 'returns'
  const [activeStoreTab, setActiveStoreTab] = useState<'catalog' | 'returns'>('catalog');

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // New product form state
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('toys');
  const [newPrice, setNewPrice] = useState<number>(150000);
  const [newCostPrice, setNewCostPrice] = useState<number>(80000);
  const [newStock, setNewStock] = useState<number>(20);

  // Store POS / Cart state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [cartCustomerType, setCartCustomerType] = useState<'guest' | 'registered'>('guest');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pos');
  const [selectedPosDeviceId, setSelectedPosDeviceId] = useState<string>('');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [cartNotes, setCartNotes] = useState('');
  const [isSubmittingSale, setIsSubmittingSale] = useState(false);

  // Categories configuration for Store
  const storeCategories: { id: string; label: string; icon: string }[] = [
    { id: 'all', label: 'همه محصولات', icon: '🛍️' },
    { id: 'toys', label: 'اسباب‌بازی و عروسک', icon: '🧸' },
    { id: 'figures', label: 'اکشن فیگور و ماکت', icon: '🦸' },
    { id: 'boardgames', label: 'بازی فکری و بردگیم', icon: '🎲' },
    { id: 'accessories', label: 'اکسسوری و یادگاری', icon: '✨' },
  ];

  const categoryTitles: Record<string, string> = {
    toys: 'اسباب‌بازی و عروسک',
    figures: 'اکشن فیگور و ماکت',
    boardgames: 'بازی فکری و بردگیم',
    accessories: 'اکسسوری و یادگاری',
    drinks: 'نوشیدنی‌ها',
    snacks: 'تنقلات و اسنک',
    ice_cream: 'بستنی و دسر',
    meals: 'غذای گرم',
  };

  // Filter store products (items with department: 'store' or belonging to store categories)
  const storeProducts = useMemo(() => {
    return products.filter((p) => {
      // Must be store department or a merchandise category
      const isStoreItem =
        p.department === 'store' ||
        ['toys', 'figures', 'boardgames', 'accessories'].includes(p.category);
      return isStoreItem;
    });
  }, [products]);

  // Filtered products based on search, category and stock
  const filteredProducts = useMemo(() => {
    return storeProducts.filter((p) => {
      // Category filter
      if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }

      // Stock status filter
      if (stockFilter === 'in_stock' && p.stockQuantity <= 0) return false;
      if (stockFilter === 'low_stock' && (p.stockQuantity > 15 || p.stockQuantity <= 0)) return false;
      if (stockFilter === 'out_of_stock' && p.stockQuantity > 0) return false;

      // Search term
      if (searchTerm) {
        const q = searchTerm.toLowerCase().trim();
        return (
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          (p.categoryTitle && p.categoryTitle.toLowerCase().includes(q))
        );
      }

      return true;
    });
  }, [storeProducts, selectedCategory, stockFilter, searchTerm]);

  // Key stats
  const totalItemsCount = storeProducts.length;
  const totalStockUnits = storeProducts.reduce((sum, p) => sum + Math.max(0, p.stockQuantity), 0);
  const totalRetailValue = storeProducts.reduce(
    (sum, p) => sum + Math.max(0, p.stockQuantity) * p.price,
    0
  );
  const lowStockCount = storeProducts.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= 10).length;
  const outOfStockCount = storeProducts.filter((p) => p.stockQuantity <= 0).length;

  // Cart calculations
  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const effectiveDiscount = Math.min(cartSubtotal, Math.max(0, discountAmount));
  const cartFinalTotal = Math.max(0, cartSubtotal - effectiveDiscount);
  const totalCartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Selected customer for cart
  const selectedCustomer = useMemo(() => {
    if (!selectedCustomerId) return null;
    return customers.find((c) => c.id === selectedCustomerId) || null;
  }, [selectedCustomerId, customers]);

  // Filter customers for cart selection
  const filteredCustomers = useMemo(() => {
    if (!customerSearchQuery.trim()) return customers.slice(0, 10);
    const q = customerSearchQuery.toLowerCase();
    return customers
      .filter(
        (c) =>
          c.firstName.toLowerCase().includes(q) ||
          c.lastName.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          (c.customerCode && c.customerCode.toString().includes(q))
      )
      .slice(0, 10);
  }, [customers, customerSearchQuery]);

  // Quick stock change
  const handleQuickStock = (product: Product, delta: number) => {
    const updatedStock = Math.max(0, product.stockQuantity + delta);
    updateProduct({
      ...product,
      stockQuantity: updatedStock,
    });
  };

  // Add to cart
  const handleAddToCart = (product: Product, qty: number = 1) => {
    if (product.stockQuantity <= 0) {
      showToast('موجودی این کالا در انبار به اتمام رسیده است.', 'warning');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity + qty > product.stockQuantity) {
          showToast(`تنها ${toPersianDigits(product.stockQuantity)} عدد از این کالا در انبار موجود است.`, 'warning');
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + qty } : item
        );
      } else {
        return [...prev, { product, quantity: qty }];
      }
    });

    showToast(`«${product.name}» به سبد فروشگاه افزوده شد.`);
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            if (newQty > item.product.stockQuantity) {
              showToast(`حداکثر موجودی انبار ${toPersianDigits(item.product.stockQuantity)} عدد است.`, 'warning');
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
    });
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  // Submit Direct Store POS Sale
  const handleExecuteCheckout = (shouldPrintReceipt: boolean) => {
    if (cart.length === 0) {
      showToast('سبد فروش خالی است.', 'warning');
      return;
    }

    if (paymentMethod === 'credit' && !selectedCustomerId) {
      showToast('برای ثبت نسیه (حساب دفتری)، انتخاب مشتری از لیست الزامی است.', 'error');
      return;
    }

    try {
      setIsSubmittingSale(true);

      const itemsPayload = cart.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        quantity: i.quantity,
        unitPrice: i.product.price,
        unit: 'عدد',
      }));

      const activePosDevice =
        posDevices.find((p) => p.id === selectedPosDeviceId) ||
        posDevices.find((p) => p.isDefault) ||
        posDevices[0];

      const paidAmount = paymentMethod === 'credit' ? 0 : cartFinalTotal;

      const createdInvoice = quickDirectSale(
        itemsPayload,
        paymentMethod,
        paidAmount,
        selectedCustomerId || undefined,
        selectedCustomer
          ? `${selectedCustomer.firstName} ${selectedCustomer.lastName}`
          : 'مشتری آزاد فروشگاه',
        selectedCustomer?.phone,
        paymentMethod === 'pos' ? activePosDevice?.id : undefined,
        cartNotes || 'فروش مستقیم غرفه فروشگاه',
        effectiveDiscount
      );

      // Reset cart
      setCart([]);
      setDiscountAmount(0);
      setCartNotes('');
      setIsCartOpen(false);

      showToast(`فاکتور فروشگاه #${createdInvoice.invoiceNumber} با موفقیت صادر شد.`, 'success');

      if (shouldPrintReceipt) {
        openModal('print_invoice', { invoiceId: createdInvoice.id });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطا در ثبت فروش';
      showToast(msg, 'error');
    } finally {
      setIsSubmittingSale(false);
    }
  };

  // Create Product handler
  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const generatedCode =
      newCode.trim() || `S-${300 + storeProducts.length + 1}`;

    addProduct({
      code: generatedCode,
      name: newName.trim(),
      category: newCategory,
      categoryTitle: categoryTitles[newCategory] || 'کالای فروشگاه',
      price: newPrice,
      costPrice: newCostPrice,
      stockQuantity: newStock,
      isActive: true,
      isFrequent: true,
      department: 'store',
    });

    setNewName('');
    setNewCode('');
    setShowAddModal(false);
  };

  // Edit Product handler
  const handleUpdateProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;

    updateProduct(editingProduct);
    setEditingProduct(null);
  };

  const handleDeleteProductConfirm = (product: Product) => {
    showConfirmDialog({
      title: 'حذف کالای فروشگاه',
      message: `آیا از حذف کالای «${product.name}» (کد ${product.code}) اطمینان دارید؟`,
      confirmText: 'حذف کالا',
      isDestructive: true,
      onConfirm: () => {
        deleteProduct(product.id);
      },
    });
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 shadow-inner">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-100">فروشگاه، اسباب‌بازی و هدایای شهربازی</h2>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                بخش فروشگاهی و غرفه جوایز
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              مدیریت کالاها، کنترل موجودی انبار، نرخ‌گذاری و صندوق فروش مستقیم (POS) با چاپ فاکتور
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Open Store POS Drawer */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold transition-all border border-slate-700 shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 text-amber-400" />
            <span>صندوق فروش مستقیم</span>
            {totalCartItemsCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-black flex items-center justify-center animate-pulse">
                {toPersianDigits(totalCartItemsCount)}
              </span>
            )}
          </button>

          {canAccess(['admin', 'manager']) && (
            <button
              onClick={() => {
                setNewCode(`S-${300 + storeProducts.length + 1}`);
                setShowAddModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>افزودن کالای جدید</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs for Store */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 flex-wrap">
        <button
          onClick={() => setActiveStoreTab('catalog')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeStoreTab === 'catalog'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>کاتالوگ کالاها و موجودی انبار</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              activeStoreTab === 'catalog'
                ? 'bg-slate-950/20 text-slate-950'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {toPersianDigits(totalItemsCount)}
          </span>
        </button>

        <button
          onClick={() => setActiveStoreTab('returns')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeStoreTab === 'returns'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          <span>بخش مرجوعی کالا و فاکتورها</span>
          {storeReturns.length > 0 && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                activeStoreTab === 'returns'
                  ? 'bg-white/20 text-white'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {toPersianDigits(storeReturns.length)}
            </span>
          )}
        </button>
      </div>

      {activeStoreTab === 'returns' ? (
        <StoreReturnsTab />
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">تنوع اقلام فروشگاه</div>
            <div className="text-base font-bold text-slate-100 mt-0.5">
              {toPersianDigits(totalItemsCount)} <span className="text-[11px] font-normal text-slate-400">مدل کالا</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">کل موجودی فیزیکی انبار</div>
            <div className="text-base font-bold text-emerald-400 mt-0.5">
              {toPersianDigits(totalStockUnits)} <span className="text-[11px] font-normal text-slate-400">عدد</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">ارزش ریالی موجودی فروشگاه</div>
            <div className="text-base font-bold text-purple-400 mt-0.5 font-mono">
              {formatToman(totalRetailValue)}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              outOfStockCount > 0
                ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                : lowStockCount > 0
                ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                : 'bg-slate-800 border border-slate-700 text-slate-400'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">نیازمند شارژ انبار</div>
            <div className="text-base font-bold text-slate-100 mt-0.5">
              {outOfStockCount > 0 ? (
                <span className="text-rose-400 font-bold">{toPersianDigits(outOfStockCount)} ناموجود</span>
              ) : lowStockCount > 0 ? (
                <span className="text-amber-400 font-bold">{toPersianDigits(lowStockCount)} رو به اتمام</span>
              ) : (
                <span className="text-emerald-400 text-xs">موجودی کامل است</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            {storeCategories.map((cat) => {
              const count =
                cat.id === 'all'
                  ? storeProducts.length
                  : storeProducts.filter((p) => p.category === cat.id).length;
              const isSelected = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-slate-100 border border-slate-800'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] ${
                      isSelected ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    {toPersianDigits(count)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Stock Filter Pills */}
          <div className="flex items-center gap-1 shrink-0 text-[11px]">
            <span className="text-slate-400 ml-1">وضعیت:</span>
            {[
              { id: 'all', label: 'همه' },
              { id: 'in_stock', label: 'موجود' },
              { id: 'low_stock', label: 'رو به اتمام' },
              { id: 'out_of_stock', label: 'ناموجود' },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setStockFilter(st.id as typeof stockFilter)}
                className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                  stockFilter === st.id
                    ? 'bg-slate-700 text-slate-100 font-bold border border-slate-600'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="جستجوی نام کالا، بارکد یا کد شناسایی (مانند S-301)..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <Package className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-300">هیچ کالایی با مشخصات مورد نظر یافت نشد</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            می‌توانید فیلترها را ریست کنید یا با کلیک روی «افزودن کالای جدید» اولین کالای فروشگاه را ثبت نمایید.
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('all');
              setStockFilter('all');
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition-colors cursor-pointer"
          >
            پاک کردن فیلترها
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredProducts.map((product) => {
            const isOutOfStock = product.stockQuantity <= 0;
            const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= 10;
            const cartItem = cart.find((i) => i.product.id === product.id);

            return (
              <div
                key={product.id}
                className={`bg-slate-900 border rounded-2xl p-4 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:border-slate-700 ${
                  isOutOfStock
                    ? 'border-rose-500/20 opacity-80'
                    : isLowStock
                    ? 'border-amber-500/30'
                    : 'border-slate-800'
                }`}
              >
                <div>
                  {/* Top line badges */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[11px] font-bold text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {product.code}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        product.category === 'figures'
                          ? 'bg-purple-500/10 text-purple-300 border border-purple-500/30'
                          : product.category === 'boardgames'
                          ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30'
                          : product.category === 'accessories'
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {product.categoryTitle || categoryTitles[product.category] || 'کالای فروشگاه'}
                    </span>
                  </div>

                  {/* Name */}
                  <h3 className="text-sm font-bold text-slate-100 line-clamp-2 min-h-[2.5rem]">
                    {product.name}
                  </h3>

                  {/* Price */}
                  <div className="mt-3 flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 ml-1">قیمت فروش:</span>
                      <span className="text-base font-extrabold text-amber-400 font-mono">
                        {formatToman(product.price)}
                      </span>
                    </div>
                    {product.costPrice && canAccess(['admin', 'manager']) && (
                      <div className="text-[10px] text-slate-500 font-mono" title="قیمت خرید">
                        خرید: {formatToman(product.costPrice)}
                      </div>
                    )}
                  </div>

                  {/* Stock Status Badge */}
                  <div className="mt-2.5 flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
                    <span className="text-slate-400 text-[11px]">موجودی انبار:</span>
                    <div className="flex items-center gap-1.5">
                      {isOutOfStock ? (
                        <span className="text-rose-400 font-bold text-[11px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          ناموجود
                        </span>
                      ) : isLowStock ? (
                        <span className="text-amber-400 font-bold text-[11px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          {toPersianDigits(product.stockQuantity)} عدد (محدود)
                        </span>
                      ) : (
                        <span className="text-emerald-400 font-bold text-[11px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {toPersianDigits(product.stockQuantity)} عدد
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quick stock adjustment controls (admin/manager) */}
                  {canAccess(['admin', 'manager']) && (
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                      <span>تغییر سریع موجودی:</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleQuickStock(product, -1)}
                          disabled={product.stockQuantity <= 0}
                          className="w-5 h-5 rounded bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer text-xs"
                          title="کاهش ۱ عدد"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickStock(product, 1)}
                          className="w-5 h-5 rounded bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-300 flex items-center justify-center transition-colors cursor-pointer text-xs"
                          title="افزایش ۱ عدد"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickStock(product, 5)}
                          className="px-1.5 h-5 rounded bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-300 text-[10px] flex items-center justify-center transition-colors cursor-pointer font-mono"
                          title="شارژ ۵ عدد"
                        >
                          +۵
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Card Actions */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {canAccess(['admin', 'manager']) && (
                      <>
                        <button
                          onClick={() => setEditingProduct(product)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors cursor-pointer"
                          title="ویرایش کالا"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProductConfirm(product)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                          title="حذف کالا"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    onClick={() => handleAddToCart(product, 1)}
                    disabled={isOutOfStock}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isOutOfStock
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : cartItem
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-sm'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm'
                    }`}
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>{cartItem ? `در سبد (${toPersianDigits(cartItem.quantity)})` : 'افزودن به سبد'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  )}

      {/* Direct Store POS Drawer / Modal */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">صندوق فروش مستقیم فروشگاه</h3>
                  <p className="text-xs text-slate-400">
                    صدور فاکتور آنی برای مشتری آزاد یا ثبت در حساب دفتری مشتریان عضو
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1 py-4 space-y-4 pr-1">
              {/* Cart Items List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-300">
                    اقلام سبد خرید ({toPersianDigits(cart.length)} قلم کالا):
                  </span>
                  {cart.length > 0 && (
                    <button
                      onClick={() => setCart([])}
                      className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                    >
                      خالی کردن سبد
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="p-6 text-center border border-dashed border-slate-800 rounded-xl bg-slate-950/40 text-slate-400 text-xs">
                    سبد خرید در حال حاضر خالی است. از میان کارت‌های کالا گزینه «افزودن به سبد» را انتخاب کنید.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cart.map((item) => (
                      <div
                        key={item.product.id}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex-1">
                          <div className="font-bold text-slate-100">{item.product.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                            هر عدد {formatToman(item.product.price)}
                          </div>
                        </div>

                        {/* Quantity Counter */}
                        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => handleUpdateCartQty(item.product.id, -1)}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center font-bold text-slate-100 font-mono">
                            {toPersianDigits(item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateCartQty(item.product.id, 1)}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-300 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Total Price & Delete */}
                        <div className="text-left font-mono font-bold text-amber-400 min-w-[5rem]">
                          {formatToman(item.product.price * item.quantity)}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(item.product.id)}
                          className="text-slate-500 hover:text-rose-400 p-1"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Customer Selector */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-amber-400" />
                    مشخصات خریدار:
                  </span>
                  <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setCartCustomerType('guest');
                        setSelectedCustomerId('');
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        cartCustomerType === 'guest'
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      مشتری آزاد
                    </button>
                    <button
                      type="button"
                      onClick={() => setCartCustomerType('registered')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        cartCustomerType === 'registered'
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      مشتری عضو باشگاه
                    </button>
                  </div>
                </div>

                {cartCustomerType === 'registered' && (
                  <div className="space-y-2 pt-1 animate-in fade-in">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={customerSearchQuery}
                        onChange={(e) => setCustomerSearchQuery(e.target.value)}
                        placeholder="جستجوی نام مشتری، تلفن یا کد اشتراک..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    {/* Customer Picker List */}
                    <div className="max-h-36 overflow-y-auto space-y-1 border border-slate-800 rounded-lg p-1 bg-slate-900/60">
                      {filteredCustomers.map((cust) => {
                        const isChosen = selectedCustomerId === cust.id;
                        return (
                          <button
                            key={cust.id}
                            type="button"
                            onClick={() => setSelectedCustomerId(cust.id)}
                            className={`w-full flex items-center justify-between p-2 rounded-md text-right text-xs transition-colors cursor-pointer ${
                              isChosen
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                                : 'hover:bg-slate-800 text-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold">
                                {cust.firstName} {cust.lastName}
                              </span>
                              {cust.customerCode && (
                                <span className="font-mono text-[10px] text-slate-400 bg-slate-950 px-1 rounded">
                                  کد #{toPersianDigits(cust.customerCode)}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {cust.balanceDebt > 0 ? (
                                <span className="text-rose-400 font-bold">
                                  بدهی فعلی: {formatToman(cust.balanceDebt)}
                                </span>
                              ) : (
                                <span>{cust.phone}</span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedCustomer && (
                      <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs flex items-center justify-between">
                        <div className="text-amber-300">
                          مشتری انتخاب‌شده:{' '}
                          <span className="font-bold text-slate-100">
                            {selectedCustomer.firstName} {selectedCustomer.lastName}
                          </span>{' '}
                          (کد #{selectedCustomer.customerCode || '---'})
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCustomerId('')}
                          className="text-slate-400 hover:text-slate-200 text-[11px]"
                        >
                          تغییر
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">روش پرداخت وجه:</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {[
                    { id: 'pos', label: 'کارتخوان (POS)', icon: CreditCard, color: 'text-blue-400' },
                    { id: 'cash', label: 'وجه نقد', icon: Banknote, color: 'text-emerald-400' },
                    { id: 'transfer', label: 'کارت به کارت', icon: Landmark, color: 'text-purple-400' },
                    { id: 'credit', label: 'نسیه (دفتری)', icon: BookOpen, color: 'text-amber-400' },
                  ].map((m) => {
                    const isSelected = paymentMethod === m.id;
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500 text-slate-100 font-bold shadow-md'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${m.color}`} />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* If POS selected, show card reader choice */}
                {paymentMethod === 'pos' && posDevices.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">دستگاه کارتخوان:</span>
                    <select
                      value={selectedPosDeviceId || posDevices.find((d) => d.isDefault)?.id || posDevices[0].id}
                      onChange={(e) => setSelectedPosDeviceId(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
                    >
                      {posDevices.map((dev) => (
                        <option key={dev.id} value={dev.id}>
                          {dev.name} ({dev.bankName}) {dev.isDefault ? '★ پیش‌فرض' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* If Credit selected, show warning */}
                {paymentMethod === 'credit' && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4" />
                      ثبت در دفتر حساب نسیه مشتری
                    </div>
                    <p className="text-[11px] text-amber-200/80">
                      مبلغ نهایی این فاکتور ({formatToman(cartFinalTotal)}) به صورت خودکار به سرفصل بدهی دفتری
                      مشتری افزوده شده و در باشگاه مشتریان و گزارش بدهکاران ثبت می‌گردد.
                    </p>
                  </div>
                )}
              </div>

              {/* Discount Input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-slate-400">مبلغ تخفیف (تومان):</label>
                    {discountAmount > 0 && (
                      <span className="text-[11px] font-mono text-rose-400 font-bold">
                        {formatToman(discountAmount)}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={formatInputNumber(discountAmount)}
                      onChange={(e) => setDiscountAmount(parseInputNumber(e.target.value))}
                      placeholder="۰"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-8 pl-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                    <Percent className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">یادداشت فاکتور (اختیاری):</label>
                  <input
                    type="text"
                    value={cartNotes}
                    onChange={(e) => setCartNotes(e.target.value)}
                    placeholder="مثال: تحویل داده شد..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Order Summary Box */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>جمع کل اقلام:</span>
                  <span className="font-mono">{formatToman(cartSubtotal)}</span>
                </div>
                {effectiveDiscount > 0 && (
                  <div className="flex justify-between text-rose-400">
                    <span>تخفیف ویژه:</span>
                    <span className="font-mono">- {formatToman(effectiveDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-slate-100 pt-2 border-t border-slate-800">
                  <span>مبلغ نهایی قابل پرداخت:</span>
                  <span className="font-mono text-amber-400 text-base">{formatToman(cartFinalTotal)}</span>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs transition-colors cursor-pointer"
              >
                انصراف و بستن
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={cart.length === 0 || isSubmittingSale}
                  onClick={() => handleExecuteCheckout(false)}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                >
                  ثبت فاکتور بدون چاپ
                </button>

                <button
                  type="button"
                  disabled={cart.length === 0 || isSubmittingSale}
                  onClick={() => handleExecuteCheckout(true)}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-lg transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>ثبت و چاپ فاکتور</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">افزودن کالای جدید به فروشگاه</h3>
                  <p className="text-[11px] text-slate-400">ثبت اسباب‌بازی، عروسک، فیگور یا اکسسوری در سیستم</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-200 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-3.5 pt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 mb-1">نام کالا *</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="مثال: فیگور بتمن اورجینال"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">کد کالا / بارکد *</label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="مثال: S-309"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">دسته‌بندی کالا</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    <option value="toys">اسباب‌بازی و عروسک</option>
                    <option value="figures">اکشن فیگور و ماکت</option>
                    <option value="boardgames">بازی فکری و بردگیم</option>
                    <option value="accessories">اکسسوری و یادگاری</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-slate-300">قیمت فروش (تومان) *</label>
                    {newPrice > 0 && (
                      <span className="text-[11px] font-mono text-amber-400 font-bold">
                        {formatToman(newPrice)}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={formatInputNumber(newPrice)}
                    onChange={(e) => setNewPrice(parseInputNumber(e.target.value))}
                    placeholder="۰"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-slate-300">قیمت تمام‌شده / خرید (تومان)</label>
                    {newCostPrice > 0 && (
                      <span className="text-[11px] font-mono text-slate-400">
                        {formatToman(newCostPrice)}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formatInputNumber(newCostPrice)}
                    onChange={(e) => setNewCostPrice(parseInputNumber(e.target.value))}
                    placeholder="۰"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 mb-1">موجودی اولیه انبار (عدد) *</label>
                  <input
                    type="number"
                    required
                    value={newStock}
                    onChange={(e) => setNewStock(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 text-xs transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  افزودن کالا به فروشگاه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">ویرایش مشخصات کالا</h3>
                  <p className="text-[11px] text-slate-400 font-mono">{editingProduct.code}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-slate-400 hover:text-slate-200 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateProductSubmit} className="space-y-3.5 pt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 mb-1">نام کالا *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">کد کالا / بارکد *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.code}
                    onChange={(e) => setEditingProduct({ ...editingProduct, code: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">دسته‌بندی</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as ProductCategory,
                        categoryTitle: categoryTitles[e.target.value] || editingProduct.categoryTitle,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    <option value="toys">اسباب‌بازی و عروسک</option>
                    <option value="figures">اکشن فیگور و ماکت</option>
                    <option value="boardgames">بازی فکری و بردگیم</option>
                    <option value="accessories">اکسسوری و یادگاری</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-slate-300">قیمت فروش (تومان) *</label>
                    {editingProduct.price > 0 && (
                      <span className="text-[11px] font-mono text-amber-400 font-bold">
                        {formatToman(editingProduct.price)}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={formatInputNumber(editingProduct.price)}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: parseInputNumber(e.target.value),
                      })
                    }
                    placeholder="۰"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-slate-300">قیمت خرید (تومان)</label>
                    {(editingProduct.costPrice || 0) > 0 && (
                      <span className="text-[11px] font-mono text-slate-400">
                        {formatToman(editingProduct.costPrice || 0)}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formatInputNumber(editingProduct.costPrice || 0)}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        costPrice: parseInputNumber(e.target.value),
                      })
                    }
                    placeholder="۰"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 mb-1">موجودی انبار (عدد) *</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.stockQuantity}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stockQuantity: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 text-xs transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  ذخیره تغییرات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
