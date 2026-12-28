import { type Ref, type RefCallback, useInsertionEffect, useLayoutEffect, useState } from 'react';

import { isRecord } from '../kernel/narrow';
import { AUTHOR_OWNED } from '../kernel/slotAttrs';

type Cleanup = () => void;

/** Whether `value` is a ref: a callback, an object with `current`, or `null`. */
const isRef = (value: unknown): value is Ref<unknown> =>
  value === null || typeof value === 'function' || (isRecord(value) && 'current' in value);

// `value` when it is a ref (a callback, an object with `current`, or `null`).
const refOrUndefined = (value: unknown): Ref<unknown> | undefined =>
  isRef(value) ? value : undefined;

// What the consumer always decides: the element's name and typing hints, its id and test id.
const USER_WINS = new Set([...AUTHOR_OWNED, 'id', 'data-testid']);
// A `className` is a string; a number reads as its digits, anything else adds no class.
const classText = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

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

/**
 * One ref callback that sets every ref and, on detach, runs each one's cleanup (or sets it to null).
 * @experimental
 */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return node => {
    const cleanups = refs.map(ref => attach(ref, node));
    return () => {
      for (const cleanup of cleanups) cleanup?.();
    };
  };
}

/**
 * `mergeRefs(a, b)` as one ref callback that never changes, with or without React Compiler, so
 * React doesn't detach and re-attach the element (which re-runs a slot's `bind`) on every render.
 * It attaches the refs of the commit it attaches in; a ref that changes later is swapped in a
 * layout effect (the old one's cleanup or `ref(null)`, then the new one).
 * @stable
 */
export function useMergedRef<T>(a: Ref<T> | undefined, b: Ref<T> | undefined): RefCallback<T> {
  const [merged] = useState(() => {
    let refs: (Ref<T> | undefined)[] = [];
    let node: T | null = null;
    let attached: { ref: Ref<T> | undefined; cleanup: Cleanup | undefined }[] = [];
    return {
      set(next: (Ref<T> | undefined)[]) {
        refs = next;
      },
      sync() {
        if (node === null) return;
        const el = node;
        attached = refs.map((ref, index) => {
          const current = attached[index];
          if (current && current.ref === ref) return current;
          current?.cleanup?.();
          return { ref, cleanup: attach(ref, el) };
        });
      },
      ref: (el: T | null) => {
        if (el === null) return;
        node = el;
        attached = refs.map(ref => ({ ref, cleanup: attach(ref, el) }));
        return () => {
          for (const { cleanup } of attached) cleanup?.();
          attached = [];
          node = null;
        };
      },
    };
  });
  // Insertion effects run before refs attach, so a commit that attaches sees its own refs.
  useInsertionEffect(() => merged.set([a, b]));
  useLayoutEffect(() => merged.sync());
  return merged.ref;
}

/**
 * The props of a part: built-in (kernel) props merged with the consumer's. Handlers run consumer
 * first, and the built-in is skipped once the event is `defaultPrevented`. `className` concatenates
 * (consumer first), `style` merges with the consumer winning, refs are all set. Other keys keep the
 * built-in value unless it is undefined, except author-owned attributes (in any case, like React's
 * `autoComplete`), `id` and `data-testid`, where the consumer wins.
 * @experimental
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
      merged[key] = (event: { defaultPrevented?: boolean } | undefined) => {
        theirs(event);
        if (!event?.defaultPrevented) own(event);
      };
    } else if (key === 'className') merged[key] = `${classText(theirs)} ${classText(own)}`.trim();
    else if (key === 'style') merged[key] = Object.assign({}, own, theirs);
    else if (key === 'ref') merged[key] = mergeRefs(refOrUndefined(own), refOrUndefined(theirs));
    // React spells some author-owned attributes in camel case (`autoComplete`, `spellCheck`).
    else if (!USER_WINS.has(key.toLowerCase())) merged[key] = own;
  }
  return merged;
}

/** `useMergedRef` of two values that may be refs, like a slot's `ref` and its child's. @internal */
export function useMergedRefOf(a: unknown, b: unknown): RefCallback<unknown> {
  return useMergedRef(refOrUndefined(a), refOrUndefined(b));
}
