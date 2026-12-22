// Differential oracle: kernel `dateRangePreset` against Zag `getDateRangePreset`, which the DS
// Calendar uses today (recon date-core.md §3.3, §9). Zag resolves only through Ark.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { addDays, type DateRangePreset, dateRangePreset } from '@wallarm-org/behaviors';
import { createRequire } from 'node:module';

type ZagDate = { toString(): string };
type ZagDateUtils = {
  getDateRangePreset: (preset: DateRangePreset, locale: string, timeZone: string) => ZagDate[];
};

const fromHere = createRequire(import.meta.url);
const zag = createRequire(fromHere.resolve('@ark-ui/react/package.json'))(
  '@zag-js/date-utils',
) as ZagDateUtils;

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
        const expected = zag.getDateRangePreset(preset, 'en-US', 'UTC').map(d => d.toString());
        const actual = dateRangePreset(preset, { today });
        if (actual.join() !== expected.join()) {
          mismatches.push(`${today} ${preset}: ${actual.join()} vs ${expected.join()}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});
