import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { mockReducedMotion } from '../testUtils/mockReducedMotion';
import { getReducedMotionMediaQuery, prefersReducedMotion } from './prefersReducedMotion';

afterEach(() => {
  rs.restoreAllMocks();
  rs.unstubAllGlobals();
});

describe('prefersReducedMotion', () => {
  it.each([true, false])('reads the current preference: %s', reduced => {
    const query = mockReducedMotion(reduced);
    expect(prefersReducedMotion()).toBe(reduced);
    expect(query).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });

  it('is safe without a browser window', () => {
    rs.stubGlobal('window', undefined);
    expect(prefersReducedMotion()).toBe(false);
    expect(getReducedMotionMediaQuery()).toBeNull();
  });

  it('is safe without matchMedia', () => {
    rs.stubGlobal('window', {});
    expect(prefersReducedMotion()).toBe(false);
  });
});
