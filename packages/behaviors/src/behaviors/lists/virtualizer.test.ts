// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The first six cases are UI SDK's `createVirtualizer` tests (packages/core/test/rebuilt-blocks.test.ts),
// with its `scroller()` helper; the rest are ours.
import { afterEach, describe, expect, rs, test } from '@rstest/core';

import { defined } from '../../tests/dom';
import { createVirtualizer } from './virtualizer';

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
  document.body.innerHTML = '';
});

// A scroller of a fixed size whose scroll position can be set, as jsdom has no layout.
function scroller(height: number, contentHeight: () => number) {
  const el = document.createElement('div');
  let top = 0;
  Object.defineProperties(el, {
    clientHeight: { get: () => height },
    clientWidth: { get: () => 300 },
    scrollHeight: { get: () => Math.max(height, contentHeight()) },
    scrollTop: {
      get: () => top,
      set: (value: number) => {
        top = Math.max(0, Math.min(value, Math.max(0, contentHeight() - height)));
      },
    },
  });
  el.scrollTo = (options?: ScrollToOptions | number) => {
    if (typeof options === 'object') el.scrollTop = options.top ?? top;
  };
  document.body.append(el);
  return el;
}

describe('createVirtualizer', () => {
  test('renders only the rows in view and the overscan, in a box as tall as every row', () => {
    const rows = createVirtualizer({ count: () => 1000, estimate: () => 20, overscan: 2 });
    const el = scroller(100, () => rows.size());
    cleanups.push(rows.connect(el));
    expect(rows.size()).toBe(20000);
    // Five rows show, and two more past the bottom.
    expect(rows.items().map(item => item.index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    el.scrollTop = 1000;
    el.dispatchEvent(new Event('scroll'));
    const indexes = rows.items().map(item => item.index);
    expect(indexes[0]).toBe(48);
    expect(indexes.at(-1)).toBe(56);
    expect(rows.items()[2]).toMatchObject({ index: 50, start: 1000, size: 20 });
  });

  test('items keeps its identity until something changes, and subscribers hear changes', () => {
    const rows = createVirtualizer({ count: () => 100, estimate: () => 20 });
    const el = scroller(100, () => rows.size());
    cleanups.push(rows.connect(el));
    const listener = rs.fn();
    rows.subscribe(listener);
    const first = rows.items();
    expect(rows.items()).toBe(first);
    el.scrollTop = 400;
    el.dispatchEvent(new Event('scroll'));
    expect(listener).toHaveBeenCalled();
    expect(rows.items()).not.toBe(first);
  });

  test('a measured row moves every row after it, and keeps its size by key', () => {
    const keys = ['a', 'b', 'c', 'd'];
    const rows = createVirtualizer({
      count: () => keys.length,
      estimate: () => 20,
      key: i => defined(keys[i], `key ${i}`),
    });
    const el = scroller(200, () => rows.size());
    cleanups.push(rows.connect(el));
    const row = document.createElement('div');
    row.getBoundingClientRect = () => new DOMRect(0, 0, 300, 50);
    cleanups.push(rows.measure(1, row));
    expect(rows.items().map(item => item.start)).toEqual([0, 20, 70, 90]);
    expect(rows.size()).toBe(110);
    // "b" sorts first; its size goes with it.
    keys.reverse();
    rows.refresh();
    expect(rows.items().find(item => item.key === 'b')).toMatchObject({ index: 2, size: 50 });
  });

  test('keep renders a row out of view, and scrollToIndex brings one in', () => {
    const rows = createVirtualizer({
      count: () => 1000,
      estimate: () => 20,
      overscan: 0,
      keep: () => [500],
    });
    const el = scroller(100, () => rows.size());
    cleanups.push(rows.connect(el));
    expect(rows.items().map(item => item.index)).toContain(500);
    rows.scrollToIndex(900);
    expect(el.scrollTop).toBe(900 * 20 + 20 - 100);
    rows.scrollToIndex(10, { align: 'start' });
    expect(el.scrollTop).toBe(200);
  });

  test('scrollToIndex puts a row below scrollMargin, as under a sticky header', () => {
    const rows = createVirtualizer({ count: () => 1000, estimate: () => 20, scrollMargin: 40 });
    const el = scroller(100, () => rows.size() + 40);
    cleanups.push(rows.connect(el));
    rows.scrollToIndex(10, { align: 'start' });
    expect(el.scrollTop).toBe(200);
    // The middle of what shows under the header: 40 to 100.
    rows.scrollToIndex(20, { align: 'center' });
    expect(el.scrollTop).toBe(40 + 400 + 10 - 70);
    rows.scrollToIndex(30, { align: 'end' });
    expect(el.scrollTop).toBe(40 + 600 + 20 - 100);
  });

  test('onEnd asks for more once per count as the end comes near', async () => {
    let count = 30;
    const onEnd = rs.fn(() => {
      count += 30;
    });
    const rows = createVirtualizer({
      count: () => count,
      estimate: () => 20,
      onEnd,
      endThreshold: 5,
    });
    const el = scroller(100, () => rows.size());
    cleanups.push(rows.connect(el));
    el.scrollTop = 400;
    el.dispatchEvent(new Event('scroll'));
    await Promise.resolve();
    expect(onEnd).toHaveBeenCalledTimes(1);
    el.dispatchEvent(new Event('scroll'));
    await Promise.resolve();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  test('a row above the viewport that grows moves scrollTop by the change', async () => {
    const observers: StubResizeObserver[] = [];
    class StubResizeObserver implements ResizeObserver {
      targets = new Set<Element>();
      constructor(public callback: ResizeObserverCallback) {
        observers.push(this);
      }
      observe(el: Element) {
        this.targets.add(el);
      }
      unobserve(el: Element) {
        this.targets.delete(el);
      }
      disconnect() {
        this.targets.clear();
      }
    }
    const original = window.ResizeObserver;
    window.ResizeObserver = StubResizeObserver;
    cleanups.push(() => {
      window.ResizeObserver = original;
    });

    const rows = createVirtualizer({ count: () => 100, estimate: () => 20 });
    const el = scroller(100, () => rows.size());
    cleanups.push(rows.connect(el));
    el.scrollTop = 400;
    el.dispatchEvent(new Event('scroll'));
    const row = document.createElement('div');
    let height = 20;
    row.getBoundingClientRect = () => new DOMRect(0, 0, 300, height);
    cleanups.push(rows.measure(5, row));
    expect(el.scrollTop).toBe(400);

    height = 50;
    const watcher = observers.find(observer => observer.targets.has(row));
    const size = [{ inlineSize: 300, blockSize: height }];
    const entry: ResizeObserverEntry = {
      target: row,
      contentRect: row.getBoundingClientRect(),
      borderBoxSize: size,
      contentBoxSize: size,
      devicePixelContentBoxSize: size,
    };
    if (watcher) watcher.callback([entry], watcher);
    // Recorded in the next frame (UI SDK 527002e9).
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(el.scrollTop).toBe(430);
    expect(rows.size()).toBe(2030);
  });

  test('horizontal reads scrollLeft and clientWidth', () => {
    const rows = createVirtualizer({
      count: () => 1000,
      estimate: () => 20,
      overscan: 0,
      horizontal: true,
    });
    const el = document.createElement('div');
    let left = 0;
    Object.defineProperties(el, {
      clientHeight: { get: () => 50 },
      clientWidth: { get: () => 300 },
      scrollLeft: {
        get: () => left,
        set: (value: number) => {
          left = value;
        },
      },
    });
    el.scrollTo = (options?: ScrollToOptions | number) => {
      if (typeof options === 'object') left = options.left ?? left;
    };
    document.body.append(el);
    cleanups.push(rows.connect(el));
    left = 1000;
    el.dispatchEvent(new Event('scroll'));
    const indexes = rows.items().map(item => item.index);
    expect(indexes[0]).toBe(50);
    expect(indexes.at(-1)).toBe(64);
    rows.scrollToIndex(900);
    expect(left).toBe(900 * 20 + 20 - 300);
  });

  // A far jump scrolls by estimates; the rows it lands on mount taller and push the target down.
  test('scrollToIndex scrolls again as rows up to the target measure, until a scroll of its own', () => {
    const rows = createVirtualizer({ count: () => 1000, estimate: () => 20, overscan: 0 });
    const el = scroller(100, () => rows.size());
    cleanups.push(rows.connect(el));
    const measureShown = () => {
      for (const item of rows.items()) {
        const row = document.createElement('div');
        Object.defineProperty(row, 'offsetHeight', { value: 30 });
        cleanups.push(rows.measure(item.index, row));
      }
    };
    rows.scrollToIndex(999);
    measureShown();
    measureShown();
    const target = rows.items().find(item => item.index === 999);
    expect(target).toMatchObject({ size: 30 });
    const end = (target?.start ?? 0) + 30;
    expect(end).toBe(el.scrollTop + 100);
    // A scroll that isn't the jump's ends it: later measurements leave the scroller alone.
    rows.scrollToIndex(500);
    el.scrollTop = 0;
    el.dispatchEvent(new Event('scroll'));
    measureShown();
    expect(el.scrollTop).toBe(0);
  });

  // The adapter renders the new size after the measurement: the scroll waits a frame for it.
  test('a scroll clamped by a box not yet grown is retried next frame', async () => {
    const rows = createVirtualizer({ count: () => 100, estimate: () => 20, overscan: 0 });
    let committed = rows.size();
    const el = scroller(100, () => committed);
    cleanups.push(rows.connect(el));
    rows.scrollToIndex(99);
    for (const item of rows.items()) {
      const row = document.createElement('div');
      Object.defineProperty(row, 'offsetHeight', { value: 30 });
      cleanups.push(rows.measure(item.index, row));
    }
    expect(el.scrollTop).toBe(2000 - 100);
    committed = rows.size();
    await new Promise(resolve => requestAnimationFrame(resolve));
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(el.scrollTop).toBe(committed - 100);
  });

  test('scrollToIndex out of range or before connect does nothing', () => {
    const rows = createVirtualizer({ count: () => 10, estimate: () => 20 });
    expect(() => rows.scrollToIndex(5)).not.toThrow();
    const el = scroller(100, () => rows.size());
    const scrollTo = rs.spyOn(el, 'scrollTo');
    cleanups.push(rows.connect(el));
    rows.scrollToIndex(-1);
    rows.scrollToIndex(10);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(el.scrollTop).toBe(0);
  });

  // A popup's scroller is unbounded until it is positioned (its max-height reads a CSS variable set
  // after the first layout): its clientHeight is every row, and the window would render them all.
  test('the window never reaches past the browser window, so an unbounded scroller stays small', () => {
    const rows = createVirtualizer({ count: () => 10000, estimate: () => 33, overscan: 0 });
    const el = scroller(330000, () => rows.size());
    cleanups.push(rows.connect(el));
    expect(rows.items().length).toBe(Math.ceil(window.innerHeight / 33));
  });

  // The Select opens with a zoom-in from 95 %: its rows' rects are scaled, their layout boxes aren't.
  test('a row is measured by its layout box, not its scaled rect', () => {
    const rows = createVirtualizer({ count: () => 10, estimate: () => 20 });
    const el = scroller(100, () => rows.size());
    cleanups.push(rows.connect(el));
    const row = document.createElement('div');
    Object.defineProperty(row, 'offsetHeight', { value: 33 });
    row.getBoundingClientRect = () => new DOMRect(0, 0, 285, 31.35);
    cleanups.push(rows.measure(0, row));
    expect(rows.items()[1]).toMatchObject({ start: 33 });
  });

  test('a row measured at its estimate leaves the layout alone, so mounting rows stays O(1)', () => {
    const estimate = rs.fn(() => 33);
    const rows = createVirtualizer({ count: () => 10000, estimate });
    const el = scroller(320, () => rows.size());
    cleanups.push(rows.connect(el));
    const first = rows.items();
    estimate.mockClear();
    const row = document.createElement('div');
    Object.defineProperty(row, 'offsetHeight', { value: 33 });
    cleanups.push(rows.measure(3, row));
    expect(estimate.mock.calls.length).toBeLessThan(100);
    expect(rows.items()).toBe(first);
  });
});

// UI SDK 64223f12 test/virtualizer-measure-cost.test.ts (19916579): a 400px scroller and rows that
// measure 32px, as jsdom has no layout.
describe('measure cost', () => {
  function setup(count: number) {
    const scroller = document.createElement('div');
    Object.defineProperties(scroller, {
      clientHeight: { get: () => 400 },
      clientWidth: { get: () => 300 },
    });
    document.body.append(scroller);
    let keys = 0;
    const rows = createVirtualizer({
      count: () => count,
      estimate: () => 20,
      key: index => {
        keys++;
        return `line-${index}`;
      },
    });
    cleanups.push(rows.connect(scroller));
    const row = (start: number) => {
      const el = document.createElement('div');
      el.getBoundingClientRect = () => new DOMRect(0, start, 300, 32);
      scroller.append(el);
      return el;
    };
    return { rows, row, keys: () => keys };
  }

  test("measuring a row doesn't read every row's key again", () => {
    const { rows, row, keys } = setup(100_000);
    const items = rows.items();
    const before = keys();
    for (const item of items) {
      cleanups.push(rows.measure(item.index, row(item.start)));
    }
    expect((keys() - before) / items.length).toBeLessThan(1000);
  });

  test('rows after a measured one move by its new size', () => {
    const { rows, row } = setup(1000);
    const [first, second] = rows.items();
    if (!first || !second) throw new Error('no rows');
    cleanups.push(rows.measure(first.index, row(first.start)));
    const after = rows.items();
    expect(after[1]?.start).toBe(32);
    expect(after[2]?.start).toBe(52);
    cleanups.push(rows.measure(second.index, row(after[1]?.start ?? 0)));
    expect(rows.items()[2]?.start).toBe(64);
    expect(rows.size()).toBe(32 * 2 + 20 * 998);
  });
});
