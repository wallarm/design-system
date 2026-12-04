// The React hook that owns a primitive instance: it creates it once, passes it each render's
// options, and connects it while mounted.
import { useEffect, useId, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { type Instance, type Primitive, readState } from '../kernel/definePrimitive';

/** @experimental */
export interface PrimitiveHandle<O, S, A> {
  primitive: Primitive<O, S, A, unknown>;
  instance: Instance<O, S, A>;
  api: A;
  /** The latest committed options. The handle itself never changes, so context consumers don't re-render. */
  options(): O;
}

/** A value read outside render (handlers, ref callbacks, store snapshots) and written in effects. */
export interface Box<T> {
  get(): T;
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
  primitive: Primitive<O, S, A, unknown>,
  options: O,
): PrimitiveHandle<O, S, A> {
  const id = useId();
  const [{ handle, latest }] = useState(() => {
    const instance = primitive.create(options, id);
    const latest = box(options);
    return {
      latest,
      handle: { primitive, instance, api: instance.api, options: latest.get },
    };
  });
  useLayoutEffect(() => {
    latest.set(options);
    handle.instance.setOptions(options);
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
