'use client';

import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { paintKeyframes } from '@/lib/paintWipe';

type Theme = 'light' | 'dark';

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTheme((document.documentElement.getAttribute('data-theme') as Theme) ?? 'light');
    setMounted(true);
  }, []);

  if (!mounted) return <span className="inline-block h-9 w-9" />;

  const apply = (next: Theme) => {
    flushSync(() => setTheme(next));
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('pc-theme', next);
  };

  const toggle = async () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || !document.startViewTransition) {
      apply(next);
      return;
    }

    // Paint wipe: the new theme pours in from the top like wet paint, with drips.
    const frames = paintKeyframes(innerWidth, innerHeight);

    const transition = document.startViewTransition(() => apply(next));
    try {
      await transition.ready;
    } catch {
      return;
    }
    document.documentElement.animate(
      { clipPath: frames },
      { duration: 1000, easing: 'linear', pseudoElement: '::view-transition-new(root)' }
    );
  };

  return (
    <button
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className="glass-pill flex h-9 w-9 items-center justify-center text-foreground"
    >
      {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  );
}
