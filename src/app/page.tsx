'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Settings, Upload } from 'lucide-react';
import { ProductInputPanel } from '@/components/ProductInputPanel';
import { NoonPanel } from '@/components/NoonPanel';
import { ShopifyPanel } from '@/components/ShopifyPanel';
import { TrendyolPanel } from '@/components/TrendyolPanel';
import { DirectSalePanel } from '@/components/DirectSalePanel';
import { ProfitCalculatorPanel } from '@/components/ProfitCalculatorPanel';
import { ComparePanel } from '@/components/ComparePanel';
import { TargetPricePanel } from '@/components/TargetPricePanel';
import { BulkPricePanel } from '@/components/BulkPricePanel';
import { SavedCalculationsPanel } from '@/components/SavedCalculationsPanel';
import { RulesDrawer } from '@/components/RulesDrawer';
import { ImportDrawer } from '@/components/ImportDrawer';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ResultsBar } from '@/components/ResultsBar';
import { useSummary } from '@/store/useSummary';

const TABS = [
  { id: 'noon', label: 'Noon' },
  { id: 'shopify', label: 'Shopify' },
  { id: 'trendyol', label: 'Trendyol' },
  { id: 'direct', label: 'Direct Sale' },
  { id: 'profit', label: 'Profit Calculator' },
  { id: 'compare', label: 'Compare' },
  { id: 'target', label: 'Target Price' },
  { id: 'bulk', label: 'Bulk' },
  { id: 'saved', label: 'Saved' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const SUMMARY_TABS: TabId[] = ['noon', 'shopify', 'trendyol', 'direct'];

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>('noon');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // Sliding highlight behind the active tab
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = tabRefs.current[activeTab];
      if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeTab]);

  // Keep the active tab centred in the swipeable bar
  useEffect(() => {
    const nav = navRef.current;
    const el = tabRefs.current[activeTab];
    if (!nav || !el) return;
    const target = el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2;
    nav.scrollTo({ left: target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [activeTab]);

  // Tabs without a headline result clear the mobile results bar
  useEffect(() => {
    if (!SUMMARY_TABS.includes(activeTab)) useSummary.getState().setSummary(null);
  }, [activeTab]);

  const barVisible = useSummary((s) => s.summary !== null);

  return (
    <div
      className={clsx(
        'app-shell mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8',
        barVisible && 'pb-28 lg:pb-6'
      )}
    >
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
            Florence <span className="text-accent">Price Calculator</span>
          </h1>
          <p className="text-xs text-muted sm:text-sm">Florence Trading FZCO — Noon · Shopify · Trendyol · Direct Sale</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setImportOpen(true)}
            className="glass-pill flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-foreground transition-transform active:scale-95"
          >
            <Upload size={15} /> Import
          </button>
          <button
            onClick={() => setRulesOpen(true)}
            className="glass-pill flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-foreground transition-transform active:scale-95"
          >
            <Settings size={15} /> Rules
          </button>
          <ThemeToggle />
        </div>
      </header>

      <div className="mb-5">
        <ProductInputPanel />
      </div>

      <nav
        ref={navRef}
        className="glass-inset tab-scroll relative mb-5 flex gap-1 overflow-x-auto !rounded-[14px] p-1"
      >
        {indicator && (
          <span
            aria-hidden
            className="seg-active tab-indicator pointer-events-none absolute bottom-1 top-1 rounded-[10px]"
            style={{ left: indicator.left, width: indicator.width }}
          />
        )}
        {TABS.map((tab) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              'relative z-10 shrink-0 whitespace-nowrap rounded-[10px] px-4 py-1.5 text-sm font-medium transition-colors duration-200',
              activeTab === tab.id ? 'text-foreground' : 'text-muted hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* All panels stay mounted (hidden when inactive) so category, brand,
          shipping etc. survive tab switches. */}
      <main className="flex-1">
        <div hidden={activeTab !== 'noon'} className="panel-enter"><NoonPanel active={activeTab === 'noon'} /></div>
        <div hidden={activeTab !== 'shopify'} className="panel-enter"><ShopifyPanel active={activeTab === 'shopify'} /></div>
        <div hidden={activeTab !== 'trendyol'} className="panel-enter"><TrendyolPanel active={activeTab === 'trendyol'} /></div>
        <div hidden={activeTab !== 'direct'} className="panel-enter"><DirectSalePanel active={activeTab === 'direct'} /></div>
        <div hidden={activeTab !== 'profit'} className="panel-enter"><ProfitCalculatorPanel /></div>
        <div hidden={activeTab !== 'compare'} className="panel-enter"><ComparePanel /></div>
        <div hidden={activeTab !== 'target'} className="panel-enter"><TargetPricePanel onUsePrice={() => setActiveTab('noon')} /></div>
        <div hidden={activeTab !== 'bulk'} className="panel-enter"><BulkPricePanel /></div>
        <div hidden={activeTab !== 'saved'} className="panel-enter"><SavedCalculationsPanel /></div>
      </main>

      <footer className="mt-10 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-muted">
        All figures in AED, rounded to 2 decimals · VAT-on-fees and platform rates are editable in Rules
      </footer>

      <ResultsBar />
      <RulesDrawer open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <ImportDrawer open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
