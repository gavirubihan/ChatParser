import { useState, useEffect, useCallback } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'light' | 'dark';

export interface ThemeOrigin {
  x: number;
  y: number;
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type StartViewTransitionFn = (callback: () => void) => ViewTransitionLike;

const STORAGE_KEY = 'chatparser-theme';
const THEME_CHANGE_EVENT = 'chatparser:theme-change';

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    /* storage blocked */
  }
  return 'dark';
}

function applyTheme(next: Theme): void {
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* storage blocked */
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onSync = (event: Event) => {
      const next = (event as CustomEvent<Theme>).detail;
      if (next === 'light' || next === 'dark') {
        setTheme(next);
      }
    };
    window.addEventListener(THEME_CHANGE_EVENT, onSync);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, onSync);
  }, []);

  const toggleTheme = useCallback((origin?: ThemeOrigin) => {
    const root = document.documentElement;
    const current: Theme = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const next: Theme = current === 'light' ? 'dark' : 'light';

    const commit = () => {
      applyTheme(next);
      flushSync(() => {
        setTheme(next);
      });
      window.dispatchEvent(new CustomEvent<Theme>(THEME_CHANGE_EVENT, { detail: next }));
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & { startViewTransition?: StartViewTransitionFn };

    if (prefersReducedMotion || typeof doc.startViewTransition !== 'function') {
      commit();
      return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? window.innerHeight / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    root.classList.add('theme-transitioning');
    const transition = doc.startViewTransition(() => {
      commit();
    });

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        /* transition skipped or aborted */
      });

    transition.finished
      .catch(() => {
        /* transition skipped or aborted */
      })
      .finally(() => {
        root.classList.remove('theme-transitioning');
      });
  }, []);

  return { theme, toggleTheme };
}
