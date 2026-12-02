import { Game, LoyaltyStampRules, SessionItem } from '../types';
import { PricingEngine } from './pricingEngine';

export const DEFAULT_LOYALTY_STAMP_RULES: LoyaltyStampRules = {
  perHour: 1,
  per30Min: 1,
  per15Min: 1,
};

export function resolveLoyaltyRules(rules?: Partial<LoyaltyStampRules>): LoyaltyStampRules {
  return { ...DEFAULT_LOYALTY_STAMP_RULES, ...(rules || {}) };
}

/**
 * تعداد مهری که یک فعالیت روی کارت وفاداری پر می‌کند.
 * - بازی ساعتی: مهر هر ساعت × تعداد ساعت‌های کامل بازی (حداقل ۱ واحد)
 * - بازی نیم‌ساعتی: مهر هر ۳۰ دقیقه × تعداد بلوک‌های ۳۰ دقیقه‌ای
 * - بازی ربع‌ساعتی: مهر هر ۱۵ دقیقه × تعداد بلوک‌های ۱۵ دقیقه‌ای
 * - سایر بازی‌ها (هر دست، هر نفر، ثابت، دقیقه‌ای): مثل قبل، تعداد × ۱ مهر
 */
export function getLoyaltyStampsForItem(
  item: SessionItem,
  game: Game | undefined,
  rulesInput?: Partial<LoyaltyStampRules>
): number {
  const rules = resolveLoyaltyRules(rulesInput);
  const model = game?.pricingModel;
  const fallback = Math.max(0, item.quantity || 0);

  let perUnit: number | undefined;
  let unitMinutes = 0;
  if (model === 'per_hour') {
    perUnit = rules.perHour;
    unitMinutes = 60;
  } else if (model === 'per_30min') {
    perUnit = rules.per30Min;
    unitMinutes = 30;
  } else if (model === 'per_15min') {
    perUnit = rules.per15Min;
    unitMinutes = 15;
  }
  if (perUnit === undefined) return fallback;

  const minutes = item.durationMinutes ?? Math.round(PricingEngine.getElapsedSeconds(item) / 60);
  const units = Math.max(1, Math.floor((minutes + 0.0001) / unitMinutes));
  return Math.max(0, Math.round(perUnit * units * Math.max(1, item.quantity || 1)));
}
