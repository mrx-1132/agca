import React, { useState } from 'react';
import { X, Coffee, Plus, ShoppingBag, Minus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { formatToman, toPersianDigits } from '../../utils/formatters';

interface Props {
  sessionId: string;
}

export const AddSnackModal: React.FC<Props> = ({ sessionId }) => {
  const { closeModal, products, addProductToSession, sessions } = useApp();
  const session = sessions.find((s) => s.id === sessionId);

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredProducts = products
    .filter((p) => p.isActive)
    .filter((p) => (selectedCategory === 'all' ? true : p.category === selectedCategory));

  const updateQuantity = (productId: string, delta: number) => {
    setQuantities((prev) => {
      const current = prev[productId] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [productId]: next };
    });
  };

  const handleQuickAddSingle = (product: Product) => {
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
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">افزودن خوراکی و محصولات بوفه</h2>
            <p className="text-xs text-slate-400">
              جلسه: <span className="text-amber-400 font-semibold">{session?.customerName}</span> (شناسه #{session?.sessionIdNumber})
            </p>
          </div>
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3 shrink-0">
          {[
            { id: 'all', label: 'همه اقلام' },
            { id: 'snacks', label: 'تنقلات و اسنک' },
            { id: 'drinks', label: 'نوشیدنی‌ها' },
            { id: 'ice_cream', label: 'بستنی و دسر' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1 text-xs rounded-lg font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto flex-1 pr-1">
          {filteredProducts.map((product) => {
            const qty = quantities[product.id] || 0;
            return (
              <div
                key={product.id}
                className="p-3 rounded-xl border border-slate-800 bg-slate-950/60 hover:border-slate-700 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100 leading-snug">
                      {product.name}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono shrink-0 ${
                        product.isUnlimited
                          ? 'bg-cyan-500/10 text-cyan-300 font-bold border border-cyan-500/20'
                          : product.stockQuantity <= 0
                          ? 'bg-rose-500/10 text-rose-400 font-bold border border-rose-500/20'
                          : 'bg-slate-900 text-slate-400'
                      }`}
                    >
                      {product.isUnlimited
                        ? 'موجودی: بی‌نهایت (∞)'
                        : product.stockQuantity <= 0
                        ? 'ناموجود (۰ عدد)'
                        : `موجودی: ${toPersianDigits(product.stockQuantity)}`}
                    </span>
                  </div>
                  <div className="text-xs font-mono font-bold text-amber-400 mt-1">
                    {formatToman(product.price)}
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-900 flex items-center justify-between">
                  <button
                    type="button"
                    disabled={!product.isUnlimited && product.stockQuantity <= 0}
                    onClick={() => handleQuickAddSingle(product)}
                    className="text-[11px] font-semibold text-slate-300 hover:text-amber-400 bg-slate-900 hover:bg-slate-800 px-2 py-1 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    + ۱ عدد سریع
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={qty <= 0}
                      onClick={() => updateQuantity(product.id, -1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs disabled:opacity-30"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold text-slate-100 font-mono">
                      {toPersianDigits(qty)}
                    </span>
                    <button
                      type="button"
                      disabled={!product.isUnlimited && product.stockQuantity <= qty}
                      onClick={() => updateQuantity(product.id, 1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-slate-800 shrink-0 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400">جمع سفارش انتخابی:</div>
            <div className="text-sm font-bold text-emerald-400 font-mono">
              {formatToman(totalSelectedPrice)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={closeModal}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={totalSelectedPrice <= 0}
              onClick={handleAddAllSelected}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors disabled:opacity-40 flex items-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>ثبت اقلام انتخابی</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
