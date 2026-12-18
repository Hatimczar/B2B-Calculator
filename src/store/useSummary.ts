import { useEffect } from 'react';
import { create } from 'zustand';

/** Headline result of whichever calculator tab is active; drives the mobile results bar. */
export interface ResultSummary {
  label: string;
  netProfit: number;
  margin: number;
  profitable: boolean;
}

interface SummaryState {
  summary: ResultSummary | null;
  setSummary: (s: ResultSummary | null) => void;
}

export const useSummary = create<SummaryState>()((set) => ({
  summary: null,
  setSummary: (summary) => set({ summary }),
}));

/** Publish a tab's headline result while that tab is active. Pass null when there is nothing to show yet. */
export function usePublishSummary(active: boolean, summary: ResultSummary | null) {
  const setSummary = useSummary((s) => s.setSummary);
  const key = summary ? `${summary.label}|${summary.netProfit}|${summary.margin}|${summary.profitable}` : '';
  useEffect(() => {
    if (active) setSummary(summary);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, key, setSummary]);
}
