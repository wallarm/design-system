import { type RefObject, useEffect, useReducer, useRef } from 'react';

type Observed = { observer: ResizeObserver; targets: HTMLElement[] };

/**
 * Observes an element and the elements behind up to two refs with one ResizeObserver and returns
 * a counter that increments on every resize — use as an effect dep to force recompute when a
 * tracked element changes size. Null entries are skipped.
 *
 * DS took the ref targets as render-time `ref.current` reads; here the refs are read after each
 * commit (React Compiler: no ref reads in render), and the observer reconnects only when the
 * targets change.
 *
 * Observing a detached element is safe: ResizeObserver simply doesn't fire
 * until the element re-attaches and lays out, then resumes — no leak. We do
 * NOT filter detached nodes so re-attach is picked up without ref churn.
 */
export const useResizeTracker = (
  el: HTMLElement | null,
  ref2?: RefObject<HTMLElement | null>,
  ref3?: RefObject<HTMLElement | null>,
): number => {
  const [tick, bump] = useReducer((x: number) => x + 1, 0);
  const observed = useRef<Observed | null>(null);

  useEffect(() => {
    const targets = [el, ref2?.current, ref3?.current].filter(
      (node): node is HTMLElement => node != null,
    );
    const prev = observed.current;
    if (prev && prev.targets.length === targets.length) {
      if (prev.targets.every((node, i) => node === targets[i])) return;
    }
    prev?.observer.disconnect();
    observed.current = null;
    if (targets.length === 0) return;
    const observer = new ResizeObserver(() => bump());
    for (const node of targets) observer.observe(node);
    observed.current = { observer, targets };
  });
  useEffect(
    () => () => {
      observed.current?.observer.disconnect();
      observed.current = null;
    },
    [],
  );

  return tick;
};
