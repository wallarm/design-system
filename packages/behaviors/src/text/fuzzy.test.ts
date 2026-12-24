// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { fuzzyFilter, fuzzyScore } from './fuzzy';
import { matchRanges, setMatchLocale } from './match';

afterEach(() => setMatchLocale());

describe('match ranges', () => {
  // UI SDK test/match.test.ts.
  it('the fuzzy scorer and its ranges agree', () => {
    for (const [text, query] of [
      ['Git push', 'gp'],
      ['Settings', 'set'],
      ['Łódź', 'lodz'],
    ] as const) {
      expect(fuzzyScore(text, query) > 0).toBe(matchRanges(text, query, 'fuzzy').length > 0);
    }
  });
});

describe('fuzzy ranking', () => {
  it('ranks whole text, prefix, word start, substring, then letters in order', () => {
    const s = (t: string) => fuzzyScore(t, 'set');
    expect(s('set')).toBe(1);
    expect(s('Settings')).toBeGreaterThan(s('Reset password'));
    expect(s('Reset password')).toBeGreaterThan(s('sxexty'));
    expect(fuzzyScore('Git push', 'gp')).toBeGreaterThan(0);
    expect(fuzzyScore('Git push', 'pg')).toBe(0);
  });

  it('ignores case and accents, and an empty query keeps everything', () => {
    expect(fuzzyScore('Café', 'cafe')).toBe(1);
    expect(fuzzyFilter({ label: 'x' }, '  ')).toBe(1);
  });

  it('a keyword match scores a little below the same label match', () => {
    expect(fuzzyFilter({ label: 'Pro', keywords: ['team'] }, 'team')).toBeCloseTo(0.95);
  });

  it('a locale switch refolds the cached query', () => {
    setMatchLocale('en');
    expect(fuzzyScore('Almhult', 'älm')).toBeGreaterThan(0);
    setMatchLocale('sv');
    expect(fuzzyScore('Almhult', 'älm')).toBe(0);
  });
});

describe('a window without events', () => {
  afterEach(() => {
    rs.unstubAllGlobals();
    rs.resetModules();
  });

  // UI SDK test/text-match-window.test.ts. React Native sets a global `window` with no events.
  it('text matching works with a global window that has no events', async () => {
    rs.stubGlobal('window', {});
    // A fresh copy, as this file's imports have already watched the real window.
    rs.resetModules();
    const { fuzzyScore: score } = await import('./fuzzy');
    const { matchRanges: ranges } = await import('./match');
    expect(score('Settings', 'set')).toBeGreaterThan(0);
    expect(ranges('Settings', 'set', 'startsWith')).toEqual([{ start: 0, end: 3 }]);
  });
});
