import React, { useState, useMemo } from 'react';
import { X, Gamepad2, Search, Play, Plus, Clock, Tag, ChevronRight, ChevronLeft, Users, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Game } from '../../types';
import { PricingEngine } from '../../services/pricingEngine';
import { formatToman, toPersianDigits, formatInputNumber, parseInputNumber } from '../../utils/formatters';

interface Props {
  sessionId: string;
}

export const AddActivityModal: React.FC<Props> = ({ sessionId }) => {
  const { closeModal, games, gameCategories, addActivityToSession, sessions, showToast } = useApp();
  const session = sessions.find((s) => s.id === sessionId);

  const categoriesList = [{ id: 'all', label: 'همه بازی‌ها' }, ...gameCategories];

  const [selectedGameId, setSelectedGameId] = useState<string>(games[0]?.id || '');
  const [selectedTariffId, setSelectedTariffId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [durationMinutes, setDurationMinutes] = useState<number>(15);
  const [startTimerNow, setStartTimerNow] = useState<boolean>(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Player count & extra person pricing
  const [playerCount, setPlayerCount] = useState<number>(games[0]?.basePlayers || 2);
  const [customExtraPersonPrice, setCustomExtraPersonPrice] = useState<number>(
    games[0]?.extraPersonPrice !== undefined ? games[0].extraPersonPrice : 40000
  );

  // Manual price override state
  const [isManualPrice, setIsManualPrice] = useState<boolean>(false);
  const [manualPrice, setManualPrice] = useState<number>(0);

  const selectedGame = games.find((g) => g.id === selectedGameId) || games[0];

  const filteredGames = useMemo(() => {
    return games
      .filter((g) => g.isActive)
      .filter((g) => {
        if (categoryFilter === 'all') return true;
        return g.category === categoryFilter;
      })
      .filter(
        (g) =>
          g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          g.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          g.categoryTitle.includes(searchTerm)
      );
  }, [games, categoryFilter, searchTerm]);

  // Update selected tariff when game changes
  const activeTariffInfo = useMemo(() => {
    if (!selectedGame) return null;
    return PricingEngine.getActiveTariff(selectedGame, new Date(), selectedTariffId || undefined);
  }, [selectedGame, selectedTariffId]);

  const isTimedGame = selectedGame
    ? ['per_15min', 'per_30min', 'per_minute', 'per_hour', 'custom'].includes(selectedGame.pricingModel) ||
      String(selectedGame.pricingModel).includes('min') ||
      String(selectedGame.pricingModel).includes('hour')
    : false;

  const calculatedPrice = useMemo(() => {
    if (!selectedGame) return { unitPrice: 0, totalPrice: 0, tariffName: '', unitTitle: '' };
    return PricingEngine.calculateGamePrice(
      selectedGame,
      quantity,
      isTimedGame && !startTimerNow ? durationMinutes : undefined,
      selectedTariffId || undefined,
      new Date(),
      playerCount,
      customExtraPersonPrice
    );
  }, [selectedGame, quantity, durationMinutes, selectedTariffId, isTimedGame, startTimerNow, playerCount, customExtraPersonPrice]);

  const finalPriceResult = useMemo(() => {
    if (isManualPrice) {
      const basePlayers = selectedGame?.basePlayers || 2;
      const extraCount = Math.max(0, playerCount - basePlayers);
      const effectiveManualPrice = manualPrice + extraCount * customExtraPersonPrice;
      let total = effectiveManualPrice * Math.max(1, quantity);
      if (isTimedGame && !startTimerNow && durationMinutes) {
        const baseMin = selectedGame?.pricingModel === 'per_hour' ? 60 : selectedGame?.pricingModel === 'per_15min' ? 15 : 30;
        total = Math.round((effectiveManualPrice / baseMin) * durationMinutes * Math.max(1, quantity));
      }
      return {
        unitPrice: manualPrice,
        effectiveUnitPrice: effectiveManualPrice,
        totalPrice: total,
        tariffName: 'نرخ دستی / توافقی',
        unitTitle: selectedGame?.pricingModelTitle || 'واحد',
        playerCount,
        extraPersonsCount: extraCount,
        extraPersonPrice: customExtraPersonPrice,
      };
    }
    return calculatedPrice;
  }, [isManualPrice, manualPrice, quantity, calculatedPrice, isTimedGame, startTimerNow, durationMinutes, selectedGame, playerCount, customExtraPersonPrice]);

  const handleSelectGame = (game: Game) => {
    setSelectedGameId(game.id);
    setSelectedTariffId('');
    setQuantity(1);
    setPlayerCount(game.basePlayers || 2);
    setCustomExtraPersonPrice(game.extraPersonPrice !== undefined ? game.extraPersonPrice : 40000);
    if (game.pricingModel === 'per_15min') setDurationMinutes(15);
    else if (game.pricingModel === 'per_30min') setDurationMinutes(30);
    else if (game.pricingModel === 'per_hour') setDurationMinutes(60);
    else setDurationMinutes(15);

    const isTimed =
      ['per_15min', 'per_30min', 'per_minute', 'per_hour', 'custom'].includes(game.pricingModel) ||
      String(game.pricingModel).includes('min') ||
      String(game.pricingModel).includes('hour');

    // Automatically default to live timer for timed games
    setStartTimerNow(isTimed);
    setIsManualPrice(game.pricingModel === 'custom');
    setManualPrice(game.basePrice || 0);
  };

  const handleMoveRight = () => {
    const currentIndex = categoriesList.findIndex((c) => c.id === categoryFilter);
    const targetIndex = currentIndex > 0 ? currentIndex - 1 : categoriesList.length - 1;
    const targetCat = categoriesList[targetIndex];
    setCategoryFilter(targetCat.id);
    const el = document.getElementById(`tab-activity-${targetCat.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  const handleMoveLeft = () => {
    const currentIndex = categoriesList.findIndex((c) => c.id === categoryFilter);
    const targetIndex = currentIndex < categoriesList.length - 1 ? currentIndex + 1 : 0;
    const targetCat = categoriesList[targetIndex];
    setCategoryFilter(targetCat.id);
    const el = document.getElementById(`tab-activity-${targetCat.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  const handleStartLiveTimerDirectly = () => {
    if (!selectedGame) return;
    addActivityToSession(
      sessionId,
      selectedGame.id,
      quantity,
      selectedTariffId || undefined,
      true, // startTimerNow = true -> starts automatically
      undefined,
      isManualPrice ? manualPrice : undefined,
      playerCount,
      customExtraPersonPrice
    );
    showToast(`لایو تایمر «${selectedGame.name}» (${playerCount} نفره) فعال و استارت خودکار شد.`, 'success');
    closeModal();
  };

  const handleAdd = () => {
    if (!selectedGame) return;
    const shouldStartLiveTimer = isTimedGame && startTimerNow;
    addActivityToSession(
      sessionId,
      selectedGame.id,
      quantity,
      selectedTariffId || undefined,
      shouldStartLiveTimer,
      isTimedGame && !shouldStartLiveTimer ? durationMinutes : undefined,
      isManualPrice ? manualPrice : undefined,
      playerCount,
      customExtraPersonPrice
    );
    if (shouldStartLiveTimer) {
      showToast(`لایو تایمر «${selectedGame.name}» (${playerCount} نفره) فعال و استارت خودکار شد.`, 'success');
    } else {
      showToast(`فعالیت «${selectedGame.name}» (${playerCount} نفره) به جلسه افزوده شد.`, 'success');
    }
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
        {/* Header */}
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">افزودن فعالیت و بازی</h2>
            <p className="text-xs text-slate-400">
              جلسه: <span className="text-amber-400 font-semibold">{session?.customerName}</span> (شناسه #{session?.sessionIdNumber})
            </p>
          </div>
        </div>

        {/* Filters and search */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="جستجوی نام یا کد بازی..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* نوار تب‌های بازی با دو فلش برای جابجایی به راست و چپ */}
          <div className="flex items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-lg p-1">
            <button
              type="button"
              onClick={handleMoveRight}
              title="رفتن به تب سمت راست"
              aria-label="تب سمت راست"
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition-colors shrink-0 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5 flex-1">
              {categoriesList.map((cat) => (
                <button
                  key={cat.id}
                  id={`tab-activity-${cat.id}`}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 text-[11px] rounded-md font-medium whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleMoveLeft}
              title="رفتن به تب سمت چپ"
              aria-label="تب سمت چپ"
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition-colors shrink-0 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Two-column layout: Games list + Selected Game config */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 overflow-y-auto flex-1 pr-1">
          {/* Games list column */}
          <div className="md:col-span-6 space-y-1.5 overflow-y-auto max-h-[340px] pl-1">
            {filteredGames.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">بازی با این مشخصات یافت نشد.</div>
            ) : (
              filteredGames.map((game) => {
                const isSelected = game.id === selectedGame?.id;
                return (
                  <div
                    key={game.id}
                    onClick={() => handleSelectGame(game)}
                    className={`p-2.5 rounded-xl border text-right cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/50 ring-1 ring-amber-500/50'
                        : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/40 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-200">{game.name}</span>
                        {game.isFrequent && (
                          <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded font-medium">
                            پرتکرار
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {game.categoryTitle} · کد: {game.code}
                      </div>
                    </div>
                    <div className="text-left font-mono">
                      <div className="text-xs font-bold text-amber-400">
                        {formatToman(game.basePrice)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {game.pricingModelTitle}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Configuration column */}
          {selectedGame && (
            <div className="md:col-span-6 bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="border-b border-slate-800 pb-2">
                  <div className="text-xs font-bold text-slate-100">{selectedGame.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{selectedGame.description}</div>
                </div>

                {/* Clean Tariff Selector without cluttered action buttons */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-amber-400" />
                    <span>تعرفه و نرخ بازی</span>
                  </label>

                  <select
                    value={selectedTariffId || (activeTariffInfo?.tariff?.id ?? '')}
                    onChange={(e) => setSelectedTariffId(e.target.value)}
                    disabled={isManualPrice}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-medium disabled:opacity-40 cursor-pointer"
                  >
                    {selectedGame.tariffs && selectedGame.tariffs.length > 0 ? (
                      selectedGame.tariffs.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} — {formatToman(t.price)}
                        </option>
                      ))
                    ) : (
                      <option value="">
                        نرخ پایه پیش‌فرض — {formatToman(selectedGame.basePrice)}
                      </option>
                    )}
                  </select>
                </div>

                {/* Player Count & Extra Person Selection (نفر اضافه / نفر سوم) */}
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-amber-400" />
                      <span>تعداد نفرات بازی:</span>
                    </label>
                    <span className="text-[10px] text-slate-400">
                      پایه: {toPersianDigits(selectedGame.basePlayers || 2)} نفره
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((num) => {
                      const base = selectedGame.basePlayers || 2;
                      const isExtra = num > base;
                      const extraCount = Math.max(0, num - base);
                      const isSelected = playerCount === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setPlayerCount(num)}
                          className={`py-1 px-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                            isSelected
                              ? isExtra
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-sm'
                              : 'bg-slate-950 border border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          <span>{toPersianDigits(num)} نفر</span>
                          <span className="text-[9px] font-normal font-sans opacity-80">
                            {isExtra ? `+${toPersianDigits(extraCount)} نفر اضافه` : num === base ? 'پایه استاندارد' : 'تک‌نفره'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {playerCount > (selectedGame.basePlayers || 2) && (
                    <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-300 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <UserPlus className="w-3 h-3 text-amber-400" />
                        <span>
                          نرخ نفر سوم و اضافه ({toPersianDigits(playerCount - (selectedGame.basePlayers || 2))} × {formatToman(customExtraPersonPrice)}):
                        </span>
                      </div>
                      <span className="font-mono font-bold text-amber-400">
                        +{formatToman((playerCount - (selectedGame.basePlayers || 2)) * customExtraPersonPrice)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Manual Rate Override Option */}
                <div className="pt-1">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isManualPrice}
                        onChange={(e) => {
                          setIsManualPrice(e.target.checked);
                          if (e.target.checked && manualPrice === 0) {
                            setManualPrice(calculatedPrice.unitPrice || selectedGame?.basePrice || 0);
                          }
                        }}
                        className="rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                      />
                      <span>تعیین نرخ دستی / توافقی</span>
                    </label>
                    {isManualPrice && (
                      <span className="text-[10px] text-amber-400 font-medium">حالت اختصاصی فعال</span>
                    )}
                  </div>

                  {isManualPrice && (
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-1.5 animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-300">مبلغ نرخ دستی برای هر واحد:</span>
                        <span className="text-xs font-mono font-bold text-amber-400">
                          {formatToman(manualPrice)}
                        </span>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={manualPrice ? formatInputNumber(manualPrice) : ''}
                        onChange={(e) => setManualPrice(parseInputNumber(e.target.value))}
                        placeholder="مبلغ مورد نظر به تومان..."
                        className="w-full bg-slate-950 border border-amber-500/50 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-amber-300 text-left focus:outline-none focus:border-amber-400"
                        autoFocus
                      />
                      {isTimedGame && !startTimerNow && (
                        <div className="text-[10px] text-emerald-400 font-sans flex items-center justify-between pt-1 border-t border-amber-500/20">
                          <span>محاسبه تناسبی برای {toPersianDigits(durationMinutes)} دقیقه:</span>
                          <span className="font-mono font-bold">
                            {formatToman(Math.round(manualPrice / (selectedGame?.pricingModel === 'per_hour' ? 60 : selectedGame?.pricingModel === 'per_15min' ? 15 : 30)))} به ازای هر دقیقه
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Quantity selector */}
                {!isTimedGame ? (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      تعداد ({calculatedPrice.unitTitle})
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="w-16 text-center bg-slate-900 border border-slate-800 rounded-lg py-1.5 text-xs font-bold text-slate-100 focus:outline-none focus:border-amber-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity(quantity + 1)}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                      <div className="flex items-center gap-1 mr-2">
                        {[1, 2, 3, 4].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setQuantity(num)}
                            className={`px-2 py-1 text-[11px] rounded font-mono cursor-pointer ${
                              quantity === num
                                ? 'bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30'
                                : 'bg-slate-800/80 text-slate-400 hover:bg-slate-800'
                            }`}
                          >
                            {toPersianDigits(num)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Timed game options: With Auto-Start Live Timer */
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                      <div className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          نحوه محاسبه زمان بازی
                        </span>
                        {startTimerNow && (
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            استارت خودکار فعال
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {/* شروع لایو تایمر: با کلیک مستقیم استارت خودکار می‌شود */}
                        <button
                          type="button"
                          onClick={() => {
                            setStartTimerNow(true);
                            handleStartLiveTimerDirectly();
                          }}
                          className={`p-2.5 rounded-lg text-xs font-bold border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                            startTimerNow
                              ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 ring-1 ring-emerald-500/40 shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                          }`}
                          title="کلیک جهت شروع فوری لایو تایمر و استارت خودکار زمان"
                        >
                          <Play className="w-4 h-4 fill-emerald-400 text-emerald-400" />
                          <span>شروع لایو تایمر</span>
                          <span className="text-[9px] text-emerald-400 font-normal">(استارت خودکار لحظه‌ای)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setStartTimerNow(false)}
                          className={`p-2.5 rounded-lg text-xs font-medium border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                            !startTimerNow
                              ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold ring-1 ring-amber-500/30'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                          }`}
                          title="محاسبه بر اساس مدت زمان معین"
                        >
                          <Clock className="w-4 h-4 text-sky-400" />
                          <span>مدت زمان معین</span>
                          <span className="text-[9px] text-slate-500 font-normal">(زمان پیش‌فرض)</span>
                        </button>
                      </div>

                      {!startTimerNow && (
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            مدت زمان (دقیقه):
                          </label>
                          <div className="flex items-center gap-1.5">
                            {[15, 30, 45, 60].map((mins) => (
                              <button
                                key={mins}
                                type="button"
                                onClick={() => setDurationMinutes(mins)}
                                className={`flex-1 py-1 text-xs rounded font-mono cursor-pointer ${
                                  durationMinutes === mins
                                    ? 'bg-amber-500 text-slate-950 font-bold'
                                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                }`}
                              >
                                {toPersianDigits(mins)} دقیقه
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Price calculation summary & bottom submit button */}
              <div className="mt-4 pt-3 border-t border-slate-800">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>نرخ واحد:</span>
                  <span className="font-mono text-slate-200">
                    {formatToman(finalPriceResult.unitPrice)}
                    {isManualPrice && <span className="text-[10px] text-amber-400 mr-1.5">(دستی)</span>}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-100 mb-3">
                  <span>مبلغ کل فعالیت:</span>
                  <span className="font-mono text-sm text-emerald-400">
                    {isTimedGame && startTimerNow ? 'محاسبه لایو در زمان بازی (تایمر فعال)' : formatToman(finalPriceResult.totalPrice)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="w-full py-2.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {isTimedGame && startTimerNow
                      ? 'شروع بازی و استارت خودکار لایو تایمر'
                      : 'ثبت و افزودن به جلسه'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
