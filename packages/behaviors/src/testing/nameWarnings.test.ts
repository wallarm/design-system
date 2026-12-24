import { expect, it, rs } from '@rstest/core';

import { collectNameWarnings } from './nameWarnings';

const NAME =
  '[behaviors] tabs.trigger has no accessible name. Add text, aria-label or aria-labelledby. (WDS-B010)';
const LABEL = '[behaviors] field.label labels nothing: no element has id "x". (WDS-B011)';
const REASON =
  "[behaviors] r1 reported `escape-key` with a MouseEvent (`click`), which the reason map doesn't list. (WDS-B004)";
const PREVENTED =
  "[behaviors] popover: `details.event.preventDefault()` in `onOpenChange` stopped the browser's default, not the change. Call `details.cancel()` to stop the change. (WDS-B008)";
const FOCUS =
  '[behaviors] tabs: the "trigger" part\'s focus is "roving", but its <div> has no tabindex, so it can\'t take focus. (WDS-B029)';

// R241: this file lets warnings reach the drain on purpose, and empties it before each test ends.
it('drains the name, label and reason-map warnings only, from one shared buffer', () => {
  const drain = collectNameWarnings();
  expect(collectNameWarnings()).toBe(drain);
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn(NAME);
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn('[behaviors] something else');
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn(LABEL);
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn(REASON);
  expect(drain()).toEqual([NAME, LABEL, REASON]);
  expect(drain()).toEqual([]);
});

it('collects both new warnings', () => {
  const drain = collectNameWarnings();
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn(PREVENTED);
  // biome-ignore lint/suspicious/noConsole: the drain reads console.warn
  console.warn(FOCUS);
  expect(drain()).toEqual([PREVENTED, FOCUS]);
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
