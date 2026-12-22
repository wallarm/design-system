import { describe, expect, it } from '@rstest/core';
import { chartGutters, formatTimeTicks, thinTicks } from './chartAxes';

describe('chartGutters', () => {
  it('fits the widest left label, a bottom row of labels and half a label on top', () => {
    expect(
      chartGutters({ width: 400, height: 240 }, { left: ['0', '300'], bottom: ['a'] }),
    ).toEqual({ x: 26, y: 6, width: 366, height: 214 });
    expect(chartGutters({ width: 400, height: 240 }, { left: ['0'] }, { margin: 0 })).toEqual({
      x: 0,
      y: 0,
      width: 400,
      height: 240,
    });
    expect(
      chartGutters({ width: 400, height: 240 }, {}, { margin: { left: 40 }, charWidth: 7 }),
    ).toEqual({ x: 40, y: 6, width: 352, height: 228 });
  });
});

describe('thinTicks', () => {
  it('keeps every k-th label so the widest fits', () => {
    const hours = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);
    // (30 + 8) / 15.44 → every 3rd.
    expect(thinTicks(hours, 366 / 23.7).slice(0, 3)).toEqual([0, 3, 6]);
    expect(thinTicks(['a', 'b'], 100)).toEqual([0, 1]);
  });
});

describe('formatTimeTicks', () => {
  it('reads by the step between ticks', () => {
    const at = (iso: string) => new Date(iso);
    expect(
      formatTimeTicks([at('2026-03-08T09:00:00Z'), at('2026-03-08T09:15:00Z')], { utc: true }),
    ).toEqual(['09:00', '09:15']);
    expect(
      formatTimeTicks([at('2026-03-08T00:00:00Z'), at('2026-03-09T00:00:00Z')], { utc: true }),
    ).toEqual(['Mar 8', 'Mar 9']);
    expect(
      formatTimeTicks([at('2026-01-01T00:00:00Z'), at('2026-03-01T00:00:00Z')], { utc: true }),
    ).toEqual(['Jan 2026', 'Mar 2026']);
  });
});
