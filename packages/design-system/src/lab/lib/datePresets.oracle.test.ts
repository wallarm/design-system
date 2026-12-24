import { createRequire } from 'node:module';

// Differential oracle: kernel `dateRangePreset` against Zag `getDateRangePreset`, which the DS
// Calendar uses today (recon date-core.md §3.3, §9). Zag resolves only through Ark.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { addDays, type DateRangePreset, dateRangePreset } from '@wallarm-org/behaviors';

const fromHere = createRequire(import.meta.url);
const zag: unknown = createRequire(fromHere.resolve('@ark-ui/react/package.json'))(
  '@zag-js/date-utils',
);

/** Zag's `getDateRangePreset`, each date as its string. */
const zagPreset = (preset: DateRangePreset, locale: string, timeZone: string): string[] => {
  const run =
    typeof zag === 'object' && zag && 'getDateRangePreset' in zag
      ? zag.getDateRangePreset
      : undefined;
  if (typeof run !== 'function') throw new Error('@zag-js/date-utils has no getDateRangePreset');
  const dates: unknown = run(preset, locale, timeZone);
  if (!Array.isArray(dates)) throw new Error('getDateRangePreset returned no list');
  const list: unknown[] = dates;
  return list.map(date => String(date));
};

const PRESETS: DateRangePreset[] = [
  'thisWeek',
  'lastWeek',
  'thisMonth',
  'lastMonth',
  'thisQuarter',
  'lastQuarter',
  'thisYear',
  'lastYear',
  'last3Days',
  'last7Days',
  'last14Days',
  'last30Days',
  'last90Days',
];

describe('dateRangePreset matches Zag', () => {
  afterEach(() => {
    rs.useRealTimers();
  });

  it('every preset over 400 days from 2025-12-01 (en-US week, UTC today)', () => {
    rs.useFakeTimers({ toFake: ['Date'] });
    const mismatches: string[] = [];
    for (let i = 0; i < 400; i++) {
      const today = addDays('2025-12-01', i);
      rs.setSystemTime(Date.parse(`${today}T12:00:00Z`));
      for (const preset of PRESETS) {
        const expected = zagPreset(preset, 'en-US', 'UTC');
        const actual = dateRangePreset(preset, { today });
        if (actual.join() !== expected.join()) {
          mismatches.push(`${today} ${preset}: ${actual.join()} vs ${expected.join()}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});
