import React, { useState, useEffect } from 'react';
import {
  Clock,
  Plus,
  Coffee,
  CheckCircle,
  Play,
  Square,
  Trash2,
  User,
  Users,
  UserPlus,
  UserMinus,
  AlertCircle,
  Sparkles,
  FileText,
  Edit2,
  Check,
  ShoppingBag,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Session } from '../../types';
import { PricingEngine, PlayerSegment } from '../../services/pricingEngine';
import {
  formatDuration,
  formatToman,
  getElapsedSeconds,
  getTimeString,
  toPersianDigits,
} from '../../utils/formatters';

interface Props {
  session: Session;
}

// کادر جزئیات تغییر نفرات؛ با hover باز می‌شود (fixed تا داخل بخش اسکرول‌دار بریده نشود)
const SegmentDetailsHover: React.FC<{ segments: PlayerSegment[] }> = ({ segments }) => {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const POPUP_W = 272;

  const open = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.right - POPUP_W), window.innerWidth - POPUP_W - 8);
    const openUp = r.top > 220;
    setPos({ top: openUp ? r.top - 8 : r.bottom + 8, left, openUp } as any);
  };

  const p = pos as any;
  return (
    <div
      className="inline-block"
      tabIndex={0}
      onMouseEnter={(e) => open(e.currentTarget)}
      onMouseLeave={() => setPos(null)}
      onFocus={(e) => open(e.currentTarget)}
      onBlur={() => setPos(null)}
    >
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/80 border border-slate-700 text-[10px] text-slate-300 cursor-help hover:border-amber-500/50 hover:text-amber-300 transition-colors">
        <Users className="w-3 h-3" />
        <span>جزئیات تغییر نفرات ({toPersianDigits(segments.length)} بازه)</span>
      </span>

      {p && (
        <div
          style={{
            position: 'fixed',
            left: p.left,
            top: p.top,
            width: POPUP_W,
            transform: p.openUp ? 'translateY(-100%)' : undefined,
          }}
          className="z-[100] rounded-xl bg-slate-950 border border-amber-500/40 shadow-2xl p-2.5 space-y-1.5 pointer-events-none"
        >
          <div className="text-[10px] text-amber-300 font-bold border-b border-slate-800 pb-1">
            جزئیات تغییر نفرات در طول بازی
          </div>
          {segments.map((seg, i) => (
            <div key={i} className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-300">
                دقیقه {toPersianDigits(Math.round(seg.fromMinute))} تا {toPersianDigits(Math.round(seg.toMinute))}
                {' · '}
                <span className="font-bold">{toPersianDigits(seg.playerCount)} نفره</span>
              </span>
              <span className={seg.extraCost > 0 ? 'text-amber-300 font-mono' : 'text-slate-500 font-mono'}>
                {seg.extraCost > 0 ? `+${formatToman(seg.extraCost)}` : 'بدون نفر اضافه'}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[10px]">
            <span className="text-slate-400">جمع نفرات اضافه:</span>
            <span className="text-amber-300 font-mono font-bold">
              {formatToman(segments.reduce((sum, seg) => sum + seg.extraCost, 0))}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const SessionCard: React.FC<Props> = ({ session }) => {
  const {
    openModal,
    startItemTimer,
    stopItemTimer,
    resetItemTimer,
    removeItemFromSession,
    showConfirmDialog,
    cancelSession,
    updateSessionNotes,
    games,
    updateItemPlayerCount,
  } = useApp();

  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState(session.notes || '');

  // Keep notesDraft synced when session updates externally
  useEffect(() => {
    if (!isEditingNotes) {
      setNotesDraft(session.notes || '');
    }
  }, [session.notes, isEditingNotes]);

  // Elapsed timer for the session
  const [elapsedSecs, setElapsedSecs] = useState<number>(() =>
    getElapsedSeconds(session.startTime)
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSecs(getElapsedSeconds(session.startTime));
    }, 1000);
    return () => clearInterval(timer);
  }, [session.startTime]);

  const handleCancel = () => {
    showConfirmDialog({
      title: 'لغو جلسه شهربازی',
      message: `آیا از لغو جلسه «${session.customerName}» و استرداد اقلام بوفه اطمینان دارید؟`,
      confirmText: 'بله، لغو شود',
      isDestructive: true,
      onConfirm: () => cancelSession(session.id),
    });
  };

  const hasRunningTimers = session.items.some((i) => i.isTimerRunning);

  // Compute live total reflecting real-time elapsed time
  const liveTotalAmount = session.items.reduce((sum, item) => {
    if (item.isTimerRunning) {
      const game = games.find((g) => g.id === item.itemId);
      const { livePrice } = PricingEngine.getLiveItemPrice(item, game);
      return sum + livePrice;
    }
    return sum + item.totalPrice;
  }, 0);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all relative overflow-hidden group">
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3
                  onClick={() => openModal('edit_session_customer', { sessionId: session.id })}
                  title={
                    session.isWalkIn
                      ? 'کلیک جهت تبدیل مشتری گذری به مشتری با اسم و فامیل'
                      : 'کلیک جهت تغییر یا ویرایش نام مشتری'
                  }
                  className="text-sm font-bold text-slate-100 leading-tight cursor-pointer hover:text-amber-400 group/cust flex items-center gap-1 transition-colors"
                >
                  <span>{session.customerName}</span>
                  <Edit2 className="w-3 h-3 text-slate-500 group-hover/cust:text-amber-400 opacity-60 group-hover/cust:opacity-100 transition-opacity shrink-0" />
                </h3>
                {session.customerCode && (
                  <span className="text-[10px] bg-amber-500/15 border border-amber-500/30 text-amber-300 px-1.5 py-0.2 rounded font-mono font-bold">
                    کد: {toPersianDigits(session.customerCode)}
                  </span>
                )}
                {session.isWalkIn && (
                  <button
                    type="button"
                    onClick={() => openModal('edit_session_customer', { sessionId: session.id })}
                    title="کلیک جهت تبدیل مشتری گذری به مشتری با اسم و فامیل"
                    className="text-[10px] bg-sky-500/20 hover:bg-sky-500/30 text-sky-400 hover:text-sky-300 px-1.5 py-0.2 rounded font-medium transition-colors cursor-pointer"
                  >
                    گذار
                  </button>
                )}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                <span>جلسه #{toPersianDigits(session.sessionIdNumber)}</span>
                {session.customerPhone && (
                  <>
                    <span>·</span>
                    <span className="font-mono text-slate-300 font-semibold">{toPersianDigits(session.customerPhone)}</span>
                  </>
                )}
                <span>·</span>
                <span className="font-mono">ورود: {getTimeString(new Date(session.startTime))}</span>
              </div>
            </div>
          </div>

          {/* Running Duration Timer */}
          <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 text-amber-400 font-mono font-bold text-xs shrink-0">
            <Clock className="w-3.5 h-3.5 animate-pulse text-amber-400" />
            <span dir="ltr">{formatDuration(elapsedSecs)}</span>
          </div>
        </div>

        {/* Quick Add Buttons on Card */}
        <div className="grid grid-cols-3 gap-1.5 my-3">
          <button
            onClick={() => openModal('add_activity', { sessionId: session.id })}
            className="py-1.5 px-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title="افزودن فعالیت و بازی به این جلسه"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">افزودن فعالیت</span>
          </button>
          <button
            onClick={() => openModal('add_snack', { sessionId: session.id })}
            className="py-1.5 px-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title="افزودن خوراکی و بوفه به این جلسه"
          >
            <Coffee className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">افزودن خوراکی</span>
          </button>
          <button
            onClick={() => openModal('add_store_product', { sessionId: session.id })}
            className="py-1.5 px-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 hover:text-indigo-200 border border-indigo-500/30 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title="خرید از فروشگاه و غرفه اسباب‌بازی برای این جلسه"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">فروشگاه</span>
          </button>
        </div>

        {/* Session Items List */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5 mb-3 min-h-[140px] max-h-[180px] overflow-y-auto">
          <div className="text-[11px] font-semibold text-slate-400 mb-1.5 flex items-center justify-between border-b border-slate-800/60 pb-1">
            <span>فعالیت‌های انجام‌شده:</span>
            <span className="font-mono">{toPersianDigits(session.items.length)} ردیف</span>
          </div>

          {session.items.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs">
              هنوز فعالیتی برای این جلسه ثبت نشده است.
            </div>
          ) : (
            <div className="space-y-1.5">
              {session.items.map((item) => {
                const game = games.find((g) => g.id === item.itemId);
                const isTimed = Boolean(
                  item.isTimerRunning ||
                  ['per_15min', 'per_30min', 'per_minute', 'per_hour', 'custom'].includes(game?.pricingModel || '') ||
                  item.unit.includes('دقیقه') ||
                  item.unit.includes('ساعت') ||
                  item.unit.includes('لایو')
                );
                const liveInfo = item.isTimerRunning ? PricingEngine.getLiveItemPrice(item, game) : null;
                const displayPrice = liveInfo ? liveInfo.livePrice : item.totalPrice;
                const displayMinutes = liveInfo ? liveInfo.liveMinutes : item.durationMinutes;

                const isGame = item.type === 'game';
                const basePlayers = item.basePlayers || game?.basePlayers || 2;
                const currentPlayers = item.playerCount || basePlayers;
                const extraPersons = item.extraPersonsCount !== undefined ? item.extraPersonsCount : Math.max(0, currentPlayers - basePlayers);
                const extraPersonRate = item.extraPersonPriceSnapshot !== undefined ? item.extraPersonPriceSnapshot : (game?.extraPersonPrice ?? 40000);
                const effectiveRateForDisplay = liveInfo ? liveInfo.effectiveUnitPrice : (item.unitPriceSnapshot + extraPersons * extraPersonRate);

                return (
                <div
                  key={item.id}
                  className={`flex flex-col text-xs py-2 px-2.5 rounded-xl transition-colors ${
                    item.isTimerRunning ? 'bg-emerald-500/10 border border-emerald-500/30' : 'hover:bg-slate-900/80 bg-slate-950/40 border border-transparent hover:border-slate-800 group/item'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-200 truncate">{item.name}</span>
                        {item.isTimerRunning && (
                          <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold flex items-center gap-1 shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                            <span>لایو فعال</span>
                          </span>
                        )}
                        {item.appliedTariffName && (
                          <span className="text-[9px] text-slate-400 bg-slate-800/60 px-1 rounded">
                            {item.appliedTariffName}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>
                          {item.quantity} {item.unit}
                        </span>
                        {item.isTimerRunning && liveInfo ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold text-[10px]">
                            <Clock className="w-2.5 h-2.5 animate-spin text-emerald-400" />
                            <span dir="ltr">{formatDuration(liveInfo.liveSeconds)}</span>
                            <span className="text-[9px] font-sans font-normal">(در حال محاسبه)</span>
                          </span>
                        ) : displayMinutes !== undefined ? (
                          <span className={item.isTimerRunning ? 'text-emerald-400 font-bold' : ''}>
                            ({toPersianDigits(displayMinutes)} دقیقه)
                          </span>
                        ) : null}
                        {item.isTimerRunning && (
                          <span className="text-[9px] text-emerald-400/90 bg-emerald-500/10 px-1.5 py-0.2 rounded font-sans">
                            {`نرخ: ${toPersianDigits(
                              Math.round(
                                effectiveRateForDisplay /
                                  (game?.pricingModel === 'per_hour' || item.unit?.includes('ساعت')
                                    ? 60
                                    : game?.pricingModel === 'per_15min' || item.unit?.includes('۱۵')
                                    ? 15
                                    : game?.pricingModel === 'per_minute' || item.unit === 'دقیقه'
                                    ? 1
                                    : 30)
                              ).toLocaleString()
                            )} ت/دقیقه`}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions & Price */}
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Item Timer Start / Stop Controls */}
                      {isTimed && (
                        <div className="flex items-center gap-1">
                          {item.isTimerRunning ? (
                            <button
                              title="توقف موقت تایمر (زمان ثبت می‌شود و ریست نمی‌شود)"
                              onClick={() => stopItemTimer(session.id, item.id)}
                              className="p-1 px-1.5 rounded bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 transition-colors flex items-center gap-0.5 text-[10px] font-bold cursor-pointer"
                            >
                              <Square className="w-3 h-3 fill-current" />
                              <span>توقف</span>
                            </button>
                          ) : (
                            <>
                              <button
                                title={
                                  (item.accumulatedSeconds !== undefined && item.accumulatedSeconds > 0) ||
                                  (item.durationMinutes !== undefined && item.durationMinutes > 0)
                                    ? 'ادامه تایمر از زمان قبلی (بدون ریست شدن)'
                                    : 'شروع تایمر'
                                }
                                onClick={() => startItemTimer(session.id, item.id)}
                                className="p-1 px-1.5 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors flex items-center gap-0.5 text-[10px] font-bold cursor-pointer"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                <span>
                                  {(item.accumulatedSeconds !== undefined && item.accumulatedSeconds > 0) ||
                                  (item.durationMinutes !== undefined && item.durationMinutes > 0)
                                    ? 'ادامه'
                                    : 'شروع'}
                                </span>
                              </button>

                              {/* Reset button if paused with prior elapsed time */}
                              {((item.accumulatedSeconds !== undefined && item.accumulatedSeconds > 0) ||
                                (item.durationMinutes !== undefined && item.durationMinutes > 0)) && (
                                <button
                                  title="ریست و بازنشانی تایمر به صفر"
                                  onClick={() => resetItemTimer(session.id, item.id)}
                                  className="p-1 rounded bg-slate-800 text-slate-400 hover:text-amber-400 hover:bg-slate-700 transition-colors text-[9px] cursor-pointer"
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}

                      <span className={`font-mono font-bold text-xs ${item.isTimerRunning ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {formatToman(displayPrice)}
                      </span>

                      {/* Delete item button */}
                      <button
                        title="حذف فعالیت"
                        onClick={() => removeItemFromSession(session.id, item.id)}
                        className="text-slate-500 hover:text-rose-400 p-0.5 transition-colors opacity-0 group-hover/item:opacity-100"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Player Count & Extra Person Controls (نفر اضافه / نفر سوم) */}
                  {isGame && (() => {
                    const segMinutes = liveInfo ? liveInfo.liveMinutes : item.durationMinutes || 0;
                    const segments =
                      item.playerHistory && item.playerHistory.length > 1 && segMinutes > 0
                        ? PricingEngine.getPlayerSegments(item, game, segMinutes)
                        : [];
                    const canDecrease = currentPlayers > 1;
                    return (
                      <div className="mt-2 pt-1.5 border-t border-slate-800/60 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              title={`نرخ پایه (${toPersianDigits(basePlayers)} نفره) + ${toPersianDigits(extraPersons)} نفر اضافه (هر نفر ${formatToman(extraPersonRate)})`}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                                extraPersons > 0
                                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                  : 'bg-slate-800/80 border-slate-700/60 text-slate-300'
                              }`}
                            >
                              <Users className={`w-3.5 h-3.5 ${extraPersons > 0 ? 'text-amber-400' : 'text-slate-400'}`} />
                              <span>{toPersianDigits(currentPlayers)} نفره</span>
                              {extraPersons > 0 ? (
                                <span className="text-[9px] text-amber-400/90 font-normal">
                                  ({toPersianDigits(extraPersons)} نفر اضافه: +{formatToman(extraPersons * extraPersonRate)})
                                </span>
                              ) : (
                                <span className="text-[9px] text-slate-400 font-normal">(پایه)</span>
                              )}
                            </span>
                          </div>

                          {/* Stepper: کم کردن / زیاد کردن نفرات — هر دو همیشه نمایش داده می‌شوند */}
                          <div className="inline-flex items-stretch rounded-lg overflow-hidden border border-slate-600 shadow-sm">
                            <button
                              type="button"
                              disabled={!canDecrease}
                              onClick={() => updateItemPlayerCount(session.id, item.id, -1, true)}
                              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                canDecrease
                                  ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/35 active:scale-95 cursor-pointer'
                                  : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                              }`}
                              title={
                                extraPersons > 0
                                  ? 'کم کردن یک نفر (از این لحظه نرخ نفر اضافه کم می‌شود)'
                                  : 'کم کردن یک نفر'
                              }
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              <span>کم کردن</span>
                            </button>
                            <span className="px-3 flex items-center text-[11px] text-slate-100 font-mono font-bold bg-slate-950 border-x border-slate-600">
                              {toPersianDigits(currentPlayers)}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemPlayerCount(session.id, item.id, 1, true)}
                              className="flex items-center gap-1 px-2.5 py-1 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/35 active:scale-95 text-[11px] font-bold transition-colors cursor-pointer"
                              title={`افزودن یک نفر (از این لحظه نرخ نفر اضافه: ${formatToman(extraPersonRate)})`}
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{currentPlayers >= basePlayers ? `نفر ${toPersianDigits(currentPlayers + 1)}` : 'افزودن'}</span>
                            </button>
                          </div>
                        </div>

                        {extraPersonRate > 0 && (
                          <div className="text-[9px] text-slate-500">
                            نرخ هر نفر اضافه: {formatToman(extraPersonRate)} — فقط برای مدتی که حضور داشته حساب می‌شود
                          </div>
                        )}

                        {/* جزئیات جابجایی نفرات: داخل کادری که با hover باز می‌شود */}
                        {segments.length > 1 && <SegmentDetailsHover segments={segments} />}
                      </div>
                    );
                  })()}
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* بخش یادداشت جلسه (Notes Section) */}
        <div className="mb-3 px-2.5 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>یادداشت جلسه</span>
            </span>

            {!isEditingNotes && (
              <button
                type="button"
                onClick={() => {
                  setNotesDraft(session.notes || '');
                  setIsEditingNotes(true);
                }}
                className="text-[10px] text-slate-400 hover:text-amber-400 flex items-center gap-1 transition-colors"
                title={session.notes ? 'ویرایش یادداشت' : 'افزودن یادداشت'}
              >
                {session.notes ? (
                  <>
                    <Edit2 className="w-3 h-3" />
                    <span>ویرایش</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3 h-3" />
                    <span>افزودن</span>
                  </>
                )}
              </button>
            )}
          </div>

          {isEditingNotes ? (
            <div className="space-y-1.5 mt-1.5">
              <textarea
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="یادداشت جلسه (مثلاً کد کمد، مناسبت تولد، موارد ایمنی)..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none font-sans"
                autoFocus
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setNotesDraft(session.notes || '');
                    setIsEditingNotes(false);
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSessionNotes(session.id, notesDraft);
                    setIsEditingNotes(false);
                  }}
                  className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition-colors flex items-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  <span>ذخیره</span>
                </button>
              </div>
            </div>
          ) : session.notes ? (
            <p className="text-slate-300 text-[11px] leading-relaxed break-words bg-slate-900/60 p-2 rounded-lg border border-slate-800/60">
              {session.notes}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => {
                setNotesDraft('');
                setIsEditingNotes(true);
              }}
              className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors w-full text-right py-1 block"
            >
              + ثبت یادداشت برای این جلسه (کمد، همراهان، نکات خاص)...
            </button>
          )}
        </div>
      </div>

      {/* Card Footer: Current Total + End Session */}
      <div className="pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
            {hasRunningTimers ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400 font-bold">جمع زنده جلسه:</span>
              </>
            ) : (
              <span>جمع فعلی:</span>
            )}
          </span>
          <span className={`text-sm font-extrabold font-mono ${hasRunningTimers ? 'text-emerald-400' : 'text-slate-100'}`}>
            {formatToman(hasRunningTimers ? liveTotalAmount : session.totalAmount)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleCancel}
            className="py-2 px-2 rounded-lg bg-slate-950 hover:bg-rose-950/30 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-900/50 text-xs font-medium transition-colors"
          >
            لغو جلسه
          </button>

          <button
            onClick={() => openModal('checkout', { sessionId: session.id })}
            className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-sm flex items-center justify-center gap-1.5"
          >
            <CheckCircle className="w-4 h-4" />
            <span>پایان جلسه و تسویه</span>
          </button>
        </div>
      </div>
    </div>
  );
};
