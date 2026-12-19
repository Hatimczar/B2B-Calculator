import type { FlorenceRules } from '@/data/default-rules';
import { resolveNoonRate } from '@/data/noon-fees';
import { resolveTrendyolRate } from '@/data/trendyol-fees';

/** Every sales channel the calculator knows, for "what price do I need?" maths. */
export type PlatformKey =
  | 'noon'
  | 'trendyol'
  | 'direct'
  | 'shopifyZiina'
  | 'directZiina'
  | 'shopifyBnpl'
  | 'directBnpl'
  | 'shopifyStripe'
  | 'paymentLink';

export const PLATFORM_LABELS: Record<PlatformKey, string> = {
  noon: 'Noon',
  trendyol: 'Trendyol',
  direct: 'Direct Sale (no fees)',
  shopifyZiina: 'Shopify + Ziina',
  directZiina: 'Direct Ziina Payment Link',
  shopifyBnpl: 'Shopify + BNPL (Tabby/Tamara)',
  directBnpl: 'Direct BNPL Link',
  shopifyStripe: 'Shopify + Credit Card (Stripe)',
  paymentLink: 'Direct Stripe Payment Link',
};

export const PLATFORM_ORDER = Object.keys(PLATFORM_LABELS) as PlatformKey[];

export interface SolveOptions {
  noonCategoryId?: string;
  trendyolCategoryId?: string;
  brand?: string;
}

/** Percentage + flat fee a channel charges at a given VAT-inclusive price. */
function feesFor(platform: PlatformKey, rules: FlorenceRules, price: number, o: SolveOptions): { pct: number; flat: number } {
  switch (platform) {
    case 'noon':
      return { pct: resolveNoonRate(o.noonCategoryId ?? '', o.brand, price).rate, flat: 0 };
    case 'trendyol':
      return { pct: resolveTrendyolRate(o.trendyolCategoryId ?? '', o.brand, false, price).rate, flat: 0 };
    case 'direct':
      return { pct: 0, flat: 0 };
    case 'shopifyStripe':
      return { pct: rules.shopifyPercent + rules.stripePercent, flat: 0 };
    case 'paymentLink':
      return { pct: rules.stripePercent, flat: 0 };
    case 'shopifyBnpl':
      return { pct: rules.shopifyPercent + rules.tabbyTamaraPercent, flat: rules.tabbyTamaraFlatFee };
    case 'directBnpl':
      return { pct: rules.tabbyTamaraPercent, flat: rules.tabbyTamaraFlatFee };
    case 'shopifyZiina':
      return { pct: rules.shopifyPercent + rules.ziinaPercent, flat: rules.ziinaFlatFee };
    case 'directZiina':
      return { pct: rules.ziinaPercent, flat: rules.ziinaFlatFee };
  }
}

/** Net profit (ex-VAT, before shipping/handling) and margin on the VAT-inclusive price at a given price. */
export function outcomeAt(platform: PlatformKey, costExVat: number, price: number, rules: FlorenceRules, o: SolveOptions = {}) {
  const { pct, flat } = feesFor(platform, rules, price, o);
  const k = rules.vatOnFees ? 1 + rules.vatPercent : 1;
  const profit = price / (1 + rules.vatPercent) - costExVat - k * (price * pct + flat);
  return { profit, margin: price > 0 ? profit / price : 0, feePercent: pct };
}

/**
 * Lowest VAT-inclusive selling price that reaches the target.
 * - margin: net profit as a share of the selling price (the "Net Margin" shown everywhere else)
 * - markup: net profit as a share of cost
 * Tiered rates (Noon/Trendyol) depend on the price, so it iterates until the rate settles.
 * Returns null when the fees plus target eat more than the whole price.
 */
export function solvePrice(
  platform: PlatformKey,
  costExVat: number,
  target: { margin?: number; markup?: number },
  rules: FlorenceRules,
  o: SolveOptions = {}
): number | null {
  if (!(costExVat > 0)) return null;
  const m = target.margin ?? 0;
  const u = target.markup ?? 0;
  const k = rules.vatOnFees ? 1 + rules.vatPercent : 1;
  let price = costExVat * 1.3;
  for (let i = 0; i < 10; i++) {
    const { pct, flat } = feesFor(platform, rules, price, o);
    const denom = 1 / (1 + rules.vatPercent) - k * pct - m;
    if (denom <= 0) return null;
    const next = (costExVat * (1 + u) + k * flat) / denom;
    if (Math.abs(next - price) < 0.005) return next;
    price = next;
  }
  return price;
}

/** Shop-friendly price at or above the exact one: whole dirhams under 100, otherwise ending in 9. */
export function friendlyPrice(p: number): number {
  if (p < 100) return Math.ceil(p);
  return Math.ceil((p + 1) / 10) * 10 - 1;
}
