import type { ChangeDetails } from './types';

/** Cancelable change details: pass the object through as is, since a spread drops `cancel()`. */
// Outside any component: React Compiler bails out on object getters.
/** @stable */
export function changeDetails<R extends string>(reason: R, event?: Event): ChangeDetails<R> {
  let canceled = false;
  return {
    reason,
    event,
    cancel() {
      canceled = true;
    },
    get canceled() {
      return canceled;
    },
  };
}
