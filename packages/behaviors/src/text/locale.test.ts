// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { defined } from '../tests/dom';
import { bindPageLocale, localeOf, pageLocale, toLocale } from './locale';

describe('toLocale', () => {
  it('reads POSIX tags and drops encoding and modifier', () => {
    expect(toLocale('en_US')).toBe('en-US');
    expect(toLocale('de_DE.UTF-8@euro')).toBe('de-DE');
    expect(toLocale('en-US@posix')).toBe('en-US');
  });

  // After UI SDK c0373e43: a tag of dots before a line break made `/[.@].*$/` retry from every dot.
  it('a long locale tag parses in linear time', () => {
    const tag = (length: number) => `en${'.'.repeat(length)}\n`;
    // The fastest of a few runs, so a loaded CI shard's pause doesn't count.
    const time = (text: string) => {
      let best = Number.POSITIVE_INFINITY;
      for (let run = 0; run < 5; run++) {
        const start = performance.now();
        toLocale(text);
        best = Math.min(best, performance.now() - start);
      }
      return Math.max(best, 0.01);
    };
    time(tag(1000));
    // Long enough that the short run takes about a millisecond: a 0.1 ms one is mostly timer
    // noise on CI. Linear stays near 8 for an 8 times longer tag, quadratic near 64.
    const short = time(tag(50_000));
    const long = time(tag(400_000));
    expect(long / short).toBeLessThan(20);
  });

  it('returns undefined for nothing or garbage', () => {
    expect(toLocale(undefined)).toBeUndefined();
    expect(toLocale('not a tag!!')).toBeUndefined();
  });
});

describe('pageLocale', () => {
  const languages = Object.getOwnPropertyDescriptor(Navigator.prototype, 'languages');
  afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('lang');
    if (languages) Object.defineProperty(Navigator.prototype, 'languages', languages);
  });

  it('reads the nearest lang, through toLocale', () => {
    document.body.innerHTML =
      '<div lang="de_DE"><span lang="nope!!"><b id="target"></b></span></div>';
    const target = defined(document.getElementById('target'), 'target');
    // The nearest [lang] wins even when Intl rejects it, then the user's language.
    stubLanguages(['fr-FR']);
    expect(pageLocale(target)).toBe('fr-FR');
    document.body.innerHTML = '<div lang="de_DE"><b id="target"></b></div>';
    expect(pageLocale(defined(document.getElementById('target'), 'target'))).toBe('de-DE');
    document.documentElement.setAttribute('lang', 'ru');
    expect(pageLocale()).toBe('ru');
  });

  it("falls back to the user's language", () => {
    stubLanguages(['pt-BR', 'en']);
    document.body.innerHTML = '<b id="target"></b>';
    expect(pageLocale(defined(document.getElementById('target'), 'target'))).toBe('pt-BR');
    expect(pageLocale()).toBe('pt-BR');
  });

  it('bindPageLocale reads a connected element at once and a detached one a microtask later', async () => {
    document.body.innerHTML = '<div lang="de"><b id="target"></b></div>';
    const set = rs.fn();
    bindPageLocale(defined(document.getElementById('target'), 'target'), set);
    expect(set).toHaveBeenCalledWith('de');

    const detached = document.createElement('div');
    const later = rs.fn();
    bindPageLocale(detached, later);
    expect(later).not.toHaveBeenCalled();
    const host = document.createElement('section');
    host.setAttribute('lang', 'ja');
    host.append(detached);
    document.body.append(host);
    await Promise.resolve();
    expect(later).toHaveBeenCalledWith('ja');
  });

  it('localeOf prefers the explicit locale, then the page locale, then en-US', () => {
    expect(localeOf({ locale: 'de', pageLocale: 'ru' })).toBe('de');
    expect(localeOf({ locale: null, pageLocale: 'ru' })).toBe('ru');
    expect(localeOf({ pageLocale: null })).toBe('en-US');
    expect(localeOf({})).toBe('en-US');
  });
});

function stubLanguages(value: string[]) {
  Object.defineProperty(Navigator.prototype, 'languages', { configurable: true, get: () => value });
}
