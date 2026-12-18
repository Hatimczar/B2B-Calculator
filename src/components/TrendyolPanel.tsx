'use client';

import { useMemo, useState } from 'react';
import { useFlorenceStore } from '@/store/useFlorenceStore';
import { usePublishSummary } from '@/store/useSummary';
import { TRENDYOL_CATEGORIES, resolveTrendyolRate } from '@/data/trendyol-fees';
import { calcMarketplace, normalizeCost, formatAED, formatPercent } from '@/lib/calculations';
import { Card, SectionHeader, Field, NumberInput, TextInput, SelectInput, StatCard, Row, Badge, Toggle } from './ui';
import { ExportActions } from './ExportActions';

const CATEGORY_OPTIONS = TRENDYOL_CATEGORIES.map((c) => ({
  value: c.id,
  label: `${c.categoryMain} — ${c.categoryGroup}`,
}));

export function TrendyolPanel({ active }: { active: boolean }) {
  const { product, rules } = useFlorenceStore();
  const [categoryId, setCategoryId] = useState(CATEGORY_OPTIONS[0]?.value ?? '');
  const [brand, setBrand] = useState(product.brand || '');
  const [isNewSeller, setIsNewSeller] = useState(false);
  const sellingPrice = useFlorenceStore((s) => s.sellingPrice);
  const setSellingPrice = useFlorenceStore((s) => s.setSellingPrice);
  const hasPrice = sellingPrice > 0;
  const [feeOverride, setFeeOverride] = useState<number | null>(null);
  const [shippingCost, setShippingCost] = useState(rules.defaultShippingAmount);
  const [handlingCharge, setHandlingCharge] = useState(rules.defaultHandlingCharge);

  const { costExVat } = normalizeCost(product.costRaw, product.costType, rules.vatPercent);

  const resolved = useMemo(
    () => resolveTrendyolRate(categoryId, brand, isNewSeller, sellingPrice),
    [categoryId, brand, isNewSeller, sellingPrice]
  );
  const feePercent = feeOverride ?? resolved.rate;
  const category = TRENDYOL_CATEGORIES.find((c) => c.id === categoryId);

  const breakdown = useMemo(
    () =>
      calcMarketplace({
        costExVat,
        sellingPriceInclVat: sellingPrice,
        feePercent,
        vatPercent: rules.vatPercent,
        vatOnFees: rules.vatOnFees,
        shippingCost,
        handlingCharge,
      }),
    [costExVat, sellingPrice, feePercent, rules.vatPercent, rules.vatOnFees, shippingCost, handlingCharge]
  );

  usePublishSummary(
    active,
    hasPrice
      ? { label: 'Trendyol', netProfit: breakdown.netProfit, margin: breakdown.netMarginPercent, profitable: breakdown.profitable }
      : null
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <SectionHeader step="①" title="Trendyol — Category & Selling Price" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Category Group">
            <SelectInput value={categoryId} onValueChange={setCategoryId} options={CATEGORY_OPTIONS} />
          </Field>
          <Field label="Brand (for exceptions)" hint="e.g. Anker, Samsung, Sony — leave blank if none applies">
            <TextInput value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Anker" />
          </Field>
          <Field label="Selling Price on Trendyol (AED)" hint="What the customer pays — VAT inclusive">
            <NumberInput value={sellingPrice} onValueChange={setSellingPrice} />
          </Field>
          <Field label="Commission % (auto / override)">
            <NumberInput
              prefix={null}
              value={+(feePercent * 100).toFixed(3)}
              onValueChange={(n) => setFeeOverride(n / 100)}
            />
          </Field>
          <Field label="Shipping Cost (AED)">
            <NumberInput value={shippingCost} onValueChange={setShippingCost} />
          </Field>
          <Field label="Extra Handling Charge (AED)">
            <NumberInput value={handlingCharge} onValueChange={setHandlingCharge} />
          </Field>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Toggle checked={isNewSeller} onChange={setIsNewSeller} label="New seller rate" />
            <span className="text-xs text-muted">New Seller (20% off, first 60 days)</span>
          </div>
          <Badge tone="accent">{category ? `${category.categoryMain} → ${category.categoryGroup}` : 'No category'}</Badge>
          <Badge tone={resolved.source === 'brand-exception' ? 'profit' : 'neutral'}>
            {resolved.source === 'brand-exception'
              ? 'Brand exception applied'
              : resolved.source.startsWith('tier')
                ? `Tiered (${resolved.source === 'tier-below' ? '≤ AED 50' : '> AED 50'})`
                : 'Standard category rate'}
          </Badge>
          {feeOverride !== null && (
            <button onClick={() => setFeeOverride(null)} className="text-xs text-accent hover:underline">
              Reset to auto rate ({formatPercent(resolved.rate)})
            </button>
          )}
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <SectionHeader step="②" title="Cost Breakdown" />
          <Row label="Your Cost — Ex-VAT" value={formatAED(breakdown.costExVat)} />
          <Row label="Your Cost — Incl. VAT" value={formatAED(breakdown.costInclVat)} />
          <Row label="VAT on Your Cost" value={formatAED(breakdown.costInclVat - breakdown.costExVat)} muted />
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <SectionHeader step="③" title="Trendyol Commission Breakdown" />
          <Row label="Selling Price — Ex-VAT" value={formatAED(breakdown.sellingPriceExVat)} />
          <Row label="VAT Collected on Sale" value={formatAED(breakdown.vatCollected)} muted />
          <Row label={`Trendyol Commission (${formatPercent(breakdown.feePercent)})`} value={formatAED(breakdown.feeAmount)} />
          <Row label={`VAT on Commission (${rules.vatOnFees ? formatPercent(rules.vatPercent) : 'off'})`} value={formatAED(breakdown.vatOnFee)} muted />
          <Row label="Total Commission Deduction" value={formatAED(breakdown.totalDeduction)} strong />
          <Row label="Net Revenue After Commission" value={formatAED(breakdown.netRevenue)} strong />
        </div>
      </Card>

      <div className="flex flex-col gap-5">
        <Card>
          <SectionHeader step="④" title="Profit Summary" />
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Gross Profit" value={formatAED(breakdown.grossProfit)} tone={breakdown.grossProfit >= 0 ? 'profit' : 'loss'} empty={!hasPrice} />
            <StatCard label="Gross Margin" value={formatPercent(breakdown.sellingPriceExVat ? breakdown.grossProfit / breakdown.sellingPriceExVat : 0)} empty={!hasPrice} />
            <StatCard label="Net Profit" value={formatAED(breakdown.netProfit)} tone={breakdown.netProfit >= 0 ? 'profit' : 'loss'} empty={!hasPrice} />
            <StatCard label="Net Margin" value={formatPercent(breakdown.netMarginPercent)} empty={!hasPrice} />
          </div>
          <div className="glass-inset mt-4 p-3">
            <Row label="Shipping + Handling" value={formatAED(breakdown.shippingCost + breakdown.handlingCharge)} muted />
            <Row label="Final Profit" value={formatAED(breakdown.finalProfit)} strong />
          </div>
          <div className="mt-3 text-center">
            <Badge tone={!hasPrice ? 'neutral' : breakdown.profitable ? 'profit' : 'loss'}>
              {!hasPrice ? 'Enter a selling price' : breakdown.profitable ? '✓ Profitable' : '✗ Loss-Making'}
            </Badge>
          </div>
          <div className="mt-4 border-t border-border pt-4">
            <ExportActions
              platform="Trendyol"
              sellingPriceInclVat={breakdown.sellingPriceInclVat}
              netProfit={breakdown.netProfit}
              netMarginPercent={breakdown.netMarginPercent}
              lines={[
                { label: 'Category', value: category ? `${category.categoryMain} — ${category.categoryGroup}` : '—' },
                { label: 'Seller Type', value: isNewSeller ? 'New Seller (Newcomer Rate)' : 'Standard' },
                { label: 'Selling Price (incl. VAT)', value: formatAED(breakdown.sellingPriceInclVat) },
                { label: 'Cost (ex-VAT)', value: formatAED(breakdown.costExVat) },
                { label: 'Trendyol Commission', value: `${formatAED(breakdown.feeAmount)} (${formatPercent(breakdown.feePercent)})` },
                { label: 'Total Deduction', value: formatAED(breakdown.totalDeduction) },
                { label: 'Net Revenue', value: formatAED(breakdown.netRevenue) },
                { label: 'Net Profit', value: formatAED(breakdown.netProfit) },
                { label: 'Net Margin', value: formatPercent(breakdown.netMarginPercent) },
                { label: 'Final Profit (after shipping/handling)', value: formatAED(breakdown.finalProfit) },
              ]}
            />
          </div>
        </Card>

        <Card>
          <SectionHeader step="⑤" title="Pricing Targets" />
          <Row label="Break-even Selling Price" value={formatAED(breakdown.breakEvenPrice)} />
          <Row label="Min. Price for 5% Margin" value={formatAED(breakdown.minPriceForMargin(0.05))} />
          <Row label="Min. Price for 10% Margin" value={formatAED(breakdown.minPriceForMargin(0.1))} />
          <Row label="Min. Price for 15% Margin" value={formatAED(breakdown.minPriceForMargin(0.15))} />
          <p className="mt-2 text-xs text-muted">Target margin = markup over cost, grossed up for VAT + commission.</p>
        </Card>
      </div>
    </div>
  );
}
