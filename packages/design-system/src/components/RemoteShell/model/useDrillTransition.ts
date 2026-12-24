import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { MOTION_DURATION_MS } from '../../../theme/motion';
import { prefersReducedMotion } from '../../../utils/prefersReducedMotion';
import type { NavStackEntry } from './types';

export const DRILL_ANIMATION_MS = MOTION_DURATION_MS.panel;

export interface DrillTransition {
  fromLevel: number;
  direction: 'forward' | 'backward';
  fromNavStack: NavStackEntry[];
}

interface ScopedDrillTransition extends DrillTransition {
  scope: string;
}

/**
 * Tracks drill-level changes and exposes the transition to animate.
 *
 * `scope` identifies the nav tree (the config's `productPath`). A level change that
 * coincides with a scope change — the same `RemoteShell` instance re-rendered for a
 * different product — is not animated: sliding from the previous product's menu would
 * show the wrong items. Keyed on `productPath` rather than config identity so a config
 * rebuilt for the same product (e.g. when scope-switcher entities load) still animates.
 */
export const useDrillTransition = (
  drillLevel: number,
  navStack: NavStackEntry[],
  scope: string,
) => {
  const previousRef = useRef({ drillLevel, navStack, scope });
  const [transition, setTransition] = useState<ScopedDrillTransition | null>(null);

  useLayoutEffect(() => {
    const previous = previousRef.current;
    if (prefersReducedMotion() || previous.scope !== scope) {
      setTransition(null);
    } else if (previous.drillLevel !== drillLevel) {
      setTransition(
        current =>
          current ?? {
            fromLevel: previous.drillLevel,
            direction: drillLevel > previous.drillLevel ? 'forward' : 'backward',
            fromNavStack: previous.navStack,
            scope,
          },
      );
    }
    previousRef.current = { drillLevel, navStack, scope };
  }, [drillLevel, navStack, scope]);

  const clearTransition = () => setTransition(null);

  useEffect(() => {
    if (!transition) return;
    // Detached or hidden panels may never deliver animationend.
    const timer = setTimeout(clearTransition, DRILL_ANIMATION_MS + MOTION_DURATION_MS.fade);
    return () => clearTimeout(timer);
  }, [transition]);

  // A transition captured for another scope is dropped in the very render the scope
  // changes, before the layout effect above clears it.
  const activeTransition: DrillTransition | null =
    transition && transition.scope === scope ? transition : null;

  return { transition: activeTransition, clearTransition };
};
