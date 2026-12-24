import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, renderHook } from '@testing-library/react';

import { mockReducedMotion } from '../../../../testUtils/mockReducedMotion';
import type { NavStackEntry } from '../types';
import { DRILL_ANIMATION_MS, useDrillTransition } from '../useDrillTransition';

afterEach(() => {
  rs.useRealTimers();
  rs.restoreAllMocks();
});

describe('useDrillTransition', () => {
  it('does not restart a running transition on another drill', () => {
    mockReducedMotion(false);
    const stack: NavStackEntry[] = [];
    const { result, rerender } = renderHook(
      ({ level }) => useDrillTransition(level, stack, '/app'),
      { initialProps: { level: 0 } },
    );
    rerender({ level: 1 });
    const transition = result.current.transition;
    rerender({ level: 0 });
    expect(result.current.transition).toBe(transition);
    act(() => result.current.clearTransition());
    expect(result.current.transition).toBeNull();
    rerender({ level: 1 });
    expect(result.current.transition?.fromLevel).toBe(0);
  });

  it('releases a transition when no animation event arrives', () => {
    rs.useFakeTimers();
    mockReducedMotion(false);
    const stack: NavStackEntry[] = [];
    const { result, rerender } = renderHook(
      ({ level }) => useDrillTransition(level, stack, '/app'),
      { initialProps: { level: 0 } },
    );
    rerender({ level: 1 });
    act(() => rs.advanceTimersByTime(DRILL_ANIMATION_MS));
    expect(result.current.transition).not.toBeNull();
    act(() => rs.runAllTimers());
    expect(result.current.transition).toBeNull();
  });

  it.each([true, false])('honours reduced motion: %s', reduced => {
    mockReducedMotion(reduced);
    const stack: NavStackEntry[] = [];
    const { result, rerender } = renderHook(
      ({ level }) => useDrillTransition(level, stack, '/app'),
      { initialProps: { level: 0 } },
    );
    rerender({ level: 1 });
    if (reduced) {
      expect(result.current.transition).toBeNull();
    } else {
      expect(result.current.transition?.direction).toBe('forward');
      act(() => result.current.clearTransition());
    }
    rerender({ level: 0 });
    expect(result.current.transition?.direction ?? null).toBe(reduced ? null : 'backward');
  });
});
