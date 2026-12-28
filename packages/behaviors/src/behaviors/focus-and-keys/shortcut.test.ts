// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The match cases of `packages/core/test/shortcuts.test.ts`, plus the layout cases of SM-B5.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { bindShortcut, isApple, matchesKey, matchesShortcut } from './shortcut';

// The shape of a keydown event that matching reads.
function key(init: {
  key: string;
  code?: string;
  meta?: boolean;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
}) {
  return new KeyboardEvent('keydown', {
    key: init.key,
    code: init.code ?? '',
    metaKey: !!init.meta,
    ctrlKey: !!init.ctrl,
    altKey: !!init.alt,
    shiftKey: !!init.shift,
  });
}

// A keydown without a key, like Chrome's autofill sends: a plain `Event` has no `key` at all.
function noKey() {
  const event = new KeyboardEvent('keydown');
  Object.defineProperty(event, 'key', { value: undefined });
  return event;
}

describe('matching shortcuts', () => {
  it("a keydown with no key, like Chrome's autofill sends, matches nothing", () => {
    const autofill = noKey();
    expect(matchesShortcut(autofill, 'f6', true)).toBe(false);
    expect(matchesShortcut(autofill, 'mod+k', false)).toBe(false);
  });

  it('a symbol matches the character it types, whether or not the layout needs Shift for it', () => {
    const typed = (init: Parameters<typeof key>[0], shortcut: string) =>
      matchesShortcut(key(init), shortcut, false);
    expect(typed({ key: '?', code: 'Slash', shift: true }, '?')).toBe(true);
    expect(typed({ key: '!', code: 'Digit1', shift: true }, '!')).toBe(true);
    expect(typed({ key: '!', code: 'Slash' }, '!')).toBe(true);
    expect(typed({ key: '?', code: 'Slash', shift: true }, 'shift+?')).toBe(true);
    expect(typed({ key: '!', code: 'Slash' }, 'shift+!')).toBe(false);
    expect(typed({ key: '?', code: 'Slash', shift: true, ctrl: true }, '?')).toBe(false);
    expect(typed({ key: 'A', code: 'KeyA', shift: true }, 'a')).toBe(false);
    expect(typed({ key: 'Ä', code: 'Quote', shift: true }, 'ä')).toBe(false);
  });

  it('a keydown with no key matches nothing and throws nothing', () => {
    expect(matchesKey(noKey(), 'k')).toBe(false);
    const spy = rs.fn();
    const unbind = bindShortcut(document, event => matchesShortcut(event, 'mod+k'), spy);
    try {
      expect(() => document.dispatchEvent(new Event('keydown'))).not.toThrow();
      expect(spy).not.toHaveBeenCalled();
    } finally {
      unbind();
    }
  });

  it('letters match the typed key, case-insensitively', () => {
    expect(matchesShortcut(key({ key: 'n', code: 'KeyN', meta: true }), 'mod+n', true)).toBe(true);
    expect(
      matchesShortcut(
        key({ key: 'N', code: 'KeyN', ctrl: true, shift: true }),
        'mod+shift+n',
        false,
      ),
    ).toBe(true);
  });

  it("the same keys parsed for one platform still match the other's", () => {
    const command = key({ key: 'k', code: 'KeyK', meta: true });
    const control = key({ key: 'k', code: 'KeyK', ctrl: true });
    expect(matchesShortcut(command, 'mod+k', true)).toBe(true);
    expect(matchesShortcut(command, 'mod+k', false)).toBe(false);
    expect(matchesShortcut(control, 'mod+k', false)).toBe(true);
    expect(matchesShortcut(control, 'mod+k', true)).toBe(false);
  });

  it('Option shortcuts on a Mac match by physical key', () => {
    expect(matchesShortcut(key({ key: '˜', code: 'KeyN', alt: true }), 'alt+n', true)).toBe(true);
    expect(matchesShortcut(key({ key: 'Dead', code: 'KeyN', alt: true }), 'alt+n', true)).toBe(
      true,
    );
    expect(matchesShortcut(key({ key: '¡', code: 'Digit1', alt: true }), 'alt+1', true)).toBe(true);
  });

  // UI SDK 267ec0fc.
  it('punctuation with Option or Shift matches by physical key', () => {
    const pressed = (init: Parameters<typeof key>[0], shortcut: string, apple = true) =>
      matchesShortcut(key(init), shortcut, apple);
    expect(pressed({ key: '≤', code: 'Comma', alt: true }, 'alt+,')).toBe(true);
    expect(pressed({ key: '≥', code: 'Period', alt: true }, 'alt+.')).toBe(true);
    expect(pressed({ key: '÷', code: 'Slash', alt: true }, 'alt+/')).toBe(true);
    expect(pressed({ key: '<', code: 'Comma', shift: true }, 'shift+,', false)).toBe(true);
    expect(pressed({ key: '>', code: 'Period', shift: true }, 'shift+.', false)).toBe(true);
    expect(pressed({ key: '<', code: 'Comma', meta: true, shift: true }, 'mod+shift+,')).toBe(true);
    expect(pressed({ key: '≤', code: 'Comma', meta: true, alt: true }, 'mod+alt+,')).toBe(true);
    expect(pressed({ key: '¯', code: 'Comma', alt: true, shift: true }, 'alt+,')).toBe(false);
    expect(pressed({ key: 'Dead', code: 'Backquote', alt: true }, 'alt+`')).toBe(true);
    expect(pressed({ key: '_', code: 'Slash', shift: true }, 'shift+/', false)).toBe(false);
    expect(pressed({ key: '<', code: 'Comma', shift: true }, '<')).toBe(true);
    expect(pressed({ key: '<', code: 'Comma', shift: true }, ',')).toBe(false);
    expect(pressed({ key: ';', code: 'Comma' }, ',')).toBe(false);
    expect(pressed({ key: 'w', code: 'Comma', alt: true }, 'alt+,')).toBe(false);
    expect(pressed({ key: '<', code: 'IntlBackslash' }, 'shift+,', false)).toBe(false);
  });

  it('other alphabets match by physical key', () => {
    expect(matchesShortcut(key({ key: 'т', code: 'KeyN', ctrl: true }), 'mod+n', false)).toBe(true);
  });

  it('a Latin letter matches by what it types, so other layouts keep their letters', () => {
    // AZERTY: the key in QWERTY's A position types "q".
    expect(matchesShortcut(key({ key: 'q', code: 'KeyA', ctrl: true }), 'mod+a', false)).toBe(
      false,
    );
    expect(matchesShortcut(key({ key: 'a', code: 'KeyQ', ctrl: true }), 'mod+a', false)).toBe(true);
  });

  it('shifted digits match by physical key', () => {
    expect(matchesShortcut(key({ key: '!', code: 'Digit1', shift: true }), 'shift+1', false)).toBe(
      true,
    );
  });

  it('other keys match by name, with aliases', () => {
    expect(
      matchesShortcut(
        key({ key: 'Backspace', code: 'Backspace', meta: true }),
        'mod+backspace',
        true,
      ),
    ).toBe(true);
    expect(matchesShortcut(key({ key: 'Escape' }), 'esc', true)).toBe(true);
    expect(matchesShortcut(key({ key: 'ArrowUp', alt: true }), 'alt+up', true)).toBe(true);
    expect(matchesShortcut(key({ key: ' ', code: 'Space', ctrl: true }), 'ctrl+space', true)).toBe(
      true,
    );
    expect(matchesShortcut(key({ key: '/', code: 'Slash', meta: true }), 'mod+/', true)).toBe(true);
  });

  it('modifiers must match exactly', () => {
    expect(
      matchesShortcut(key({ key: 'n', code: 'KeyN', meta: true, shift: true }), 'mod+n', true),
    ).toBe(false);
    expect(matchesShortcut(key({ key: 'n', code: 'KeyN' }), 'mod+n', true)).toBe(false);
    expect(matchesShortcut(key({ key: 'm', code: 'KeyM', meta: true }), 'mod+n', true)).toBe(false);
  });
});

describe('matchesKey', () => {
  it('Cyrillic л on the K key and Caps Lock K match k (SM-B5)', () => {
    expect(matchesKey(key({ key: 'л', code: 'KeyK' }), 'k')).toBe(true);
    expect(matchesKey(key({ key: 'K', code: 'KeyK' }), 'k')).toBe(true);
    expect(matchesKey(key({ key: 'k', code: 'KeyK' }), 'K')).toBe(true);
  });

  it('Dvorak keeps its letters: k on the V key matches k, v on the K key does not', () => {
    expect(matchesKey(key({ key: 'k', code: 'KeyV' }), 'k')).toBe(true);
    expect(matchesKey(key({ key: 'v', code: 'KeyK' }), 'k')).toBe(false);
  });

  it('isApple reads the platform once', () => {
    expect(typeof isApple()).toBe('boolean');
  });
});

describe('bindShortcut', () => {
  const unbinds: (() => void)[] = [];
  afterEach(() => {
    for (const unbind of unbinds.splice(0)) unbind();
  });

  const press = (init: KeyboardEventInit) => {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    document.body.dispatchEvent(event);
    return event;
  };

  it('runs the handler on a match, after preventDefault', () => {
    const handler = rs.fn((event: KeyboardEvent) => event.defaultPrevented);
    unbinds.push(bindShortcut(document, event => event.ctrlKey && matchesKey(event, 'k'), handler));
    const event = press({});
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.results[0]?.value).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    press({ key: 'j' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('skips repeat, isComposing and a press another listener already prevented', () => {
    const handler = rs.fn();
    unbinds.push(bindShortcut(document, event => matchesKey(event, 'k'), handler));
    press({ repeat: true });
    press({ isComposing: true });
    const editor = (event: KeyboardEvent) => event.preventDefault();
    document.body.addEventListener('keydown', editor);
    const handled = press({});
    document.body.removeEventListener('keydown', editor);
    expect(handled.defaultPrevented).toBe(true);
    expect(handler).not.toHaveBeenCalled();
    press({});
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('a matching keydown with keyCode 229 does not run the shortcut', () => {
    const handler = rs.fn();
    unbinds.push(bindShortcut(document, event => matchesKey(event, 'k'), handler));
    // oxlint-disable-next-line typescript/no-deprecated -- 229 is the IME composition keyCode (Safari, no isComposing), which this pins
    press({ keyCode: 229 });
    expect(handler).not.toHaveBeenCalled();
  });

  it('the unbind removes the listener', () => {
    const handler = rs.fn();
    bindShortcut(document, () => true, handler)();
    press({});
    expect(handler).not.toHaveBeenCalled();
  });
});
