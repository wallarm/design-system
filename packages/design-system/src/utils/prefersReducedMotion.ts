/** Shared query for consumers that also need to subscribe to preference changes. */
export const getReducedMotionMediaQuery = (): MediaQueryList | null =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

/** Read at the start of an interaction; safe during SSR and without matchMedia. */
export const prefersReducedMotion = (): boolean => getReducedMotionMediaQuery()?.matches ?? false;
