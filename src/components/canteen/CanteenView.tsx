import React, { useState } from 'react';
import { Coffee, Plus, Edit, Trash2, X, Infinity, DollarSign, Package, AlertTriangle, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, ProductCategory } from '../../types';
import { formatToman, toPersianDigits, formatInputNumber, parseInputNumber } from '../../utils/formatters';

export const CanteenView: React.FC = () => {
  const { products, addProduct, updateProduct, deleteProduct, showConfirmDialog, canAccess, showToast } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // New product form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('snacks');
  const [newCostPrice, setNewCostPrice] = useState<number>(20000);
  const [newPrice, setNewPrice] = useState<number>(50000);
  const [newStock, setNewStock] = useState<number>(100);
  const [isUnlimitedStock, setIsUnlimitedStock] = useState<boolean>(false);

  const filtered = products.filter((p) => {
    if (p.department === 'store') return false;
    if (['toys', 'figures', 'boardgames', 'accessories'].includes(p.category)) return false;
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
  });

  const categoryTitles: Record<ProductCategory, string> = {
    drinks: 'نوشیدنی‌ها',
    snacks: 'تنقلات و اسنک',
    ice_cream: 'بستنی و دسر',
    meals: 'غذای گرم',
    toys: 'اسباب‌بازی و جوایز',
    figures: 'اکشن فیگور و ماکت',
    boardgames: 'بازی فکری و بردگیم',
    accessories: 'اکسسوری و یادگاری',
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    addProduct({
      code: `P-${200 + products.length + 1}`,
      name: newName.trim(),
      category: newCategory,
      categoryTitle: categoryTitles[newCategory] || 'بوفه و خوراکی',
      costPrice: Math.max(0, newCostPrice || 0),
      price: Math.max(0, newPrice || 0),
      stockQuantity: isUnlimitedStock ? 999999 : Math.max(0, newStock || 0),
      isUnlimited: isUnlimitedStock,
      isActive: true,
      isFrequent: true,
      department: 'canteen',
    });

    setNewName('');
    setNewCostPrice(20000);
    setNewPrice(50000);
    setNewStock(100);
    setIsUnlimitedStock(false);
    setShowAddForm(false);
    showToast(`کالای «${newName.trim()}» با موفقیت به بوفه افزوده شد.`);
  };

  const handleUpdateProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;

    updateProduct(editingProduct);
    setEditingProduct(null);
    showToast(`مشخصات «${editingProduct.name}» به‌روزرسانی شد.`);
  };

  const handleDeleteProduct = (product: Product) => {
    showConfirmDialog({
      title: 'حذف کالای بوفه',
      message: `آیا از حذف کالای «${product.name}» مطمئن هستید؟`,
      confirmText: 'حذف کالا',
      isDestructive: true,
      onConfirm: () => {
        deleteProduct(product.id);
      },
    });
  };

  const handleUpdateStock = (product: Product, delta: number) => {
    if (product.isUnlimited) {
      showToast('این کالا دارای موجودی نامحدود (بی‌نهایت) است.', 'info');
      return;
    }
    updateProduct({
      ...product,
      stockQuantity: Math.max(0, product.stockQuantity + delta),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Coffee className="w-5 h-5 text-amber-400" />
            مدیریت بوفه، خوراکی و محصولات شهربازی
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            فهرست اقلام تنقلات، نوشیدنی‌ها، کنترل موجودی انبار، بهای خرید و نرخ‌گذاری
          </p>
        </div>

        {canAccess(['admin', 'manager']) && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{showAddForm ? 'بستن فرم' : 'افزودن محصول جدید'}</span>
          </button>
        )}
      </div>

      {/* New Product Form Accordion */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="bg-slate-900 border border-amber-500/30 rounded-2xl p-4 sm:p-5 space-y-4 text-xs shadow-xl animate-in fade-in"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-400" />
              <span>ثبت کالای جدید برای بوفه</span>
            </div>
            <span className="text-[11px] text-slate-400">کد پیشنهادی سیستم: P-{toPersianDigits(200 + products.length + 1)}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {/* 1. Product Name */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1">نام محصول *</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="مثال: آبمیوه انبه"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
              />
            </div>

            {/* 2. Category */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1">دسته‌بندی</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-slate-200 focus:outline-none focus:border-amber-500 text-xs"
              >
                <option value="snacks">تنقلات و اسنک</option>
                <option value="drinks">نوشیدنی‌ها</option>
                <option value="ice_cream">بستنی و دسر</option>
                <option value="meals">غذای گرم</option>
                <option value="toys">اسباب‌بازی و جوایز</option>
              </select>
            </div>

            {/* 3. Cost Price (قیمت خرید) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">قیمت خرید (تومان)</label>
                <span className="text-[10px] text-slate-500">بهای تمام‌شده</span>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={newCostPrice === 0 ? '' : formatInputNumber(newCostPrice)}
                onChange={(e) => setNewCostPrice(parseInputNumber(e.target.value))}
                placeholder="۰ (اختیاری)"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
              />
            </div>

            {/* 4. Sale Price (قیمت فروش) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">قیمت فروش (تومان) *</label>
                {newPrice > newCostPrice && newCostPrice > 0 && (
                  <span className="text-[10px] text-emerald-400 font-mono" title="سود هر واحد">
                    +{(newPrice - newCostPrice).toLocaleString()} سود
                  </span>
                )}
              </div>
              <input
                type="text"
                inputMode="numeric"
                required
                value={newPrice === 0 ? '' : formatInputNumber(newPrice)}
                onChange={(e) => setNewPrice(parseInputNumber(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
              />
            </div>

            {/* 5. Stock Quantity (موجودی انبار: 0 یا بی‌نهایت) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-300 font-semibold">موجودی انبار</label>
                <button
                  type="button"
                  onClick={() => setIsUnlimitedStock(!isUnlimitedStock)}
                  className={`text-[10px] px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 cursor-pointer ${
                    isUnlimitedStock
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-amber-300'
                  }`}
                  title="موجودی نامحدود / بی‌نهایت بدون کنترل موجودی فیزیکی"
                >
                  <Infinity className="w-3 h-3" />
                  <span>{isUnlimitedStock ? 'بی‌نهایت فعال است' : 'بی‌نهایت؟'}</span>
                </button>
              </div>

              {isUnlimitedStock ? (
                <div
                  onClick={() => setIsUnlimitedStock(false)}
                  className="w-full bg-amber-500/10 border border-amber-500/40 rounded-lg px-3 py-2 text-amber-300 font-bold flex items-center justify-between cursor-pointer hover:bg-amber-500/15 transition-colors"
                  title="برای تغییر به عدد عددی کلیک کنید"
                >
                  <span className="flex items-center gap-1.5">
                    <Infinity className="w-4 h-4 text-amber-400" />
                    <span>بی‌نهایت (نامحدود)</span>
                  </span>
                  <span className="text-[10px] text-slate-400 hover:underline">تغییر</span>
                </div>
              ) : (
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    value={newStock}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '') {
                        setNewStock(0);
                      } else {
                        setNewStock(Math.max(0, parseInt(val, 10) || 0));
                      }
                    }}
                    placeholder="۰"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
                  />
                  {newStock === 0 && (
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-rose-400 font-semibold pointer-events-none">
                      (ناموجود)
                    </span>
                  )}
                </div>
              )}

              {/* Quick stock shortcuts */}
              <div className="flex items-center gap-1 mt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsUnlimitedStock(false);
                    setNewStock(0);
                  }}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                    !isUnlimitedStock && newStock === 0
                      ? 'bg-rose-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                  title="تنظیم موجودی روی صفر"
                >
                  ۰ (صفر)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsUnlimitedStock(false);
                    setNewStock(50);
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 hover:text-slate-200 text-[10px] font-mono cursor-pointer"
                >
                  ۵۰
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsUnlimitedStock(false);
                    setNewStock(100);
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 hover:text-slate-200 text-[10px] font-mono cursor-pointer"
                >
                  ۱۰۰
                </button>
                <button
                  type="button"
                  onClick={() => setIsUnlimitedStock(true)}
                  className={`px-1.5 py-0.5 rounded text-[10px] flex items-center gap-0.5 cursor-pointer transition-colors ${
                    isUnlimitedStock
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-amber-400 hover:bg-slate-700'
                  }`}
                  title="موجودی بی‌نهایت (∞)"
                >
                  <Infinity className="w-2.5 h-2.5" />
                  <span>بی‌نهایت</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-1.5 rounded-lg text-slate-300 hover:bg-slate-800 text-xs transition-colors cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm cursor-pointer"
            >
              افزودن کالا به بوفه
            </button>
          </div>
        </form>
      )}

      {/* Products Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 select-none">
              <tr>
                <th className="py-3 px-4 font-semibold">کد کالا</th>
                <th className="py-3 px-4 font-semibold">نام محصول</th>
                <th className="py-3 px-4 font-semibold">دسته‌بندی</th>
                <th className="py-3 px-4 font-semibold">قیمت خرید</th>
                <th className="py-3 px-4 font-semibold">قیمت فروش</th>
                <th className="py-3 px-4 font-semibold">موجودی انبار</th>
                <th className="py-3 px-4 font-semibold">وضعیت</th>
                <th className="py-3 px-4 font-semibold text-center">مدیریت و کنترل موجودی</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((product) => {
                const isZeroStock = !product.isUnlimited && product.stockQuantity === 0;
                const isLowStock = !product.isUnlimited && product.stockQuantity > 0 && product.stockQuantity < 20;

                return (
                  <tr key={product.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">{product.code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-100">{product.name}</td>
                    <td className="py-3 px-4 text-slate-400">{product.categoryTitle}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {product.costPrice && product.costPrice > 0 ? (
                        <span>{formatToman(product.costPrice)}</span>
                      ) : (
                        <span className="text-slate-600 text-[11px]">- ثبت نشده -</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                      {formatToman(product.price)}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {product.isUnlimited ? (
                        <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold flex items-center gap-1 w-max">
                          <Infinity className="w-3.5 h-3.5" />
                          <span>بی‌نهایت (نامحدود)</span>
                        </span>
                      ) : isZeroStock ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 text-[11px] font-bold">
                          ۰ عدد (ناموجود)
                        </span>
                      ) : (
                        <div>
                          <span className={isLowStock ? 'text-amber-400 font-bold' : 'text-slate-300'}>
                            {toPersianDigits(product.stockQuantity)} عدد
                          </span>
                          {isLowStock && (
                            <span className="text-[10px] text-amber-400 mr-2 inline-block">
                              (رو به اتمام)
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          product.isActive && (!isZeroStock || product.isUnlimited)
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {product.isActive ? 'فعال در بوفه' : 'غیرفعال'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {canAccess(['admin', 'manager']) && (
                          <button
                            type="button"
                            onClick={() => setEditingProduct(product)}
                            className="p-1 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors cursor-pointer"
                            title="ویرایش قیمت خرید، فروش و موجودی"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Stock Adjustment Buttons (only for non-unlimited items) */}
                        {!product.isUnlimited ? (
                          <>
                            <button
                              onClick={() => handleUpdateStock(product, -5)}
                              disabled={product.stockQuantity <= 0}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs disabled:opacity-30 cursor-pointer"
                              title="کسر ۵ عدد"
                            >
                              -۵
                            </button>
                            <button
                              onClick={() => handleUpdateStock(product, 10)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 font-mono text-xs cursor-pointer"
                              title="افزودن ۱۰ عدد شارژ انبار"
                            >
                              +۱۰
                            </button>
                            <button
                              onClick={() => handleUpdateStock(product, 50)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-400 font-mono text-xs cursor-pointer"
                              title="شارژ کارتن ۵۰ عددی"
                            >
                              +۵۰
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-cyan-400/80 px-2 py-0.5 rounded bg-cyan-500/5">
                            بدون نیاز به شارژ انبار
                          </span>
                        )}

                        {canAccess(['admin', 'manager']) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product)}
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                            title="حذف کالا"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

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
                  <h3 className="text-sm font-bold text-slate-100">ویرایش کالای بوفه</h3>
                  <p className="text-[11px] text-slate-400 font-mono">{editingProduct.code}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-slate-400 hover:text-slate-200 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateProductSubmit} className="space-y-3.5 pt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">نام کالا *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">دسته‌بندی</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as ProductCategory,
                        categoryTitle: categoryTitles[e.target.value as ProductCategory] || editingProduct.categoryTitle,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    <option value="snacks">تنقلات و اسنک</option>
                    <option value="drinks">نوشیدنی‌ها</option>
                    <option value="ice_cream">بستنی و دسر</option>
                    <option value="meals">غذای گرم</option>
                    <option value="toys">اسباب‌بازی و جوایز</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">قیمت خرید (تومان)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={editingProduct.costPrice ? formatInputNumber(editingProduct.costPrice) : ''}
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

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">قیمت فروش (تومان) *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={editingProduct.price ? formatInputNumber(editingProduct.price) : ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: parseInputNumber(e.target.value),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-semibold">موجودی انبار</label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          isUnlimited: !editingProduct.isUnlimited,
                        })
                      }
                      className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer ${
                        editingProduct.isUnlimited
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {editingProduct.isUnlimited ? 'بی‌نهایت فعال' : 'بی‌نهایت؟'}
                    </button>
                  </div>

                  {editingProduct.isUnlimited ? (
                    <div className="w-full bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 text-amber-300 font-bold flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Infinity className="w-4 h-4" />
                        <span>بی‌نهایت (نامحدود)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            isUnlimited: false,
                            stockQuantity: 50,
                          })
                        }
                        className="text-[10px] text-slate-400 hover:text-slate-200 underline cursor-pointer"
                      >
                        عددی کردن
                      </button>
                    </div>
                  ) : (
                    <div>
                      <input
                        type="number"
                        min="0"
                        value={editingProduct.stockQuantity}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingProduct({
                            ...editingProduct,
                            stockQuantity: val === '' ? 0 : Math.max(0, parseInt(val, 10) || 0),
                          });
                        }}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-left text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                      <div className="flex items-center gap-1 mt-1">
                        <button
                          type="button"
                          onClick={() => setEditingProduct({ ...editingProduct, stockQuantity: 0 })}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-rose-400 text-[10px] font-mono cursor-pointer"
                        >
                          ۰ (صفر)
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProduct({ ...editingProduct, stockQuantity: 50 })}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono cursor-pointer"
                        >
                          ۵۰
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProduct({ ...editingProduct, isUnlimited: true })}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 text-[10px] flex items-center gap-0.5 cursor-pointer"
                        >
                          <Infinity className="w-2.5 h-2.5" />
                          <span>بی‌نهایت</span>
                        </button>
                      </div>
                    </div>
                  )}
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
                  ذخیره تغییرات کالا
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
