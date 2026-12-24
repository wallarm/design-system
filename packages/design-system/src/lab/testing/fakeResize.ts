import { act } from '@testing-library/react';

/**
 * jsdom lays nothing out: a ResizeObserver stand-in that reports the widths `size` gives the
 * elements it observes, for behaviors that fit items to a row (`bindOverflowFit`). Install it
 * before render; `layout()` reports every observed element and runs the frame that decides.
 */
export function fakeResize() {
  const original = globalThis.ResizeObserver;
  interface Observed {
    callback: ResizeObserverCallback;
    targets: Set<Element>;
    observer: ResizeObserver;
  }
  const observers = new Set<Observed>();
  globalThis.ResizeObserver = class FakeResizeObserver implements ResizeObserver {
    entry: Observed;
    constructor(callback: ResizeObserverCallback) {
      this.entry = { callback, targets: new Set(), observer: this };
      observers.add(this.entry);
    }
    observe(el: Element) {
      this.entry.targets.add(el);
    }
    unobserve(el: Element) {
      this.entry.targets.delete(el);
    }
    disconnect() {
      observers.delete(this.entry);
    }
  };

  return {
    /** Reports each observed element at the width `size` returns, then lets the frame run. */
    async layout(size: (el: Element) => number) {
      await act(async () => {
        // A copy: a callback may observe or disconnect while the loop runs.
        for (const { callback, targets, observer } of Array.from(observers)) {
          const entries = [...targets].map((target): ResizeObserverEntry => {
            const inlineSize = size(target);
            const box = [{ inlineSize, blockSize: 0 }];
            return {
              target,
              contentBoxSize: box,
              borderBoxSize: box,
              devicePixelContentBoxSize: box,
              contentRect: new DOMRect(0, 0, inlineSize, 0),
            };
          });
          callback(entries, observer);
        }
        await new Promise(resolve => setTimeout(resolve, 32));
      });
    },
    restore() {
      globalThis.ResizeObserver = original;
    },
  };
}
