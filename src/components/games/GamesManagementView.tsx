import React, { useState } from 'react';
import { Gamepad2, Plus, Edit, Trash2, Tag, CalendarCheck, Clock, Check, X, ChevronRight, ChevronLeft, FolderEdit } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Game } from '../../types';
import { formatToman, toPersianDigits } from '../../utils/formatters';

export const GamesManagementView: React.FC = () => {
  const {
    games,
    gameCategories,
    addGameCategory,
    deleteGameCategory,
    openModal,
    updateGame,
    deleteGame,
    showConfirmDialog,
    canAccess,
  } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isManagingCategories, setIsManagingCategories] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');

  const categoriesList = [{ id: 'all', label: 'همه بازی‌ها' }, ...gameCategories];

  const handleDeleteCategory = (cat: { id: string; label: string }) => {
    const gamesCount = games.filter((g) => g.category === cat.id).length;
    showConfirmDialog({
      title: 'حذف دسته‌بندی بازی‌ها',
      message:
        gamesCount > 0
          ? `آیا از حذف دسته‌بندی «${cat.label}» مطمئن هستید؟ این دسته در حال حاضر شامل ${toPersianDigits(gamesCount)} دستگاه بازی است (خود بازی‌ها حذف نخواهند شد).`
          : `آیا از حذف دسته‌بندی «${cat.label}» مطمئن هستید؟`,
      confirmText: 'بله، حذف شود',
      isDestructive: true,
      onConfirm: () => {
        deleteGameCategory(cat.id);
        if (categoryFilter === cat.id) {
          setCategoryFilter('all');
        }
      },
    });
  };

  const handleAddNewCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryInput.trim()) return;
    const newCat = addGameCategory(newCategoryInput.trim());
    setCategoryFilter(newCat.id);
    setNewCategoryInput('');
  };

  const handleMoveRight = () => {
    const currentIndex = categoriesList.findIndex((c) => c.id === categoryFilter);
    const targetIndex = currentIndex > 0 ? currentIndex - 1 : categoriesList.length - 1;
    const targetCat = categoriesList[targetIndex];
    setCategoryFilter(targetCat.id);
    const el = document.getElementById(`tab-mgmt-${targetCat.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  const handleMoveLeft = () => {
    const currentIndex = categoriesList.findIndex((c) => c.id === categoryFilter);
    const targetIndex = currentIndex < categoriesList.length - 1 ? currentIndex + 1 : 0;
    const targetCat = categoriesList[targetIndex];
    setCategoryFilter(targetCat.id);
    const el = document.getElementById(`tab-mgmt-${targetCat.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  const filteredGames = games.filter((g) => {
    if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        g.name.toLowerCase().includes(q) ||
        g.code.toLowerCase().includes(q) ||
        g.categoryTitle.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleDelete = (game: Game) => {
    showConfirmDialog({
      title: 'حذف بازی از سیستم',
      message: `آیا از حذف بازی «${game.name}» مطمئن هستید؟ توجه: سوابق فاکتورهای گذشته تغییر نخواهد کرد.`,
      confirmText: 'بله، حذف شود',
      isDestructive: true,
      onConfirm: () => deleteGame(game.id),
    });
  };

  const toggleGameStatus = (game: Game) => {
    updateGame({ ...game, isActive: !game.isActive });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-amber-400" />
            مدیریت بازی‌ها، تعرفه‌ها و نرخ‌بندی
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            پیکربندی بازی‌ها، سیستم قیمت‌گذاری پویا (دست، دقیقه‌ای، ساعتی) و نرخ‌های آخر هفته
          </p>
        </div>

        {canAccess(['admin', 'manager']) && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsManagingCategories(true)}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-amber-400 border border-slate-800 text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
              title="مدیریت و حذف دسته‌بندی‌ها"
            >
              <FolderEdit className="w-4 h-4 text-amber-400" />
              <span>مدیریت دسته‌ها</span>
            </button>

            <button
              onClick={() => openModal('add_game')}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>تعریف بازی جدید</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-3 rounded-xl">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="جستجوی نام یا کد دستگاه..."
          className="w-full sm:w-72 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
        />

        {/* نوار تب‌های بازی با دو فلش برای جابجایی به راست و چپ */}
        <div className="flex items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-lg p-1 w-full sm:w-auto">
          {/* فلش رفتن به راست */}
          <button
            type="button"
            onClick={handleMoveRight}
            title="رفتن به تب سمت راست"
            aria-label="تب سمت راست"
            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition-colors shrink-0 flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* لیست تب‌های بازی */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5 flex-1">
            {categoriesList.map((cat) => {
              const isAll = cat.id === 'all';
              const isSelected = categoryFilter === cat.id;

              return (
                <button
                  key={cat.id}
                  id={`tab-mgmt-${cat.id}`}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`group/tab relative flex items-center gap-1.5 px-3 py-1 text-xs rounded-lg font-medium whitespace-nowrap transition-all shrink-0 ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <span>{cat.label}</span>

                  {!isAll && canAccess(['admin', 'manager']) && (
                    <span
                      role="button"
                      tabIndex={0}
                      title={`حذف دسته‌بندی «${cat.label}»`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCategory(cat);
                      }}
                      className={`p-0.5 rounded opacity-0 group-hover/tab:opacity-100 transition-opacity cursor-pointer ${
                        isSelected
                          ? 'hover:bg-amber-600 text-slate-950 hover:text-white'
                          : 'hover:bg-rose-950/80 text-slate-500 hover:text-rose-400'
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* فلش رفتن به چپ */}
          <button
            type="button"
            onClick={handleMoveLeft}
            title="رفتن به تب سمت چپ"
            aria-label="تب سمت چپ"
            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition-colors shrink-0 flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Games Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredGames.map((game) => {
          const weekendTariff = game.tariffs?.find((t) => t.type === 'weekend');
          const standardTariff = game.tariffs?.find((t) => t.type === 'standard');

          return (
            <div
              key={game.id}
              className={`bg-slate-900 border rounded-2xl p-4 flex flex-col justify-between transition-all ${
                game.isActive ? 'border-slate-800 hover:border-slate-700' : 'border-slate-800/40 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-100">{game.name}</h3>
                      {game.isFrequent && (
                        <span className="text-[10px] bg-amber-500/10 text-amber-400 px-1.5 py-0.2 rounded border border-amber-500/20 font-medium">
                          دسترسی سریع
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      کد: <span className="font-mono">{game.code}</span> · {game.categoryTitle}
                    </div>
                  </div>

                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      game.isActive
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {game.isActive ? 'فعال' : 'غیرفعال'}
                  </span>
                </div>

                <p className="text-xs text-slate-400 line-clamp-2 mb-3 min-h-[32px]">
                  {game.description || 'بدون توضیحات تکمیلی.'}
                </p>

                {/* Pricing Rules Block */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2 mb-3 text-xs">
                  <div className="flex justify-between items-center text-slate-300">
                    <span className="text-slate-400">مدل محاسبه:</span>
                    <span className="font-bold text-slate-200">{game.pricingModelTitle}</span>
                  </div>

                  <div className="flex justify-between items-center text-slate-300 pt-1.5 border-t border-slate-900">
                    <span className="text-slate-400">نرخ عادی (وسط هفته):</span>
                    <span className="font-mono font-bold text-amber-400">
                      {formatToman(standardTariff ? standardTariff.price : game.basePrice)}
                    </span>
                  </div>

                  {weekendTariff && (
                    <div className="flex justify-between items-center text-slate-300 pt-1 border-t border-slate-900">
                      <span className="text-slate-400">نرخ آخر هفته:</span>
                      <span className="font-mono font-bold text-rose-400">
                        {formatToman(weekendTariff.price)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-slate-300 pt-1 border-t border-slate-900 text-[11px]">
                    <span className="text-slate-400">ظرفیت پایه (شامل نرخ):</span>
                    <span className="font-bold text-slate-200">{toPersianDigits(game.basePlayers || 2)} نفره</span>
                  </div>

                  <div className="flex justify-between items-center text-slate-300 pt-1 border-t border-slate-900 text-[11px]">
                    <span className="text-slate-400">نرخ نفر سوم / نفر اضافه:</span>
                    <span className="font-mono font-bold text-amber-400">
                      {game.extraPersonPrice && game.extraPersonPrice > 0
                        ? `+${formatToman(game.extraPersonPrice)}`
                        : 'بدون نرخ اضافه'}
                    </span>
                  </div>

                  {game.capacity && (
                    <div className="flex justify-between items-center text-slate-400 pt-1 border-t border-slate-900 text-[11px]">
                      <span>حداکثر ظرفیت همزمان:</span>
                      <span className="font-mono">{toPersianDigits(game.capacity)} نفر</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => toggleGameStatus(game)}
                  className={`text-[11px] font-medium px-2 py-1 rounded transition-colors ${
                    game.isActive
                      ? 'text-slate-400 hover:text-rose-400 bg-slate-950'
                      : 'text-emerald-400 bg-emerald-500/10'
                  }`}
                >
                  {game.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                </button>

                {canAccess(['admin', 'manager']) && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openModal('add_game', { initialGame: game })}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition-colors"
                      title="ویرایش بازی و تعرفه‌ها"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(game)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 text-xs transition-colors"
                      title="حذف بازی"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Category Management Modal */}
      {isManagingCategories && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative space-y-4">
            <button
              onClick={() => setIsManagingCategories(false)}
              className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                <FolderEdit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">مدیریت و حذف دسته‌بندی‌های بازی</h3>
                <p className="text-xs text-slate-400">حذف دسته‌های بلااستفاده یا ایجاد دسته‌های دلخواه جدید</p>
              </div>
            </div>

            {/* Quick Add Form */}
            <form onSubmit={handleAddNewCategory} className="flex items-center gap-2">
              <input
                type="text"
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                placeholder="نام دسته‌بندی جدید (مثلاً بیلیارد، لیزرتگ)..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={!newCategoryInput.trim()}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors shrink-0"
              >
                + افزودن
              </button>
            </form>

            {/* Category List with Delete button */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {gameCategories.map((c) => {
                const count = games.filter((g) => g.category === c.id).length;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-200">{c.label}</span>
                      <span className="text-[10px] text-slate-400 font-mono bg-slate-900 px-1.5 py-0.5 rounded">
                        {toPersianDigits(count)} دستگاه بازی
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-800/40 transition-colors flex items-center gap-1 text-[11px]"
                      title="حذف دسته‌بندی"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف دسته</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsManagingCategories(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
