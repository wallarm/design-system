import { type TransitionEvent, useEffect, useRef, useState } from 'react';

import { useSyncRef } from '../../hooks/useSyncRef';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import type { PhaseType, SplashScreenShrinkTarget } from './types';

const doubleRaf = (callback: () => void): (() => void) => {
  let id2: number;
  const id1 = requestAnimationFrame(() => {
    id2 = requestAnimationFrame(callback);
  });
  return () => {
    cancelAnimationFrame(id1);
    cancelAnimationFrame(id2);
  };
};

export const useSplashPhase = (
  visible: boolean,
  shrinkTarget?: SplashScreenShrinkTarget,
  onPhaseChange?: (phase: PhaseType) => void,
) => {
  const shrinkTargetRef = useRef(shrinkTarget);
  useSyncRef(shrinkTargetRef, shrinkTarget);

  const [phase, setPhase] = useState<PhaseType>(() =>
    visible
      ? prefersReducedMotion()
        ? 'entered'
        : 'enter-start'
      : shrinkTarget
        ? 'settled'
        : 'exited',
  );

  const [childrenRevealed, setChildrenRevealed] = useState(!visible && !!shrinkTarget);
  const contentShownRef = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      contentShownRef.current = visible;
      setPhase(visible ? 'entered' : shrinkTargetRef.current ? 'settled' : 'exited');
      setChildrenRevealed(!visible && !!shrinkTargetRef.current);
      return;
    }
    if (visible) {
      contentShownRef.current = false;
      setPhase('enter-start');
      setChildrenRevealed(false);
      return doubleRaf(() => {
        contentShownRef.current = true;
        setPhase('entered');
      });
    }

    setPhase(prev => {
      if (prev === 'exited') {
        return shrinkTargetRef.current ? 'settled' : 'exited';
      }
      if (prev === 'enter-start' && !shrinkTargetRef.current) {
        return 'exited';
      }
      return shrinkTargetRef.current ? 'content-fading' : 'exiting';
    });
  }, [visible]);

  useEffect(() => {
    if (phase === 'content-fading' && !contentShownRef.current) {
      // Content was never visible (opacity stayed at 0) so transitionend won't
      // fire. Advance to 'shrinking' after the browser paints the initial
      // clip-path: inset(0 0 round 0px) set by 'content-fading'.
      return doubleRaf(() => setPhase('shrinking'));
    }
    // Reveal children only after shrink animation completes
    if (phase === 'settled') {
      // oxlint-disable-next-line react/set-state-in-effect -- Reveal follows the committed settled animation phase; children must not appear during shrink.
      setChildrenRevealed(true);
    }
  }, [phase]);

  const handleContainerTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (phase === 'shrinking' && e.propertyName === 'clip-path') {
      setPhase('settled');
    }
  };

  const handleContentTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== 'opacity') return;
    e.stopPropagation();
    if (phase === 'exiting') {
      setPhase('exited');
    } else if (phase === 'content-fading') {
      setPhase('shrinking');
    }
  };

  // Notify consumer of phase changes
  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);

  return {
    phase,
    childrenRevealed,
    handleContainerTransitionEnd,
    handleContentTransitionEnd,
  };
};
