import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { renderHook } from '@testing-library/react';

import { useScrollEdge } from '../useScrollEdge';

interface FakeEl {
  scrollTop: number;
  clientHeight: number;
  scrollHeight: number;
  addEventListener: (t: string, cb: (e: Event) => void) => void;
  removeEventListener: () => void;
  fire: () => void;
}

const makeEl = (init: Partial<FakeEl> = {}): FakeEl => {
  let handler: ((e: Event) => void) | null = null;
  return {
    scrollTop: 0,
    clientHeight: 100,
    scrollHeight: 1000,
    ...init,
    addEventListener: (_t, cb) => {
      handler = cb;
    },
    removeEventListener: () => {
      handler = null;
    },
    fire: () => handler?.(new Event('scroll')),
  };
};

describe('useScrollEdge', () => {
  beforeEach(() => {
    rs.spyOn(Date, 'now').mockReturnValue(10_000);
  });
  afterEach(() => {
    rs.restoreAllMocks();
  });

  it('fires onReached for the end edge when near the bottom', () => {
    const el = makeEl({ scrollTop: 850 });
    const onReached = rs.fn();
    renderHook(() =>
      useScrollEdge({
        edge: 'end',
        mode: 'container',
        scrollRef: { current: el as unknown as HTMLElement },
        onReached,
        threshold: 200,
      }),
    );
    expect(onReached).toHaveBeenCalledTimes(1);
  });

  it('fires onReached for the start edge when near the top', () => {
    const el = makeEl({ scrollTop: 50 });
    const onReached = rs.fn();
    renderHook(() =>
      useScrollEdge({
        edge: 'start',
        mode: 'container',
        scrollRef: { current: el as unknown as HTMLElement },
        onReached,
        threshold: 200,
      }),
    );
    expect(onReached).toHaveBeenCalledTimes(1);
  });

  it('re-arms only after scrolling past the threshold', () => {
    const el = makeEl({ scrollTop: 0 });
    const onReached = rs.fn();
    renderHook(() =>
      useScrollEdge({
        edge: 'start',
        mode: 'container',
        scrollRef: { current: el as unknown as HTMLElement },
        onReached,
        threshold: 200,
      }),
    );
    expect(onReached).toHaveBeenCalledTimes(1);

    el.scrollTop = 50;
    el.fire();
    expect(onReached).toHaveBeenCalledTimes(1);

    el.scrollTop = 500;
    el.fire();
    el.scrollTop = 0;
    rs.spyOn(Date, 'now').mockReturnValue(10_500);
    el.fire();
    expect(onReached).toHaveBeenCalledTimes(2);
  });

  it('re-arms when new rows arrive, so a jump straight to the new end fires again', () => {
    // A page loaded while at the end; the user then drags the scrollbar to the new end
    // without a scroll event in between that lands outside the threshold.
    const el = makeEl({ scrollTop: 850 });
    const onReached = rs.fn();
    const { rerender } = renderHook(
      ({ itemCount }) =>
        useScrollEdge({
          edge: 'end',
          mode: 'container',
          scrollRef: { current: el as unknown as HTMLElement },
          onReached,
          threshold: 200,
          itemCount,
        }),
      { initialProps: { itemCount: 50 } },
    );
    expect(onReached).toHaveBeenCalledTimes(1);

    rerender({ itemCount: 100 });
    el.scrollHeight = 2000;
    el.scrollTop = 1850;
    rs.spyOn(Date, 'now').mockReturnValue(10_500);
    el.fire();
    expect(onReached).toHaveBeenCalledTimes(2);
  });

  it('stays fired while the content grows without new rows (loading rows, measuring)', () => {
    const el = makeEl({ scrollTop: 850 });
    const onReached = rs.fn();
    renderHook(() =>
      useScrollEdge({
        edge: 'end',
        mode: 'container',
        scrollRef: { current: el as unknown as HTMLElement },
        onReached,
        threshold: 200,
        itemCount: 50,
      }),
    );
    expect(onReached).toHaveBeenCalledTimes(1);

    el.scrollHeight = 1200;
    el.scrollTop = 1050;
    rs.spyOn(Date, 'now').mockReturnValue(10_500);
    el.fire();
    expect(onReached).toHaveBeenCalledTimes(1);
  });

  it('does not fire while disabled', () => {
    const el = makeEl({ scrollTop: 0 });
    const onReached = rs.fn();
    renderHook(() =>
      useScrollEdge({
        edge: 'start',
        mode: 'container',
        scrollRef: { current: el as unknown as HTMLElement },
        onReached,
        threshold: 200,
        enabled: false,
      }),
    );
    el.fire();
    expect(onReached).not.toHaveBeenCalled();
  });

  it('respects the cooldown between fires', () => {
    const el = makeEl({ scrollTop: 0 });
    const onReached = rs.fn();
    renderHook(() =>
      useScrollEdge({
        edge: 'start',
        mode: 'container',
        scrollRef: { current: el as unknown as HTMLElement },
        onReached,
        threshold: 200,
      }),
    );
    expect(onReached).toHaveBeenCalledTimes(1);

    el.scrollTop = 500;
    el.fire();
    el.scrollTop = 0;
    el.fire();
    expect(onReached).toHaveBeenCalledTimes(1);
  });
  it('in window mode listens to the resolved scroll root, not the window', () => {
    // A micro-frontend host scrolls its content pane; the window never moves.
    const pane = makeEl({ scrollTop: 0 });
    const onReached = rs.fn();
    renderHook(() =>
      useScrollEdge({
        edge: 'end',
        mode: 'window',
        scrollRoot: pane as unknown as HTMLElement,
        onReached,
        threshold: 200,
      }),
    );
    expect(onReached).not.toHaveBeenCalled();

    pane.scrollTop = 850;
    pane.fire();
    expect(onReached).toHaveBeenCalledTimes(1);
  });
});
