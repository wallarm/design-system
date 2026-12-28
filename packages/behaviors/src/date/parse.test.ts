// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { describe, expect, it } from '@rstest/core';

import { formatDate } from './format';
import { datePattern, fieldPlaceholder, parseDate } from './parse';

describe('typing a date', () => {
  it("each locale's numeric order and separator", () => {
    expect(datePattern('en-US')).toMatchObject({
      fields: ['month', 'day', 'year'],
      separator: '/',
    });
    expect(datePattern('de')).toMatchObject({ fields: ['day', 'month', 'year'], separator: '.' });
    expect(datePattern('ja')).toMatchObject({ fields: ['year', 'month', 'day'], separator: '/' });
  });

  it("placeholders use the locale's own letters where its script has capitals", () => {
    expect(datePattern('en-US').placeholder).toBe('MM/DD/YYYY');
    expect(datePattern('de').placeholder).toBe('TT.MM.JJJJ');
    expect(datePattern('ru').placeholder).toBe('ДД.ММ.ГГГГ');
    expect(datePattern('ja').placeholder).toBe('YYYY/MM/DD');
  });

  // Added: one field's placeholder, react-stately's table lower-cased (recon date-core.md §3.2).
  it('a field placeholder is the letter repeated, as datePattern writes it', () => {
    const read = (locale: string) =>
      (['day', 'month', 'year'] as const).map(field =>
        fieldPlaceholder(field, locale).toLowerCase(),
      );
    expect(read('en-US')).toEqual(['dd', 'mm', 'yyyy']);
    expect(read('ru-RU')).toEqual(['дд', 'мм', 'гггг']);
    expect(read('de-DE')).toEqual(['tt', 'mm', 'jjjj']);
    // A caseless script takes English letters (UI SDK); react-stately writes 年/月/日 (named in Task 6).
    expect(
      (['day', 'month', 'year'] as const).map(field => fieldPlaceholder(field, 'ja-JP')),
    ).toEqual(['DD', 'MM', 'YYYY']);
  });

  it('right-to-left locales have no invisible marks in their hint', () => {
    expect(datePattern('ar-EG').example).not.toMatch(/[‎‏؜]/);
  });

  it("reads the locale's order with any separator", () => {
    expect(parseDate('10/16/2026', 'en-US')).toBe('2026-10-16');
    expect(parseDate('16.10.2026', 'de')).toBe('2026-10-16');
    expect(parseDate('16/10/2026', 'en-GB')).toBe('2026-10-16');
    expect(parseDate('16 10 2026', 'fr')).toBe('2026-10-16');
    expect(parseDate('16-10-2026', 'fr')).toBe('2026-10-16');
    expect(parseDate('2026/10/16', 'ja')).toBe('2026-10-16');
  });

  // UI SDK e844918d.
  it('reads the full-width digits East Asian input methods commit', () => {
    expect(parseDate('２０２６/１０/１６', 'ja')).toBe('2026-10-16');
    expect(parseDate('１０/１６/２０２６', 'en-US')).toBe('2026-10-16');
  });

  it('reads ISO dates in any locale', () => {
    expect(parseDate('2026-10-16', 'en-US')).toBe('2026-10-16');
    expect(parseDate(' 2026-10-16 ', 'de')).toBe('2026-10-16');
  });

  it("reads digits alone, as a phone's number pad types them", () => {
    expect(parseDate('10162026', 'en-US')).toBe('2026-10-16');
    expect(parseDate('16102026', 'de')).toBe('2026-10-16');
    expect(parseDate('161026', 'de', { referenceDate: '2026-01-01' })).toBe('2026-10-16');
  });

  it('two-digit years land near the reference year', () => {
    expect(parseDate('10/16/26', 'en-US', { referenceDate: '2026-01-01' })).toBe('2026-10-16');
    expect(parseDate('3/4/70', 'en-US', { referenceDate: '2026-01-01' })).toBe('1970-03-04');
    expect(parseDate('3/4/46', 'en-US', { referenceDate: '2026-01-01' })).toBe('2046-03-04');
  });

  it('a missing year is the reference year', () => {
    expect(parseDate('10/16', 'en-US', { referenceDate: '2026-01-01' })).toBe('2026-10-16');
    expect(parseDate('16.10.', 'de', { referenceDate: '2027-05-01' })).toBe('2027-10-16');
  });

  it('reads month names, short or long, in the locale', () => {
    expect(parseDate('October 16, 2026', 'en-US')).toBe('2026-10-16');
    expect(parseDate('Oct 16 2026', 'en-US')).toBe('2026-10-16');
    expect(parseDate('16 oct. 2026', 'fr')).toBe('2026-10-16');
    expect(parseDate('16 января 2026', 'ru')).toBe('2026-01-16');
    expect(parseDate('16 de octubre de 2026', 'es')).toBe('2026-10-16');
    expect(parseDate('octo 16', 'en-US', { referenceDate: '2026-01-01' })).toBe('2026-10-16');
  });

  it('reads a pasted label with its weekday', () => {
    expect(parseDate('Friday, October 16, 2026', 'en-US')).toBe('2026-10-16');
  });

  it('reads the words some locales write between numbers', () => {
    expect(parseDate('2026年10月16日', 'ja')).toBe('2026-10-16');
    expect(parseDate('2026년 10월 16일', 'ko')).toBe('2026-10-16');
  });

  // UI SDK a434feb5.
  it('reads the long date each locale shows, with its month name as written there', () => {
    for (const locale of ['sv', 'th', 'hi', 'ga', 'he', 'ca', 'vi', 'da']) {
      const shown = formatDate('2026-10-16', locale, { dateStyle: 'long' });
      expect(parseDate(shown, locale), `${locale} ${shown}`).toBe('2026-10-16');
    }
    expect(parseDate('fredag den 16. oktober 2026', 'da')).toBe('2026-10-16');
    expect(parseDate('16 tháng 1, 2026', 'vi')).toBe('2026-01-16');
  });

  it("reads a month name date in the numeric order when the long one doesn't fit, and numbers as numbers", () => {
    const date = (locale: string, options: Intl.DateTimeFormatOptions) =>
      formatDate('2026-12-10', locale, options);
    expect(parseDate(date('mg', { dateStyle: 'medium' }), 'mg')).toBe('2026-12-10');
    expect(parseDate(date('ug', { dateStyle: 'full' }), 'ug')).toBe('2026-12-10');
    for (const locale of ['cs', 'fi', 'bg', 'ja']) {
      expect(parseDate(date(locale, { dateStyle: 'medium' }), locale)).toBe('2026-12-10');
    }
  });

  it("reads a locale's own order before the ISO shape, and the short date's order when typed with its separator", () => {
    expect(parseDate('2026-05-01', 'ky-KG')).toBe('2026-01-05');
    expect(parseDate('2026-05-01', 'en-US')).toBe('2026-05-01');
    expect(parseDate('1/5/26', 'zu-ZA', { referenceDate: '2026-01-01' })).toBe('2026-01-05');
    expect(parseDate('2026-01-05', 'zu-ZA')).toBe('2026-01-05');
  });

  it('reads years in the calendar the locale writes them in', () => {
    const shown = formatDate('2026-10-16', 'th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    expect(parseDate(shown, 'th-TH')).toBe('2026-10-16');
    expect(parseDate('16/10/2569', 'th-TH')).toBe('2026-10-16');
    expect(parseDate('16/10/69', 'th-TH', { referenceDate: '2026-01-01' })).toBe('2026-10-16');
    expect(parseDate('16/10', 'th-TH', { referenceDate: '2026-01-01' })).toBe('2026-10-16');
    expect(parseDate('10/16/2569', 'en-US-u-ca-buddhist')).toBe('2026-10-16');
    expect(parseDate('115/10/16', 'zh-TW-u-ca-roc')).toBe('2026-10-16');
    expect(parseDate('2026/10/16', 'ja-JP-u-ca-japanese')).toBe('2026-10-16');
  });

  it("reads the locale's own digits", () => {
    expect(parseDate('١٦/١٠/٢٠٢٦', 'ar-EG')).toBe('2026-10-16');
  });

  it("text that isn't a real date gives undefined", () => {
    expect(parseDate('', 'en-US')).toBeUndefined();
    expect(parseDate('02/30/2026', 'en-US')).toBeUndefined();
    expect(parseDate('13/13/2026', 'en-US')).toBeUndefined();
    expect(parseDate('Octber 16', 'en-US')).toBeUndefined();
    expect(parseDate('tomorrow', 'en-US')).toBeUndefined();
    expect(parseDate('1/2/3/4', 'en-US')).toBeUndefined();
    expect(parseDate('2026', 'en-US')).toBeUndefined();
  });
});
