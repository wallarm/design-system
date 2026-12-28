// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, it } from '@rstest/core';

import { trustedEvent } from '../testing/input';
import { isFocusFromKeyboard, moveFocus, restoreFocus, sourceOf, trackInput } from './modality';

// Trusted events with the fields each source case reads, set on a plain `Event`.
const event = (type: string, { isTrusted, ...init }: Record<string, unknown> = {}) => {
  const made = Object.assign(new Event(type), init);
  return isTrusted === false ? made : trustedEvent(made);
};

// Runs `run` on a screen with this many touch points (jsdom has none).
function withTouchPoints<T>(count: number, run: () => T): T {
  Object.defineProperty(navigator, 'maxTouchPoints', { value: count, configurable: true });
  try {
    return run();
  } finally {
    Reflect.deleteProperty(navigator, 'maxTouchPoints');
  }
}

describe('source', () => {
  it('keys are the keyboard, and pointers say which kind they are', () => {
    expect(sourceOf(event('keydown'))).toBe('keyboard');
    expect(sourceOf(event('pointerdown', { pointerType: 'mouse', width: 1, height: 1 }))).toBe(
      'mouse',
    );
    expect(sourceOf(event('pointerup', { pointerType: 'touch', width: 20, height: 20 }))).toBe(
      'touch',
    );
    expect(sourceOf(event('pointerdown', { pointerType: 'pen', width: 1, height: 1 }))).toBe('pen');
  });

  it('a click with no pointer or key behind it is virtual', () => {
    expect(sourceOf(event('click', { detail: 0 }))).toBe('virtual');
  });

  it('a pointer with no size and no pressure is made up, so virtual', () => {
    expect(
      sourceOf(event('pointerdown', { pointerType: 'touch', width: 0, height: 0, pressure: 0 })),
    ).toBe('virtual');
  });

  it('a mouse letting go, which has no pressure, is the mouse that pressed', async () => {
    trackInput();
    await Promise.resolve();
    const init = { pointerType: 'mouse', width: 1, height: 1, bubbles: true };
    const press = new PointerEvent('pointerdown', { ...init, pressure: 0.5 });
    document.dispatchEvent(trustedEvent(press));
    expect(sourceOf(trustedEvent(new PointerEvent('pointerup', init)))).toBe('mouse');
    // TalkBack's double tap: a one-pixel mouse with no pressure, on a touch screen.
    withTouchPoints(5, () =>
      document.dispatchEvent(trustedEvent(new PointerEvent('pointerdown', init))),
    );
    expect(sourceOf(trustedEvent(new PointerEvent('pointerup', init)))).toBe('virtual');
  });

  // UI SDK 3a39f923 (details.test.ts).
  it('a one-pixel mouse press with no pressure is virtual only on a touch screen', () => {
    const press = event('pointerdown', {
      pointerType: 'mouse',
      width: 1,
      height: 1,
      pressure: 0,
      detail: 0,
    });
    expect(withTouchPoints(5, () => sourceOf(press))).toBe('virtual');
    expect(withTouchPoints(0, () => sourceOf(press))).toBe('mouse');
  });

  it('an event a script dispatched is programmatic', () => {
    expect(sourceOf(event('click', { isTrusted: false, detail: 1 }))).toBe('programmatic');
  });
});

describe('modality', () => {
  const pressKey = () =>
    document.dispatchEvent(
      trustedEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })),
    );

  it('isFocusFromKeyboard is true after a key and false after a pointer press', async () => {
    trackInput();
    // The listeners install in a microtask; a key sent before it would be missed.
    await Promise.resolve();
    pressKey();
    expect(isFocusFromKeyboard()).toBe(true);
    document.dispatchEvent(
      trustedEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true })),
    );
    expect(isFocusFromKeyboard()).toBe(false);
  });

  it('restoreFocus and moveFocus never count as keyboard focus', async () => {
    trackInput();
    await Promise.resolve();
    const button = document.createElement('button');
    document.body.append(button);
    let fromKeyboard: boolean | undefined;
    button.addEventListener('focus', () => {
      fromKeyboard = isFocusFromKeyboard();
    });
    pressKey();
    expect(isFocusFromKeyboard()).toBe(true);
    restoreFocus(button);
    expect(fromKeyboard).toBe(false);
    button.blur();
    fromKeyboard = undefined;
    moveFocus(button);
    expect(fromKeyboard).toBe(false);
    button.remove();
  });

  it('trustedEvent marks only the events it is given', () => {
    expect(sourceOf(trustedEvent(new MouseEvent('click', { detail: 1 })))).not.toBe('programmatic');
    expect(sourceOf(new MouseEvent('click', { detail: 1 }))).toBe('programmatic');
  });
});
