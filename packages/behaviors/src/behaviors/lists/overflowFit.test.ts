import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { bindOverflowFit, itemsThatFit } from './overflowFit';

describe('itemsThatFit', () => {
  const row = { available: 300, gap: 4, overflow: 40 };

  it('end: all when they fit, else the first ones beside the overflow part', () => {
    expect(itemsThatFit({ ...row, widths: [100, 100, 90] })).toEqual([0, 1, 2]);
    expect(itemsThatFit({ ...row, widths: [100, 100, 100] })).toEqual([0, 1]);
  });

  it('start: the last ones', () => {
    expect(itemsThatFit({ ...row, widths: [100, 100, 100], from: 'start' })).toEqual([1, 2]);
  });

  it('min keeps items however narrow the row is', () => {
    expect(itemsThatFit({ ...row, available: 10, widths: [100, 100] })).toEqual([]);
    expect(itemsThatFit({ ...row, available: 10, widths: [100, 100], min: 1 })).toEqual([0]);
  });

  it('tolerance lets a row a pixel over still fit', () => {
    expect(itemsThatFit({ ...row, widths: [148, 148.5] })).toEqual([0]);
    expect(itemsThatFit({ ...row, widths: [148, 148.5], tolerance: 1 })).toEqual([0, 1]);
  });

  it('middle: drops the items nearest the center, keeping the first and the last', () => {
    const widths = [60, 60, 60, 60, 60, 60];
    expect(itemsThatFit({ ...row, gap: 0, widths, from: 'middle' })).toEqual([0, 1, 4, 5]);
    expect(itemsThatFit({ ...row, gap: 0, available: 100, widths, from: 'middle' })).toEqual([
      0, 5,
    ]);
  });

  it('middle: keeps the whole row when folding would not make it narrower (AS-1205)', () => {
    // The middle item is narrower than the "…" that would replace it.
    expect(
      itemsThatFit({
        available: 200,
        gap: 0,
        overflow: 30,
        widths: [100, 10, 100],
        from: 'middle',
      }),
    ).toEqual([0, 1, 2]);
  });
});

describe('bindOverflowFit', () => {
  const original = globalThis.ResizeObserver;
  afterEach(() => {
    globalThis.ResizeObserver = original;
    rs.useRealTimers();
  });

  it('reports what fits after the observer measures, and null when all fit', () => {
    rs.useFakeTimers();
    let callback: ResizeObserverCallback = () => undefined;
    class Observer implements ResizeObserver {
      constructor(next: ResizeObserverCallback) {
        callback = next;
      }
      observe = () => undefined;
      unobserve = () => undefined;
      disconnect = () => undefined;
    }
    globalThis.ResizeObserver = Observer;
    const container = document.createElement('div');
    const items = [0, 1, 2].map(() => container.appendChild(document.createElement('span')));
    const report = rs.fn();
    const unbind = bindOverflowFit(container, { items: () => items, report });
    const entry = (target: Element, inlineSize: number): ResizeObserverEntry => {
      const size = [{ inlineSize, blockSize: 0 }];
      return {
        target,
        contentBoxSize: size,
        borderBoxSize: size,
        devicePixelContentBoxSize: size,
        contentRect: new DOMRect(0, 0, inlineSize, 0),
      };
    };
    const observer = new Observer(callback);
    callback([entry(container, 250), ...items.map(item => entry(item, 100))], observer);
    rs.advanceTimersByTime(20);
    expect(report).toHaveBeenLastCalledWith([0, 1]);
    callback([entry(container, 400)], observer);
    rs.advanceTimersByTime(20);
    expect(report).toHaveBeenLastCalledWith(null);
    unbind();
  });
});
