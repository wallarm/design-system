import { type RefObject, useLayoutEffect } from 'react';

/**
 * Publishes `value` into `ref` after every commit (the "latest value" ref).
 *
 * Read the ref in event handlers, effects and async callbacks — never during
 * render. Writing it in a layout effect instead of during render means a
 * render React throws away cannot leak its value, while passive effects and
 * later events always see the committed one. Child layout effects run before
 * this one and still see the previous value.
 */
export const useSyncRef = <T>(ref: RefObject<T>, value: T): void => {
  useLayoutEffect(() => {
    ref.current = value;
  });
};
