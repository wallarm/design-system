import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, renderHook } from '@testing-library/react';

import type { AccessibleName } from '../../utils/accessibleName';
import { useScrollEdges, type UseScrollEdgesOptions } from '../useScrollEdges';

let frames: FrameRequestCallback[] = [];
let onResize: ResizeObserverCallback = () => {};
const disconnect = rs.fn();
const observe = rs.fn();
const observer: ResizeObserver = { observe, unobserve: rs.fn(), disconnect };

const flush = () =>
  act(() => {
    const pending = frames;
    frames = [];
    for (const callback of pending) callback(0);
  });

const viewport = () => {
  const element = document.createElement('div');
  Object.defineProperties(element, {
    clientWidth: { configurable: true, value: 100 },
    scrollWidth: { configurable: true, value: 300 },
    clientHeight: { configurable: true, value: 100 },
    scrollHeight: { configurable: true, value: 400 },
  });
  document.body.append(element);
  return element;
};

beforeEach(() => {
  frames = [];
  rs.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    frames.push(callback);
    return frames.length;
  });
  rs.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
  rs.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        onResize = callback;
      }
      observe = observe;
      unobserve = observer.unobserve;
      disconnect = disconnect;
    },
  );
});

afterEach(() => {
  rs.restoreAllMocks();
  rs.unstubAllGlobals();
  rs.clearAllMocks();
  document.body.replaceChildren();
});

describe('useScrollEdges', () => {
  it('measures horizontal start, middle and fractional end with batched scroll events', () => {
    const element = viewport();
    const { result } = renderHook(() => useScrollEdges({ current: element }));
    flush();
    expect(result.current).toEqual({ hasOverflow: true, atStart: true, atEnd: false });
    act(() => {
      element.scrollLeft = 50;
      fireEvent.scroll(element);
      fireEvent.scroll(element);
    });
    expect(frames).toHaveLength(1);
    flush();
    expect(result.current).toEqual({ hasOverflow: true, atStart: false, atEnd: false });
    act(() => {
      element.scrollLeft = 199.5;
      fireEvent.scroll(element);
    });
    flush();
    expect(result.current.atEnd).toBe(true);
  });

  it('handles the vertical axis and clamps overscroll', () => {
    const element = viewport();
    const ref = { current: element };
    const { result } = renderHook(() => useScrollEdges(ref, { axis: 'y' }));
    flush();
    act(() => {
      element.scrollTop = 400;
      fireEvent.scroll(element);
    });
    flush();
    expect(result.current).toEqual({ hasOverflow: true, atStart: false, atEnd: true });
    act(() => {
      element.scrollTop = -10;
      fireEvent.scroll(element);
    });
    flush();
    expect(result.current.atStart).toBe(true);
  });

  it('measures inline edges in RTL', () => {
    const element = viewport();
    element.style.direction = 'rtl';
    const ref = { current: element };
    const { result } = renderHook(() => useScrollEdges(ref));
    flush();
    expect(result.current.atStart).toBe(true);
    act(() => {
      element.scrollLeft = -200;
      fireEvent.scroll(element);
    });
    flush();
    expect(result.current.atEnd).toBe(true);
  });

  it('remeasures content resize and replacement, including when overflow disappears', async () => {
    const element = viewport();
    const ref = { current: element };
    const { result } = renderHook(() => useScrollEdges(ref));
    flush();
    Object.defineProperty(element, 'scrollWidth', { value: 100 });
    act(() => onResize([], observer));
    flush();
    expect(result.current).toEqual({ hasOverflow: false, atStart: true, atEnd: true });
    const child = document.createElement('div');
    await act(async () => {
      element.append(child);
    });
    expect(observe).toHaveBeenCalledWith(child);
    flush();
  });

  it('does not observe while disabled and disconnects and cancels work on unmount', () => {
    const element = viewport();
    const ref = { current: element };
    const remove = rs.spyOn(element, 'removeEventListener');
    const { result, rerender, unmount } = renderHook(
      (options: UseScrollEdgesOptions) => useScrollEdges(ref, options),
      { initialProps: { enabled: false } },
    );
    expect(observe).not.toHaveBeenCalled();
    rerender({ enabled: true });
    flush();
    expect(result.current.hasOverflow).toBe(true);
    rerender({ enabled: false });
    expect(result.current.hasOverflow).toBe(false);
    rerender({ enabled: true });
    unmount();
    expect(disconnect).toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
    expect(frames).toHaveLength(0);
  });

  it('stays idle with no mounted viewport', () => {
    const { result } = renderHook(() => useScrollEdges({ current: null }));
    expect(result.current).toEqual({ hasOverflow: false, atStart: true, atEnd: true });
    expect(observe).not.toHaveBeenCalled();
  });
});

// Compile-time contract for the shared type: either name works, neither does not.
const label: AccessibleName = { 'aria-label': 'Actions' };
const labelled: AccessibleName = { 'aria-labelledby': 'actions-heading' };
// @ts-expect-error An accessible name is required.
const unnamed: AccessibleName = {};
it('accepts either accessible name', () => {
  expect(label['aria-label']).toBe('Actions');
  expect(labelled['aria-labelledby']).toBe('actions-heading');
  expect(unnamed).toEqual({});
});
