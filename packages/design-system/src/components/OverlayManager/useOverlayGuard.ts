import { useContext, useLayoutEffect, useRef } from 'react';
import { OverlayGuardContext } from './OverlayStoreContext';
import type { OverlayGuard } from './types';

/**
 * Guards user dismissal of the managed overlay this component renders in: Escape, an outside press,
 * the ×, `DialogClose`, `DrawerClose` and the overlay's own `rootProps.onOpenChange(false)`. While
 * `block` is true, a dismissal runs `confirm`, one at a time, and closes when it resolves true;
 * without `confirm` it is ignored. `controller.close()`, a `closeOnChange` change and a provider
 * unmount still close. Call it once per overlay. Outside a managed overlay, or below an
 * `OverlayScope`, it does nothing.
 */
export const useOverlayGuard = (guard: OverlayGuard): void => {
  const register = useContext(OverlayGuardContext);
  // This mount's entry: a new `block` or `confirm` goes into it without registering again. A ref,
  // not state: React Compiler bails out on a write to a value from useState.
  const entry = useRef(guard);

  // The latest guard, read only when a dismissal comes.
  useLayoutEffect(() => {
    entry.current = guard;
  });

  useLayoutEffect(() => {
    if (register) return register(entry);
    if (process.env.NODE_ENV !== 'production') {
      // biome-ignore lint/suspicious/noConsole: dev-only misuse warning
      console.warn(
        '[OverlayManager] useOverlayGuard has no effect outside a managed overlay or below an OverlayScope: call it in a component that an overlay opened with useOverlay renders.',
      );
    }
    return undefined;
  }, [register]);
};
