'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Count-up ─────────────────────────────────────────────── */

interface Parsed {
  before: string;
  after: string;
  n: number;
  decimals: number;
}

/** Finds the first number in a formatted string ("AED 1,234.56", "15.05%") so it can be rolled. */
function parseNumber(text: string): Parsed | null {
  const m = text.match(/-?\d[\d,]*(\.\d+)?/);
  if (!m || m.index === undefined) return null;
  return {
    before: text.slice(0, m.index),
    after: text.slice(m.index + m[0].length),
    n: parseFloat(m[0].replace(/,/g, '')),
    decimals: m[1] ? m[1].length - 1 : 0,
  };
}

function renderNumber(p: Parsed, n: number): string {
  return (
    p.before +
    n.toLocaleString('en-AE', { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals }) +
    p.after
  );
}

/**
 * Rolls a formatted number to its new value. Ends on the exact original string,
 * so rounding and formatting never drift from what the calculator computed.
 */
export function useCountUp(text: string, duration = 380): string {
  const [frame, setFrame] = useState<string | null>(null);
  const shown = useRef(text); // what is on screen right now
  const target = useRef(text);

  useLayoutEffect(() => {
    if (target.current === text) return;
    const from = parseNumber(shown.current);
    const to = parseNumber(text);
    target.current = text;
    if (!from || !to || from.n === to.n || prefersReducedMotion()) {
      shown.current = text;
      setFrame(null);
      return;
    }
    // Paint the starting value in the same frame, so the final value never flashes first
    setFrame(shown.current);
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min((t - t0) / duration, 1);
      if (p >= 1) {
        shown.current = text;
        setFrame(null);
        return;
      }
      const eased = 1 - Math.pow(1 - p, 3);
      const s = renderNumber(to, from.n + (to.n - from.n) * eased);
      shown.current = s;
      setFrame(s);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [text, duration]);

  return frame ?? text;
}

/* ── FLIP: glide reordered items to their new place ───────── */

function layoutPos(el: HTMLElement) {
  // offsetLeft/Top ignore transforms and scroll, so entrance animations don't skew the maths
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

/**
 * Pass a string that changes when the order changes. Returns a `ref(key)` factory
 * to put on each item. Items that moved slide from their old spot to the new one.
 */
export function useFlip(order: string) {
  const nodes = useRef(new Map<string, HTMLElement>());
  const prev = useRef(new Map<string, { x: number; y: number }>());
  const lastOrder = useRef(order);

  const measure = useCallback(() => {
    const out = new Map<string, { x: number; y: number }>();
    for (const [k, el] of nodes.current) {
      if (el.offsetParent === null) return new Map<string, { x: number; y: number }>(); // hidden panel
      out.set(k, layoutPos(el));
    }
    return out;
  }, []);

  // Runs after every render so `prev` always reflects the last settled layout
  useLayoutEffect(() => {
    const next = measure();
    if (order !== lastOrder.current && prev.current.size && !prefersReducedMotion()) {
      for (const [k, to] of next) {
        const from = prev.current.get(k);
        const el = nodes.current.get(k);
        if (!from || !el) continue;
        const dx = from.x - to.x;
        const dy = from.y - to.y;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
        el.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 480, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
        );
      }
    }
    lastOrder.current = order;
    prev.current = next;
  });

  useEffect(() => {
    const onResize = () => {
      prev.current = measure();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measure]);

  return (key: string) => (el: HTMLElement | null) => {
    if (el) nodes.current.set(key, el);
    else nodes.current.delete(key);
  };
}
