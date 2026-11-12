import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { whenReadyToBuild } from '../components/Hero/heroBuildShared';

/*
 * Smooth scrolling (Lenis) — gives wheel input the glide that
 * touchpads have natively: instead of stopping dead when the
 * wheel stops, the page coasts and eases out.
 *
 * Lenis smooths the real window scroll (no wrapper, no
 * transform), so position: sticky scenes and every hook that
 * reads the native scroll position keep working unchanged.
 *
 * TUNING KNOB: lower lerp = longer, softer coast; higher =
 * snappier stop. 0.1 is the balanced starting point.
 */
export const SMOOTH_SCROLL_LERP = 0.1;

let lenisInstance = null;

function scrollMarginTopOf(element) {
  if (!element) return 0;
  const value = parseFloat(
    window.getComputedStyle(element).scrollMarginTop
  );
  return Number.isFinite(value) ? value : 0;
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/*
 * The one doorway for programmatic scrolling. When the smooth
 * engine is live it animates through it (a programmatic scroll
 * supersedes any in-flight wheel glide instead of fighting
 * it); otherwise it falls back to the native behavior.
 */
export function smoothScrollTo(target, options = {}) {
  const duration = options.duration ?? 1.15;

  if (lenisInstance) {
    if (typeof target === 'number') {
      lenisInstance.scrollTo(target, { duration, lock: options.lock });
    } else if (target) {
      lenisInstance.scrollTo(target, {
        duration,
        lock: options.lock,
        offset: -scrollMarginTopOf(target)
      });
    }
    return;
  }

  const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior });
  } else if (target) {
    target.scrollIntoView({ behavior, block: 'start' });
  }
}

export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const lenis = new Lenis({
      lerp: SMOOTH_SCROLL_LERP,
      smoothWheel: true,
      wheelMultiplier: 1
    });
    lenisInstance = lenis;

    let rafId = 0;
    const raf = time => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    /*
     * The page opens locked behind the loader and the
     * press-start gate. Keep the engine parked until both
     * release it, then adopt whatever position the page is
     * already at (e.g. a deep-link hash jump) so starting the
     * engine never snaps the page back to the top.
     */
    lenis.stop();
    whenReadyToBuild().then(() => {
      lenis.scrollTo(window.scrollY, {
        immediate: true,
        force: true
      });
      lenis.start();
    });

    /* In-page anchors glide through the engine too, landing
       exactly where the native jump landed (the target's
       scroll-margin is honored via the offset). */
    const handleClick = event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;

      const hash = link.getAttribute('href');
      if (!hash || hash.length < 2) return;

      let target = null;
      try {
        target = document.querySelector(hash);
      } catch {
        target = null;
      }
      if (!target) return;

      event.preventDefault();
      smoothScrollTo(target, { duration: 1.15 });
      window.history.pushState(null, '', hash);
    };
    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('click', handleClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
      if (lenisInstance === lenis) lenisInstance = null;
    };
  }, []);
}
