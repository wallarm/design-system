import { useLayoutEffect, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { VirtualRows } from '../lib/virtual';
import { stubScrollers } from '../testing/stubScrollers';

const keyAt = (index: number) => `row-${index}`;
const keep = () => [];
let heights: string[] = [];

// Reads the sizer in the landing commit, before the virtualizer's refresh re-renders it: where a
// browser's forced layout (a row's measure, the refresh's read) would clamp the scroller. It takes
// the count so a landing page re-renders it (the compiler keeps a propless element as it was).
const Probe = ({ count }: { count: number }) => {
  useLayoutEffect(() => {
    // Not findable, so the sizer is the rows' root: the scroller's first child.
    const sizer = screen.getByTestId('scroller').firstElementChild;
    heights.push(sizer instanceof HTMLElement ? sizer.style.height : '');
  }, [count]);
  return null;
};

let land: () => void = () => undefined;
const Paged = () => {
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [count, setCount] = useState(100);
  useLayoutEffect(() => {
    land = () => setCount(200);
  });
  return (
    <div ref={setScroller} data-testid='scroller'>
      <VirtualRows
        count={count}
        keyAt={keyAt}
        keep={keep}
        scroller={scroller}
        estimate={20}
        overscan={4}
        findable={false}
      >
        {row => <span>{row.key}</span>}
      </VirtualRows>
      {count === 100 && <div>Loading more</div>}
      <Probe count={count} />
    </div>
  );
};

describe('VirtualRows', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
    heights = [];
  });
  afterEach(() => restore());

  it('holds the new count in the sizer in the commit that lands a page (step 8, J)', () => {
    render(<Paged />);
    heights = [];
    act(() => land());
    expect(heights[0]).toBe('4000px');
  });
});
