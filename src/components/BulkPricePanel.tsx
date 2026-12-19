'use client';

import { useMemo, useState } from 'react';
import { useFlorenceStore } from '@/store/useFlorenceStore';
import { NOON_CATEGORIES } from '@/data/noon-fees';
import { TRENDYOL_CATEGORIES } from '@/data/trendyol-fees';
import { formatAED, formatPercent } from '@/lib/calculations';
import { PLATFORM_LABELS, PLATFORM_ORDER, PlatformKey, friendlyPrice, outcomeAt, solvePrice } from '@/lib/solve';
import { Card, SectionHeader, Field, PercentInput, SelectInput, Badge, inputBase } from './ui';

const NOON_OPTIONS = NOON_CATEGORIES.map((c) => ({ value: c.id, label: `${c.family} — ${c.productType}` }));
const TRENDYOL_OPTIONS = TRENDYOL_CATEGORIES.map((c) => ({ value: c.id, label: `${c.categoryMain} — ${c.categoryGroup}` }));
const PLATFORM_OPTIONS = PLATFORM_ORDER.map((k) => ({ value: k, label: PLATFORM_LABELS[k] }));

const SAMPLE = `MW0Y3AB/A  AirPods Pro 3 — 812.52
MXP63ZE/A  AirPods 4 — 392.99
iPhone Air 256GB, 3511.79`;

interface ParsedLine {
  raw: string;
  label: string;
  cost: number | null;
}

/** "label, 1,234.50" / "label<TAB>1234.5" / "label 1234.5 AED": the cost is the number at the end of the line. */
function parseLines(text: string): ParsedLine[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((raw) => {
      const m = raw.match(/(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?:AED|aed|Dhs?)?\s*$/);
      if (!m) return { raw, label: raw, cost: null };
      const cost = parseFloat(m[1].replace(/,/g, ''));
      const label = raw
        .slice(0, m.index)
        .replace(/[\s,;:|\-–—]+$/g, '')
        .replace(/\bAED\s*$/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      return { raw, label: label || raw, cost: Number.isFinite(cost) ? cost : null };
    });
}

export function BulkPricePanel() {
  const { product, rules } = useFlorenceStore();
  const [text, setText] = useState('');
  const [platform, setPlatform] = useState<PlatformKey>('noon');
  const [costType, setCostType] = useState<'exVat' | 'inclVat'>('exVat');
  const [mode, setMode] = useState<'margin' | 'markup'>('margin');
  const [target, setTarget] = useState(0.15);
  const [friendly, setFriendly] = useState(true);
  const [noonCategoryId, setNoonCategoryId] = useState(NOON_OPTIONS[0]?.value ?? '');
  const [trendyolCategoryId, setTrendyolCategoryId] = useState(TRENDYOL_OPTIONS[0]?.value ?? '');
  const [copied, setCopied] = useState<'list' | 'sheet' | null>(null);

  const rows = useMemo(() => {
    const opts = { noonCategoryId, trendyolCategoryId, brand: product.brand };
    return parseLines(text).map((line) => {
      if (line.cost === null || line.cost <= 0) return { ...line, price: null as number | null, profit: 0, margin: 0, exactCost: 0 };
      const costExVat = costType === 'inclVat' ? line.cost / (1 + rules.vatPercent) : line.cost;
      const exact = solvePrice(platform, costExVat, mode === 'margin' ? { margin: target } : { markup: target }, rules, opts);
      if (exact === null) return { ...line, price: null, profit: 0, margin: 0, exactCost: costExVat };
      const price = friendly ? friendlyPrice(exact) : Math.ceil(exact * 100) / 100;
      const at = outcomeAt(platform, costExVat, price, rules, opts);
      return { ...line, price, profit: at.profit, margin: at.margin, exactCost: costExVat };
    });
  }, [text, platform, costType, mode, target, friendly, noonCategoryId, trendyolCategoryId, product.brand, rules]);

  const good = rows.filter((r) => r.price !== null);
  const bad = rows.length - good.length;
  const totalProfit = good.reduce((s, r) => s + r.profit, 0);

  const copy = async (kind: 'list' | 'sheet') => {
    const out =
      kind === 'list'
        ? good.map((r) => `${r.label} — AED ${(r.price as number).toLocaleString('en-US', { maximumFractionDigits: 2 })}`).join('\n')
        : ['Item\tCost\tPrice\tProfit\tMargin', ...good.map((r) => [r.label, r.cost?.toFixed(2), (r.price as number).toFixed(2), r.profit.toFixed(2), (r.margin * 100).toFixed(2) + '%'].join('\t'))].join('\n');
    try {
      await navigator.clipboard.writeText(out);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <SectionHeader
          step="①"
          title="Bulk Pricing"
          subtitle="Paste a list (one item per line, cost at the end) and get a selling price for every line"
        />
        <Field label="Items and costs" hint="e.g. “MW0Y3AB/A AirPods Pro 3 — 812.52”. Commas, tabs, dashes and AED are all fine.">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            spellCheck={false}
            placeholder={SAMPLE}
            className={`${inputBase} resize-y font-mono`}
          />
        </Field>
        <button
          onClick={() => setText(SAMPLE)}
          className="mt-2 text-xs text-accent hover:underline"
        >
          Fill with an example
        </button>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Channel">
            <SelectInput value={platform} onValueChange={(v) => setPlatform(v as PlatformKey)} options={PLATFORM_OPTIONS} />
          </Field>
          <Field label="Pasted costs are">
            <SelectInput
              value={costType}
              onValueChange={(v) => setCostType(v as 'exVat' | 'inclVat')}
              options={[
                { value: 'exVat', label: 'Ex-VAT / RCM' },
                { value: 'inclVat', label: 'Incl. VAT' },
              ]}
            />
          </Field>
          <Field label="Price by">
            <SelectInput
              value={mode}
              onValueChange={(v) => setMode(v as 'margin' | 'markup')}
              options={[
                { value: 'margin', label: 'Net margin on price' },
                { value: 'markup', label: 'Markup on cost' },
              ]}
            />
          </Field>
          <Field label={mode === 'margin' ? 'Target Net Margin' : 'Markup on Cost'}>
            <PercentInput value={target} onValueChange={setTarget} />
          </Field>
          {platform === 'noon' && (
            <Field label="Noon Category">
              <SelectInput value={noonCategoryId} onValueChange={setNoonCategoryId} options={NOON_OPTIONS} />
            </Field>
          )}
          {platform === 'trendyol' && (
            <Field label="Trendyol Category">
              <SelectInput value={trendyolCategoryId} onValueChange={setTrendyolCategoryId} options={TRENDYOL_OPTIONS} />
            </Field>
          )}
          <label className="flex min-h-11 items-center gap-2 text-sm text-foreground sm:col-span-2 lg:col-span-1">
            <input type="checkbox" checked={friendly} onChange={(e) => setFriendly(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
            Friendly prices (…9)
          </label>
        </div>
      </Card>

      {rows.length > 0 && (
        <Card className="overflow-x-auto">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">{good.length} priced</Badge>
              {bad > 0 && <Badge tone="loss">{bad} skipped</Badge>}
              {good.length > 0 && <Badge tone="profit">Total profit {formatAED(totalProfit)} for 1 of each</Badge>}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => copy('list')}
                disabled={good.length === 0}
                className="glass-pill px-3 py-1.5 text-xs font-medium text-foreground transition-transform active:scale-95 disabled:opacity-40"
              >
                {copied === 'list' ? 'Copied ✓' : 'Copy price list'}
              </button>
              <button
                onClick={() => copy('sheet')}
                disabled={good.length === 0}
                className="glass-pill px-3 py-1.5 text-xs font-medium text-foreground transition-transform active:scale-95 disabled:opacity-40"
              >
                {copied === 'sheet' ? 'Copied ✓' : 'Copy for Excel'}
              </button>
            </div>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="py-2 pr-4">Item</th>
                <th className="hidden py-2 pr-4 sm:table-cell">Cost</th>
                <th className="py-2 pr-4">Selling price</th>
                <th className="py-2 pr-4">Profit</th>
                <th className="hidden py-2 sm:table-cell">Margin</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-border/60 last:border-0">
                  <td className="max-w-[140px] truncate py-2.5 pr-4 font-medium sm:max-w-[260px]" title={r.label}>{r.label}</td>
                  {r.price === null ? (
                    <td colSpan={4} className="py-2.5 text-xs text-muted">
                      {r.cost === null || r.cost <= 0 ? 'No cost found at end of line' : 'Not reachable — fees plus target exceed the price'}
                    </td>
                  ) : (
                    <>
                      <td className="hidden py-2.5 pr-4 tabular-nums text-muted sm:table-cell">{formatAED(r.cost as number)}</td>
                      <td className="py-2.5 pr-4 font-semibold tabular-nums">{formatAED(r.price)}</td>
                      <td className="py-2.5 pr-4 tabular-nums text-profit">{formatAED(r.profit)}</td>
                      <td className="hidden py-2.5 tabular-nums sm:table-cell">{formatPercent(r.margin)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted">
            Profit is net of channel fees and VAT, before shipping and handling. Fee rates come from Rules.
          </p>
        </Card>
      )}
    </div>
  );
}
