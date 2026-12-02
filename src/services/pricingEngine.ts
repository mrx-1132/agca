import { Game, GameTariff, PricingModel, SessionItem } from '../types';
import { isIranianWeekend } from '../utils/formatters';

export interface CalculatedPriceResult {
  unitPrice: number;
  effectiveUnitPrice?: number;
  totalPrice: number;
  tariffName: string;
  tariffId?: string;
  unitTitle: string;
  basePlayers?: number;
  playerCount?: number;
  extraPersonsCount?: number;
  extraPersonPrice?: number;
}

export interface PlayerSegment {
  fromMinute: number; // دقیقه‌ی شروع بازه (از ابتدای بازی)
  toMinute: number; // دقیقه‌ی پایان بازه
  playerCount: number;
  extraPersonsCount: number;
  extraCost: number; // هزینه‌ی نفرات اضافه فقط در همین بازه
}

/**
 * Intelligent Pricing Engine
 * Calculates item pricing based on game configuration, active tariffs,
 * current time/day of week, and quantity or elapsed duration.
 */
export class PricingEngine {
  /**
   * Determine the most appropriate tariff for a game at the given moment
   */
  static getActiveTariff(game: Game, date = new Date(), forceTariffId?: string): { tariff: GameTariff | null; name: string; price: number } {
    if (forceTariffId && game.tariffs && game.tariffs.length > 0) {
      const found = game.tariffs.find((t) => t.id === forceTariffId);
      if (found) {
        return { tariff: found, name: found.name, price: found.price };
      }
    }

    if (!game.tariffs || game.tariffs.length === 0) {
      return { tariff: null, name: 'تعرفه پایه', price: game.basePrice };
    }

    const isWeekend = isIranianWeekend(date);
    const currentHour = date.getHours();

    // 1. Check for weekend tariff if today is weekend
    if (isWeekend) {
      const weekendTariff = game.tariffs.find((t) => t.type === 'weekend' || t.isWeekendOnly);
      if (weekendTariff) {
        return { tariff: weekendTariff, name: weekendTariff.name, price: weekendTariff.price };
      }
    }

    // 2. Check for time-of-day tariffs (morning or evening/night)
    const timeTariff = game.tariffs.find((t) => {
      if (t.startHour !== undefined && t.endHour !== undefined) {
        if (t.startHour <= t.endHour) {
          return currentHour >= t.startHour && currentHour < t.endHour;
        } else {
          // Overnight bracket
          return currentHour >= t.startHour || currentHour < t.endHour;
        }
      }
      return false;
    });

    if (timeTariff) {
      return { tariff: timeTariff, name: timeTariff.name, price: timeTariff.price };
    }

    // 3. Fallback to standard tariff or base price
    const standardTariff = game.tariffs.find((t) => t.type === 'standard');
    if (standardTariff) {
      return { tariff: standardTariff, name: standardTariff.name, price: standardTariff.price };
    }

    return { tariff: null, name: 'تعرفه استاندارد', price: game.basePrice };
  }


  /**
   * Base minutes of one pricing unit (e.g. 60 for hourly, 30 for half-hour)
   */
  static getBaseMinutes(model: PricingModel | undefined, unit?: string): number {
    switch (model) {
      case 'per_minute':
        return 1;
      case 'per_15min':
        return 15;
      case 'per_30min':
        return 30;
      case 'per_hour':
      case 'tiered':
        return 60;
      case 'custom':
      default: {
        if (unit?.includes('ساعت') || unit?.includes('60')) return 60;
        if (unit?.includes('15') || unit?.includes('۱۵')) return 15;
        if (unit === 'دقیقه') return 1;
        return 30;
      }
    }
  }

  static isTimeBasedModel(model: PricingModel | undefined): boolean {
    return ['per_minute', 'per_15min', 'per_30min', 'per_hour', 'tiered', 'custom'].includes(model || '');
  }

  /**
   * Resolve the rate of one extra person for an item
   */
  private static getExtraRate(item: SessionItem, game?: Game): number {
    return item.extraPersonPriceSnapshot !== undefined
      ? item.extraPersonPriceSnapshot
      : game?.extraPersonPrice || 0;
  }

  private static getCurrentExtraCount(item: SessionItem, game?: Game): { basePlayers: number; playerCount: number; extra: number } {
    const basePlayers = item.basePlayers || game?.basePlayers || 2;
    const playerCount = item.playerCount || basePlayers;
    const extra =
      item.extraPersonsCount !== undefined ? item.extraPersonsCount : Math.max(0, playerCount - basePlayers);
    return { basePlayers, playerCount, extra };
  }

  /**
   * Weighted minutes inside [from, to]; for tiered model minutes after the first hour cost 80%
   */
  private static weightedMinutes(model: PricingModel | undefined, from: number, to: number): number {
    if (to <= from) return 0;
    if (model !== 'tiered') return to - from;
    const full = Math.max(0, Math.min(to, 60) - Math.min(from, 60));
    const discounted = Math.max(0, to - Math.max(from, 60));
    return full + discounted * 0.8;
  }

  /**
   * Split the played time into segments by the moment each extra person joined/left.
   * Extra persons are charged ONLY for the minutes they were actually present.
   */
  static getPlayerSegments(
    item: SessionItem,
    game: Game | undefined,
    billedMinutes: number
  ): PlayerSegment[] {
    const model = game?.pricingModel || 'per_15min';
    const baseMinutes = this.getBaseMinutes(model, item.unit);
    const extraRate = this.getExtraRate(item, game);
    const perMinuteExtra = extraRate / baseMinutes;
    const current = this.getCurrentExtraCount(item, game);

    const history =
      item.playerHistory && item.playerHistory.length > 0
        ? [...item.playerHistory].sort((a, b) => a.atSeconds - b.atSeconds)
        : [
            {
              atSeconds: 0,
              playerCount: current.playerCount,
              extraPersonsCount: current.extra,
              at: item.startTime || '',
            },
          ];

    const segments: PlayerSegment[] = [];
    history.forEach((h, idx) => {
      const from = Math.min(billedMinutes, h.atSeconds / 60);
      const next = history[idx + 1];
      const to = next ? Math.min(billedMinutes, next.atSeconds / 60) : billedMinutes;
      if (idx > 0 && to <= from && next) return; // لحظه‌ای که بلافاصله عوض شده
      segments.push({
        fromMinute: from,
        toMinute: Math.max(from, to),
        playerCount: h.playerCount,
        extraPersonsCount: h.extraPersonsCount,
        extraCost: Math.round(perMinuteExtra * h.extraPersonsCount * this.weightedMinutes(model, from, Math.max(from, to))),
      });
    });
    return segments;
  }

  /**
   * Total price of a time-based item for given billed minutes (extras charged per segment)
   */
  static computeTimedTotal(item: SessionItem, game: Game | undefined, billedMinutes: number): number {
    const model = game?.pricingModel || 'per_15min';
    const baseMinutes = this.getBaseMinutes(model, item.unit);
    const base = (item.unitPriceSnapshot / baseMinutes) * this.weightedMinutes(model, 0, billedMinutes);
    const extras = this.getPlayerSegments(item, game, billedMinutes).reduce((sum, seg) => sum + seg.extraCost, 0);
    return Math.round((base + extras) * Math.max(1, item.quantity));
  }

  /**
   * Seconds elapsed on an item's timer (accumulated + current run)
   */
  static getElapsedSeconds(item: SessionItem, now = Date.now()): number {
    const currentRun =
      item.isTimerRunning && item.timerStartedAt ? Math.max(0, Math.floor((now - item.timerStartedAt) / 1000)) : 0;
    const accumulated =
      item.accumulatedSeconds !== undefined
        ? item.accumulatedSeconds
        : item.durationMinutes
        ? item.durationMinutes * 60
        : 0;
    return accumulated + currentRun;
  }

  /**
   * Get human-readable unit name for a pricing model
   */
  static getUnitName(model: PricingModel): string {
    switch (model) {
      case 'per_game':
        return 'دست';
      case 'per_person':
        return 'نفر';
      case 'per_minute':
        return 'دقیقه';
      case 'per_15min':
        return '۱۵ دقیقه';
      case 'per_30min':
        return '۳۰ دقیقه';
      case 'per_hour':
        return 'ساعت';
      case 'fixed':
        return 'سرویس';
      case 'tiered':
        return 'پله';
      case 'custom':
        return 'دستی';
      default:
        return 'واحد';
    }
  }

  /**
   * Calculate live real-time price and elapsed minutes for an item with a running timer
   */
  static getLiveItemPrice(
    item: SessionItem,
    game?: Game,
    now = Date.now()
  ): {
    livePrice: number;
    liveMinutes: number;
    liveSeconds: number;
    isLive: boolean;
    effectiveUnitPrice: number;
    extraPersonsCount: number;
  } {
    const currentRunSeconds =
      item.isTimerRunning && item.timerStartedAt
        ? Math.max(0, Math.floor((now - item.timerStartedAt) / 1000))
        : 0;

    const accumulatedSeconds =
      item.accumulatedSeconds !== undefined
        ? item.accumulatedSeconds
        : item.durationMinutes
        ? item.durationMinutes * 60
        : 0;

    const totalElapsedSeconds = accumulatedSeconds + currentRunSeconds;

    // Calculate effective unit rate taking base players and extra persons into account
    const basePlayers = item.basePlayers || game?.basePlayers || 2;
    const playerCount = item.playerCount || basePlayers;
    const extraPersonsCount =
      item.extraPersonsCount !== undefined
        ? item.extraPersonsCount
        : Math.max(0, playerCount - basePlayers);
    const extraPersonRate =
      item.extraPersonPriceSnapshot !== undefined
        ? item.extraPersonPriceSnapshot
        : (game?.extraPersonPrice || 0);

    const effectiveUnitPrice = item.unitPriceSnapshot + extraPersonsCount * extraPersonRate;

    if (!item.isTimerRunning) {
      const minutes =
        item.durationMinutes !== undefined
          ? item.durationMinutes
          : totalElapsedSeconds > 0
          ? Math.max(1, Math.round(totalElapsedSeconds / 60))
          : 0;
      return {
        livePrice: item.totalPrice,
        liveMinutes: minutes,
        liveSeconds: totalElapsedSeconds,
        isLive: false,
        effectiveUnitPrice,
        extraPersonsCount,
      };
    }

    const liveMinutes = Math.max(1, Math.ceil(totalElapsedSeconds / 60));
    const model = game?.pricingModel || 'per_15min';

    let livePrice: number;
    if (this.isTimeBasedModel(model)) {
      // نفر اضافه فقط از لحظه‌ی افزوده‌شدن حساب می‌شود
      livePrice = this.computeTimedTotal(item, game, liveMinutes);
    } else {
      livePrice = Math.round(effectiveUnitPrice * Math.max(1, item.quantity));
    }

    return {
      livePrice,
      liveMinutes,
      liveSeconds: totalElapsedSeconds,
      isLive: true,
      effectiveUnitPrice,
      extraPersonsCount,
    };
  }

  /**
   * Calculate price based on game, quantity, duration in minutes, tariff, and optional player count
   */
  static calculateGamePrice(
    game: Game,
    quantity: number,
    durationMinutes?: number,
    forceTariffId?: string,
    now = new Date(),
    playerCount?: number,
    customExtraPersonPrice?: number
  ): CalculatedPriceResult {
    const { tariff, name: tariffName, price: unitPrice } = this.getActiveTariff(game, now, forceTariffId);
    const unitTitle = this.getUnitName(game.pricingModel);

    const basePlayers = tariff?.basePlayers || game.basePlayers || 2;
    const activePlayerCount = playerCount || basePlayers;
    const extraPersonsCount = Math.max(0, activePlayerCount - basePlayers);
    const extraPersonPrice =
      customExtraPersonPrice !== undefined
        ? customExtraPersonPrice
        : (tariff?.extraPersonPrice ?? game.extraPersonPrice ?? 0);

    const effectiveUnitPrice = unitPrice + extraPersonsCount * extraPersonPrice;

    let totalPrice = 0;
    const safeQty = Math.max(1, quantity);

    switch (game.pricingModel) {
      case 'per_game':
      case 'per_person':
      case 'fixed':
      case 'custom':
        totalPrice = effectiveUnitPrice * safeQty;
        break;

      case 'per_minute': {
        const mins = durationMinutes && durationMinutes > 0 ? durationMinutes : safeQty;
        totalPrice = effectiveUnitPrice * mins;
        break;
      }

      case 'per_15min': {
        const mins = durationMinutes && durationMinutes > 0 ? durationMinutes : safeQty * 15;
        totalPrice = (effectiveUnitPrice / 15) * mins;
        break;
      }

      case 'per_30min': {
        const mins = durationMinutes && durationMinutes > 0 ? durationMinutes : safeQty * 30;
        totalPrice = (effectiveUnitPrice / 30) * mins;
        break;
      }

      case 'per_hour': {
        const mins = durationMinutes && durationMinutes > 0 ? durationMinutes : safeQty * 60;
        totalPrice = (effectiveUnitPrice / 60) * mins;
        break;
      }

      case 'tiered': {
        const mins = durationMinutes && durationMinutes > 0 ? durationMinutes : safeQty * 60;
        if (mins <= 60) {
          totalPrice = (effectiveUnitPrice / 60) * mins;
        } else {
          const firstHour = effectiveUnitPrice;
          const remainingMinutes = mins - 60;
          const discountedPerMinute = (effectiveUnitPrice * 0.8) / 60;
          totalPrice = firstHour + remainingMinutes * discountedPerMinute;
        }
        break;
      }

      case 'custom': {
        const mins = durationMinutes && durationMinutes > 0 ? durationMinutes : safeQty * 30;
        let baseMinutes = 30;
        if (game.pricingModelTitle?.includes('ساعت')) baseMinutes = 60;
        else if (game.pricingModelTitle?.includes('15') || game.pricingModelTitle?.includes('۱۵')) baseMinutes = 15;
        else if (game.pricingModelTitle?.includes('دقیقه')) baseMinutes = 1;
        totalPrice = (effectiveUnitPrice / baseMinutes) * mins;
        break;
      }

      default:
        totalPrice = effectiveUnitPrice * safeQty;
    }

    return {
      unitPrice,
      effectiveUnitPrice,
      totalPrice: Math.round(totalPrice),
      tariffName,
      tariffId: tariff?.id,
      unitTitle,
      basePlayers,
      playerCount: activePlayerCount,
      extraPersonsCount,
      extraPersonPrice,
    };
  }

  /**
   * Recalculate duration and price for a timed activity when timer stops
   */
  static finalizeTimedItem(item: SessionItem, game: Game, stoppedAt = Date.now()): SessionItem {
    const currentRunSeconds = item.timerStartedAt
      ? Math.max(0, Math.floor((stoppedAt - item.timerStartedAt) / 1000))
      : 0;

    const accumulatedSeconds =
      item.accumulatedSeconds !== undefined
        ? item.accumulatedSeconds
        : item.durationMinutes
        ? item.durationMinutes * 60
        : 0;

    const totalElapsedSeconds = accumulatedSeconds + currentRunSeconds;
    const durationMinutes = Math.max(1, Math.round(totalElapsedSeconds / 60));

    // Calculate effective unit price including any extra persons
    const basePlayers = item.basePlayers || game.basePlayers || 2;
    const playerCount = item.playerCount || basePlayers;
    const extraPersonsCount =
      item.extraPersonsCount !== undefined
        ? item.extraPersonsCount
        : Math.max(0, playerCount - basePlayers);
    const extraPersonRate =
      item.extraPersonPriceSnapshot !== undefined
        ? item.extraPersonPriceSnapshot
        : (game.extraPersonPrice || 0);

    const effectiveUnitPrice = item.unitPriceSnapshot + extraPersonsCount * extraPersonRate;

    // Recalculate price: extra persons are charged only for the minutes they were present
    let totalPrice: number;
    if (this.isTimeBasedModel(game.pricingModel)) {
      totalPrice = this.computeTimedTotal(item, game, durationMinutes);
    } else {
      totalPrice = effectiveUnitPrice * (item.quantity || 1);
    }

    return {
      ...item,
      isTimerRunning: false,
      timerStartedAt: undefined,
      accumulatedSeconds: totalElapsedSeconds,
      durationMinutes,
      totalPrice: Math.round(totalPrice),
      endTime: new Date(stoppedAt).toISOString(),
    };
  }
}
