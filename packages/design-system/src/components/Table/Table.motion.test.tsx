import { createRef, type Ref, useEffect } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { Virtualizer } from '@tanstack/react-virtual';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { mockReducedMotion } from '../../testUtils/mockReducedMotion';
import { createTableColumnHelper } from './lib';
import { useSmoothScrollOnSort } from './TableBody/useSmoothScrollOnSort';
import { TableProvider, useTableContext } from './TableContext';
import { TableImperativeBridge } from './TableImperativeBridge';
import {
  TableScrollHandler,
  TableScrollHandlerLeft,
  TableScrollHandlerRight,
} from './TableScrollHandler';
import {
  TableScrollHandlerProvider,
  useTableScrollHandlerContext,
} from './TableScrollHandlerContext';
import type { TableHandle, TableSortingState } from './types';

const data = [
  { id: 'first', name: 'Alpha' },
  { id: 'second', name: 'Beta' },
];
const helper = createTableColumnHelper<(typeof data)[number]>();
const columns = [helper.accessor('name', { size: 100 })];

interface HarnessProps {
  handleRef?: Ref<TableHandle>;
  sorting?: TableSortingState;
  virtualizer?: Virtualizer<HTMLElement, Element>;
}

const Scrollers = ({ virtualizer }: HarnessProps) => {
  const { table, containerRef, headerScrollRef, tbodyRef, virtualizerRef } = useTableContext();
  const { setAnchorNode } = useTableScrollHandlerContext();
  useSmoothScrollOnSort(table, () => containerRef.current);
  useEffect(() => {
    virtualizerRef.current = virtualizer ?? null;
    return () => {
      virtualizerRef.current = null;
    };
  }, [virtualizer, virtualizerRef]);
  return (
    <>
      <div ref={containerRef} data-testid='body'>
        <table>
          <tbody ref={tbodyRef}>
            <tr data-row-id='second' data-testid='row'>
              <td>Beta</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div ref={headerScrollRef} data-testid='header' />
      <div ref={setAnchorNode} />
      <TableScrollHandler>
        <TableScrollHandlerLeft data-testid='left' disabled={false} />
        <TableScrollHandlerRight data-testid='right' disabled={false} />
      </TableScrollHandler>
    </>
  );
};

const Harness = ({ handleRef, sorting, virtualizer }: HarnessProps) => (
  <TableProvider data={data} columns={columns} getRowId={row => row.id} sorting={sorting}>
    <TableScrollHandlerProvider hasConsumerScrollHandler>
      <Scrollers virtualizer={virtualizer} />
      {handleRef && <TableImperativeBridge handleRef={handleRef} />}
    </TableScrollHandlerProvider>
  </TableProvider>
);

beforeEach(() => {
  rs.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  rs.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(1200);
});
afterEach(() => rs.restoreAllMocks());

describe('Table motion preferences', () => {
  it('jumps both scrollers together and clamps to either edge with reduced motion', () => {
    mockReducedMotion(true);
    render(<Harness />);
    const raf = rs.spyOn(window, 'requestAnimationFrame');
    fireEvent.click(screen.getByTestId('right'));
    expect(screen.getByTestId('body').scrollLeft).toBe(300);
    expect(screen.getByTestId('header').scrollLeft).toBe(300);
    fireEvent.click(screen.getByTestId('right'));
    fireEvent.click(screen.getByTestId('right'));
    expect(screen.getByTestId('body').scrollLeft).toBe(800);
    expect(screen.getByTestId('header').scrollLeft).toBe(800);
    fireEvent.click(screen.getByTestId('left'));
    fireEvent.click(screen.getByTestId('left'));
    fireEvent.click(screen.getByTestId('left'));
    expect(screen.getByTestId('body').scrollLeft).toBe(0);
    expect(screen.getByTestId('header').scrollLeft).toBe(0);
    expect(raf).not.toHaveBeenCalled();
  });

  it('cancels the previous frame on a repeated click and cancels on unmount', () => {
    mockReducedMotion(false);
    const { unmount } = render(<Harness />);
    const frames = new Map<number, FrameRequestCallback>();
    let nextId = 0;
    rs.spyOn(performance, 'now').mockReturnValue(0);
    rs.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      const id = ++nextId;
      frames.set(id, callback);
      return id;
    });
    const cancel = rs.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => {
      frames.delete(id);
    });
    fireEvent.click(screen.getByTestId('right'));
    expect(screen.getByTestId('body').scrollLeft).toBe(0);
    const frame = frames.get(nextId);
    frames.delete(nextId);
    act(() => frame?.(150));
    const midway = screen.getByTestId('body').scrollLeft;
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(300);
    expect(screen.getByTestId('header').scrollLeft).toBe(midway);
    const previousId = nextId;
    fireEvent.click(screen.getByTestId('right'));
    expect(cancel).toHaveBeenCalledWith(previousId);
    expect(frames.size).toBe(1);
    const pendingId = nextId;
    unmount();
    expect(cancel).toHaveBeenCalledWith(pendingId);
    expect(frames.size).toBe(0);
  });

  it.each([true, false])('uses the preference when sorting changes: %s', reduced => {
    mockReducedMotion(reduced);
    const scrollTo = rs.spyOn(Element.prototype, 'scrollTo');
    const { rerender } = render(<Harness sorting={[]} />);
    scrollTo.mockClear();
    rerender(<Harness sorting={[{ id: 'name', desc: true }]} />);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });

  it.each([true, false])('honours the preference for DOM scrollToRow: %s', reduced => {
    mockReducedMotion(reduced);
    const handleRef = createRef<TableHandle>();
    const scrollIntoView = rs.spyOn(Element.prototype, 'scrollIntoView');
    render(<Harness handleRef={handleRef} />);
    expect(handleRef.current?.scrollToRow('second', { align: 'center', behavior: 'smooth' })).toBe(
      true,
    );
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'center',
      behavior: reduced ? 'auto' : 'smooth',
    });
    expect(handleRef.current?.scrollToRow('missing')).toBe(false);
  });

  it.each([true, false])('honours the preference for virtualized scrollToRow: %s', reduced => {
    mockReducedMotion(reduced);
    const virtualizer = new Virtualizer<HTMLElement, Element>({
      count: data.length,
      getScrollElement: () => null,
      estimateSize: () => 32,
      scrollToFn: rs.fn(),
      observeElementRect: rs.fn(),
      observeElementOffset: rs.fn(),
    });
    const scrollToIndex = rs.spyOn(virtualizer, 'scrollToIndex').mockImplementation(() => {});
    const handleRef = createRef<TableHandle>();
    render(<Harness handleRef={handleRef} virtualizer={virtualizer} />);
    expect(handleRef.current?.scrollToRow('second', { align: 'center', behavior: 'smooth' })).toBe(
      true,
    );
    expect(scrollToIndex).toHaveBeenCalledWith(1, {
      align: 'center',
      behavior: reduced ? 'auto' : 'smooth',
    });
  });
});
