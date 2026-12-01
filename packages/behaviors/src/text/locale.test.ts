// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { bindPageLocale, localeOf, pageLocale, toLocale } from './locale';

describe('toLocale', () => {
  it('reads POSIX tags and drops encoding and modifier', () => {
    expect(toLocale('en_US')).toBe('en-US');
    expect(toLocale('de_DE.UTF-8@euro')).toBe('de-DE');
    expect(toLocale('en-US@posix')).toBe('en-US');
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
    const target = document.getElementById('target') as Element;
    // The nearest [lang] wins even when Intl rejects it, then the user's language.
    stubLanguages(['fr-FR']);
    expect(pageLocale(target)).toBe('fr-FR');
    document.body.innerHTML = '<div lang="de_DE"><b id="target"></b></div>';
    expect(pageLocale(document.getElementById('target') as Element)).toBe('de-DE');
    document.documentElement.setAttribute('lang', 'ru');
    expect(pageLocale()).toBe('ru');
  });

  it("falls back to the user's language", () => {
    stubLanguages(['pt-BR', 'en']);
    document.body.innerHTML = '<b id="target"></b>';
    expect(pageLocale(document.getElementById('target') as Element)).toBe('pt-BR');
    expect(pageLocale()).toBe('pt-BR');
  });

  it('bindPageLocale reads a connected element at once and a detached one a microtask later', async () => {
    document.body.innerHTML = '<div lang="de"><b id="target"></b></div>';
    const set = rs.fn();
    bindPageLocale(document.getElementById('target') as Element, set);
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
