// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Keyboard shortcuts: whether a key press matches `"mod+k"`, how to show it, and a document
// listener for one. A letter shortcut also matches on another keyboard layout: `k` matches
// Cyrillic `л` on the K key.
// Porting note: the platform half of `packages/core/src/foundation/platform/platform.ts`. Kept
// local: `matchesKey` is public, with the B1 guard and the `name` normalization; `bindShortcut` is ours.
import { isComposing } from '../../kernel/events';
import type { Store } from '../../kernel/types';

let platformOverride: 'apple' | 'other' | undefined;

/**
 * Overrides platform detection for shortcuts and their labels, like in tests or on the server.
 * @experimental
 */
export function setPlatform(platform: 'apple' | 'other'): void {
  platformOverride = platform;
}

let apple: boolean | undefined;

/**
 * Whether this is an Apple platform, where `mod` is Command. `setPlatform` overrides it.
 * @experimental
 */
export function isApple(): boolean {
  if (platformOverride) return platformOverride === 'apple';
  apple ??=
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  return apple;
}

/**
 * Whether this is Android, whose keyboards compose every word (upstream `platform/env.ts`).
 * @internal
 */
export function isAndroid(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
}

// What to assume before the client is known. Servers render this, and the
// first client render matches it, so hydration never sees a mismatch.
export function initialApple(): boolean {
  return platformOverride === 'apple';
}

// Switches shortcut names to the client's platform once an element binds.
// Servers and the first client render use neutral names, so a microtask lets
// hydration finish first.
export function adoptPlatform<State extends { apple: boolean }>(store: Store<State>): void {
  // The store as its `apple` field, which a patch of `apple` alone fits.
  const own: Store<{ apple: boolean }> = store;
  queueMicrotask(() => {
    if (own.get().apple !== isApple()) own.set({ apple: isApple() });
  });
}

const keyNames: Record<string, string> = {
  alt: 'Alt',
  option: 'Alt',
  opt: 'Alt',
  shift: 'Shift',
  ctrl: 'Control',
  control: 'Control',
  cmd: 'Meta',
  command: 'Meta',
  meta: 'Meta',
  backspace: 'Backspace',
  delete: 'Delete',
  del: 'Delete',
  enter: 'Enter',
  return: 'Enter',
  escape: 'Escape',
  esc: 'Escape',
  tab: 'Tab',
  space: 'Space',
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  arrowup: 'ArrowUp',
  arrowdown: 'ArrowDown',
  arrowleft: 'ArrowLeft',
  arrowright: 'ArrowRight',
  home: 'Home',
  end: 'End',
  pageup: 'PageUp',
  pagedown: 'PageDown',
};

function ariaKeys(shortcut: string, onApple: boolean) {
  return shortcut
    .split('+')
    .map(key => {
      const lower = key.toLowerCase();
      if (lower === 'mod') return onApple ? 'Meta' : 'Control';
      if (keyNames[lower]) return keyNames[lower];
      return key.charAt(0).toUpperCase() + key.slice(1);
    })
    .join('+');
}

function eachShortcut(shortcut: string) {
  return shortcut.split(/\s+/).filter(Boolean);
}

/**
 * "mod+shift+n" becomes "Meta+Shift+N" on Apple platforms and "Control+Shift+N" elsewhere.
 * Several shortcuts for one action, like "mod+shift+z mod+y", stay apart by a space.
 * @experimental
 */
export function ariaKeyshortcuts(shortcut: string, onApple = isApple()): string {
  return eachShortcut(shortcut)
    .map(one => ariaKeys(one, onApple))
    .join(' ');
}

const appleGlyphs: Record<string, string> = {
  Meta: '⌘',
  Control: '⌃',
  Alt: '⌥',
  Shift: '⇧',
  Backspace: '⌫',
  Delete: '⌦',
  Enter: '↩',
  Escape: '⎋',
  Tab: '⇥',
  Space: '␣',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  PageUp: '⇞',
  PageDown: '⇟',
  Home: '↖',
  End: '↘',
};

// Apple writes modifiers as ⌃⌥⇧⌘, in that order, whatever order the shortcut lists them.
const appleModifiers = ['Control', 'Alt', 'Shift', 'Meta'];
const appleRank = (key: string) => {
  const rank = appleModifiers.indexOf(key);
  return rank === -1 ? appleModifiers.length : rank;
};

const names: Record<string, string> = {
  Control: 'Ctrl',
  Delete: 'Del',
  Escape: 'Esc',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
};

/**
 * What to show next to an item: "⌘N" on Apple platforms, "Ctrl+N" elsewhere.
 * The text is wrapped in a left-to-right isolate, so a right-to-left layout
 * never reorders it into "N⌘". Of several shortcuts for one action, like
 * "mod+shift+z mod+y", it shows the first.
 * @experimental
 */
export function formatShortcut(shortcut: string, onApple = isApple()): string {
  const aria = ariaKeys(eachShortcut(shortcut)[0] ?? '', onApple);
  if (!aria) return '';
  const keys = aria.split('+');
  const text = onApple
    ? keys
        .sort((a, b) => appleRank(a) - appleRank(b))
        .map(key => appleGlyphs[key] ?? key)
        .join('')
    : keys.map(key => names[key] ?? key).join('+');
  return `\u2066${text}\u2069`;
}

/**
 * Whether the press is `key` (`"k"`, `"Enter"`, `"Space"`). Letters and digits match `event.key`
 * first, case-insensitively (Caps Lock); only when the typed character is not a Latin letter or
 * digit (another alphabet, Option on a Mac) do they match the physical key, `event.code`. So
 * Cyrillic `л` on the K key matches `k`, while Dvorak keeps its own letters.
 * @stable
 */
export function matchesKey(event: KeyboardEvent, key: string): boolean {
  // Chrome's autofill sends a keydown that isn't a KeyboardEvent, with no key.
  if (typeof event.key !== 'string') return false;
  const name = key.length === 1 ? key.toUpperCase() : key;
  const typed = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (name === 'Space') return typed === ' ';
  if (!/^[A-Z0-9]$/.test(name)) return typed.toLowerCase() === name.toLowerCase();
  if (typed === name.toLowerCase()) return true;
  // A Latin letter or digit that isn't this key is another key on this layout.
  if (/^[a-z0-9]$/.test(typed)) return false;
  return event.code === (/\d/.test(name) ? `Digit${name}` : `Key${name}`);
}

const punctuation: Record<string, [code: string, shifted: string]> = {
  ',': ['Comma', '<'],
  '.': ['Period', '>'],
  '/': ['Slash', '?'],
  ';': ['Semicolon', ':'],
  "'": ['Quote', '"'],
  '[': ['BracketLeft', '{'],
  ']': ['BracketRight', '}'],
  '-': ['Minus', '_'],
  '=': ['Equal', '+'],
  '`': ['Backquote', '~'],
  '\\': ['Backslash', '|'],
};

// Option+, on a Mac types "≤" and Shift+, types "<", so punctuation held with Option or Shift
// matches by physical key. Any other ASCII character there means the layout puts another key in
// that place (UI SDK 267ec0fc).
function matchesPunctuation(event: KeyboardEvent, key: string) {
  const physical = punctuation[key];
  if (!physical || event.code !== physical[0]) return false;
  return event.key === physical[1] || !/^[!-~]$/.test(event.key);
}

const parsed = { false: new Map<string, string[]>(), true: new Map<string, string[]>() };
const alternatives = new Map<string, string[]>();

function matchesKeys(event: KeyboardEvent, shortcut: string, onApple: boolean) {
  const cache = parsed[`${onApple}`];
  let keys = cache.get(shortcut);
  if (!keys) {
    keys = ariaKeys(shortcut, onApple).split('+');
    cache.set(shortcut, keys);
  }
  const key = keys.at(-1) ?? '';
  const shift = keys.includes('Shift');
  const alt = keys.includes('Alt');
  // A symbol's Shift is how the layout types it, like "?" on Shift+/ in US.
  const symbol =
    !shift && key.length === 1 && !/\d/.test(key) && key.toLowerCase() === key.toUpperCase();
  const typed = matchesKey(event, key);
  return (
    (typed || ((shift || alt) && matchesPunctuation(event, key))) &&
    event.metaKey === keys.includes('Meta') &&
    event.ctrlKey === keys.includes('Control') &&
    event.altKey === alt &&
    ((typed && symbol) || event.shiftKey === shift)
  );
}

// Which of a shortcut's keys a press matches: "mod+y" of "mod+shift+z mod+y".
export function matchedShortcut(
  event: KeyboardEvent,
  shortcut: string,
  onApple = isApple(),
): string | undefined {
  // Chrome's autofill sends a keydown that isn't a KeyboardEvent, with no key.
  if (typeof event.key !== 'string') return undefined;
  let all = alternatives.get(shortcut);
  if (!all) {
    all = eachShortcut(shortcut);
    alternatives.set(shortcut, all);
  }
  return all.find(one => matchesKeys(event, one, onApple));
}

/**
 * Whether a key press matches a shortcut like `"mod+k"`: `mod` is Command on Apple platforms and
 * Control elsewhere, and the modifiers must match exactly. The key matches as `matchesKey`, and
 * punctuation held with Option or Shift, like Option+, on a Mac, by physical key. A symbol matches
 * whether or not the layout needs Shift to type it, like `"?"`. Several shortcuts with a space
 * between, like `"mod+shift+z mod+y"`, match when any does.
 * @experimental
 */
export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: string,
  onApple = isApple(),
): boolean {
  return matchedShortcut(event, shortcut, onApple) !== undefined;
}

// Whether a shortcut holds Command, Control or Option, so it can't be typing.
export function hasCommandModifier(keys: string): boolean {
  return /(^|\+)(Meta|Control|Alt)(\+|$)/.test(ariaKeys(keys, true));
}

/**
 * Runs `handler` on a document `keydown` (bubble phase) that `match`es, after `preventDefault`.
 * An auto-repeat, a press another listener already handled (`defaultPrevented`) and a press
 * during IME composition are skipped. Returns the unbind.
 * @stable
 */
export function bindShortcut(
  doc: Document,
  match: (event: KeyboardEvent) => boolean,
  handler: (event: KeyboardEvent) => void,
): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.repeat || event.defaultPrevented || isComposing(event) || !match(event)) return;
    event.preventDefault();
    handler(event);
  };
  doc.addEventListener('keydown', onKeyDown);
  return () => doc.removeEventListener('keydown', onKeyDown);
}
