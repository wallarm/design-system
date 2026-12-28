// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, it } from '@rstest/core';

import { firstDayOfWeek } from './week';

describe('first day of the week', () => {
  it("follows the locale's region", () => {
    expect(firstDayOfWeek('en-US')).toBe(0);
    expect(firstDayOfWeek('ru-RU')).toBe(1);
    expect(firstDayOfWeek('en-GB')).toBe(1);
    expect(firstDayOfWeek('de')).toBe(1);
    expect(firstDayOfWeek('pt-BR')).toBe(0);
    expect(firstDayOfWeek('ar-EG')).toBe(6);
  });

  it("a tag's -u-fw- extension wins", () => {
    expect(firstDayOfWeek('en-US-u-fw-mon')).toBe(1);
    expect(firstDayOfWeek('de-u-fw-sun')).toBe(0);
    expect(firstDayOfWeek('en-GB-u-fw-sun')).toBe(0);
  });

  it("engines without week info fall back to CLDR's regions", () => {
    const original = Object.getOwnPropertyDescriptors(Intl.Locale.prototype);
    // Firefox before 153 has neither getWeekInfo nor weekInfo.
    for (const key of ['getWeekInfo', 'weekInfo']) {
      if (key in Intl.Locale.prototype) {
        Reflect.deleteProperty(Intl.Locale.prototype, key);
      }
    }
    try {
      // Locales not read above, so the cache holds no engine answer for them.
      expect(firstDayOfWeek('en-CA')).toBe(0);
      expect(firstDayOfWeek('fr-FR')).toBe(1);
      expect(firstDayOfWeek('fa-IR')).toBe(6);
      expect(firstDayOfWeek('dv-MV')).toBe(5);
      expect(firstDayOfWeek('ja')).toBe(0);
    } finally {
      Object.defineProperties(Intl.Locale.prototype, original);
    }
  });

  it('a tag Intl rejects starts weeks on Monday', () => {
    expect(firstDayOfWeek('not a locale!')).toBe(1);
  });
});
