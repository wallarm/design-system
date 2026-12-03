import { createContext } from 'react';
import type { OverlayStore } from './overlayStore';
import type { OverlayController, OverlayGuard } from './types';

/** The nearest OverlayProvider's store; `null` outside every provider. */
export const OverlayStoreContext = createContext<OverlayStore | null>(null);

/**
 * The managed overlay a component renders in; `null` outside one. `useOverlay` preloads inside one,
 * and `lazyOverlayBody` closes it when its body fails.
 */
export const OverlayInstanceContext = createContext<OverlayController<unknown> | null>(null);

/** One `useOverlayGuard` call: it writes its latest `block` and `confirm` into `current`. */
export interface GuardEntry {
  current: OverlayGuard;
}

/**
 * Registers a guard with the managed overlay a component renders in, and returns its unregister;
 * `null` outside one, and below an `OverlayScope`.
 */
export const OverlayGuardContext = createContext<((entry: GuardEntry) => () => void) | null>(null);
