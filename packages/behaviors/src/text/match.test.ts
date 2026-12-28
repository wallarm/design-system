// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { createFolder, matchRanges, matchSegments, setMatchLocale } from './match';

afterEach(() => setMatchLocale());

describe('folding', () => {
  it("keeps the text's length, so a match in it is a range of the text", () => {
    for (const text of [
      'Łódź',
      'Crème brûlée',
      'İstanbul',
      'Smørrebrød',
      'Ångström',
      'naïve 🍐 pear',
    ]) {
      expect(createFolder('en').fold(text)).toHaveLength(text.length);
    }
  });

  it("folds case and accents the way the collator does, letters NFD can't take apart included", () => {
    const { fold } = createFolder('en');
    expect(fold('Łódź')).toBe('lodz');
    expect(fold('Smørrebrød')).toBe('smorrebrod');
    expect(fold('Crème Brûlée')).toBe('creme brulee');
    expect(fold('İstanbul')).toBe('istanbul');
  });

  it('keeps letters apart where the language does: Swedish ä is not a', () => {
    expect(createFolder('sv').fold('Älmhult')).toBe('älmhult');
    expect(createFolder('en').fold('Älmhult')).toBe('almhult');
  });

  it('lowercases the Turkish way in Turkish', () => {
    expect(createFolder('tr').fold('ISPARTA')).toBe('ısparta');
    expect(createFolder('en').fold('ISPARTA')).toBe('isparta');
  });
});

describe('match ranges', () => {
  it('contains marks where the text appears, in the original text', () => {
    const ranges = matchRanges('Crème brûlée', 'brule', 'contains');
    expect(ranges).toEqual([{ start: 6, end: 11 }]);
    expect(matchSegments('Crème brûlée', ranges)).toEqual([
      { text: 'Crème ', match: false },
      { text: 'brûlé', match: true },
      { text: 'e', match: false },
    ]);
  });

  it("startsWith marks the start, past a label's leading space", () => {
    expect(matchRanges('Apple', 'ap', 'startsWith')).toEqual([{ start: 0, end: 2 }]);
    expect(matchRanges('\n  Apple', 'ap', 'startsWith')).toEqual([{ start: 3, end: 5 }]);
    expect(matchRanges('Pineapple', 'ap', 'startsWith')).toEqual([]);
  });

  it('fuzzy prefers a word start, then marks each letter, joining neighbours', () => {
    expect(matchRanges('Git push', 'pu', 'fuzzy')).toEqual([{ start: 4, end: 6 }]);
    expect(matchRanges('Git push', 'gp', 'fuzzy')).toEqual([
      { start: 0, end: 1 },
      { start: 4, end: 5 },
    ]);
    expect(matchRanges('Git push', 'gits', 'fuzzy')).toEqual([
      { start: 0, end: 3 },
      { start: 6, end: 7 },
    ]);
    expect(matchRanges('Calendar', 'xyz', 'fuzzy')).toEqual([]);
  });

  // UI SDK 375732b6.
  it('fuzzy keeps a letter outside the basic plane, like an emoji, whole', () => {
    const ranges = matchRanges('x😀ya', '😀a', 'fuzzy');
    expect(ranges).toEqual([
      { start: 1, end: 3 },
      { start: 4, end: 5 },
    ]);
    expect(matchSegments('x😀ya', ranges)).toEqual([
      { text: 'x', match: false },
      { text: '😀', match: true },
      { text: 'y', match: false },
      { text: 'a', match: true },
    ]);
  });

  it('no query and no match leave the text whole', () => {
    expect(matchRanges('Apple', '  ', 'contains')).toEqual([]);
    expect(matchSegments('Apple', [])).toEqual([{ text: 'Apple', match: false }]);
  });
});

describe('a window without events', () => {
  afterEach(() => {
    rs.unstubAllGlobals();
    rs.resetModules();
  });

  // UI SDK 64223f12 test/text-match-window.test.ts. React Native sets a global `window` with no events.
  it('text matching works with a global window that has no events', async () => {
    rs.stubGlobal('window', {});
    // A fresh copy, as this file's import has already watched the real window.
    rs.resetModules();
    const { matchRanges: ranges } = await import('./match');
    expect(ranges('Settings', 'set', 'startsWith')).toEqual([{ start: 0, end: 3 }]);
  });
});
