import { render, act } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import Snowfall from '../src/components/animations/Snowfall';
import { gsap, runScopedGsap } from '../src/animations/gsap/scrollHelpers';

describe('Milestone 8: Animation optimization & responsive behavior', () => {
  const originalInnerWidth = window.innerWidth;
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalInnerWidth,
    });
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      writable: true,
      value: false,
    });
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('reduces snowfall particles on mobile and pauses animation when tab is hidden', () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    });

    const { container } = render(<Snowfall desktopCount={28} mobileCount={12} />);
    expect(container.querySelectorAll('span')).toHaveLength(12);

    const layer = container.firstChild;
    expect(layer.className).not.toContain('paused');

    act(() => {
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        writable: true,
        value: true,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(layer.className).toContain('paused');
  });

  it('skips GSAP animations under prefers-reduced-motion and pauses/cleans up on visibilitychange', () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const scopeRef = { current: document.createElement('div') };
    const setupSpy = vi.fn();
    const noopCleanup = runScopedGsap(scopeRef, setupSpy);
    expect(setupSpy).not.toHaveBeenCalled();
    noopCleanup();

    // Now test normal motion mode with pause/resume on visibilitychange
    window.matchMedia = originalMatchMedia;
    const pauseSpy = vi.spyOn(gsap.globalTimeline, 'pause');
    const resumeSpy = vi.spyOn(gsap.globalTimeline, 'resume');

    const cleanup = runScopedGsap(scopeRef, setupSpy);
    expect(setupSpy).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'hidden', { configurable: true, writable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(pauseSpy).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'hidden', { configurable: true, writable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(resumeSpy).toHaveBeenCalled();

    cleanup();
  });
});
