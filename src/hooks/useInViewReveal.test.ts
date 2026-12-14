import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  observeRevealElement,
  prefersReducedMotion,
} from '@/hooks/useInViewReveal';

function makeElement(top: number, bottom: number): Element {
  return {
    getBoundingClientRect: () =>
      ({
        top,
        bottom,
        left: 0,
        right: 100,
        width: 100,
        height: bottom - top,
        x: 0,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect,
  } as Element;
}

describe('useInViewReveal', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns false for prefersReducedMotion when window is unavailable', () => {
    expect(prefersReducedMotion()).toBe(false);
  });

  it('skips observing when prefers-reduced-motion is enabled', () => {
    const observe = vi.fn();
    vi.stubGlobal('window', {
      innerHeight: 800,
      matchMedia: () => ({ matches: true }),
    });
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = observe;
        disconnect = vi.fn();
      },
    );

    const onReveal = vi.fn();
    observeRevealElement(makeElement(1200, 1600), onReveal);

    expect(observe).not.toHaveBeenCalled();
    expect(onReveal).not.toHaveBeenCalled();
  });

  it('disconnects without revealing when already visible on initial observation', () => {
    let savedCallback: IntersectionObserverCallback | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();
    const getBoundingClientRect = vi.fn();
    vi.stubGlobal('window', {
      innerHeight: 800,
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          savedCallback = callback;
        }
        observe = observe;
        disconnect = disconnect;
      },
    );

    const onReveal = vi.fn();
    const el = { getBoundingClientRect } as unknown as Element;
    observeRevealElement(el, onReveal);

    expect(getBoundingClientRect).not.toHaveBeenCalled();
    expect(observe).toHaveBeenCalledWith(el);

    savedCallback?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );

    expect(onReveal).not.toHaveBeenCalled();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('calls onReveal once and disconnects when an off-screen element intersects', () => {
    let savedCallback: IntersectionObserverCallback | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();

    vi.stubGlobal('window', {
      innerHeight: 800,
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          savedCallback = callback;
        }
        observe = observe;
        disconnect = disconnect;
      },
    );

    const onReveal = vi.fn();
    const el = makeElement(1200, 1600);
    observeRevealElement(el, onReveal);

    expect(observe).toHaveBeenCalledWith(el);
    expect(onReveal).not.toHaveBeenCalled();

    savedCallback?.(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(onReveal).not.toHaveBeenCalled();

    savedCallback?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(onReveal).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
