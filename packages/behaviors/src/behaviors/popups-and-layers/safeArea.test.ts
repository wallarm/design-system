import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import { createSafeArea } from './safeArea';

const popupAt = ({
  left,
  right,
  top,
  bottom,
}: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>) => {
  const el = document.createElement('div');
  el.getBoundingClientRect = () => new DOMRect(left, top, right - left, bottom - top);
  return el;
};
const right = () => popupAt({ left: 200, right: 300, top: 0, bottom: 200 });
const noop = rs.fn();

beforeEach(() => {
  rs.useFakeTimers();
});
afterEach(() => {
  rs.useRealTimers();
});

describe('createSafeArea', () => {
  it('a move inside the triangle toward the popup is contained', () => {
    const area = createSafeArea();
    area.start({ x: 100, y: 100 }, right());
    expect(area.contains({ x: 150, y: 100 }, noop)).toBe(true);
  });

  it('a move outside the triangle is not', () => {
    const area = createSafeArea();
    area.start({ x: 100, y: 100 }, right());
    expect(area.contains({ x: 150, y: 300 }, noop)).toBe(false);
  });

  it('a move away from the popup is not, even inside the triangle', () => {
    const area = createSafeArea();
    area.start({ x: 100, y: 100 }, right());
    expect(area.contains({ x: 120, y: 100 }, noop)).toBe(true);
    expect(area.contains({ x: 110, y: 100 }, noop)).toBe(false);
  });

  it('a quick diagonal path across a sibling stays contained', () => {
    const area = createSafeArea();
    // Trigger item centre, popup beside it; the sibling sits below the trigger.
    area.start({ x: 100, y: 40 }, right());
    for (const point of [
      { x: 120, y: 60 },
      { x: 140, y: 80 },
      { x: 160, y: 100 },
      { x: 180, y: 120 },
    ]) {
      expect(area.contains(point, noop)).toBe(true);
      rs.advanceTimersByTime(20);
    }
  });

  it('resting inside calls onRest after restTimeout (default 100), then active() is false', () => {
    const area = createSafeArea();
    const onRest = rs.fn();
    area.start({ x: 100, y: 100 }, right());
    expect(area.contains({ x: 150, y: 100 }, onRest)).toBe(true);
    rs.advanceTimersByTime(99);
    expect(onRest).not.toHaveBeenCalled();
    expect(area.active()).toBe(true);
    rs.advanceTimersByTime(1);
    expect(onRest).toHaveBeenCalledTimes(1);
    expect(area.active()).toBe(false);
    expect(area.contains({ x: 160, y: 100 }, onRest)).toBe(false);
  });

  it('a move before the timeout restarts it', () => {
    const area = createSafeArea();
    const onRest = rs.fn();
    area.start({ x: 100, y: 100 }, right());
    area.contains({ x: 150, y: 100 }, onRest);
    rs.advanceTimersByTime(80);
    area.contains({ x: 160, y: 100 }, onRest);
    rs.advanceTimersByTime(80);
    expect(onRest).not.toHaveBeenCalled();
  });

  it('restTimeout is configurable', () => {
    const area = createSafeArea({ restTimeout: 300 });
    const onRest = rs.fn();
    area.start({ x: 100, y: 100 }, right());
    area.contains({ x: 150, y: 100 }, onRest);
    rs.advanceTimersByTime(299);
    expect(onRest).not.toHaveBeenCalled();
    rs.advanceTimersByTime(1);
    expect(onRest).toHaveBeenCalled();
  });

  it('stop() clears it', () => {
    const area = createSafeArea();
    const onRest = rs.fn();
    area.start({ x: 100, y: 100 }, right());
    area.contains({ x: 150, y: 100 }, onRest);
    area.stop();
    rs.advanceTimersByTime(500);
    expect(onRest).not.toHaveBeenCalled();
    expect(area.active()).toBe(false);
    expect(area.contains({ x: 160, y: 100 }, onRest)).toBe(false);
  });

  it('a popup on the left mirrors the near edge', () => {
    const area = createSafeArea();
    area.start({ x: 300, y: 100 }, popupAt({ left: 0, right: 100, top: 0, bottom: 200 }));
    expect(area.contains({ x: 200, y: 100 }, noop)).toBe(true);
    expect(area.contains({ x: 200, y: 400 }, noop)).toBe(false);
  });

  it("along 'y' uses top/bottom", () => {
    const area = createSafeArea();
    area.start({ x: 100, y: 100 }, popupAt({ left: 0, right: 200, top: 200, bottom: 300 }), 'y');
    expect(area.contains({ x: 100, y: 150 }, noop)).toBe(true);
    expect(area.contains({ x: 500, y: 150 }, noop)).toBe(false);
  });
});
