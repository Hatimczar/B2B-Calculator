'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { useSummary } from '@/store/useSummary';
import { formatAED, formatPercent } from '@/lib/calculations';
import { AnimatedText } from './ui';

/** Pinned result strip for phones/tablets, so profit stays visible while you scroll and type. */
export function ResultsBar() {
  const live = useSummary((s) => s.summary);
  const visible = live !== null;
  // Keep the last values on screen while the bar slides away, so it never flashes empty text
  const [summary, setSummary] = useState(live);
  if (live && live !== summary) setSummary(live);

  return (
    <div
      aria-live="polite"
      className={clsx(
        'pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:hidden',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      )}
    >
      <div className="glass pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-3 !rounded-[22px] px-4 py-2.5">
        <div className="min-w-0">
          <div className="truncate text-xs text-muted">{summary?.label ?? ''}</div>
          <div
            className={clsx(
              'font-display text-lg font-bold tabular-nums leading-tight transition-colors duration-300',
              summary?.profitable ? 'text-profit' : 'text-loss'
            )}
          >
            {summary ? <AnimatedText text={formatAED(summary.netProfit)} /> : ''}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted">Margin</div>
          <div className="font-display text-lg font-bold tabular-nums leading-tight text-foreground">
            {summary ? <AnimatedText text={formatPercent(summary.margin)} /> : ''}
          </div>
        </div>
        <span
          className={clsx(
            'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors duration-300',
            summary?.profitable ? 'bg-profit-bg text-profit' : 'bg-loss-bg text-loss'
          )}
        >
          {summary?.profitable ? '✓ Profit' : '✗ Loss'}
        </span>
      </div>
    </div>
  );
}
