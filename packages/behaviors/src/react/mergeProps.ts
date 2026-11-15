import type { Ref, RefCallback } from 'react';
import { AUTHOR_OWNED } from '../kernel/slotAttrs';

type Handler = (event: { defaultPrevented?: boolean }) => void;
type Cleanup = () => void;

// What the consumer always decides: the element's name and typing hints, its id and test id.
const USER_WINS = new Set([...AUTHOR_OWNED, 'id', 'data-testid']);

function attach<T>(ref: Ref<T> | undefined, node: T): Cleanup | undefined {
  if (typeof ref === 'function') {
    const cleanup = ref(node);
    return typeof cleanup === 'function' ? cleanup : () => ref(null);
  }
  if (ref) {
    ref.current = node;
    return () => {
      ref.current = null;
    };
  }
  return undefined;
}

/** One ref callback that sets every ref and, on detach, runs each one's cleanup (or sets it to null). */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return node => {
    const cleanups = refs.map(ref => attach(ref, node));
    return () => {
      for (const cleanup of cleanups) cleanup?.();
    };
  };
}

/**
 * `mergeRefs(a, b)` that stays the same callback while `a` and `b` do, so React doesn't detach and
 * re-attach the element (which re-runs a slot's `bind`) on every render.
 */
export function useMergedRef<T>(a: Ref<T> | undefined, b: Ref<T> | undefined): RefCallback<T> {
  // Opts in: React Compiler only infers hooks that call hooks.
  'use memo';
  return mergeRefs(a, b);
}

/**
 * The props of a part: built-in (kernel) props merged with the consumer's. Handlers run consumer
 * first, and the built-in is skipped once the event is `defaultPrevented`. `className` concatenates
 * (consumer first), `style` merges with the consumer winning, refs are all set. Other keys keep the
 * built-in value unless it is undefined, except author-owned attributes, `id` and `data-testid`,
 * where the consumer wins.
 */
export function mergeProps(
  builtIn: Record<string, unknown>,
  user: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...user };
  for (const key in builtIn) {
    const own = builtIn[key];
    const theirs = user[key];
    if (own === undefined) continue;
    if (theirs === undefined) merged[key] = own;
    else if (/^on[A-Z]/.test(key) && typeof own === 'function' && typeof theirs === 'function') {
      merged[key] = (event: Parameters<Handler>[0]) => {
        (theirs as Handler)(event);
        if (!event?.defaultPrevented) (own as Handler)(event);
      };
    } else if (key === 'className') merged[key] = `${theirs} ${own}`.trim();
    else if (key === 'style') merged[key] = { ...(own as object), ...(theirs as object) };
    else if (key === 'ref') merged[key] = mergeRefs(own as Ref<unknown>, theirs as Ref<unknown>);
    else if (!USER_WINS.has(key)) merged[key] = own;
  }
  return merged;
}
