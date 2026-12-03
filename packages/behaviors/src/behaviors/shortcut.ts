// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Keyboard shortcuts: whether a key press matches `"mod+k"`, and a document listener for one.
import { isComposing } from '../kernel/events';

let apple: boolean | undefined;

/**
 * Whether this is an Apple platform, where `mod` is Command.
 * @experimental
 */
export function isApple(): boolean {
  apple ??=
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  return apple;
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

// "mod+shift+n" becomes "Meta+Shift+N" on Apple platforms and "Control+Shift+N" elsewhere.
function ariaKeyshortcuts(shortcut: string, onApple: boolean) {
  return shortcut
    .split('+')
    .map(key => {
      const lower = key.toLowerCase();
      if (lower === 'mod') return onApple ? 'Meta' : 'Control';
      if (keyNames[lower]) return keyNames[lower];
      return key.length === 1 ? key.toUpperCase() : `${key[0]?.toUpperCase()}${key.slice(1)}`;
    })
    .join('+');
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

const parsed = [new Map<string, string[]>(), new Map<string, string[]>()];

/**
 * Whether a key press matches a shortcut like `"mod+k"`: `mod` is Command on Apple platforms and
 * Control elsewhere, and the modifiers must match exactly. The key matches as `matchesKey`. A
 * symbol matches whether or not the layout needs Shift to type it, like `"?"`.
 * @experimental
 */
export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: string,
  onApple = isApple(),
): boolean {
  const cache = parsed[+onApple] as Map<string, string[]>;
  let keys = cache.get(shortcut);
  if (!keys) {
    keys = ariaKeyshortcuts(shortcut, onApple).split('+');
    cache.set(shortcut, keys);
  }
  const key = keys.at(-1) ?? '';
  const shift = keys.includes('Shift');
  // A symbol's Shift is how the layout types it, like "?" on Shift+/ in US.
  const symbol =
    !shift && key.length === 1 && !/\d/.test(key) && key.toLowerCase() === key.toUpperCase();
  return (
    matchesKey(event, key) &&
    event.metaKey === keys.includes('Meta') &&
    event.ctrlKey === keys.includes('Control') &&
    event.altKey === keys.includes('Alt') &&
    (symbol || event.shiftKey === shift)
  );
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
