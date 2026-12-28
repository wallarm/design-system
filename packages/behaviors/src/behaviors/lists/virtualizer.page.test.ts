// Ours: the page as the scroller, a scrollMargin that moves, and `prepend`.
import { afterEach, describe, expect, test } from '@rstest/core';

import { createVirtualizer } from './virtualizer';

afterEach(() => {
  document.body.innerHTML = '';
});

function stub(el: HTMLElement, viewport: number | (() => number), contentHeight: () => number) {
  let top = 0;
  const h = () => (typeof viewport === 'number' ? viewport : viewport());
  Object.defineProperties(el, {
    clientHeight: { configurable: true, get: h },
    clientWidth: { configurable: true, get: () => 300 },
    scrollHeight: { configurable: true, get: () => Math.max(h(), contentHeight()) },
    scrollTop: {
      configurable: true,
      get: () => top,
      set: (value: number) => {
        top = Math.max(0, Math.min(value, Math.max(0, contentHeight() - h())));
      },
    },
  });
  el.scrollTo = (options?: ScrollToOptions | number) => {
    if (typeof options === 'object') el.scrollTop = options.top ?? top;
  };
  return el;
}

describe('createVirtualizer, ours', () => {
  test('the page scrolls the rows: its scroll fires on the document, the margin is the rows’ offset', () => {
    let margin = 500;
    const rows = createVirtualizer({
      count: () => 1000,
      estimate: () => 20,
      overscan: 0,
      scrollMargin: () => margin,
    });
    // jsdom has no scrolling element.
    Object.defineProperty(document, 'scrollingElement', {
      configurable: true,
      get: () => document.documentElement,
    });
    let height = 100;
    const page = stub(
      document.documentElement,
      () => height,
      () => 500 + rows.size(),
    );
    const disconnect = rows.connect(page);
    // The rows start 500px down the page: only the first is rendered, ready.
    expect(rows.items().map(item => item.index)).toEqual([0]);
    page.scrollTop = 520;
    document.dispatchEvent(new Event('scroll'));
    expect(rows.items()[0]?.index).toBe(1);
    // Something above the rows grew: the margin follows it.
    margin = 600;
    page.scrollTop = 620;
    document.dispatchEvent(new Event('scroll'));
    expect(rows.items()[0]?.index).toBe(1);
    // A taller window shows more rows: the page hears the window's resize.
    const shown = rows.items().length;
    height = 200;
    window.dispatchEvent(new Event('resize'));
    expect(rows.items().length).toBeGreaterThan(shown);
    disconnect();
    for (const name of ['clientHeight', 'clientWidth', 'scrollHeight', 'scrollTop']) {
      Reflect.deleteProperty(document.documentElement, name);
    }
    Reflect.deleteProperty(document, 'scrollingElement');
  });

  test('prepend keeps the row in view in place once rows go in above it', () => {
    let keys = Array.from({ length: 50 }, (_, i) => `row-${i}`);
    const rows = createVirtualizer({
      count: () => keys.length,
      estimate: () => 20,
      key: index => keys[index] ?? String(index),
    });
    const el = stub(document.createElement('div'), 100, () => rows.size());
    document.body.append(el);
    const disconnect = rows.connect(el);
    el.scrollTop = 200;
    el.dispatchEvent(new Event('scroll'));
    rows.items();
    rows.prepend();
    keys = [...Array.from({ length: 10 }, (_, i) => `older-${i}`), ...keys];
    rows.refresh();
    // row-10 was at the top; ten rows of 20px went in above it.
    expect(el.scrollTop).toBe(400);
    expect(rows.items().find(item => item.start === 400)?.key).toBe('row-10');
    disconnect();
  });

  test('prepend near the end finishes the move at the refresh after the box grows', () => {
    let keys = Array.from({ length: 50 }, (_, i) => `row-${i}`);
    const rows = createVirtualizer({
      count: () => keys.length,
      estimate: () => 20,
      key: index => keys[index] ?? String(index),
    });
    // The box the adapter rendered: a framework sets it from `size()` one render later.
    let box = rows.size();
    const el = stub(document.createElement('div'), 100, () => box);
    document.body.append(el);
    const disconnect = rows.connect(el);
    el.scrollTop = 880;
    el.dispatchEvent(new Event('scroll'));
    rows.items();
    rows.prepend();
    keys = [...Array.from({ length: 10 }, (_, i) => `older-${i}`), ...keys];
    rows.refresh();
    // The box is still 1000px tall: the scroller stops at its end, 900.
    expect(el.scrollTop).toBe(900);
    box = rows.size();
    rows.refresh();
    expect(el.scrollTop).toBe(1080);
    // Done: a later refresh leaves the scroller alone.
    el.scrollTop = 500;
    el.dispatchEvent(new Event('scroll'));
    rows.refresh();
    expect(el.scrollTop).toBe(500);
    disconnect();
  });

  test('a scroll between the refreshes drops the unfinished move', () => {
    let keys = Array.from({ length: 50 }, (_, i) => `row-${i}`);
    const rows = createVirtualizer({
      count: () => keys.length,
      estimate: () => 20,
      key: index => keys[index] ?? String(index),
    });
    let box = rows.size();
    const el = stub(document.createElement('div'), 100, () => box);
    document.body.append(el);
    const disconnect = rows.connect(el);
    el.scrollTop = 880;
    el.dispatchEvent(new Event('scroll'));
    rows.items();
    rows.prepend();
    keys = [...Array.from({ length: 10 }, (_, i) => `older-${i}`), ...keys];
    rows.refresh();
    box = rows.size();
    el.scrollTop = 300;
    el.dispatchEvent(new Event('scroll'));
    rows.refresh();
    expect(el.scrollTop).toBe(300);
    disconnect();
  });

  test('without prepend, rows added above move what is in view', () => {
    let keys = Array.from({ length: 50 }, (_, i) => `row-${i}`);
    const rows = createVirtualizer({
      count: () => keys.length,
      estimate: () => 20,
      key: index => keys[index] ?? String(index),
    });
    const el = stub(document.createElement('div'), 100, () => rows.size());
    document.body.append(el);
    const disconnect = rows.connect(el);
    el.scrollTop = 200;
    el.dispatchEvent(new Event('scroll'));
    keys = [...Array.from({ length: 10 }, (_, i) => `older-${i}`), ...keys];
    rows.refresh();
    expect(el.scrollTop).toBe(200);
    disconnect();
  });
});
