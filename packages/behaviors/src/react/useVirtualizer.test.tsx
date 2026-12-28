import { useEffect, useLayoutEffect } from 'react';

import { describe, expect, rs, test } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import type { Virtualizer } from '../behaviors/lists/virtualizer';
import { useVirtualizer } from './useVirtualizer';

/** Gives the element a fixed 100px viewport and a settable scrollTop, as jsdom has no layout. */
function stub(el: HTMLElement) {
  let top = 0;
  Object.defineProperties(el, {
    clientHeight: { configurable: true, get: () => 100 },
    clientWidth: { configurable: true, get: () => 300 },
    scrollTop: {
      configurable: true,
      get: () => top,
      set: (value: number) => {
        top = value;
      },
    },
  });
}

function List({ onVirtualizer }: { onVirtualizer?: (virtualizer: Virtualizer) => void }) {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => 1000,
    estimate: () => 20,
    overscan: 2,
  });
  useEffect(() => {
    onVirtualizer?.(virtualizer);
  }, [onVirtualizer, virtualizer]);
  const connect = (el: HTMLDivElement) => {
    stub(el);
    return virtualizer.connect(el);
  };
  return (
    <div data-testid='scroller' ref={connect}>
      <div data-testid='sizer' data-size={size}>
        {items.map(item => (
          <div data-testid='row' data-index={item.index} key={item.key} />
        ))}
      </div>
    </div>
  );
}

const indexes = () => screen.queryAllByTestId('row').map(row => Number(row.dataset.index));

describe('useVirtualizer', () => {
  test("re-renders a compiled consumer's rows on scroll", () => {
    render(<List />);
    expect(screen.getByTestId('sizer').dataset.size).toBe('20000');
    expect(indexes()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    const el = screen.getByTestId('scroller');
    act(() => {
      el.scrollTop = 1000;
      el.dispatchEvent(new Event('scroll'));
    });
    expect(indexes()[0]).toBe(48);
    expect(indexes().at(-1)).toBe(56);
  });

  test('size follows a count that grows while the window stays the same', () => {
    function Growing({ count }: { count: number }) {
      const { items, size, virtualizer } = useVirtualizer({
        count: () => count,
        estimate: () => 20,
        overscan: 2,
      });
      // The owner pattern: refresh after each commit, so after the new count lands (R90).
      useLayoutEffect(() => {
        virtualizer.refresh();
      });
      const connect = (el: HTMLDivElement) => {
        stub(el);
        return virtualizer.connect(el);
      };
      return (
        <div data-testid='scroller' ref={connect}>
          <div data-testid='sizer' data-size={size}>
            {items.map(item => (
              <div data-testid='row' data-index={item.index} key={item.key} />
            ))}
          </div>
        </div>
      );
    }
    const { rerender } = render(<Growing count={1000} />);
    expect(screen.getByTestId('sizer').dataset.size).toBe('20000');
    const before = indexes();
    rerender(<Growing count={1030} />);
    expect(indexes()).toEqual(before);
    expect(screen.getByTestId('sizer').dataset.size).toBe('20600');
  });

  test('ref={virtualizer.connect} disconnects on unmount', () => {
    function Plain({ onVirtualizer }: { onVirtualizer: (virtualizer: Virtualizer) => void }) {
      const { items, virtualizer } = useVirtualizer({ count: () => 1000, estimate: () => 20 });
      useEffect(() => {
        onVirtualizer(virtualizer);
      }, [onVirtualizer, virtualizer]);
      return (
        <div data-testid='scroller' ref={virtualizer.connect}>
          {items.map(item => (
            <div data-testid='row' key={item.key} />
          ))}
        </div>
      );
    }
    // Count the scroll listeners each element holds, as the DOM can't list them.
    const held = new Map<EventTarget, number>();
    const add = EventTarget.prototype.addEventListener;
    const remove = EventTarget.prototype.removeEventListener;
    const adds = rs.spyOn(EventTarget.prototype, 'addEventListener').mockImplementation(function (
      this: EventTarget,
      ...args: Parameters<EventTarget['addEventListener']>
    ) {
      if (args[0] === 'scroll') held.set(this, (held.get(this) ?? 0) + 1);
      add.apply(this, args);
    });
    const removes = rs
      .spyOn(EventTarget.prototype, 'removeEventListener')
      .mockImplementation(function (
        this: EventTarget,
        ...args: Parameters<EventTarget['removeEventListener']>
      ) {
        if (args[0] === 'scroll') held.set(this, (held.get(this) ?? 0) - 1);
        remove.apply(this, args);
      });
    try {
      let captured: Virtualizer | undefined;
      const onVirtualizer = (virtualizer: Virtualizer) => {
        captured = virtualizer;
      };
      const { unmount } = render(<Plain onVirtualizer={onVirtualizer} />);
      const el = screen.getByTestId('scroller');
      stub(el);
      const listener = rs.fn();
      captured?.subscribe(listener);
      act(() => {
        el.scrollTop = 400;
        el.dispatchEvent(new Event('scroll'));
      });
      expect(listener).toHaveBeenCalledTimes(1);
      expect(held.get(el)).toBe(1);

      unmount();
      expect(held.get(el)).toBe(0);
    } finally {
      adds.mockRestore();
      removes.mockRestore();
    }
  });
});
