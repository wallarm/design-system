import { describe, expect, it } from '@rstest/core';

import { SPOTLIGHT_OFFSET, SPOTLIGHT_RADIUS, spotlightPath } from './spotlightPath';

describe('spotlightPath', () => {
  it('draws the boundary, then the rounded hole the other way round (nonzero rule)', () => {
    expect(
      spotlightPath({ x: 10, y: 20, width: 100, height: 50 }, { width: 300, height: 400 }, 8),
    ).toBe(
      'M300,400 H0 V0 H300 V400 Z M18,20 a8,8,0,0,0,-8,8 V62 a8,8,0,0,0,8,8 H102 a8,8,0,0,0,8,-8 V28 a8,8,0,0,0,-8,-8 Z',
    );
  });

  it('a zero rect draws a zero hole: the radius never exceeds half the side', () => {
    expect(spotlightPath({ x: 0, y: 0, width: 0, height: 0 }, { width: 300, height: 400 }, 8)).toBe(
      'M300,400 H0 V0 H300 V400 Z M0,0 a0,0,0,0,0,0,0 V0 a0,0,0,0,0,0,0 H0 a0,0,0,0,0,0,0 V0 a0,0,0,0,0,0,0 Z',
    );
  });

  it('the DS spotlight: 8 px around the target, 8 px radius', () => {
    expect([SPOTLIGHT_OFFSET, SPOTLIGHT_RADIUS]).toEqual([8, 8]);
  });
});
