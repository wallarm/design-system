// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The geometry and wheel cases come from `packages/core/test/scroll-area.test.ts`, with Zag's
// constants (min thumb 20, strict overflow, no clamp: the browser clamps); the at-sides cases pin
// Zag's `getScrollSides`.
import { describe, expect, test } from '@rstest/core';

import {
  draggedPosition,
  jumpPosition,
  MIN_THUMB_SIZE,
  overflows,
  scrollSides,
  thumbGeometry,
  wheelPixels,
} from './scrollAreaModel';

const list = { position: 0, client: 200, scroll: 1000 };

describe('scroll area geometry', () => {
  test('a thumb is as long as the visible share of the track', () => {
    expect(thumbGeometry(list, 200)).toEqual({ size: 40, offset: 0 });
    // Zag sizes from the shorter of the track and the viewport.
    expect(thumbGeometry(list, 400).size).toBe(40);
  });

  test('a thumb moves along the rest of the track as the content scrolls', () => {
    expect(thumbGeometry({ ...list, position: 400 }, 200).offset).toBe(80);
    expect(thumbGeometry({ ...list, position: 800 }, 200).offset).toBe(160);
  });

  test('a thumb never shrinks below 20 px, and still reaches the end', () => {
    expect(MIN_THUMB_SIZE).toBe(20);
    const long = { position: 99_800, client: 200, scroll: 100_000 };
    expect(thumbGeometry(long, 200)).toEqual({ size: 20, offset: 180 });
    expect(thumbGeometry(long, 200, 30).size).toBe(30);
  });

  test('a rubber band past either end keeps the thumb in the track', () => {
    expect(thumbGeometry({ ...list, position: -50 }, 200).offset).toBe(0);
    expect(thumbGeometry({ ...list, position: 900 }, 200).offset).toBe(160);
  });

  test('content that fits keeps the minimum thumb at the start (Zag)', () => {
    expect(thumbGeometry({ position: 0, client: 200, scroll: 200 }, 200)).toEqual({
      size: 20,
      offset: 0,
    });
    expect(thumbGeometry(list, 0)).toEqual({ size: 0, offset: 0 });
  });

  test('dragging the thumb scrolls as far along the content as along the track', () => {
    expect(draggedPosition(0, 80, list, 200, 40)).toBe(400);
    expect(draggedPosition(0, 50, list, 200, 40)).toBe(250);
    // No clamp: the browser clamps scrollTop (Zag).
    expect(draggedPosition(400, -1000, list, 200, 40)).toBe(-4600);
  });

  test("a thumb as long as its track doesn't move or divide by zero", () => {
    const fits = { position: 0, client: 200, scroll: 200 };
    expect(draggedPosition(10, 50, fits, 200, 200)).toBe(10);
    expect(jumpPosition(50, fits, 200, 200)).toBe(0);
  });

  test('a point on the track centres the thumb there', () => {
    expect(jumpPosition(100, list, 200, 40)).toBe(400);
    expect(jumpPosition(20, list, 200, 40)).toBe(0);
    expect(jumpPosition(180, list, 200, 40)).toBe(800);
  });

  test('overflow is strict: a viewport exactly as long as its content does not overflow', () => {
    expect(overflows(200, 200)).toBe(false);
    expect(overflows(200, 200.4)).toBe(true);
    expect(overflows(200, 1000)).toBe(true);
  });
});

describe('scroll sides (Zag getScrollSides)', () => {
  const el = (over: Partial<Record<string, number>>) => ({
    scrollTop: 0,
    scrollLeft: 0,
    scrollHeight: 1000,
    scrollWidth: 200,
    clientHeight: 200,
    clientWidth: 200,
    ...over,
  });

  test('at the top, within 1 px, and at the bottom', () => {
    expect(scrollSides(el({}), false)).toEqual({
      top: true,
      bottom: false,
      left: false,
      right: false,
    });
    expect(scrollSides(el({ scrollTop: 1 }), false).top).toBe(true);
    expect(scrollSides(el({ scrollTop: 2 }), false).top).toBe(false);
    expect(scrollSides(el({ scrollTop: 799 }), false).bottom).toBe(true);
    expect(scrollSides(el({ scrollTop: 797 }), false).bottom).toBe(false);
  });

  test('an axis overflowing by 1 px or less gets neither side', () => {
    expect(scrollSides(el({ scrollHeight: 201 }), false)).toEqual({
      top: false,
      bottom: false,
      left: false,
      right: false,
    });
  });

  test('left to right, scrollLeft 0 is the left edge', () => {
    const wide = el({ scrollHeight: 200, scrollWidth: 1000 });
    expect(scrollSides(wide, false)).toMatchObject({ left: true, right: false });
    expect(scrollSides({ ...wide, scrollLeft: 800 }, false)).toMatchObject({
      left: false,
      right: true,
    });
  });

  test('right to left, scrollLeft runs negative from the right edge', () => {
    const wide = el({ scrollHeight: 200, scrollWidth: 1000 });
    expect(scrollSides(wide, true)).toMatchObject({ left: false, right: true });
    expect(scrollSides({ ...wide, scrollLeft: -800 }, true)).toMatchObject({
      left: true,
      right: false,
    });
    expect(scrollSides({ ...wide, scrollLeft: -400 }, true)).toMatchObject({
      left: false,
      right: false,
    });
  });
});

describe('wheel deltas', () => {
  test('a Firefox wheel in lines or pages scrolls as far as one in pixels', () => {
    expect(wheelPixels(3, 1, 16, 200)).toBe(48);
    expect(wheelPixels(1, 2, 16, 200)).toBe(200);
    expect(wheelPixels(53, 0, 16, 200)).toBe(53);
  });
});
