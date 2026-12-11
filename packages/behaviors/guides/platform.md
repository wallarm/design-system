# Platform

What the page, the keyboard and the device do to a component: shortcuts, the input a person is using, the on-screen keyboard, and screen reader announcements.

## Shortcuts

One registry serves the whole page, even when two copies of the package load (it lives on `Symbol.for('wds.shortcuts@1')`). Shortcuts are scoped to layers: a modal dialog pauses the page's shortcuts and keeps its own, and a shortcut registered with `layer` runs only while that layer is the one in charge.

Keys are written `"mod+k"`: `mod` is Command on Apple platforms and Control elsewhere, modifiers must match exactly, letters match by the typed character first and the physical key second (Cyrillic `л` on the K key matches `k`). Several shortcuts for one action go in one string, `"mod+shift+z mod+y"`.

```tsx title="Search.tsx"
import { useShortcut, useShortcutHint } from '@wallarm-org/behaviors/react';

export function SearchButton({ onOpen }: { onOpen: () => void }) {
  useShortcut('mod+k', onOpen, { description: 'Search', owner: 'search' });
  const hint = useShortcutHint('mod+k');
  return (
    <button type='button' aria-keyshortcuts={hint.ariaKeyshortcuts} onClick={onOpen}>
      Search <kbd>{hint.text}</kbd>
    </button>
  );
}
```

- `useShortcut(keys, handler, options)` registers while mounted. The latest `handler` and `when` always run, so they needn't be stable. `null` keys register nothing.
- `useShortcutHint(keys)` gives `⌘K` on Apple platforms and `Ctrl+K` elsewhere, with the matching `aria-keyshortcuts`. The server and the first client render agree, so hydration matches, and it updates after mount.
- Keys pressed one after another are one shortcut: `useShortcut('g then d', go)` runs on G, then D within a second; each step's press is handled, and the hint reads `G then D`.
- Options: `layer` (an element, or a ref, inside the layer it belongs to), `allowInInput` (`true`, or `'modifier'` for shortcuts with a modifier only), `repeat` (auto-repeat runs it again), `when` (a guard read on every press), `scope`, `description`, `owner`.

Triggers take a shortcut themselves: a dialog, popover or menu trigger with `shortcut="mod+k"` opens it and writes `aria-keyshortcuts`; a menu item with `shortcut="mod+d"` runs only while its menu is open.

Outside React, `registerShortcut(keys, handler, options)` returns the unregister, and `shortcuts.list()` describes every registered shortcut for a help screen:

```ts title="help.ts"
import { formatShortcut, registerShortcut, shortcuts } from '@wallarm-org/behaviors';

export function bindHelp(show: (lines: string[]) => void): () => void {
  return registerShortcut(
    '?',
    () => show(shortcuts.list().map(info => `${info.hint}  ${info.description ?? info.keys}`)),
    { description: 'Keyboard shortcuts' },
  );
}

/** What to print beside a menu item: "⌘D" on Apple platforms, "Ctrl+D" elsewhere. */
export const duplicateHint = () => formatShortcut('mod+d');
```

`formatShortcut` wraps its text in a left-to-right isolate, so a right-to-left layout never reorders `⌘N` into `N⌘`. `matchesShortcut(event, keys)` and `matchesKey(event, key)` test one key press, for a handler of your own; `bindShortcut(document, match, handler)` is the bare document listener under them. A duplicate registration warns `WDS-B060` in development.

## The Input in Use

A change's `details.source` says how it came about. `sourceOf(event)` reads it from an event: `'mouse'`, `'touch'`, `'pen'`, `'keyboard'`, `'virtual'` (a click with no pointer or key behind it — often assistive technology), `'programmatic'` (a script's `el.click()`) or `'agent'`. With no event, `sourceOf()` is how the person is working now, from their last key or pointer press.

`isFocusFromKeyboard()` says whether the focus that just moved came from the keyboard, rather than a pointer, a popup moving it, or the window getting focus back. Use it to choose where focus goes, never to change what a component does:

```ts title="focusRing.ts"
import { isFocusFromKeyboard, sourceOf } from '@wallarm-org/behaviors';

/** Marks keyboard focus, for a ring that a click shouldn't show. */
export function bindFocusRing(el: HTMLElement): () => void {
  const onFocus = () => el.toggleAttribute('data-focus-visible', isFocusFromKeyboard());
  const onBlur = () => el.removeAttribute('data-focus-visible');
  el.addEventListener('focus', onFocus);
  el.addEventListener('blur', onBlur);
  return () => {
    el.removeEventListener('focus', onFocus);
    el.removeEventListener('blur', onBlur);
  };
}

export const pressedWithTouch = (event: Event) => sourceOf(event) === 'touch';
```

Tests pin the platform with `setPlatform('apple' | 'other')` from `@wallarm-org/behaviors/testing`.

## The On-Screen Keyboard

`bindViewport(el, { onChange })` writes `--keyboard-inset`, `--visual-viewport-width`, `--visual-viewport-height` and `--visual-viewport-top` on `el`, and `data-keyboard` while the on-screen keyboard is open (it covers part of the page, or a field has it open after iOS panned the page; never without a touch screen). `bindAvoidKeyboard(el)` moves a fixed bar (a composer, a toolbar) above the keyboard through its `translate`, keeping its own. Both return a cleanup, so they fit a slot's `bind`.

## Announcements

`announce(text, { priority })` reads text that changes without a live region of its own, like a canvas zoom key's "Zoom 150%": `'polite'` waits for a pause, `'assertive'` interrupts. Call `prepareAnnouncements()` early, so the first one isn't missed. An agent's changes are announced politely by the bridge itself. Each region empties seven seconds after its text lands, so a virtual cursor doesn't read it again as page content. Tests replace the live regions with `setAnnouncer(fn)`.
