// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// `tests/fixtures/popup.ts`'s `emulateAndroidBack`, `pressBack` and `openCloseWatchers` (ae79760a),
// on a fake CloseWatcher: jsdom has none.
import { rs } from '@rstest/core';

import { isRecord, prop } from '../kernel/narrow';

type Watcher = EventTarget & { destroy(): void };

const open: Watcher[] = [];

/** Makes the page an Android phone's with a CloseWatcher that keeps its open watchers. Returns an undo. */
export function emulateAndroidBack(): () => void {
  // An Escape an earlier case pressed would hold back the next close request for 100 ms.
  const layers = prop(globalThis, Symbol.for('wds.layers@1'));
  if (isRecord(layers)) layers.escapeAt = undefined;
  rs.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
    'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36',
  );
  Reflect.set(
    globalThis,
    'CloseWatcher',
    class extends EventTarget implements Watcher {
      constructor() {
        super();
        open.push(this);
      }
      destroy() {
        const index = open.indexOf(this);
        if (index !== -1) open.splice(index, 1);
      }
    },
  );
  return () => {
    open.length = 0;
    Reflect.deleteProperty(globalThis, 'CloseWatcher');
  };
}

/**
 * Android's back gesture as Chromium sends it: newest watcher first, a cancel (refusable only with a
 * user activation to spend) that stops it when refused, then a close. Watchers made with no
 * activation between them get it together.
 */
export function pressBack({ watchers = 1, cancelable = false } = {}): void {
  for (const watcher of open.slice(-watchers).reverse()) {
    const cancel = new Event('cancel', { cancelable });
    watcher.dispatchEvent(cancel);
    if (cancel.defaultPrevented) return;
    if (open.includes(watcher)) {
      watcher.destroy();
      watcher.dispatchEvent(new Event('close'));
    }
  }
}

/** How many close watchers are open, each keeping Back from the page. */
export function openCloseWatchers(): number {
  return open.length;
}
