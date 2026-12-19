'use client';

import { useMemo, useState } from 'react';
import { useFlorenceStore } from '@/store/useFlorenceStore';
import { NOON_CATEGORIES } from '@/data/noon-fees';
import { TRENDYOL_CATEGORIES } from '@/data/trendyol-fees';
import { normalizeCost, formatAED, formatPercent } from '@/lib/calculations';
import { PLATFORM_LABELS, PLATFORM_ORDER, friendlyPrice, outcomeAt, solvePrice } from '@/lib/solve';
import { Card, SectionHeader, Field, PercentInput, SelectInput, Badge } from './ui';

const NOON_OPTIONS = NOON_CATEGORIES.map((c) => ({ value: c.id, label: `${c.family} — ${c.productType}` }));
const TRENDYOL_OPTIONS = TRENDYOL_CATEGORIES.map((c) => ({ value: c.id, label: `${c.categoryMain} — ${c.categoryGroup}` }));

export function TargetPricePanel({ onUsePrice }: { onUsePrice: () => void }) {
  const { product, rules } = useFlorenceStore();
  const setSellingPrice = useFlorenceStore((s) => s.setSellingPrice);
  const [margin, setMargin] = useState(0.15);
  const [noonCategoryId, setNoonCategoryId] = useState(NOON_OPTIONS[0]?.value ?? '');
  const [trendyolCategoryId, setTrendyolCategoryId] = useState(TRENDYOL_OPTIONS[0]?.value ?? '');

  const { costExVat } = normalizeCost(product.costRaw, product.costType, rules.vatPercent);
  const hasCost = costExVat > 0;

  const rows = useMemo(() => {
    const opts = { noonCategoryId, trendyolCategoryId, brand: product.brand };
    return PLATFORM_ORDER.map((key) => {
      const exact = solvePrice(key, costExVat, { margin }, rules, opts);
      if (exact === null) return { key, exact: null, friendly: null, profit: 0, achieved: 0 };
      const friendly = friendlyPrice(exact);
      const at = outcomeAt(key, costExVat, friendly, rules, opts);
      return { key, exact, friendly, profit: at.profit, achieved: at.margin };
    });
  }, [costExVat, margin, noonCategoryId, trendyolCategoryId, product.brand, rules]);

  const cheapest = rows.reduce<number | null>((best, r) => (r.friendly !== null && (best === null || r.friendly < best) ? r.friendly : best), null);

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <SectionHeader
          step="①"
          title="Target Price"
          subtitle="Pick the net margin you want and see the selling price each channel needs"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Target Net Margin" hint="Net profit ÷ selling price (incl. VAT), same as Net Margin elsewhere">
            <PercentInput value={margin} onValueChange={setMargin} />
          </Field>
          <Field label="Noon Category">
            <SelectInput value={noonCategoryId} onValueChange={setNoonCategoryId} options={NOON_OPTIONS} />
          </Field>
          <Field label="Trendyol Category">
            <SelectInput value={trendyolCategoryId} onValueChange={setTrendyolCategoryId} options={TRENDYOL_OPTIONS} />
          </Field>
        </div>
        <p className="mt-3 text-xs text-muted">
          Cost used: {formatAED(costExVat)} ex-VAT (from Product Details). Profit is before shipping and handling.
        </p>
      </Card>

      {!hasCost ? (
        <Card>
          <p className="py-6 text-center text-sm text-muted">Enter a cost price in Product Details to see target prices.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="py-2 pr-4">Channel</th>
                <th className="hidden py-2 pr-4 sm:table-cell">Exact price</th>
                <th className="py-2 pr-4">Friendly price</th>
                <th className="py-2 pr-4">Profit</th>
                <th className="hidden py-2 pr-4 sm:table-cell">Margin</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 pr-4 font-medium">
                    {PLATFORM_LABELS[r.key]}
                    {r.friendly !== null && r.friendly === cheapest && (
                      <span className="ml-2 align-middle">
                        <Badge tone="accent">Lowest</Badge>
                      </span>
                    )}
                  </td>
                  {r.friendly === null || r.exact === null ? (
                    <td colSpan={3} className="py-2.5 pr-4 text-xs text-muted">
                      Not reachable — fees plus this margin exceed the price
                    </td>
                  ) : (
                    <>
                      <td className="hidden py-2.5 pr-4 tabular-nums text-muted sm:table-cell">{formatAED(r.exact)}</td>
                      <td className="py-2.5 pr-4 font-semibold tabular-nums">{formatAED(r.friendly)}</td>
                      <td className="py-2.5 pr-4 tabular-nums text-profit">{formatAED(r.profit)}</td>
                      <td className="hidden py-2.5 pr-4 tabular-nums sm:table-cell">{formatPercent(r.achieved)}</td>
                    </>
                  )}
                  <td className="py-2.5 text-right">
                    {r.friendly !== null && (
                      <button
                        onClick={() => {
                          setSellingPrice(r.friendly as number);
                          onUsePrice();
                        }}
                        className="glass-pill px-3 py-1 text-xs font-medium text-accent transition-transform active:scale-95"
                      >
                        Use price
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted">
            Friendly price rounds up to the next whole dirham under AED 100, or to the next price ending in 9, so the
            margin is never below your target. “Use price” sends it to the Noon, Shopify, Trendyol, Direct and Compare tabs.
          </p>
        </Card>
      )}
    </div>
  );
}
