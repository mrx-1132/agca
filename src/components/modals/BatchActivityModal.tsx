import React, { useState, useMemo } from 'react';
import {
  X,
  Users,
  Gamepad2,
  Coffee,
  Check,
  Search,
  Sparkles,
  Clock,
  DollarSign,
  AlertCircle,
  Play,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Game, Product, Session } from '../../types';
import { PricingEngine } from '../../services/pricingEngine';
import { formatToman, toPersianDigits } from '../../utils/formatters';

interface BatchActivityModalProps {
  initialSessionIds?: string[];
}

export const BatchActivityModal: React.FC<BatchActivityModalProps> = ({ initialSessionIds }) => {
  const {
    sessions,
    games,
    products,
    gameCategories,
    closeModal,
    addActivityToSession,
    addProductToSession,
    showToast,
  } = useApp();

  // Active sessions only
  const activeSessions = useMemo(
    () => sessions.filter((s) => s.status === 'ACTIVE'),
    [sessions]
  );

  const [selectedSessionIds, setSelectedSessionIds] = useState<string[]>(() => {
    if (initialSessionIds && initialSessionIds.length > 0) {
      return initialSessionIds.filter((id) => activeSessions.some((s) => s.id === id));
    }
    return activeSessions.map((s) => s.id); // Default to all active sessions
  });

  const [sessionSearch, setSessionSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'games' | 'canteen'>('games');

  // Game selection state
  const [selectedGameId, setSelectedGameId] = useState<string>(games[0]?.id || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [gameSearch, setGameSearch] = useState('');
  const [selectedTariffId, setSelectedTariffId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [startTimerNow, setStartTimerNow] = useState<boolean>(true);
  const [customPrice, setCustomPrice] = useState<string>('');
  const [useCustomPrice, setUseCustomPrice] = useState<boolean>(false);

  // Snack selection state
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [productSearch, setProductSearch] = useState('');
  const [productQuantity, setProductQuantity] = useState<number>(1);

  // Filtered sessions
  const filteredSessions = useMemo(() => {
    if (!sessionSearch.trim()) return activeSessions;
    const q = sessionSearch.toLowerCase().trim();
    return activeSessions.filter(
      (s) =>
        s.customerName.toLowerCase().includes(q) ||
        String(s.sessionIdNumber).includes(q) ||
        (s.customerPhone && s.customerPhone.includes(q))
    );
  }, [activeSessions, sessionSearch]);

  const isAllSelected =
    filteredSessions.length > 0 &&
    filteredSessions.every((s) => selectedSessionIds.includes(s.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      // Deselect visible sessions
      const visibleIds = new Set(filteredSessions.map((s) => s.id));
      setSelectedSessionIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      // Select all visible sessions
      const newIds = new Set([...selectedSessionIds, ...filteredSessions.map((s) => s.id)]);
      setSelectedSessionIds(Array.from(newIds));
    }
  };

  const toggleSession = (id: string) => {
    setSelectedSessionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Selected game
  const selectedGame = useMemo(
    () => games.find((g) => g.id === selectedGameId),
    [games, selectedGameId]
  );

  // Filtered games
  const filteredGames = useMemo(() => {
    return games.filter((g) => {
      if (!g.isActive) return false;
      if (selectedCategory !== 'all' && g.category !== selectedCategory) return false;
      if (gameSearch.trim()) {
        const q = gameSearch.toLowerCase().trim();
        return g.name.toLowerCase().includes(q) || (g.code && g.code.toLowerCase().includes(q));
      }
      return true;
    });
  }, [games, selectedCategory, gameSearch]);

  // Selected product
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId),
    [products, selectedProductId]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (productSearch.trim()) {
        const q = productSearch.toLowerCase().trim();
        return p.name.toLowerCase().includes(q) || (p.code && p.code.toLowerCase().includes(q));
      }
      return true;
    });
  }, [products, productSearch]);

  // Price calculations
  const isTimedGame =
    selectedGame &&
    ['per_15min', 'per_30min', 'per_minute', 'per_hour', 'custom'].includes(
      selectedGame.pricingModel
    );

  const singleItemPrice = useMemo(() => {
    if (activeTab === 'canteen') {
      return (selectedProduct?.price || 0) * productQuantity;
    }
    if (!selectedGame) return 0;
    if (useCustomPrice && customPrice.trim()) {
      return (Number(customPrice.replace(/,/g, '')) || 0) * quantity;
    }
    const result = PricingEngine.calculateGamePrice(
      selectedGame,
      quantity,
      durationMinutes,
      selectedTariffId || undefined,
      new Date()
    );
    return result.totalPrice;
  }, [
    activeTab,
    selectedGame,
    selectedProduct,
    productQuantity,
    useCustomPrice,
    customPrice,
    quantity,
    durationMinutes,
    selectedTariffId,
  ]);

  const grandTotalPrice = singleItemPrice * selectedSessionIds.length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSessionIds.length === 0) {
      showToast('لطفاً حداقل یک جلسه فعال را انتخاب کنید.', 'warning');
      return;
    }

    if (activeTab === 'games') {
      if (!selectedGame) {
        showToast('لطفاً یک بازی را انتخاب کنید.', 'warning');
        return;
      }

      const manualPriceNum =
        useCustomPrice && customPrice.trim()
          ? Number(customPrice.replace(/,/g, ''))
          : undefined;

      selectedSessionIds.forEach((sId) => {
        addActivityToSession(
          sId,
          selectedGame.id,
          quantity,
          selectedTariffId || undefined,
          startTimerNow,
          durationMinutes,
          manualPriceNum
        );
      });

      showToast(
        `بازی «${selectedGame.name}» با موفقیت برای ${toPersianDigits(
          selectedSessionIds.length
        )} نفر ثبت گردید.`,
        'success'
      );
    } else {
      if (!selectedProduct) {
        showToast('لطفاً یک محصول را انتخاب کنید.', 'warning');
        return;
      }

      selectedSessionIds.forEach((sId) => {
        addProductToSession(sId, selectedProduct.id, productQuantity);
      });

      showToast(
        `«${selectedProduct.name}» با موفقیت برای ${toPersianDigits(
          selectedSessionIds.length
        )} نفر اضافه شد.`,
        'success'
      );
    }

    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-100 flex items-center gap-2">
                افزودن فعالیت جمعی به جلسات
                <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  ثبت گروهی
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                افزودن همزمان یک بازی یا خوراکی برای چند مشتری یا کل حاضرین در مجموعه
              </p>
            </div>
          </div>
          <button
            onClick={closeModal}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {activeSessions.length === 0 ? (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-8 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
              <h3 className="text-sm font-bold text-amber-200">جلسه فعالی در مجموعه یافت نشد</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                برای افزودن فعالیت جمعی، ابتدا باید حداقل یک جلسه فعال در داشبورد ثبت شده باشد.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} id="batch-activity-form" className="space-y-6">
              {/* Section 1: Choose Sessions */}
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-4 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-md bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[11px]">
                        ۱
                      </span>
                      مشتریان و جلسات هدف را انتخاب کنید:
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[11px]">
                      {toPersianDigits(selectedSessionIds.length)} از{' '}
                      {toPersianDigits(activeSessions.length)} انتخاب شد
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      {isAllSelected ? 'لغو انتخاب همه' : 'انتخاب همه'}
                    </button>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={sessionSearch}
                        onChange={(e) => setSessionSearch(e.target.value)}
                        placeholder="جستجوی جلسه..."
                        className="bg-slate-900 border border-slate-700/80 rounded-lg pr-8 pl-3 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500 w-36 sm:w-44"
                      />
                    </div>
                  </div>
                </div>

                {/* Sessions Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-44 overflow-y-auto pr-1">
                  {filteredSessions.map((s) => {
                    const isSelected = selectedSessionIds.includes(s.id);
                    return (
                      <div
                        key={s.id}
                        onClick={() => toggleSession(s.id)}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 select-none ${
                          isSelected
                            ? 'bg-indigo-950/40 border-indigo-500/50 shadow-sm text-slate-100'
                            : 'bg-slate-900/60 border-slate-800 hover:bg-slate-850 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-4 h-4 rounded-md flex items-center justify-center border transition-colors ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'border-slate-700 bg-slate-950'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <div className="truncate">
                            <span className="font-bold text-xs block truncate text-slate-200">
                              {s.customerName}
                            </span>
                            <span className="text-[10px] text-slate-400 block font-mono">
                              #{toPersianDigits(s.sessionIdNumber)} · {toPersianDigits(s.items.length)} فعالیت
                            </span>
                          </div>
                        </div>

                        {s.items.some((i) => i.isTimerRunning) && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" title="دارای تایمر فعال" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Choose Activity Type (Games vs Canteen) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[11px] font-bold">
                      ۲
                    </span>
                    <span className="font-bold text-slate-200 text-xs">نوع فعالیت را مشخص کنید:</span>
                  </div>

                  <div className="flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800 gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab('games')}
                      className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                        activeTab === 'games'
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>بازی‌ها و سرگرمی</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('canteen')}
                      className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                        activeTab === 'canteen'
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Coffee className="w-3.5 h-3.5" />
                      <span>بوفه و پذیرایی</span>
                    </button>
                  </div>
                </div>

                {activeTab === 'games' ? (
                  /* Games Selection Sub-section */
                  <div className="space-y-3.5">
                    {/* Category Filter & Search */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedCategory('all')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                            selectedCategory === 'all'
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          همه دسته‌ها
                        </button>
                        {gameCategories.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedCategory(c.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                              selectedCategory === c.id
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={gameSearch}
                          onChange={(e) => setGameSearch(e.target.value)}
                          placeholder="جستجوی بازی..."
                          className="bg-slate-950 border border-slate-800 rounded-lg pr-8 pl-3 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500 w-36 sm:w-44"
                        />
                      </div>
                    </div>

                    {/* Games Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
                      {filteredGames.map((g) => {
                        const isSelected = g.id === selectedGameId;
                        return (
                          <div
                            key={g.id}
                            onClick={() => {
                              setSelectedGameId(g.id);
                              setSelectedTariffId('');
                            }}
                            className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer select-none flex flex-col justify-between ${
                              isSelected
                                ? 'bg-indigo-950/50 border-indigo-500 shadow-md ring-1 ring-indigo-500/30'
                                : 'bg-slate-950/70 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
                            }`}
                          >
                            <div>
                              <span className="font-bold text-xs text-slate-200 block truncate">
                                {g.name}
                              </span>
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                {g.pricingModelTitle}
                              </span>
                            </div>
                            <div className="mt-2 pt-1 border-t border-slate-800/60 flex items-center justify-between">
                              <span className="text-[11px] font-extrabold text-emerald-400 font-mono">
                                {formatToman(g.basePrice)}
                              </span>
                              {isSelected && (
                                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Game Details & Tariffs Options */}
                    {selectedGame && (
                      <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                          {/* Tariff Selection if available */}
                          {selectedGame.tariffs && selectedGame.tariffs.length > 0 && (
                            <div className="flex items-center gap-2">
                              <span className="text-slate-400">تعرفه:</span>
                              <select
                                value={selectedTariffId}
                                onChange={(e) => setSelectedTariffId(e.target.value)}
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                              >
                                <option value="">پیش‌فرض سیستم (هوشمند)</option>
                                {selectedGame.tariffs.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name} ({formatToman(t.price)})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Quantity or Count */}
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400">تعداد برای هر نفر:</span>
                            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                              <button
                                type="button"
                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                className="w-6 h-6 rounded bg-slate-800 text-slate-200 flex items-center justify-center font-bold hover:bg-slate-700 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="w-8 text-center font-mono font-bold text-slate-100">
                                {toPersianDigits(quantity)}
                              </span>
                              <button
                                type="button"
                                onClick={() => setQuantity((q) => q + 1)}
                                className="w-6 h-6 rounded bg-slate-800 text-slate-200 flex items-center justify-center font-bold hover:bg-slate-700 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          {/* Auto Timer checkbox for timed games */}
                          {isTimedGame && (
                            <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                              <input
                                type="checkbox"
                                checked={startTimerNow}
                                onChange={(e) => setStartTimerNow(e.target.checked)}
                                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
                              />
                              <span className="text-[11px] font-medium flex items-center gap-1 text-amber-300">
                                <Play className="w-3 h-3 text-amber-400 fill-amber-400" />
                                شروع تایمر خودکار برای تمام افراد همین حالا
                              </span>
                            </label>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Canteen / Snacks Selection Sub-section */
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">یک خوراکی یا نوشیدنی انتخاب کنید:</span>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="جستجوی محصول..."
                          className="bg-slate-950 border border-slate-800 rounded-lg pr-8 pl-3 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500 w-44"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
                      {filteredProducts.map((p) => {
                        const isSelected = p.id === selectedProductId;
                        return (
                          <div
                            key={p.id}
                            onClick={() => setSelectedProductId(p.id)}
                            className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer select-none flex flex-col justify-between ${
                              isSelected
                                ? 'bg-indigo-950/50 border-indigo-500 shadow-md ring-1 ring-indigo-500/30'
                                : 'bg-slate-950/70 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
                            }`}
                          >
                            <div>
                              <span className="font-bold text-xs text-slate-200 block truncate">
                                {p.name}
                              </span>
                              <span className="text-[10px] text-slate-500 block mt-0.5">
                                موجودی: {toPersianDigits(p.stockQuantity)}
                              </span>
                            </div>
                            <div className="mt-2 pt-1 border-t border-slate-800/60 flex items-center justify-between">
                              <span className="text-[11px] font-extrabold text-emerald-400 font-mono">
                                {formatToman(p.price)}
                              </span>
                              {isSelected && (
                                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {selectedProduct && (
                      <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-medium">
                          تعداد «{selectedProduct.name}» به ازای هر نفر:
                        </span>
                        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => setProductQuantity((q) => Math.max(1, q - 1))}
                            className="w-6 h-6 rounded bg-slate-800 text-slate-200 flex items-center justify-center font-bold hover:bg-slate-700 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-mono font-bold text-slate-100">
                            {toPersianDigits(productQuantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setProductQuantity((q) => q + 1)}
                            className="w-6 h-6 rounded bg-slate-800 text-slate-200 flex items-center justify-center font-bold hover:bg-slate-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Section 3: Group Financial Summary Banner */}
              <div className="bg-gradient-to-r from-indigo-950/70 via-slate-950 to-purple-950/70 border border-indigo-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
                <div className="space-y-1 text-center sm:text-right">
                  <span className="text-slate-400 text-xs block">پیش‌نمایش هزینه فعالیت جمعی:</span>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate-300">
                      به ازای هر نفر: <strong className="text-slate-100 font-mono">{formatToman(singleItemPrice)}</strong>
                    </span>
                    <span className="text-slate-500">|</span>
                    <span className="text-slate-300">
                      تعداد نفرات: <strong className="text-indigo-400 font-mono">{toPersianDigits(selectedSessionIds.length)} نفر</strong>
                    </span>
                  </div>
                </div>

                <div className="text-center sm:text-left bg-slate-900/90 px-4 py-2.5 rounded-xl border border-indigo-500/40">
                  <span className="text-[10px] text-slate-400 block">مبلغ کل گروه</span>
                  <span className="text-base sm:text-lg font-black text-emerald-400 font-mono">
                    {formatToman(grandTotalPrice)}
                  </span>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {activeSessions.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
            >
              انصراف
            </button>

            <button
              type="submit"
              form="batch-activity-form"
              disabled={selectedSessionIds.length === 0}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black text-xs transition-all shadow-lg shadow-indigo-600/25 flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                تایید و افزودن به {toPersianDigits(selectedSessionIds.length)} نفر
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
