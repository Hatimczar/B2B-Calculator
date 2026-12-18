'use client';

import { useFlorenceStore } from '@/store/useFlorenceStore';
import { Field, PercentInput, NumberInput, Toggle, Card } from './ui';
import { X } from 'lucide-react';

export function RulesDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { rules, updateRules, resetRules } = useFlorenceStore();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass-panel h-dvh w-full max-w-md overflow-y-auto overscroll-contain p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Editable Rules</h2>
          <button onClick={onClose} className="glass-pill flex h-8 w-8 items-center justify-center text-foreground">
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">VAT</h3>
            <Field label="VAT Percentage">
              <PercentInput value={rules.vatPercent} onValueChange={(v) => updateRules({ vatPercent: v })} />
            </Field>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm">Add VAT on top of every platform fee</span>
              <Toggle checked={rules.vatOnFees} onChange={(v) => updateRules({ vatOnFees: v })} />
            </div>
          </Card>

          <Card>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Shopify / Gateway Rates</h3>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Shopify Fee %">
                <PercentInput value={rules.shopifyPercent} onValueChange={(v) => updateRules({ shopifyPercent: v })} />
              </Field>
              <Field label="Stripe Fee %">
                <PercentInput value={rules.stripePercent} onValueChange={(v) => updateRules({ stripePercent: v })} />
              </Field>
              <Field label="Tabby/Tamara %">
                <PercentInput value={rules.tabbyTamaraPercent} onValueChange={(v) => updateRules({ tabbyTamaraPercent: v })} />
              </Field>
              <Field label="Tabby/Tamara Flat Fee">
                <NumberInput value={rules.tabbyTamaraFlatFee} onValueChange={(v) => updateRules({ tabbyTamaraFlatFee: v })} />
              </Field>
              <Field label="Ziina Fee %">
                <PercentInput value={rules.ziinaPercent} onValueChange={(v) => updateRules({ ziinaPercent: v })} />
              </Field>
              <Field label="Ziina Flat Fee">
                <NumberInput value={rules.ziinaFlatFee} onValueChange={(v) => updateRules({ ziinaFlatFee: v })} />
              </Field>
            </div>
          </Card>

          <Card>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Cost-from-RRP Rule</h3>
            <div className="grid grid-cols-3 gap-3">
              <Field label="VAT Removed">
                <PercentInput value={rules.rrpVatPercent} onValueChange={(v) => updateRules({ rrpVatPercent: v })} />
              </Field>
              <Field label="Deduction %">
                <PercentInput value={rules.rrpDeductionPercent} onValueChange={(v) => updateRules({ rrpDeductionPercent: v })} />
              </Field>
              <Field label="Margin Added">
                <PercentInput value={rules.rrpMarginPercent} onValueChange={(v) => updateRules({ rrpMarginPercent: v })} />
              </Field>
            </div>
          </Card>

          <Card>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Defaults</h3>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Default Shipping (AED)">
                <NumberInput value={rules.defaultShippingAmount} onValueChange={(v) => updateRules({ defaultShippingAmount: v })} />
              </Field>
              <Field label="Default Handling (AED)">
                <NumberInput value={rules.defaultHandlingCharge} onValueChange={(v) => updateRules({ defaultHandlingCharge: v })} />
              </Field>
              <Field label="Default Profit %">
                <PercentInput value={rules.defaultProfitPercent} onValueChange={(v) => updateRules({ defaultProfitPercent: v })} />
              </Field>
            </div>
          </Card>

          <button
            onClick={resetRules}
            className="glass-pill py-2 text-sm font-medium text-muted transition-transform active:scale-95"
          >
            Reset all rules to default
          </button>
        </div>
      </div>
    </div>
  );
}
