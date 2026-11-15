import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { type Instance, type Primitive, readState } from '../kernel/definePrimitive';

export interface PrimitiveHandle<O, S, A> {
  primitive: Primitive<O, S, A, unknown>;
  instance: Instance<O, S, A>;
  api: A;
  /** The options of the latest render; state is read through them (`readState`). */
  options: O;
}

/** One primitive instance for the component's lifetime, kept in sync with `options`. */
export function usePrimitive<O, S, A>(
  primitive: Primitive<O, S, A, unknown>,
  options: O,
): PrimitiveHandle<O, S, A> {
  const id = useId();
  const [instance] = useState(() => primitive.create(options, id));
  useLayoutEffect(() => {
    instance.setOptions(options);
  });
  // StrictMode unmounts and remounts effects at once: destroy only if no remount follows.
  const unmounted = useRef(false);
  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      queueMicrotask(() => {
        if (unmounted.current) instance.destroy();
      });
    };
  }, [instance]);
  return { primitive, instance, api: instance.api, options };
}

/** `select(state)`, re-rendering when the store changes; state is the store with options over it. */
export function useSlotState<O, S, A, T>(
  handle: PrimitiveHandle<O, S, A>,
  select: (state: S) => T,
): T {
  const { store } = handle.instance;
  const stored = useSyncExternalStore(store.subscribe, store.get, store.get);
  return select(readState(handle.primitive, stored, handle.options));
}
