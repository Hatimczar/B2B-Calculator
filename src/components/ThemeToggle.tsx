'use client';

import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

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

  const toggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || !document.startViewTransition) {
      apply(next);
      return;
    }

    // Wipe: reveal the new theme through a circle growing out of the button.
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    // A soft glow rides the leading edge. It has its own view-transition-name, so it
    // floats above both snapshots instead of being clipped away with the new theme.
    const glow = document.createElement('div');
    glow.className = 'wipe-glow';
    glow.style.setProperty('--wipe-x', `${x}px`);
    glow.style.setProperty('--wipe-y', `${y}px`);
    glow.style.setProperty('--wipe-c', next === 'dark' ? 'rgba(10, 132, 255, 0.55)' : 'rgba(255, 255, 255, 0.9)');
    document.body.appendChild(glow);

    const transition = document.startViewTransition(() => apply(next));
    transition.finished.finally(() => glow.remove());
    try {
      await transition.ready;
    } catch {
      glow.remove();
      return;
    }
    const timing = { duration: 700, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { ...timing, pseudoElement: '::view-transition-new(root)' }
    );
    // Runs a little past the screen corner so the glow fully leaves the viewport
    glow.animate({ '--wipe-r': ['0px', `${radius + 140}px`] }, timing);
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
