import '@testing-library/jest-dom/vitest';
import { afterAll, vi } from 'vitest';
import { gsap, ScrollTrigger } from '../src/animations/gsap/scrollHelpers';

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

if (typeof window !== 'undefined' && typeof window.localStorage?.clear !== 'function') {
  const store = new Map();
  const storageStub = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
  Object.defineProperty(window, 'localStorage', { value: storageStub, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: storageStub, configurable: true });
}

if (typeof globalThis.requestAnimationFrame !== 'function') {
  globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
}

afterAll(async () => {
  vi.useRealTimers();
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  ScrollTrigger.clearMatchMedia?.();
  gsap.globalTimeline.clear();
  // Drain GSAP ScrollTrigger's 34ms internal _sync timer before jsdom tears down requestAnimationFrame.
  await new Promise((resolve) => setTimeout(resolve, 45));
});
