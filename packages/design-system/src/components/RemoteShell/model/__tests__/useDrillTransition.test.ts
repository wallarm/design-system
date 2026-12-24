import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, renderHook } from '@testing-library/react';

import { mockReducedMotion } from '../../../../testUtils/mockReducedMotion';
import type { NavStackEntry } from '../types';
import { useDrillTransition } from '../useDrillTransition';

afterEach(() => rs.restoreAllMocks());

describe('useDrillTransition', () => {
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
