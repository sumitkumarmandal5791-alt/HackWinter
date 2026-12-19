import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

/**
 * Create a scoped GSAP context that cleans up all timelines and ScrollTriggers on unmount,
 * pauses global timelines while the document is hidden, and skips animations under reduced motion.
 * @param {React.RefObject<HTMLElement>} scopeRef
 * @param {(gsap: object, ScrollTrigger: object, opts: { isMobile: boolean }) => void} setupFn
 * @returns {() => void} cleanup function
 */
export function runScopedGsap(scopeRef, setupFn) {
  if (!scopeRef?.current || prefersReducedMotion()) {
    return () => {};
  }

  const isMobile = isMobileViewport();
  const ctx = gsap.context(() => {
    setupFn(gsap, ScrollTrigger, { isMobile });
  }, scopeRef.current);

  function handleVisibilityChange() {
    if (document.hidden) {
      gsap.globalTimeline.pause();
    } else {
      gsap.globalTimeline.resume();
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  return () => {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (gsap.globalTimeline.paused()) {
        gsap.globalTimeline.resume();
      }
    }
    ctx.revert();
  };
}

export { gsap, ScrollTrigger };
