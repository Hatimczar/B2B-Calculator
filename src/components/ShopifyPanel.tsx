'use client';

import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { useFlorenceStore } from '@/store/useFlorenceStore';
import { usePublishSummary } from '@/store/useSummary';
import { useFlip } from '@/lib/motion';
import { calcShopifyScenarios, normalizeCost, formatAED, formatPercent, GatewayBreakdown } from '@/lib/calculations';
import { Card, SectionHeader, Field, NumberInput, StatCard, Row, Badge } from './ui';

function ScenarioCard({ breakdown, best, hasPrice, setRef }: { breakdown: GatewayBreakdown; best: boolean; hasPrice: boolean; setRef: (el: HTMLElement | null) => void }) {
  const dash = (v: string) => (hasPrice ? v : '—');
  return (
    <div ref={setRef}>
    <Card className={clsx('transition-shadow duration-300', best && 'ring-2 ring-accent')}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-foreground">{breakdown.label}</h4>
        {best && <Badge tone="accent">Best</Badge>}
      </div>
      {breakdown.fees.map((f) => (
        <Row key={f.label} label={f.label} value={dash(formatAED(f.amount))} muted />
      ))}
      <Row label="VAT on Fees" value={dash(formatAED(breakdown.vatOnFees))} muted />
      <Row label="Total Deduction" value={dash(formatAED(breakdown.totalDeduction))} strong />
      <Row label="Net Revenue" value={dash(formatAED(breakdown.netRevenue))} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <StatCard label="Net Profit" value={formatAED(breakdown.netProfit)} tone={breakdown.profitable ? 'profit' : 'loss'} size="sm" empty={!hasPrice} />
        <StatCard label="Net Margin" value={formatPercent(breakdown.netMarginPercent)} size="sm" empty={!hasPrice} />
      </div>
      <div className="mt-2 text-center">
        <Badge tone={!hasPrice ? 'neutral' : breakdown.profitable ? 'profit' : 'loss'}>
          {!hasPrice ? 'Enter a selling price' : breakdown.profitable ? '✓ Profitable' : '✗ Loss'}
        </Badge>
      </div>
    </Card>
    </div>
  );
}

/** Net profit per gateway as bars, best first. */
function GatewayChart({ ranked }: { ranked: GatewayBreakdown[] }) {
  const maxAbs = Math.max(...ranked.map((s) => Math.abs(s.netProfit)), 0.01);
  const flip = useFlip(ranked.map((s) => s.label).join('|'));
  // Bars start empty and grow in on first show
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setGrown(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <Card>
      <SectionHeader title="Best gateway for this price" subtitle="Net profit per payment scenario, highest first" />
      <ul className="flex flex-col gap-3">
        {ranked.map((s, i) => {
          const pct = Math.max((Math.abs(s.netProfit) / maxAbs) * 100, 2);
          return (
            <li key={s.label} ref={flip(s.label)}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                <span className={clsx('truncate', i === 0 ? 'font-semibold text-foreground' : 'text-muted')}>
                  {i === 0 && '★ '}
                  {s.label}
                </span>
                <span
                  className={clsx('shrink-0 font-semibold tabular-nums', s.netProfit >= 0 ? 'text-profit' : 'text-loss')}
                >
                  {formatAED(s.netProfit)} · {formatPercent(s.netMarginPercent)}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--field)]">
                <div
                  className={clsx(
                    'h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                    s.netProfit < 0 ? 'bg-loss' : i === 0 ? 'bg-accent' : 'bg-profit/70'
                  )}
                  style={{ width: grown ? `${pct}%` : '0%' }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function ShopifyPanel({ active }: { active: boolean }) {
  const { product, rules } = useFlorenceStore();
  const sellingPrice = useFlorenceStore((s) => s.sellingPrice);
  const setSellingPrice = useFlorenceStore((s) => s.setSellingPrice);
  const hasPrice = sellingPrice > 0;

  const { costExVat } = normalizeCost(product.costRaw, product.costType, rules.vatPercent);

  const scenarios = useMemo(
    () => calcShopifyScenarios(costExVat, sellingPrice, rules),
    [costExVat, sellingPrice, rules]
  );

  const defaultOrder = [
    scenarios.shopifyZiina,
    scenarios.directZiina,
    scenarios.shopifyBnpl,
    scenarios.directBnpl,
    scenarios.shopifyStripe,
    scenarios.paymentLink,
  ];
  // With a price entered, rank by profit; otherwise keep the familiar fixed order.
  const list = hasPrice ? [...defaultOrder].sort((a, b) => b.netProfit - a.netProfit) : defaultOrder;
  const bestProfit = Math.max(...defaultOrder.map((s) => s.netProfit));
  const top = list[0];
  const flip = useFlip(list.map((s) => s.label).join('|'));

  usePublishSummary(
    active,
    hasPrice
      ? { label: `Shopify · ${top.label}`, netProfit: top.netProfit, margin: top.netMarginPercent, profitable: top.profitable }
      : null
  );

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <SectionHeader
          step="①"
          title="Website — Selling Price"
          subtitle="All 6 payment scenarios (Shopify + Ziina, Direct Ziina, Shopify + BNPL, Direct BNPL, Shopify + Stripe, Payment Link) calculate simultaneously"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:max-w-md">
          <Field label="Selling Price (AED)" hint="What the customer pays — VAT inclusive">
            <NumberInput value={sellingPrice} onValueChange={setSellingPrice} />
          </Field>
          <Field label="Your Cost — Ex-VAT">
            <div className="glass-inset flex h-[38px] items-center px-3 text-sm text-muted">
              {formatAED(costExVat)}
            </div>
          </Field>
        </div>
      </Card>

      {hasPrice && <GatewayChart ranked={list} />}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {list.map((s) => (
          <ScenarioCard key={s.label} setRef={flip(s.label)} breakdown={s} best={hasPrice && s.netProfit === bestProfit} hasPrice={hasPrice} />
        ))}
      </div>

      <Card>
        <SectionHeader title="Rate Reference" />
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-muted sm:grid-cols-4">
          <span>Shopify: {formatPercent(rules.shopifyPercent)}</span>
          <span>Stripe: {formatPercent(rules.stripePercent)}</span>
          <span>Tabby/Tamara: {formatPercent(rules.tabbyTamaraPercent)} + {formatAED(rules.tabbyTamaraFlatFee)}</span>
          <span>Ziina: {formatPercent(rules.ziinaPercent)} + {formatAED(rules.ziinaFlatFee)}</span>
          <span>VAT on fees: {rules.vatOnFees ? 'On' : 'Off'}</span>
        </div>
      </Card>
    </div>
  );
}
