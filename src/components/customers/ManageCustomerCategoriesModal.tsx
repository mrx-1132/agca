import React, { useState } from 'react';
import {
  X,
  Tags,
  Plus,
  Edit2,
  Trash2,
  Check,
  Star,
  Percent,
  Palette,
  Users,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CustomerCategoryItem } from '../../types';
import { toPersianDigits } from '../../utils/formatters';

const COLOR_OPTIONS: { id: string; label: string; bgClass: string; textClass: string; borderClass: string }[] = [
  { id: 'slate', label: 'طوسی (عادی)', bgClass: 'bg-slate-500/15', textClass: 'text-slate-300', borderClass: 'border-slate-500/30' },
  { id: 'amber', label: 'کهربایی (طلایی)', bgClass: 'bg-amber-500/15', textClass: 'text-amber-400', borderClass: 'border-amber-500/30' },
  { id: 'emerald', label: 'زمردی (خانوادگی)', bgClass: 'bg-emerald-500/15', textClass: 'text-emerald-400', borderClass: 'border-emerald-500/30' },
  { id: 'purple', label: 'بنفش (کودک و نوجوان)', bgClass: 'bg-purple-500/15', textClass: 'text-purple-400', borderClass: 'border-purple-500/30' },
  { id: 'sky', label: 'آبی آسمانی (گروهی)', bgClass: 'bg-sky-500/15', textClass: 'text-sky-400', borderClass: 'border-sky-500/30' },
  { id: 'yellow', label: 'زرد روشن (وفاداری)', bgClass: 'bg-yellow-500/15', textClass: 'text-yellow-400', borderClass: 'border-yellow-500/30' },
  { id: 'rose', label: 'رز / صورتی', bgClass: 'bg-rose-500/15', textClass: 'text-rose-400', borderClass: 'border-rose-500/30' },
  { id: 'indigo', label: 'نیلی / سرمه‌ای', bgClass: 'bg-indigo-500/15', textClass: 'text-indigo-400', borderClass: 'border-indigo-500/30' },
];

export function getCategoryBadgeClasses(color?: string) {
  const match = COLOR_OPTIONS.find((c) => c.id === color);
  if (match) {
    return `${match.bgClass} ${match.textClass} ${match.borderClass}`;
  }
  return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
}

export const ManageCustomerCategoriesModal: React.FC = () => {
  const {
    closeModal,
    customerCategories,
    addCustomerCategory,
    updateCustomerCategory,
    deleteCustomerCategory,
    customers,
    showConfirmDialog,
  } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('slate');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setColor('slate');
    setDiscountPercent(0);
    setDescription('');
    setIsDefault(false);
    setShowAddForm(false);
  };

  const handleStartEdit = (cat: CustomerCategoryItem) => {
    setEditingId(cat.id);
    setName(cat.name);
    setColor(cat.color || 'slate');
    setDiscountPercent(cat.discountPercent || 0);
    setDescription(cat.description || '');
    setIsDefault(!!cat.isDefault);
    setShowAddForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingId) {
      updateCustomerCategory({
        id: editingId,
        name: name.trim(),
        color,
        discountPercent: Math.max(0, Math.min(100, Number(discountPercent) || 0)),
        description: description.trim(),
        isDefault,
      });
    } else {
      addCustomerCategory({
        name: name.trim(),
        color,
        discountPercent: Math.max(0, Math.min(100, Number(discountPercent) || 0)),
        description: description.trim(),
        isDefault,
      });
    }

    resetForm();
  };

  const handleDelete = (cat: CustomerCategoryItem) => {
    const memberCount = customers.filter((c) => c.categoryId === cat.id).length;
    showConfirmDialog({
      title: 'حذف دسته‌بندی مشتریان',
      message: `آیا از حذف دسته‌بندی «${cat.name}» اطمینان دارید؟${
        memberCount > 0
          ? `\nتعداد ${toPersianDigits(memberCount)} مشتری در این دسته قرار دارند که به طور خودکار به دسته‌بندی پیش‌فرض منتقل خواهند شد.`
          : ''
      }`,
      confirmText: 'بله، حذف دسته‌بندی',
      cancelText: 'انصراف',
      isDestructive: true,
      onConfirm: () => {
        deleteCustomerCategory(cat.id);
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
              <Tags className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                <span>مدیریت دسته‌بندی‌های مشتریان</span>
                <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-mono">
                  {toPersianDigits(customerCategories.length)} دسته
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                تعریف گروه‌های مشتریان (VIP، خانوادگی، مدارس، ...) همراه با تخفیف‌های درصدی اختصاصی
              </p>
            </div>
          </div>

          <button
            onClick={closeModal}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* Add / Edit Form */}
          {showAddForm ? (
            <form
              onSubmit={handleSubmit}
              className="p-4 rounded-xl bg-slate-950 border border-purple-500/30 space-y-3 animate-in fade-in duration-150 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <span className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-purple-400" />
                  <span>{editingId ? 'ویرایش مشخصات دسته‌بندی' : 'تعریف دسته‌بندی جدید مشتریان'}</span>
                </span>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-slate-400 hover:text-slate-200 text-[11px] cursor-pointer"
                >
                  انصراف از ویرایش
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">عنوان دسته‌بندی *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثلاً: VIP طلایی، خانوادگی، مدارس..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    درصد تخفیف پیش‌فرض (٪)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(Number(e.target.value))}
                      placeholder="0"
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500 font-mono"
                    />
                    <Percent className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              {/* Color Selector */}
              <div>
                <label className="block text-slate-300 font-medium mb-1.5">رنگ شناسه و برچسب:</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setColor(opt.id)}
                      className={`p-2 rounded-lg border text-right transition-all flex items-center justify-between cursor-pointer ${
                        color === opt.id
                          ? `${opt.bgClass} ${opt.borderClass} ring-1 ring-purple-400`
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <span className={`text-[11px] font-medium ${opt.textClass}`}>{opt.label}</span>
                      {color === opt.id && <Check className="w-3.5 h-3.5 text-purple-400" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">توضیحات و شرایط:</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="مثال: اعضای دارای بیش از ۵ بازی در هفته"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="w-4 h-4 rounded text-purple-500 focus:ring-0 bg-slate-900 border-slate-700 cursor-pointer"
                  />
                  <span className="text-slate-300 text-xs">
                    تنظیم به عنوان دسته‌بندی پیش‌فرض برای مشتریان جدید
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md cursor-pointer transition-colors"
                  >
                    {editingId ? 'ذخیره تغییرات' : 'ثبت دسته‌بندی'}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="w-full p-3 rounded-xl border border-dashed border-slate-800 hover:border-purple-500/50 bg-slate-950/50 hover:bg-purple-500/5 text-purple-400 font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن دسته‌بندی جدید</span>
            </button>
          )}

          {/* Categories List */}
          <div className="space-y-2">
            {customerCategories.map((cat) => {
              const memberCount = customers.filter((c) => c.categoryId === cat.id).length;
              const badgeClass = getCategoryBadgeClasses(cat.color);

              return (
                <div
                  key={cat.id}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition-colors flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold ${badgeClass}`}
                    >
                      <span>{cat.name}</span>
                      {cat.isDefault && (
                        <span className="text-[10px] bg-white/10 px-1.5 py-0.2 rounded font-normal">
                          پیش‌فرض
                        </span>
                      )}
                    </span>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 text-slate-400 text-[11px]">
                        {cat.discountPercent && cat.discountPercent > 0 ? (
                          <span className="text-amber-400 font-bold">
                            {toPersianDigits(cat.discountPercent)}٪ تخفیف
                          </span>
                        ) : (
                          <span className="text-slate-500">بدون تخفیف درصدی</span>
                        )}
                        <span>•</span>
                        <span className="flex items-center gap-1 text-slate-300">
                          <Users className="w-3 h-3 text-slate-400" />
                          <span>{toPersianDigits(memberCount)} عضو</span>
                        </span>
                      </div>
                      {cat.description && (
                        <p className="text-[11px] text-slate-400 leading-tight">
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(cat)}
                      title="ویرایش دسته‌بندی"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={customerCategories.length <= 1}
                      onClick={() => handleDelete(cat)}
                      title="حذف دسته‌بندی"
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        customerCategories.length <= 1
                          ? 'text-slate-600 opacity-40 cursor-not-allowed'
                          : 'text-rose-400 hover:text-rose-300 hover:bg-rose-500/10'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-end">
          <button
            type="button"
            onClick={closeModal}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
