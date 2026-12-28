import { describe, expect, it } from '@rstest/core';

import { chartGutters, fitTicks, formatTimeTicks, thinTicks } from './chartAxes';

describe('chartGutters', () => {
  it('fits the widest left label, a bottom row of labels and half a label with air on top', () => {
    expect(
      chartGutters({ width: 400, height: 240 }, { left: ['0', '300'], bottom: ['a'] }),
    ).toEqual({ x: 30, y: 8, width: 362, height: 212 });
    expect(chartGutters({ width: 400, height: 240 }, { left: ['0'] }, { margin: 0 })).toEqual({
      x: 0,
      y: 0,
      width: 400,
      height: 240,
    });
    expect(
      chartGutters({ width: 400, height: 240 }, {}, { margin: { left: 40 }, charWidth: 7 }),
    ).toEqual({ x: 40, y: 8, width: 352, height: 226 });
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

  it('reads the clock over a span of days, a midnight its day', () => {
    const ticks = [0, 12, 24, 36].map(h => new Date(Date.UTC(2026, 2, 8, h)));
    expect(formatTimeTicks(ticks, { utc: true })).toEqual(['Mar 8', '12:00', 'Mar 9', '12:00']);
  });

  it('reads local days as days across a daylight-saving change (Europe/Berlin)', () => {
    const zone = process.env.TZ;
    process.env.TZ = 'Europe/Berlin';
    try {
      // Mar 29 2026 is 23 hours long in Berlin.
      const days = [28, 29, 30].map(d => new Date(2026, 2, d));
      expect(formatTimeTicks(days)).toEqual(['Mar 28', 'Mar 29', 'Mar 30']);
    } finally {
      process.env.TZ = zone;
    }
  });
});

describe('fitTicks', () => {
  it('drops a tick whose label would run past the plot', () => {
    const plot = { x: 0, y: 0, width: 100, height: 50 };
    const ticks = [
      { offset: 50, label: '12:00' },
      { offset: 90, label: '21:00' },
    ];
    // '21:00' is 30px wide: 90 + 15 is past 100.
    expect(fitTicks(ticks, plot)).toEqual([ticks[0]]);
  });
});
