import type { Store } from './types';

/** A one-key patch of `S`: `store.set(entry(key, value))` for a key only known as a type. */
export function entry<S, K extends keyof S>(key: K, value: S[K]): Partial<S> {
  const patch: Partial<S> = {};
  patch[key] = value;
  return patch;
}

/** A state container that notifies subscribers once per `set` that changes a value (`Object.is`). */
export function createStore<S>(initial: S): Store<S> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(patch) {
      let changed = false;
      for (const key in patch) changed ||= !Object.is(state[key], patch[key]);
      if (!changed) return;
      state = { ...state, ...patch };
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
