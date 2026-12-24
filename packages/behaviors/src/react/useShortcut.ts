// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From `packages/react/src/shortcuts.ts`: the registry and its formatters come from `.`, so only
// the two hooks live here.
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

import {
  ariaKeyshortcuts,
  formatShortcut,
  initialApple,
  isApple,
} from '../behaviors/focus-and-keys/shortcut';
import {
  type ShortcutHandler,
  type ShortcutOptions,
  shortcuts,
} from '../behaviors/focus-and-keys/shortcuts';

/**
 * Options for `useShortcut`. `layer` also takes a ref, like one on an element inside a dialog.
 * @experimental
 */
export type UseShortcutOptions = Omit<ShortcutOptions, 'layer'> & {
  /** An element inside a popup, a ref to one, or a function that returns one. The shortcut belongs to that popup. */
  layer?: ShortcutOptions['layer'] | RefObject<Element | null>;
};

/**
 * Registers a keyboard shortcut while the component is mounted, in the shared
 * `shortcuts`. Keys like `"mod+k"`; nothing registers for `null`. The latest
 * handler and `when` always run, so they needn't be stable.
 * @experimental
 */
export function useShortcut(
  keys: string | null | undefined,
  handler: ShortcutHandler,
  options: UseShortcutOptions = {},
): void {
  const latest = useRef({ handler, options });
  // After the commit, so a render React discards never runs.
  useLayoutEffect(() => {
    latest.current = { handler, options };
  });
  const { scope, allowInInput, repeat, description, owner } = options;
  // Only a shortcut with a condition passes one, so the development warning
  // for the same keys registered twice still sees the rest.
  const conditional = !!options.when;
  const layered = !!options.layer;
  useEffect(() => {
    if (!keys) return;
    return shortcuts.register(keys, event => latest.current.handler(event), {
      scope,
      allowInInput,
      repeat,
      description,
      owner,
      when: conditional ? () => latest.current.options.when?.() ?? true : undefined,
      layer: layered
        ? () => {
            const layer = latest.current.options.layer;
            if (!layer) return null;
            if (typeof layer === 'function') return layer();
            return 'current' in layer ? layer.current : layer;
          }
        : undefined,
    });
  }, [keys, scope, allowInInput, repeat, description, owner, layered, conditional]);
}

/**
 * Keys formatted for this platform, like `⌘S` on Apple platforms and `Ctrl+S`
 * elsewhere, with the matching `aria-keyshortcuts`. The server and the first
 * client render use the same platform, so hydration matches, and it updates
 * after mount. The text is wrapped in a left-to-right isolate, like `formatShortcut`'s.
 * @experimental
 */
export function useShortcutHint(keys: string): { text: string; ariaKeyshortcuts: string } {
  const [apple, setApple] = useState(initialApple);
  // oxlint-disable-next-line react/set-state-in-effect -- the platform is read after mount on purpose, so the first client render matches the server's
  useEffect(() => setApple(isApple()), []);
  return {
    text: formatShortcut(keys, apple),
    ariaKeyshortcuts: ariaKeyshortcuts(keys, apple),
  };
}
