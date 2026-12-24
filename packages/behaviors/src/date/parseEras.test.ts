// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A typed year in its era, and a month a short date writes in letters.
import { describe, expect, it } from '@rstest/core';

import { parseDate } from './parse';

describe('parseDate', () => {
  it.each([
    ['ja-JP-u-ca-japanese', 'R8/10/16', '2026-10-16'],
    ['ja-JP-u-ca-japanese', '令和8年10月16日', '2026-10-16'],
    ['ja-JP-u-ca-japanese', '平成31年4月30日', '2019-04-30'],
    ['ja-JP-u-ca-japanese', '令和元年10月16日', '2019-10-16'],
    ['ja-JP-u-ca-japanese', '平成元年1月8日', '1989-01-08'],
    ['zh-TW-u-ca-roc', '民國115/10/16', '2026-10-16'],
    ['en-US-u-ca-buddhist', '10/16/2569 BE', '2026-10-16'],
    ['ar-u-ca-roc', '5/1/115 جمهورية الصي', '2026-01-05'],
    ['haw', '5/i/26', '2026-01-05'],
    ['haw', '16/x/26', '2026-10-16'],
  ])('reads a year in its era or a month in letters: %s %s', (locale, text, date) => {
    expect(parseDate(text, locale, { referenceDate: '2026-06-01' })).toBe(date);
  });

  it.each([
    ['ja-JP-u-ca-japanese', '平成31年5月1日'],
    ['zh-TW-u-ca-roc', '民國前1/10/16'],
  ])('refuses a date outside its era: %s %s', (locale, text) => {
    expect(parseDate(text, locale)).toBeUndefined();
  });
});
