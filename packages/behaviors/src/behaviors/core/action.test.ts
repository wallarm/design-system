// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The `actions` block of `toggle.test.ts`. Ours: its button cases and `action-source.test.ts`'s run
// on `useAction` (`react/useAction.test.tsx`) and our Dialog parts (`parts/dialog/Dialog.test.tsx`).
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { ofType } from '../../tests/dom';
import { isPromise, popupResult, runAction } from './action';

const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
afterEach(() => {
  warn.mockClear();
});

describe('actions', () => {
  it('a Promise is pending until it settles, then done', async () => {
    const events: string[] = [];
    runAction(() => Promise.resolve(), 'mouse', {
      pending: pending => events.push(`pending ${pending}`),
      done: () => events.push('done'),
      failed: () => events.push('failed'),
    });
    expect(events).toEqual(['pending true']);
    await Promise.resolve();
    expect(events).toEqual(['pending true', 'pending false', 'done']);
  });

  it('a throw or a rejection fails with the reason', async () => {
    const failed = rs.fn();
    runAction(
      () => {
        throw new Error('sync');
      },
      'mouse',
      { pending: () => undefined, done: () => undefined, failed },
    );
    runAction(() => Promise.reject(new Error('async')), 'mouse', {
      pending: () => undefined,
      done: () => undefined,
      failed,
    });
    await new Promise(resolve => setTimeout(resolve));
    expect(failed.mock.calls.map(([error]) => ofType(error, Error).message)).toEqual([
      'sync',
      'async',
    ]);
    expect(warn.mock.calls.map(([text]) => String(text))).toEqual([
      expect.stringMatching(/sync.*\(WDS-B031\)/),
      expect.stringMatching(/async.*\(WDS-B031\)/),
    ]);
  });

  it("a popup's open() is no wait", () => {
    expect(isPromise(Promise.resolve())).toBe(true);
    expect(isPromise(popupResult(Promise.resolve()))).toBe(false);
  });
});
