import { useEffect, useRef, useState } from 'react';

export interface InViewRevealOptions {
  rootMargin?: string;
  threshold?: number;
}

export function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function observeRevealElement(
  element: Element,
  onReveal: () => void,
  options: InViewRevealOptions = {},
): () => void {
  if (
    typeof window === 'undefined' ||
    typeof IntersectionObserver === 'undefined' ||
    prefersReducedMotion()
  ) {
    return () => {};
  }

  // Use the initial IntersectionObserver delivery instead of getBoundingClientRect()
  // so mount never forces a synchronous layout or defeats content-visibility: auto.
  let isInitialObservation = true;

  const observer = new IntersectionObserver(
    (entries) => {
      const wasInitial = isInitialObservation;
      isInitialObservation = false;
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (!wasInitial) {
            onReveal();
          }
          observer.disconnect();
          break;
        }
      }
    },
    {
      rootMargin: options.rootMargin ?? '0px 0px -40px 0px',
      threshold: options.threshold ?? 0.01,
    },
  );

  observer.observe(element);
  return () => observer.disconnect();
}

export function useInViewReveal<T extends HTMLElement = HTMLElement>(
  options?: InViewRevealOptions,
) {
  const ref = useRef<T>(null);
  const [revealed, setRevealed] = useState(false);
  const rootMargin = options?.rootMargin;
  const threshold = options?.threshold;

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    return observeRevealElement(element, () => setRevealed(true), {
      rootMargin,
      threshold,
    });
  }, [rootMargin, threshold]);

  return { ref, revealed };
}
