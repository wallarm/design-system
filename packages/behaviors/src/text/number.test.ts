// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// UI SDK's format and parse cases (`test/number.test.ts`), plus the texts the DS NumberInput
// stories take (step 6c measurements, N5 and N8), pinned to the values Zag 1.43.3 gives through
// `@internationalized/number` 3.6.7. Where the two disagree, the case names it and follows Zag.
import { describe, expect, it } from '@rstest/core';

import { formatNumber, isPartialNumber, numberFormatter, parseNumber } from './number';

const usd = { style: 'currency', currency: 'USD' } as const;
const percent = { style: 'percent' } as const;

describe('formatting', () => {
  it('formats in the locale', () => {
    expect(formatNumber(1234.5, 'en-US')).toBe('1,234.5');
    expect(formatNumber(1234.5, 'de-DE')).toBe('1.234,5');
    expect(formatNumber(Number.NaN, 'en-US')).toBe('');
    expect(formatNumber(Number.POSITIVE_INFINITY, 'en-US')).toBe('');
  });

  it("shows a currency's own decimals and a percent's whole numbers", () => {
    expect(formatNumber(1.2345, 'en-US', usd)).toBe('$1.23');
    expect(formatNumber(1234.5, 'en-US', { style: 'currency', currency: 'JPY' })).toBe('¥1,235');
    expect(formatNumber(0.1, 'en-US', percent)).toBe('10%');
  });

  it('builds a formatter once per locale and options', () => {
    expect(numberFormatter('en-US', usd)).toBe(numberFormatter('en-US', { ...usd }));
    expect(numberFormatter('en-US', usd)).not.toBe(numberFormatter('de-DE', usd));
  });
});

describe('parsing', () => {
  it('reads plain and grouped numbers', () => {
    expect(parseNumber('1234.5', 'en-US')).toBe(1234.5);
    expect(parseNumber('1,234.5', 'en-US')).toBe(1234.5);
    expect(parseNumber('-.5', 'en-US')).toBe(-0.5);
    expect(parseNumber('', 'en-US')).toBeNaN();
    expect(parseNumber('abc', 'en-US')).toBeNaN();
    expect(parseNumber('1.2.3', 'en-US')).toBeNaN();
  });

  it("reads the locale's separators", () => {
    expect(parseNumber('1.234,5', 'de-DE')).toBe(1234.5);
    expect(parseNumber('1 234,5', 'fr-FR')).toBe(1234.5);
    expect(parseNumber('1 234,5', 'fr-FR')).toBe(1234.5);
    expect(parseNumber('1’234.5', 'de-CH')).toBe(1234.5);
  });

  it("reads the locale's decimal separator in formats that show no decimals", () => {
    expect(parseNumber('1,5', 'de-DE', { maximumFractionDigits: 0 })).toBe(1.5);
    expect(parseNumber('1,5', 'de-DE', { useGrouping: false })).toBe(1.5);
  });

  it('rounds a percent to the decimals its format shows, plus two, as Zag does (UI SDK keeps 0.125)', () => {
    expect(parseNumber('12,5 %', 'de-DE', percent)).toBe(0.13);
    expect(parseNumber('12.5', 'en-US', percent)).toBe(0.13);
    expect(parseNumber('12.5', 'en-US', { ...percent, maximumFractionDigits: 1 })).toBe(0.125);
  });

  it('divides a percent by 100 on the digits, so a trailing 5 rounds up as in Zag', () => {
    const cases: [string, Intl.NumberFormatOptions, number][] = [
      ['2.25', { ...percent, maximumFractionDigits: 1 }, 0.023],
      ['0.35', { ...percent, maximumFractionDigits: 1 }, 0.004],
      ['1.5%', percent, 0.02],
      ['4.5', percent, 0.05],
      ['1.005', { ...percent, minimumFractionDigits: 2, maximumFractionDigits: 2 }, 0.0101],
      ['2.675', { ...percent, minimumFractionDigits: 2, maximumFractionDigits: 2 }, 0.0268],
      ['12.5', percent, 0.13],
      ['-2.25', { ...percent, maximumFractionDigits: 1 }, -0.023],
      // Zag reads a leading decimal point as 0 here (it drops the digits): an oracle bug, not kept.
      ['.5', { ...percent, maximumFractionDigits: 1 }, 0.005],
    ];
    for (const [text, options, value] of cases) {
      expect([text, options, parseNumber(text, 'en-US', options)]).toEqual([text, options, value]);
    }
  });

  it('reads accounting negatives in parentheses', () => {
    const accounting = { ...usd, currencySign: 'accounting' } as const;
    expect(parseNumber('($1,234.56)', 'en-US', accounting)).toBe(-1234.56);
    expect(isPartialNumber('($1', 'en-US', accounting)).toBe(true);
  });

  it("reads a point as the decimal where it doesn't group, but refuses typing it (Zag)", () => {
    expect(parseNumber('12.5', 'fr-FR')).toBe(12.5);
    expect(isPartialNumber('1.5', 'fr-FR')).toBe(false);
    expect(isPartialNumber('1.', 'ru-RU', { style: 'currency', currency: 'RUB' })).toBe(false);
    expect(isPartialNumber('1,5', 'ru-RU')).toBe(true);
  });

  it('reads parentheses as a minus only where the format writes them (Zag)', () => {
    expect(parseNumber('(5)', 'en-US')).toBeNaN();
    expect(parseNumber('($5.00)', 'en-US', usd)).toBeNaN();
    expect(isPartialNumber('(5)', 'en-US')).toBe(false);
    const accounting = { ...usd, currencySign: 'accounting' } as const;
    // de-DE accounting writes "-5,00 $", so its parentheses are no number either.
    expect(parseNumber('(5)', 'de-DE', accounting)).toBeNaN();
  });

  it('reads the digits and separators of another numbering system, as Zag does', () => {
    expect(isPartialNumber('٣٤', 'en-US')).toBe(true);
    expect(parseNumber('٣٤٥', 'en-US')).toBe(345);
    // ar-EG writes Arabic digits; Latin ones take Latin separators, Arabic ones take "," too.
    expect(parseNumber('1,5', 'ar-EG')).toBe(15);
    expect(parseNumber('1,000', 'ar-EG')).toBe(1000);
    expect(parseNumber('1.5', 'ar-EG')).toBe(1.5);
    expect(parseNumber('١,٥', 'ar-EG')).toBe(1.5);
    expect(isPartialNumber('1,', 'ar-EG')).toBe(true);
  });

  it("reads the locale's digits and minus signs (Zag reads U+2212 as NaN)", () => {
    expect(parseNumber('١٢٣', 'ar-EG')).toBe(123);
    expect(parseNumber('۱۲', 'fa-IR')).toBe(12);
    expect(parseNumber('−12', 'en-US')).toBe(-12);
  });

  // UI SDK e844918d. Zag reads the full-width digits but not the full-width period, comma or
  // minus ("１２．５", "１，２３４" and "－１２" are NaN in Zag), so those stay out (R288).
  it('reads the full-width digits East Asian input methods commit', () => {
    expect(parseNumber('１２', 'ja-JP')).toBe(12);
    expect(parseNumber('１２', 'en-US')).toBe(12);
    expect(parseNumber('１２３', 'ru')).toBe(123);
    expect(parseNumber('￥１２', 'ja-JP', { style: 'currency', currency: 'JPY' })).toBe(12);
  });

  // UI SDK e844918d's other cases: Zag 1.43.3 parses each as NaN, so the lab NumberInput would
  // take text the DS one refuses (R288, swap backlog).
  it.skip('reads the full-width period, comma and minus East Asian input methods commit', () => {
    expect(parseNumber('１２．５', 'ja-JP')).toBe(12.5);
    expect(parseNumber('１，２３４', 'zh-CN')).toBe(1234);
    expect(parseNumber('－１２', 'ja-JP')).toBe(-12);
  });

  // UI SDK e7f240f2. Zag 1.43.3 drops every group separator, reading "1.5,3" as 1.53 and
  // taking "1.5," while typing, so the lab NumberInput keeps that (R288, swap backlog).
  it.skip('rejects a group separator after the decimal one', () => {
    expect(parseNumber('1,234.98,7654', 'en-US')).toBeNaN();
    expect(parseNumber('1,5.3', 'de-DE')).toBeNaN();
    expect(isPartialNumber('1.5,', 'en-US')).toBe(false);
    expect(isPartialNumber('1,234.5', 'en-US')).toBe(true);
    expect(parseNumber('1 234,5', 'fr-FR')).toBe(1234.5);
  });

  // UI SDK b67d81d2 (the Arabic and Hebrew word forms skipped, D10). Zag reads them all.
  it('a long unit or currency name reads back in every plural form', () => {
    const km = { style: 'unit', unit: 'kilometer', unitDisplay: 'long' } as const;
    for (const [locale, values] of [
      ['ru', [1, 2, 5, 21, 50, 1.5]],
      ['pl', [1, 2, 5, 22, 1.5]],
    ] as const) {
      for (const value of values) {
        expect(parseNumber(formatNumber(value, locale, km), locale, km)).toBe(value);
      }
    }
    const euro = { style: 'currency', currency: 'EUR', currencyDisplay: 'name' } as const;
    expect(parseNumber(formatNumber(2, 'lt', euro), 'lt', euro)).toBe(2);
    const days = { style: 'unit', unit: 'day', unitDisplay: 'long' } as const;
    expect(parseNumber('2 дня', 'ru', days)).toBe(2);
    expect(parseNumber('5 дней', 'ru', days)).toBe(5);
    expect(isPartialNumber('5 дней', 'ru', days)).toBe(true);
  });

  it('reads currency, percent and unit text', () => {
    expect(parseNumber('$1,234.50', 'en-US', usd)).toBe(1234.5);
    expect(parseNumber('-$5', 'en-US', usd)).toBe(-5);
    expect(parseNumber('1.234,50 €', 'de-DE', { style: 'currency', currency: 'EUR' })).toBe(1234.5);
    expect(parseNumber('50%', 'en-US', percent)).toBe(0.5);
    expect(parseNumber('5 km', 'en-US', { style: 'unit', unit: 'kilometer' })).toBe(5);
  });

  it('reads a leading plus, and no trailing minus (UI SDK reads 5- as -5, Zag as NaN)', () => {
    expect(parseNumber('+5', 'en-US')).toBe(5);
    expect(parseNumber('5-', 'en-US')).toBeNaN();
  });

  it('reads no exponent: Zag refuses typing one, so its 1e3 = 1000 is not a story text', () => {
    expect(parseNumber('1e3', 'en-US', usd)).toBeNaN();
    expect(isPartialNumber('1e', 'en-US', usd)).toBe(false);
  });

  it('parses the DS story texts as Zag does', () => {
    // N8 currency (`NumberInputs` price). `1e3` types as `13`, `e` being refused.
    const currency: [string, number][] = [
      ['12', 12],
      ['$12', 12],
      ['1234.5', 1234.5],
      ['12.345', 12.345],
      ['-5', -5],
      ['1,2', 12],
      ['1000', 1000],
      ['$1,000.50', 1000.5],
      ['13', 13],
      ['12.5', 12.5],
      ['-$3.00', -3],
      ['$99.99', 99.99],
      // N7 caret rows: the raw text while typing.
      ['$1,5000.00', 15000],
      ['$1,000.001', 1000.001],
    ];
    for (const [text, value] of currency) {
      expect([text, parseNumber(text, 'en-US', usd)]).toEqual([text, value]);
    }
    // N8 percent (discount). `.` is refused, so `0.5` types `05` and `12.5%` types `125%`.
    const percents: [string, number][] = [
      ['10%', 0.1],
      ['50', 0.5],
      ['50%', 0.5],
      ['05', 0.05],
      ['150', 1.5],
      ['33333', 333.33],
      ['33,333%', 333.33],
      ['125%', 1.25],
      ['-3', -0.03],
      ['-3%', -0.03],
      ['13%', 0.13],
    ];
    for (const [text, value] of percents) {
      expect([text, parseNumber(text, 'en-US', percent)]).toEqual([text, value]);
    }
    // N8 plain (quantity).
    for (const [text, value] of [
      ['13', 13],
      ['-3', -3],
      ['12.5', 12.5],
      ['500', 500],
    ] as const) {
      expect([text, parseNumber(text, 'en-US')]).toEqual([text, value]);
    }
  });
});

describe('partial numbers', () => {
  it('accepts what could still become a number', () => {
    expect(isPartialNumber('-', 'en-US')).toBe(true);
    expect(isPartialNumber('1.', 'en-US')).toBe(true);
    expect(isPartialNumber('$1,2', 'en-US', usd)).toBe(true);
    expect(isPartialNumber('1a', 'en-US')).toBe(false);
  });

  it('isPartialNumber accepts a lone minus only when negatives are allowed', () => {
    expect(isPartialNumber('-', 'en-US', undefined, true)).toBe(true);
    expect(isPartialNumber('-', 'en-US', undefined, false)).toBe(false);
    expect(isPartialNumber('-1', 'en-US', undefined, false)).toBe(false);
    expect(isPartialNumber('1', 'en-US', undefined, false)).toBe(true);
  });

  it('refuses and accepts what Zag does while typing (N5)', () => {
    const plain: [string, boolean][] = [
      ['', true],
      ['-', true],
      ['.', true],
      ['-.', true],
      ['1,', true],
      ['1 ', true],
      ['a', false],
      ['e', false],
      ['1.5.', false],
      // UI SDK accepts these three; Zag refuses them.
      ['+', false],
      ['5-', false],
      ['1-2', false],
      ['1e3', false],
      ['12abc', false],
      ['$', false],
    ];
    for (const [text, partial] of plain) {
      expect([text, isPartialNumber(text, 'en-US')]).toEqual([text, partial]);
    }
    for (const text of ['$', '$1,0', '-$', '$-1']) {
      expect([text, isPartialNumber(text, 'en-US', usd)]).toEqual([text, true]);
    }
    expect(isPartialNumber('+5', 'en-US', { signDisplay: 'always' })).toBe(true);
  });

  it('refuses a decimal separator in a format that shows no decimals, as Zag does (N8 percent)', () => {
    expect(isPartialNumber('10%', 'en-US', percent)).toBe(true);
    expect(isPartialNumber('%', 'en-US', percent)).toBe(true);
    expect(isPartialNumber('1.', 'en-US', percent)).toBe(false);
    expect(isPartialNumber('12.5%', 'en-US', percent)).toBe(false);
    expect(isPartialNumber('1,', 'de-DE', percent)).toBe(false);
    expect(isPartialNumber('1,5', 'de-DE', { maximumFractionDigits: 0 })).toBe(false);
    expect(isPartialNumber('¥1.5', 'en-US', { style: 'currency', currency: 'JPY' })).toBe(false);
    expect(isPartialNumber('12.5', 'en-US', usd)).toBe(true);
  });
});
