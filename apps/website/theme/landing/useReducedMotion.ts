import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribe = (change: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
};
const getSnapshot = () => window.matchMedia(QUERY).matches;
// The server can't know; the first client render agrees with it and the answer settles after
// hydration.
const getServerSnapshot = () => false;

/** True while the reader asks for reduced motion. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
