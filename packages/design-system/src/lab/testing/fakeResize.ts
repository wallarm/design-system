import { act } from '@testing-library/react';

/**
 * jsdom lays nothing out: a ResizeObserver stand-in that reports the widths `size` gives the
 * elements it observes, for behaviors that fit items to a row (`bindOverflowFit`). Install it
 * before render; `layout()` reports every observed element and runs the frame that decides.
 */
export function fakeResize() {
  const original = globalThis.ResizeObserver;
  const observers = new Set<{ callback: ResizeObserverCallback; targets: Set<Element> }>();
  globalThis.ResizeObserver = class {
    entry: { callback: ResizeObserverCallback; targets: Set<Element> };
    constructor(callback: ResizeObserverCallback) {
      this.entry = { callback, targets: new Set() };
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
  } as unknown as typeof ResizeObserver;

  return {
    /** Reports each observed element at the width `size` returns, then lets the frame run. */
    async layout(size: (el: Element) => number) {
      await act(async () => {
        for (const { callback, targets } of [...observers]) {
          const entries = [...targets].map(target => {
            const inlineSize = size(target);
            return {
              target,
              contentBoxSize: [{ inlineSize }],
              borderBoxSize: [{ inlineSize }],
              contentRect: { width: inlineSize },
            } as unknown as ResizeObserverEntry;
          });
          callback(entries, {} as ResizeObserver);
        }
        await new Promise(resolve => setTimeout(resolve, 32));
      });
    },
    restore() {
      globalThis.ResizeObserver = original;
    },
  };
}
