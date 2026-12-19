'use client';

import { useState } from 'react';
import { Copy, Download, Save, Check } from 'lucide-react';
import { buildWhatsAppText, copyToClipboard, downloadCSV, SummaryLine } from '@/lib/export';
import { useFlorenceStore } from '@/store/useFlorenceStore';

export function ExportActions({
  platform,
  lines,
  sellingPriceInclVat,
  netProfit,
  netMarginPercent,
}: {
  platform: string;
  lines: SummaryLine[];
  sellingPriceInclVat: number;
  netProfit: number;
  netMarginPercent: number;
}) {
  const { product, saveCalculation } = useFlorenceStore();
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(buildWhatsAppText(product.name, platform, lines));
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const handleSave = () => {
    saveCalculation({
      product,
      platform,
      sellingPriceInclVat,
      netProfit,
      netMarginPercent,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const handleExport = () => {
    downloadCSV(`${(product.name || 'calculation').replace(/\s+/g, '-')}-${platform}.csv`, lines);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={handleCopy}
        className="glass-pill flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-foreground transition-transform active:scale-95"
      >
        {copied ? <Check size={14} className="tick-pop text-profit" /> : <Copy size={14} />}
        {copied ? 'Copied' : 'Copy WhatsApp Text'}
      </button>
      <button
        onClick={handleExport}
        className="glass-pill flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-foreground transition-transform active:scale-95"
      >
        <Download size={14} />
        Export CSV
      </button>
      <button
        onClick={handleSave}
        className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent transition duration-200 hover:bg-accent-hover active:scale-[0.97]"
      >
        {saved ? <Check size={14} className="tick-pop" /> : <Save size={14} />}
        {saved ? 'Saved' : 'Save Calculation'}
      </button>
    </div>
  );
}
