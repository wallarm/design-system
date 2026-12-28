// The React hook that owns a primitive instance: it creates it once, passes it each render's
// options, and connects it while mounted.
import {
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';

import { type AnySlots, type Instance, type Primitive, readState } from '../kernel/definePrimitive';

/** @experimental */
export interface PrimitiveHandle<O, S, A> {
  primitive: Primitive<O, S, A, AnySlots<S, A>>;
  instance: Instance<O, S, A>;
  api: A;
  /** The latest committed options. The handle itself never changes, so context consumers don't re-render. */
  options(): O;
  /**
   * Runs a part's `update` once the instance has this commit's options: at the end of the root's
   * layout effect when the root renders again too (children's effects run first), else now. A part
   * that `bound` in this commit needs it only then: its `bind` read the previous options. @internal
   */
  afterOptions(update: () => void, bound: boolean): void;
}

/** A value read outside render (handlers, ref callbacks, store snapshots) and written in effects. */
export interface Box<T> {
  get: () => T;
  set(value: T): void;
}

export function box<T>(value: T): Box<T> {
  let current = value;
  return {
    get: () => current,
    set: next => {
      current = next;
    },
  };
}

/**
 * One primitive instance and one handle for the component's lifetime, kept in sync with `options`.
 * @experimental
 */
export function usePrimitive<O, S, A>(
  primitive: Primitive<O, S, A, AnySlots<S, A>>,
  options: O,
): PrimitiveHandle<O, S, A> {
  const id = useId();
  const [{ handle, latest, updates }] = useState(() => {
    const instance = primitive.create(options, id);
    const latest = box(options);
    // The part updates waiting for the options of the commit in progress; `undefined` until the first.
    const updates = box<(() => void)[] | null | undefined>(undefined);
    const afterOptions = (update: () => void, bound: boolean) => {
      const waiting = updates.get();
      if (waiting) waiting.push(update);
      else if (!bound) update();
    };
    return {
      latest,
      updates,
      handle: { primitive, instance, api: instance.api, options: latest.get, afterOptions },
    };
  });
  // Insertion effects run before every layout effect of the commit, the parts' included. The first
  // commit's options are the ones the instance was created with: nothing waits for them.
  useInsertionEffect(() => updates.set(updates.get() === undefined ? null : []));
  useLayoutEffect(() => {
    latest.set(options);
    handle.instance.setOptions(options);
    const waiting = updates.get();
    updates.set(null);
    for (const update of waiting ?? []) update();
  });
  // Reversible: StrictMode and a hidden `<Activity>` disconnect, then connect the same instance again.
  useEffect(() => {
    handle.instance.connect();
    return () => handle.instance.disconnect();
  }, [handle]);
  return handle;
}

/**
 * `select(state)`, re-rendering when the store changes; state is the store with the options over it
 * (`setOptions` writes controlled values into the store too). Pass the `options` given to
 * `usePrimitive` in this render: the handle alone only has the committed ones, one render behind
 * (the store catches up in the same commit, but this render would show the previous value).
 * @experimental
 */
export function useSlotState<O, S, A, T>(
  handle: PrimitiveHandle<O, S, A>,
  select: (state: S) => T,
  options?: O,
): T {
  // `handle.options()` reads a box updated in a layout effect behind a handle that never changes:
  // the compiler would cache the first render's options for good.
  'use no memo';
  const { store } = handle.instance;
  const stored = useSyncExternalStore(store.subscribe, store.get, store.get);
  return select(readState(handle.primitive, stored, options ?? handle.options()));
}
