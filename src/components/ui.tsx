'use client';

import { ReactNode } from 'react';
import { useState } from 'react';
import clsx from 'clsx';
import { useCountUp } from '@/lib/motion';

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx('glass p-5 sm:p-6', className)}>
      {children}
    </div>
  );
}

export function SectionHeader({ step, title, subtitle }: { step?: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-4 flex items-baseline gap-2">
      {step && (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
          {step}
        </span>
      )}
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">{title}</h3>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted/80">{hint}</span>}
    </label>
  );
}

export const inputBase =
  'glass-inset w-full px-3 py-2 text-sm text-foreground outline-none transition focus:ring-2 focus:ring-accent';

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(inputBase, props.className)} />;
}

export function NumberInput({
  value,
  onValueChange,
  prefix: prefixProp,
  ...rest
}: {
  value: number;
  onValueChange: (n: number) => void;
  prefix?: string | null;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'prefix'>) {
  const prefix = prefixProp === undefined ? 'AED' : prefixProp;
  return (
    <div className="relative">
      {prefix && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted">
          {prefix}
        </span>
      )}
      <input
        {...rest}
        type="number"
        inputMode="decimal"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onValueChange(e.target.valueAsNumber || 0)}
        className={clsx(inputBase, prefix && 'pl-11')}
      />
    </div>
  );
}

export function PercentInput({
  value,
  onValueChange,
  ...rest
}: {
  value: number; // decimal, e.g. 0.05
  onValueChange: (n: number) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <div className="relative">
      <input
        {...rest}
        type="number"
        step="0.01"
        inputMode="decimal"
        value={Number.isFinite(value) ? +(value * 100).toFixed(4) : 0}
        onChange={(e) => onValueChange((e.target.valueAsNumber || 0) / 100)}
        className={clsx(inputBase, 'pr-8')}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted">
        %
      </span>
    </div>
  );
}

export function SelectInput({
  value,
  onValueChange,
  options,
  ...rest
}: {
  value: string;
  onValueChange: (v: string) => void;
  options: { value: string; label: string }[];
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'>) {
  return (
    <select
      {...rest}
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      className={clsx(inputBase, 'appearance-none')}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full transition-colors duration-200"
      style={{ background: checked ? 'var(--switch-on)' : 'var(--switch-off)' }}
      aria-pressed={checked}
      aria-label={label}
    >
      <span
        className={clsx(
          'inline-block h-[22px] w-[22px] shrink-0 transform rounded-full bg-white shadow-[0_2px_5px_rgba(0,0,0,0.3)] transition-transform duration-200',
          checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
        )}
      />
    </button>
  );
}

/** A formatted number that rolls to its new value. */
export function AnimatedText({ text }: { text: string }) {
  return <>{useCountUp(text)}</>;
}

export function StatCard({
  label,
  value,
  tone = 'neutral',
  size = 'md',
  empty = false,
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'profit' | 'loss' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  /** No input yet: show a calm dash instead of a red zero */
  empty?: boolean;
}) {
  const toneClasses: Record<string, string> = {
    neutral: 'text-foreground',
    profit: 'text-profit',
    loss: 'text-loss',
    accent: 'text-accent',
  };
  const sizeClasses: Record<string, string> = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-3xl',
  };
  return (
    <div className="glass-inset px-4 py-3">
      <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className={clsx('mt-1 font-display font-bold tabular-nums transition-colors duration-300', empty ? 'text-muted' : toneClasses[tone], sizeClasses[size])}>
        {empty ? '—' : <AnimatedText text={value} />}
      </div>
    </div>
  );
}

export function Row({ label, value, muted, strong }: { label: string; value: string; muted?: boolean; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span className={clsx(muted ? 'text-muted' : 'text-foreground/80')}>{label}</span>
      <span className={clsx('tabular-nums', strong ? 'font-semibold text-foreground' : 'text-foreground')}>{value}</span>
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'profit' | 'loss' | 'accent' }) {
  const toneClasses: Record<string, string> = {
    neutral: 'bg-border/60 text-muted',
    profit: 'bg-profit-bg text-profit',
    loss: 'bg-loss-bg text-loss',
    accent: 'bg-accent-soft text-accent',
  };
  // Pop once whenever the tone flips (profit ⇄ loss), so the change draws the eye
  const [seen, setSeen] = useState(tone);
  const [pops, setPops] = useState(0);
  if (seen !== tone) {
    setSeen(tone);
    setPops(pops + 1);
  }
  return (
    <span
      key={pops}
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors duration-300',
        pops > 0 && 'badge-pop',
        toneClasses[tone]
      )}
    >
      {children}
    </span>
  );
}
