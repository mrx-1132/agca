import React, { useState } from 'react';
import { X, Gamepad2, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Game, GameCategory, GameTariff, PricingModel } from '../../types';
import { formatToman, formatInputNumber, parseInputNumber } from '../../utils/formatters';

interface Props {
  initialGame?: Game;
}

export const AddGameModal: React.FC<Props> = ({ initialGame }) => {
  const { closeModal, addGame, updateGame, games, gameCategories, addGameCategory, pricingModels, addPricingModel, deletePricingModel, showConfirmDialog, showToast } = useApp();

  const [name, setName] = useState(initialGame?.name || '');
  const [code, setCode] = useState(initialGame?.code || `G-${100 + games.length + 1}`);
  const [category, setCategory] = useState<GameCategory>(initialGame?.category || gameCategories[0]?.id || 'sports');
  const [isAddingCustomCategory, setIsAddingCustomCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [pricingModel, setPricingModel] = useState<PricingModel>(initialGame?.pricingModel || 'per_game');
  const [basePrice, setBasePrice] = useState<number>(initialGame?.basePrice || 150000);
  const [weekendPrice, setWeekendPrice] = useState<number>(
    initialGame?.tariffs?.find((t) => t.type === 'weekend')?.price || 180000
  );
  const [capacity, setCapacity] = useState<number>(initialGame?.capacity || 2);
  const [basePlayers, setBasePlayers] = useState<number>(initialGame?.basePlayers || 2);
  const [extraPersonPrice, setExtraPersonPrice] = useState<number>(
    initialGame?.extraPersonPrice !== undefined ? initialGame.extraPersonPrice : 40000
  );
  const [description, setDescription] = useState<string>(initialGame?.description || '');
  const [isActive, setIsActive] = useState<boolean>(initialGame ? initialGame.isActive : true);
  const [isFrequent, setIsFrequent] = useState<boolean>(initialGame ? !!initialGame.isFrequent : false);

  // Custom manual tariffs state
  const existingCustomTariffs = initialGame?.tariffs?.filter(t => t.type !== 'standard' && t.type !== 'weekend') || [];
  const [customTariffs, setCustomTariffs] = useState<GameTariff[]>(existingCustomTariffs);
  const [newTariffName, setNewTariffName] = useState('');
  const [newTariffPrice, setNewTariffPrice] = useState<number>(100000);
  const [showAddTariffForm, setShowAddTariffForm] = useState(false);

  const categoryTitles: Record<GameCategory, string> = {
    sports: 'ورزشی و میزی',
    ride: 'سواری و شبیه‌ساز',
    kids: 'کودکان',
    vr_tech: 'فناوری و واقعیت مجازی',
    arcade: 'کنسول و آرکید',
    active: 'پرتحرک و جامپینگ',
  };

  const pricingModelTitles: Record<PricingModel, string> = {
    per_game: 'به ازای هر دست',
    per_15min: 'هر ۱۵ دقیقه (محاسبه نرخ زنده)',
    per_30min: 'هر ۳۰ دقیقه (محاسبه نرخ زنده)',
    per_hour: 'هر یک ساعت (محاسبه نرخ زنده)',
    per_minute: 'دقیقه‌ای (محاسبه نرخ زنده)',
    per_person: 'به ازای هر نفر',
    fixed: 'قیمت ثابت',
    tiered: 'پلکانی',
    custom: 'نرخ دستی و آزاد (ورود دستی مبلغ)',
  };



  const handleAddCustomTariff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTariffName.trim() || newTariffPrice <= 0) return;

    const newTariff: GameTariff = {
      id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: newTariffName.trim(),
      type: 'custom',
      price: newTariffPrice,
      basePlayers,
      extraPersonPrice,
    };

    setCustomTariffs([...customTariffs, newTariff]);
    setNewTariffName('');
    setNewTariffPrice(100000);
    setShowAddTariffForm(false);
  };

  const handleRemoveCustomTariff = (tariffId: string) => {
    setCustomTariffs(customTariffs.filter(t => t.id !== tariffId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const tariffs: GameTariff[] = [
      {
        id: initialGame?.tariffs?.find((t) => t.type === 'standard')?.id || `t-${Date.now()}-std`,
        name: 'عادی (شنبه تا چهارشنبه)',
        type: 'standard',
        price: basePrice,
        basePlayers,
        extraPersonPrice,
      },
      {
        id: initialGame?.tariffs?.find((t) => t.type === 'weekend')?.id || `t-${Date.now()}-wknd`,
        name: 'آخر هفته (پنج‌شنبه و جمعه)',
        type: 'weekend',
        price: weekendPrice,
        isWeekendOnly: true,
        basePlayers,
        extraPersonPrice: Math.round(extraPersonPrice * 1.25),
      },
      ...customTariffs,
    ];

    const resolvedCategoryTitle =
      gameCategories.find((c) => c.id === category)?.label ||
      categoryTitles[category] ||
      category;

    if (initialGame) {
      updateGame({
        ...initialGame,
        name: name.trim(),
        code: code.trim(),
        category,
        categoryTitle: resolvedCategoryTitle,
        pricingModel,
        pricingModelTitle:
          pricingModels.find((m) => m.id === pricingModel)?.label ||
          pricingModelTitles[pricingModel] ||
          pricingModel,
        basePrice,
        tariffs,
        capacity,
        basePlayers,
        extraPersonPrice,
        description: description.trim(),
        isActive,
        isFrequent,
      });
    } else {
      addGame({
        name: name.trim(),
        code: code.trim(),
        category,
        categoryTitle: resolvedCategoryTitle,
        pricingModel,
        pricingModelTitle:
          pricingModels.find((m) => m.id === pricingModel)?.label ||
          pricingModelTitles[pricingModel] ||
          pricingModel,
        basePrice,
        tariffs,
        capacity,
        basePlayers,
        extraPersonPrice,
        description: description.trim(),
        isActive,
        isFrequent,
      });
    }

    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {initialGame ? 'ویرایش مشخصات بازی' : 'افزودن بازی جدید'}
            </h2>
            <p className="text-xs text-slate-400">تنظیم مشخصات فنی، مدل محاسبه و تعرفه‌های آخر هفته</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 space-y-3.5 pr-1 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                نام بازی یا دستگاه <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: ایرهاکی ۲ نفره"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">کد سیستم</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-300 font-medium">دسته‌بندی</label>
                <button
                  type="button"
                  onClick={() => setIsAddingCustomCategory(!isAddingCustomCategory)}
                  className="text-[10px] text-amber-400 hover:text-amber-300 font-medium flex items-center gap-0.5 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isAddingCustomCategory ? 'انتخاب از لیست' : 'دسته دلخواه'}</span>
                </button>
              </div>

              {isAddingCustomCategory ? (
                <div className="space-y-1.5 animate-in fade-in">
                  <input
                    type="text"
                    autoFocus
                    value={customCategoryName}
                    onChange={(e) => setCustomCategoryName(e.target.value)}
                    placeholder="مثال: لیزرتگ، بیلیارد، سینما ۷D..."
                    className="w-full bg-slate-950 border border-amber-500 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingCustomCategory(false);
                        setCustomCategoryName('');
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!customCategoryName.trim()) return;
                        const newCat = addGameCategory(customCategoryName.trim());
                        setCategory(newCat.id);
                        setIsAddingCustomCategory(false);
                        setCustomCategoryName('');
                      }}
                      className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-[10px] font-bold text-slate-950"
                    >
                      افزودن
                    </button>
                  </div>
                </div>
              ) : (
                <select
                  value={category}
                  onChange={(e) => {
                    if (e.target.value === '__NEW_CUSTOM__') {
                      setIsAddingCustomCategory(true);
                    } else {
                      setCategory(e.target.value as GameCategory);
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  {gameCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                  <option value="__NEW_CUSTOM__" className="text-amber-400 font-bold bg-slate-900">
                    + ایجاد دسته‌بندی دلخواه جدید...
                  </option>
                </select>
              )}
            </div>
            <div>
              <div className="mb-1">
                <label className="block text-slate-300 font-medium text-xs">نوع محاسبه قیمت</label>
              </div>

              <select
                value={pricingModel}
                onChange={(e) => setPricingModel(e.target.value as PricingModel)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500 font-medium text-xs cursor-pointer"
              >
                {pricingModels.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing rules */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-400 text-xs">تعرفه‌های قیمتی و نرخ‌ها (تومان):</span>
              {['per_15min', 'per_30min', 'per_minute', 'per_hour'].includes(pricingModel) && (
                <span className="text-[10px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  نرخ زنده (محاسبه در طول بازی)
                </span>
              )}
              {pricingModel === 'custom' && (
                <span className="text-[10px] bg-amber-500/15 border border-amber-500/30 text-amber-300 px-2 py-0.5 rounded-full font-bold">
                  قابلیت ورود دستی مبلغ
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-slate-400 text-xs">نرخ عادی (شنبه تا چهارشنبه):</label>
                  {basePrice > 0 && (
                    <span className="text-[11px] font-mono text-slate-300">
                      {formatToman(basePrice)}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={formatInputNumber(basePrice)}
                  onChange={(e) => setBasePrice(parseInputNumber(e.target.value))}
                  placeholder="۰"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 font-mono font-bold text-slate-100 text-left focus:outline-none focus:border-amber-500 text-xs"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-slate-400 text-xs">نرخ آخر هفته (پنج‌شنبه و جمعه):</label>
                  {weekendPrice > 0 && (
                    <span className="text-[11px] font-mono text-amber-400">
                      {formatToman(weekendPrice)}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={formatInputNumber(weekendPrice)}
                  onChange={(e) => setWeekendPrice(parseInputNumber(e.target.value))}
                  placeholder="۰"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 font-mono font-bold text-amber-400 text-left focus:outline-none focus:border-amber-500 text-xs"
                />
              </div>
            </div>

            {/* Base Players & Extra Person Rate */}
            <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-900">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-slate-300 text-xs font-medium">ظرفیت پایه استاندارد:</label>
                  <span className="text-[10px] text-slate-400 font-mono">شامل نرخ پایه</span>
                </div>
                <select
                  value={basePlayers}
                  onChange={(e) => setBasePlayers(parseInt(e.target.value, 10) || 2)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 font-bold text-slate-100 focus:outline-none focus:border-amber-500 text-xs cursor-pointer"
                >
                  <option value={1}>۱ نفره (تک نفره)</option>
                  <option value={2}>۲ نفره (استاندارد دو نفره)</option>
                  <option value={3}>۳ نفره</option>
                  <option value={4}>۴ نفره</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-slate-300 text-xs font-medium">نرخ هر نفر اضافه / نفر سوم:</label>
                  {extraPersonPrice > 0 && (
                    <span className="text-[11px] font-mono text-amber-400 font-bold">
                      {formatToman(extraPersonPrice)}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={formatInputNumber(extraPersonPrice)}
                  onChange={(e) => setExtraPersonPrice(parseInputNumber(e.target.value))}
                  placeholder="مثلاً ۴۰,۰۰۰ تومان"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 font-mono font-bold text-amber-300 text-left focus:outline-none focus:border-amber-500 text-xs"
                />
              </div>
            </div>

            {/* Custom Manual Tariffs */}
            <div className="pt-2 border-t border-slate-900 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-300">
                  نرخ‌ها و تعرفه‌های دلخواه دستی ({customTariffs.length} نرخ):
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddTariffForm(!showAddTariffForm)}
                  className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{showAddTariffForm ? 'بستن' : '+ افزودن نرخ دستی'}</span>
                </button>
              </div>

              {/* Form to add custom tariff */}
              {showAddTariffForm && (
                <div className="p-2.5 bg-slate-900/80 border border-amber-500/30 rounded-lg space-y-2 animate-in fade-in">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">عنوان نرخ (مثال: شبانه، VIP):</label>
                      <input
                        type="text"
                        value={newTariffName}
                        onChange={(e) => setNewTariffName(e.target.value)}
                        placeholder="مثال: تعرفه VIP یا شبانه"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[10px] text-slate-400">مبلغ نرخ (تومان):</label>
                        {newTariffPrice > 0 && (
                          <span className="text-[10px] font-mono text-amber-400">
                            {formatToman(newTariffPrice)}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={formatInputNumber(newTariffPrice)}
                        onChange={(e) => setNewTariffPrice(parseInputNumber(e.target.value))}
                        placeholder="۰"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 font-mono text-amber-400 text-xs focus:outline-none focus:border-amber-500 text-left"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddTariffForm(false)}
                      className="px-2 py-0.5 rounded text-[10px] text-slate-400 hover:bg-slate-800"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustomTariff}
                      className="px-3 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px]"
                    >
                      ثبت نرخ دستی
                    </button>
                  </div>
                </div>
              )}

              {/* List of custom tariffs */}
              {customTariffs.length > 0 && (
                <div className="space-y-1.5">
                  {customTariffs.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                    >
                      <span className="font-semibold text-slate-200">{t.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-400">{t.price.toLocaleString()} تومان</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomTariff(t.id)}
                          className="text-slate-500 hover:text-rose-400 p-1 transition-colors cursor-pointer"
                          title="حذف نرخ"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">ظرفیت نفرات همزمان</label>
              <input
                type="number"
                min="1"
                max="50"
                value={capacity}
                onChange={(e) => setCapacity(parseInt(e.target.value, 10) || 1)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex items-center gap-4 pt-5">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-800 text-amber-500 focus:ring-amber-500 w-4 h-4 bg-slate-950"
                />
                فعال در شهربازی
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={isFrequent}
                  onChange={(e) => setIsFrequent(e.target.checked)}
                  className="rounded border-slate-800 text-amber-500 focus:ring-amber-500 w-4 h-4 bg-slate-950"
                />
                دسترسی سریع
              </label>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">توضیحات و نکات ایمنی</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="نکات ایمنی، گروه سنی مناسب یا نحوه استفاده..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800 shrink-0">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm"
            >
              {initialGame ? 'ذخیره تغییرات' : 'افزودن به بازی‌ها'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
