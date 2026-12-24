// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/virtualizer-jump.test.ts (0bd6b25e), then virtualizer-resize.test.ts (527002e9).
import { afterEach, expect, rs, test } from '@rstest/core';

import { defined } from '../../tests/dom';
import { createVirtualizer } from './virtualizer';

let cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.forEach(cleanup => cleanup());
  cleanups = [];
  observers.length = 0;
  rs.unstubAllGlobals();
  document.body.innerHTML = '';
});

// A 720px scroller whose scroll position can be set, as jsdom has no layout.
function scroller(contentSize: () => number, horizontal = false) {
  const el = document.createElement('div');
  let at = 0;
  const [client, scrollSize, position] = horizontal
    ? ['clientWidth', 'scrollWidth', 'scrollLeft']
    : ['clientHeight', 'scrollHeight', 'scrollTop'];
  Object.defineProperties(el, {
    [client]: { get: () => 720 },
    [scrollSize]: { get: () => Math.max(720, contentSize()) },
    [position]: {
      get: () => at,
      set: (value: number) => {
        at = Math.max(0, Math.min(value, contentSize() - 720));
      },
    },
  });
  // A smooth scroll only notes where it's headed, and the test moves it.
  el.scrollTo = (options?: ScrollToOptions | number) => {
    if (typeof options !== 'object') throw new Error('scrollTo(x, y) is not mocked');
    const to = (horizontal ? options.left : options.top) ?? at;
    const view = defined(el.ownerDocument.defaultView, 'window');
    if (
      options.behavior === 'smooth' ||
      (options.behavior !== 'instant' && view.getComputedStyle(el).scrollBehavior === 'smooth')
    ) {
      el.dataset.smoothTo = String(to);
    } else {
      Object.assign(el, { [position]: to });
    }
  };
  document.body.append(el);
  return el;
}

// Rows estimated at 64px that measure 100px, each rendered as it shows.
function setup() {
  const rows = createVirtualizer({ count: () => 1000, estimate: () => 64 });
  const el = scroller(() => rows.size());
  cleanups.push(rows.connect(el));
  const rendered = new Map<number, HTMLElement>();
  const render = () => {
    let next = rows.items().find(({ index }) => !rendered.has(index));
    while (next) {
      const row = document.createElement('div');
      row.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
      rendered.set(next.index, row);
      cleanups.push(rows.measure(next.index, row));
      next = rows.items().find(({ index }) => !rendered.has(index));
    }
  };
  const scrollTo = (top: number) => {
    el.scrollTop = top;
    el.dispatchEvent(new Event('scroll'));
    render();
  };
  render();
  return { rows, el, render, scrollTo };
}

// Renders the rows not rendered yet, by key, each 100px.
function renderRows(rows: ReturnType<typeof createVirtualizer>, rendered: Set<string>) {
  let next = rows.items().find(({ key }) => !rendered.has(key));
  while (next) {
    const row = document.createElement('div');
    row.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    rendered.add(next.key);
    cleanups.push(rows.measure(next.index, row));
    next = rows.items().find(({ key }) => !rendered.has(key));
  }
}

const scrollTo = (el: HTMLElement, top: number) => {
  el.scrollTop = top;
  el.dispatchEvent(new Event('scroll'));
};

const topOf = (rows: ReturnType<typeof createVirtualizer>, index: number) =>
  defined(
    rows.items().find(item => item.index === index),
    `row ${index}`,
  ).start;

test('rows measured after a jump leave the scroller where the jump put it', () => {
  const { el, scrollTo } = setup();
  scrollTo(2500);
  expect(el.scrollTop).toBe(2500);
});

test('rows measured above the fold while scrolling back up keep the rows in view still', () => {
  const { rows, el, scrollTo } = setup();
  scrollTo(2500);
  const shown = defined(
    rows.items().find(item => item.start >= el.scrollTop),
    'a row in view',
  );
  const before = shown.start - el.scrollTop;
  scrollTo(el.scrollTop - 200);
  expect(el.scrollTop).toBeGreaterThan(2300);
  expect(topOf(rows, shown.index) - el.scrollTop).toBe(before + 200);
});

test('scrollToIndex keeps its row at the top as the rows above it measure', () => {
  const { rows, el, render } = setup();
  rows.scrollToIndex(500, { align: 'start' });
  render();
  expect(topOf(rows, 500)).toBe(el.scrollTop);
});

test("a measured row above the fold that resizes after a jump moves the scroller, and the rows measured after it don't", () => {
  const rows = createVirtualizer({ count: () => 1000, estimate: () => 64 });
  const el = scroller(() => rows.size());
  cleanups.push(rows.connect(el));
  el.scrollTop = 2500;
  el.dispatchEvent(new Event('scroll'));
  const above = defined(rows.items()[0], 'the first row').index;
  let height = 100;
  const row = document.createElement('div');
  row.getBoundingClientRect = () => new DOMRect(0, 0, 300, height);
  cleanups.push(rows.measure(above, row));
  expect(el.scrollTop).toBe(2500);
  height = 150;
  cleanups.push(rows.measure(above, row));
  expect(el.scrollTop).toBe(2550);
  const measured = new Set([above]);
  let next = rows.items().find(({ index }) => !measured.has(index));
  while (next) {
    const other = document.createElement('div');
    other.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
    measured.add(next.index);
    cleanups.push(rows.measure(next.index, other));
    next = rows.items().find(({ index }) => !measured.has(index));
  }
  expect(el.scrollTop).toBe(2550);
});

test('rows measured at a position restored before connect leave the scroller there', () => {
  const rows = createVirtualizer({ count: () => 1000, estimate: () => 64 });
  const el = scroller(() => rows.size());
  el.scrollTop = 2500;
  cleanups.push(rows.connect(el));
  renderRows(rows, new Set());
  expect(el.scrollTop).toBe(2500);
});

test('rows a filter puts in view are new, so a scroll among them still lands where it was put', () => {
  let keys = Array.from({ length: 1000 }, (_, index) => `a${index}`);
  const rows = createVirtualizer({
    count: () => keys.length,
    estimate: () => 64,
    key: index => keys[index] ?? '',
  });
  const el = scroller(() => rows.size());
  cleanups.push(rows.connect(el));
  const rendered = new Set<string>();
  scrollTo(el, 2500);
  renderRows(rows, rendered);
  keys = keys.map(key => key.replace('a', 'b'));
  rows.refresh();
  scrollTo(el, 2400);
  renderRows(rows, rendered);
  expect(el.scrollTop).toBe(2400);
});

test('a smooth scrollToIndex keeps its row at the top through a large step on the way', () => {
  const rows = createVirtualizer({ count: () => 1000, estimate: () => 64 });
  const el = scroller(() => rows.size());
  cleanups.push(rows.connect(el));
  const rendered = new Set<string>();
  renderRows(rows, rendered);
  rows.scrollToIndex(500, { align: 'start', behavior: 'smooth' });
  const target = Number(el.dataset.smoothTo);
  scrollTo(el, target / 2);
  scrollTo(el, target);
  renderRows(rows, rendered);
  expect(topOf(rows, 500)).toBe(el.scrollTop);
});

test("a scrollToIndex that can't go past the end leaves a later jump a jump", () => {
  const rows = createVirtualizer({ count: () => 1000, estimate: () => 64 });
  const el = scroller(() => rows.size());
  cleanups.push(rows.connect(el));
  const rendered = new Set<string>();
  while (el.scrollTop < rows.size() - 720) {
    scrollTo(el, rows.size() - 720);
    renderRows(rows, rendered);
  }
  const bottom = el.scrollTop;
  rows.scrollToIndex(999, { align: 'start' });
  expect(el.scrollTop).toBe(bottom);
  scrollTo(el, 2500);
  renderRows(rows, rendered);
  expect(el.scrollTop).toBe(2500);
});

test("a smooth scrollToIndex from a row's own key handler keeps its row at the top", () => {
  const rows = createVirtualizer({ count: () => 1000, estimate: () => 64 });
  const el = scroller(() => rows.size());
  cleanups.push(rows.connect(el));
  const rendered = new Set<string>();
  renderRows(rows, rendered);
  const row = el.appendChild(document.createElement('div'));
  row.addEventListener('keydown', () =>
    rows.scrollToIndex(500, { align: 'start', behavior: 'smooth' }),
  );
  row.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  const target = Number(el.dataset.smoothTo);
  scrollTo(el, target / 2);
  scrollTo(el, target);
  renderRows(rows, rendered);
  expect(topOf(rows, 500)).toBe(el.scrollTop);
});

test("a scrollToIndex the scroller's scroll-behavior makes smooth keeps its row at the top", () => {
  const rows = createVirtualizer({ count: () => 1000, estimate: () => 64 });
  const el = scroller(() => rows.size());
  const view = defined(el.ownerDocument.defaultView, 'window');
  const computed = view.getComputedStyle.bind(view);
  const spy = rs.spyOn(view, 'getComputedStyle').mockImplementation(target => {
    const style = computed(target);
    if (target === el) Object.defineProperty(style, 'scrollBehavior', { value: 'smooth' });
    return style;
  });
  cleanups.push(() => spy.mockRestore());
  cleanups.push(rows.connect(el));
  const rendered = new Set<string>();
  renderRows(rows, rendered);
  rows.scrollToIndex(500, { align: 'start' });
  const target = Number(el.dataset.smoothTo);
  expect(target).toBeGreaterThan(0);
  scrollTo(el, target / 2);
  scrollTo(el, target);
  renderRows(rows, rendered);
  expect(topOf(rows, 500)).toBe(el.scrollTop);
});

test('a smooth scrollToIndex whose scroll ends short of its row leaves a later jump a jump', () => {
  const rows = createVirtualizer({ count: () => 1000, estimate: () => 64 });
  const el = scroller(() => rows.size());
  cleanups.push(rows.connect(el));
  const rendered = new Set<string>();
  renderRows(rows, rendered);
  rows.scrollToIndex(500, { align: 'start', behavior: 'smooth' });
  scrollTo(el, Number(el.dataset.smoothTo) / 2);
  el.dispatchEvent(new Event('scrollend'));
  scrollTo(el, 2500);
  renderRows(rows, rendered);
  expect(el.scrollTop).toBe(2500);
});

test("a horizontal scrollToIndex that can't go past the end leaves a later jump a jump", () => {
  const rows = createVirtualizer({
    count: () => 1000,
    estimate: () => 64,
    horizontal: true,
  });
  const el = scroller(() => rows.size(), true);
  cleanups.push(rows.connect(el));
  const rendered = new Set<string>();
  const scrollLeft = (left: number) => {
    el.scrollLeft = left;
    el.dispatchEvent(new Event('scroll'));
    renderRows(rows, rendered);
  };
  while (el.scrollLeft < rows.size() - 720) {
    scrollLeft(rows.size() - 720);
  }
  const end = el.scrollLeft;
  rows.scrollToIndex(999, { align: 'start' });
  expect(el.scrollLeft).toBe(end);
  scrollLeft(2500);
  expect(el.scrollLeft).toBe(2500);
});

const observers: {
  notify: ResizeObserverCallback;
  targets: Set<Element>;
  observer: ResizeObserver;
}[] = [];

class FakeResizeObserver implements ResizeObserver {
  #entry: (typeof observers)[number];
  constructor(notify: ResizeObserverCallback) {
    this.#entry = { notify, targets: new Set(), observer: this };
    observers.push(this.#entry);
  }
  observe(target: Element) {
    this.#entry.targets.add(target);
  }
  unobserve(target: Element) {
    this.#entry.targets.delete(target);
  }
  disconnect() {
    this.#entry.targets.clear();
  }
}

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

function resized(target: Element) {
  const { notify, observer } = defined(
    observers.find(({ targets }) => targets.has(target)),
    'its observer',
  );
  const box = target.getBoundingClientRect();
  const size = [{ inlineSize: box.width, blockSize: box.height }];
  const entry: ResizeObserverEntry = {
    target,
    contentRect: box,
    borderBoxSize: size,
    contentBoxSize: size,
    devicePixelContentBoxSize: size,
  };
  notify([entry], observer);
}

test("a row that resizes is recorded in the next frame, not inside the observer's callback", async () => {
  rs.stubGlobal('ResizeObserver', FakeResizeObserver);
  const rows = createVirtualizer({ count: () => 100, estimate: () => 20 });
  const el = document.createElement('div');
  Object.defineProperty(el, 'clientHeight', { get: () => 100 });
  document.body.append(el);
  cleanups.push(rows.connect(el));
  let height = 20;
  const row = document.createElement('div');
  row.getBoundingClientRect = () => new DOMRect(0, 0, 300, height);
  cleanups.push(rows.measure(0, row));
  const listener = rs.fn();
  cleanups.push(rows.subscribe(listener));
  height = 50;
  resized(row);
  await Promise.resolve();
  expect(listener).not.toHaveBeenCalled();
  await frame();
  expect(listener).toHaveBeenCalledTimes(1);
  expect(rows.items()[1]?.start).toBe(50);
});
