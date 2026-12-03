import { expect, it, rs } from '@rstest/core';
import { collectNameWarnings } from './nameWarnings';

const NAME =
  '[behaviors] tabs.trigger has no accessible name. Add text, aria-label or aria-labelledby.';
const LABEL = '[behaviors] field.label labels nothing: no element has id "x".';

// R241: this file lets warnings reach the drain on purpose, and empties it before each test ends.
it('drains the name and label warnings only, from one shared buffer', () => {
  const drain = collectNameWarnings();
  expect(collectNameWarnings()).toBe(drain);
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn(NAME);
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn('[behaviors] something else');
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn(LABEL);
  expect(drain()).toEqual([NAME, LABEL]);
  expect(drain()).toEqual([]);
});

it('passes every message on to the console.warn it wrapped', async () => {
  const original = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    // A fresh module wraps the spy, so the spy stands in for the original console.warn.
    rs.resetModules();
    const fresh: typeof import('./nameWarnings') = await import('./nameWarnings');
    const drain = fresh.collectNameWarnings();
    // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
    console.warn(NAME, 1);
    // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
    console.warn('other');
    expect(original.mock.calls).toEqual([[NAME, 1], ['other']]);
    expect(drain()).toEqual([NAME]);
  } finally {
    original.mockRestore();
  }
});
