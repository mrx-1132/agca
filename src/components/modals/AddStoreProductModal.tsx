import React, { useState, useMemo } from 'react';
import { X, ShoppingBag, Plus, Minus, Search, Package, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { formatToman, toPersianDigits } from '../../utils/formatters';

interface Props {
  sessionId: string;
}

export const AddStoreProductModal: React.FC<Props> = ({ sessionId }) => {
  const { closeModal, products, addProductToSession, sessions, showToast } = useApp();
  const session = sessions.find((s) => s.id === sessionId);

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Store merchandise categories
  const categories = [
    { id: 'all', label: 'همه کالاهای فروشگاه', icon: '🛍️' },
    { id: 'toys', label: 'اسباب‌بازی و عروسک', icon: '🧸' },
    { id: 'figures', label: 'اکشن فیگور و ماکت', icon: '🦸' },
    { id: 'boardgames', label: 'بازی فکری و بردگیم', icon: '🎲' },
    { id: 'accessories', label: 'اکسسوری و یادگاری', icon: '✨' },
  ];

  // Filter store products (toys, figures, boardgames, accessories or department === 'store')
  const storeProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      const isStore =
        p.department === 'store' ||
        ['toys', 'figures', 'boardgames', 'accessories'].includes(p.category);
      if (!isStore) return false;

      if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          (p.categoryTitle && p.categoryTitle.toLowerCase().includes(q))
        );
      }

      return true;
    });
  }, [products, selectedCategory, searchQuery]);

  const updateQuantity = (product: Product, delta: number) => {
    setQuantities((prev) => {
      const current = prev[product.id] || 0;
      const next = Math.max(0, current + delta);
      if (next > product.stockQuantity && !product.isUnlimited) {
        showToast(
          `حداکثر موجودی کالای «${product.name}» در انبار ${toPersianDigits(product.stockQuantity)} عدد است.`,
          'warning'
        );
        return prev;
      }
      return { ...prev, [product.id]: next };
    });
  };

  const handleQuickAddSingle = (product: Product) => {
    if (product.stockQuantity <= 0 && !product.isUnlimited) {
      showToast('موجودی این کالا در انبار به اتمام رسیده است.', 'warning');
      return;
    }
    addProductToSession(sessionId, product.id, 1);
    closeModal();
  };

  const handleAddAllSelected = () => {
    let addedCount = 0;
    Object.entries(quantities).forEach(([prodId, qty]) => {
      if (qty > 0) {
        addProductToSession(sessionId, prodId, qty);
        addedCount++;
      }
    });
    if (addedCount > 0) {
      closeModal();
    }
  };

  const totalSelectedPrice = Object.entries(quantities).reduce((sum, [prodId, qty]) => {
    if (qty <= 0) return sum;
    const prod = products.find((p) => p.id === prodId);
    return sum + (prod ? prod.price * qty : 0);
  }, 0);

  const totalSelectedCount = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4 shrink-0 pr-1">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shadow-inner shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
              <span>خرید از فروشگاه و غرفه جوایز شهربازی</span>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-indigo-500/20 text-indigo-300 font-normal border border-indigo-500/30">
                افزودن به جلسه
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              مشتری: <span className="text-amber-400 font-bold">{session?.customerName}</span>{' '}
              {session?.customerCode && (
                <span className="text-indigo-300 font-mono">(کد: {toPersianDigits(session.customerCode)})</span>
              )}{' '}
              · جلسه #{session ? toPersianDigits(session.sessionIdNumber) : ''}
            </p>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="space-y-2.5 mb-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="جستجوی کالای فروشگاه بر اساس نام، کد یا دسته‌بندی..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 text-xs no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/20'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto flex-1 pr-1 pb-2">
          {storeProducts.length === 0 ? (
            <div className="col-span-2 text-center py-10 bg-slate-950/40 rounded-xl border border-slate-800/60">
              <Package className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-400">کالایی با این مشخصات در فروشگاه یافت نشد.</p>
            </div>
          ) : (
            storeProducts.map((product) => {
              const qty = quantities[product.id] || 0;
              const isOutOfStock = product.stockQuantity <= 0 && !product.isUnlimited;

              return (
                <div
                  key={product.id}
                  className={`border rounded-xl p-3 flex flex-col justify-between transition-all ${
                    qty > 0
                      ? 'bg-indigo-950/20 border-indigo-500/50 shadow-sm'
                      : isOutOfStock
                      ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                      : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-slate-100 truncate">{product.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400">
                          <span className="font-mono bg-slate-800/60 px-1 py-0.2 rounded text-slate-300">
                            {product.code}
                          </span>
                          <span>{product.categoryTitle}</span>
                        </div>
                      </div>

                      {/* Stock badge */}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${
                          isOutOfStock
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : product.stockQuantity <= 5
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {isOutOfStock
                          ? 'ناموجود'
                          : `موجودی: ${toPersianDigits(product.stockQuantity)}`}
                      </span>
                    </div>

                    <div className="text-xs font-extrabold text-amber-400 font-mono mb-2.5">
                      {formatToman(product.price)}
                    </div>
                  </div>

                  {/* Action / Stepper */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
                    <button
                      onClick={() => handleQuickAddSingle(product)}
                      disabled={isOutOfStock}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-[11px] font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      + افزودن ۱ عدد
                    </button>

                    <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-lg p-0.5">
                      <button
                        onClick={() => updateQuantity(product, -1)}
                        disabled={qty <= 0}
                        className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-slate-100 disabled:opacity-30 disabled:cursor-not-allowed rounded cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-mono font-bold text-slate-100">
                        {toPersianDigits(qty)}
                      </span>
                      <button
                        onClick={() => updateQuantity(product, 1)}
                        disabled={isOutOfStock || (!product.isUnlimited && qty >= product.stockQuantity)}
                        className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-slate-100 disabled:opacity-30 disabled:cursor-not-allowed rounded cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div>
            <span className="text-[11px] text-slate-400 block">جمع کالاهای انتخابی:</span>
            <span className="text-sm font-extrabold text-amber-400 font-mono">
              {formatToman(totalSelectedPrice)}
              {totalSelectedCount > 0 && (
                <span className="text-[11px] font-normal text-slate-400 mr-1.5">
                  ({toPersianDigits(totalSelectedCount)} عدد کالا)
                </span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={closeModal}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              انصراف
            </button>
            <button
              onClick={handleAddAllSelected}
              disabled={totalSelectedCount === 0}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white disabled:text-slate-500 text-xs font-bold transition-all shadow-md shadow-indigo-600/20 disabled:shadow-none disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>ثبت در صورتحساب جلسه</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
