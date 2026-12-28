import { describe, expect, it } from '@rstest/core';

import type { Equals } from '../testing/typeEquals';
import { changeDetails } from './changeDetails';
import type { ChangeDetails } from './types';

describe('changeDetails', () => {
  it('carries the reason and the event, not canceled yet', () => {
    const event = new MouseEvent('click');
    const details = changeDetails('item-press', event);
    expect(details.reason).toBe('item-press');
    expect(details.event).toBe(event);
    expect(details.canceled).toBe(false);
  });

  it('leaves the event undefined when none is given', () => {
    expect(changeDetails('escape-key').event).toBeUndefined();
  });

  it('cancel() sets canceled', () => {
    const details = changeDetails('escape-key');
    details.cancel();
    expect(details.canceled).toBe(true);
  });

  it('keeps the reason literal and canceled readonly in its type', () => {
    const details = changeDetails('item-press');
    const typed: Equals<typeof details, ChangeDetails<'item-press'>> = true;
    const readonly: Equals<Pick<typeof details, 'canceled'>, { readonly canceled: boolean }> = true;
    expect([typed, readonly]).toEqual([true, true]);
    // A getter-only property: an assignment does nothing.
    expect(Reflect.set(details, 'canceled', true)).toBe(false);
    expect(details.canceled).toBe(false);
  });
});
