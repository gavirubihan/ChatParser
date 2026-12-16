import { useEffect, type RefObject } from 'react';

/**
 * SEO-safe scroll reveal: content is always visible in the DOM without JS.
 * Once mounted, adds `readyClass` to the root container and observes `[data-reveal]`
 * descendants, adding `is-in` when they enter the viewport.
 */
export function useScrollReveal(
  rootRef: RefObject<HTMLElement | null>,
  readyClass: string
): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }

    root.classList.add(readyClass);

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -4% 0px' }
    );

    els.forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
    };
  }, [rootRef, readyClass]);
}
