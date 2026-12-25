import { type FC, type ReactNode, useEffect, useRef } from 'react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { tableHeaderFadeClasses } from '../classes';
import {
  useInfiniteScroll,
  useStickyHeaderStuck,
  useWheelHorizontalScroll,
  useWindowScrollRoot,
  WindowScrollRootContext,
} from '../hooks';
import { isWindowScrollRoot, useContainerWidth } from '../lib';
import { StickyGroupParent } from '../StickyGroupParent';
import { TableBody } from '../TableBody';
import { TableColGroup } from '../TableColGroup';
import { useTableContext } from '../TableContext';
import { TableHead } from '../TableHead';
import { TableSettingsMenuSlot } from '../TableSettingsMenu';

interface TableInnerWindowProps {
  isEmpty: boolean;
  showSettings: boolean;
  hasConsumerSettingsMenu: boolean;
  ariaLabel?: string;
  children?: ReactNode;
}

export const TableInnerWindow: FC<TableInnerWindowProps> = ({
  isEmpty,
  showSettings,
  hasConsumerSettingsMenu,
  ariaLabel,
  children,
}) => {
  const {
    containerRef,
    headerScrollRef,
    table,
    virtualizerRef,
    tbodyRef,
    hasSubRowGrouping,
    onEndReached,
    onEndReachedThreshold,
    onStartReached,
    onStartReachedThreshold,
    initialScrollToRowId,
    isLoadingPrevious,
  } = useTableContext();
  const testId = useTestId('window');
  const rootRef = useRef<HTMLDivElement>(null);
  const groupScrollRef = useRef<HTMLDivElement>(null);
  const stuckSentinelRef = useRef<HTMLDivElement>(null);
  const containerWidth = useContainerWidth(rootRef);
  const { scrollRoot, isSettled } = useWindowScrollRoot(
    containerRef,
    !isEmpty && table.getRowModel().rows.length > 0,
  );

  useStickyHeaderStuck(stuckSentinelRef, rootRef, scrollRoot);

  useInfiniteScroll({
    mode: 'window',
    scrollRoot: isSettled ? scrollRoot : null,
    table,
    virtualizerRef,
    tbodyRef,
    onEndReached,
    onEndReachedThreshold,
    onStartReached,
    onStartReachedThreshold,
    initialScrollToRowId,
    isLoadingPrevious,
  });

  useEffect(() => {
    const scrollEl = containerRef.current;
    if (!scrollEl) return;

    const onScroll = () => {
      rootRef.current?.toggleAttribute('data-scrolled', scrollEl.scrollLeft > 0);
      // The header lives outside the horizontal scroller (see below), so it
      // follows the body by mirroring its scrollLeft.
      if (headerScrollRef.current) headerScrollRef.current.scrollLeft = scrollEl.scrollLeft;
      if (groupScrollRef.current) groupScrollRef.current.scrollLeft = scrollEl.scrollLeft;
    };

    // The browser scrolls the header itself to bring a focused header control into view: the
    // body follows, and its scroll mirrors the rest back. Equal values fire no scroll, no loop.
    const header = headerScrollRef.current;
    const onHeaderScroll = () => {
      if (header && scrollEl.scrollLeft !== header.scrollLeft) {
        scrollEl.scrollLeft = header.scrollLeft;
      }
    };

    scrollEl.addEventListener('scroll', onScroll, { passive: true });
    header?.addEventListener('scroll', onHeaderScroll, { passive: true });
    return () => {
      scrollEl.removeEventListener('scroll', onScroll);
      header?.removeEventListener('scroll', onHeaderScroll);
    };
  }, [containerRef, headerScrollRef]);

  useWheelHorizontalScroll(containerRef, headerScrollRef);

  const totalSize = table.getTotalSize();
  const tableWidth = Math.max(containerWidth, totalSize);

  const hasTextDescription = table
    .getAllLeafColumns()
    .some(col => col.columnDef.meta?.description?.type === 'text');
  const headerHeight = hasTextDescription ? 48 : 32;

  const tableStyles = 'table-fixed border-separate border-spacing-0';
  // `top: 0` sticks at a pane's padding edge, and rows would show through the
  // padding above the header: stick at the pane's border edge instead.
  const shellTop =
    scrollRoot && !isWindowScrollRoot(scrollRoot)
      ? -Number.parseFloat(getComputedStyle(scrollRoot).paddingTop) || 0
      : 0;

  return (
    // One table for assistive tech: the header and the body are two <table>s for layout only
    // (the header must sit outside the horizontal scroller), so the wrapper carries the role.
    <div
      ref={rootRef}
      data-testid={testId}
      role='table'
      aria-label={ariaLabel}
      className='group/scroll relative outline-none'
    >
      <div
        data-slot='table-window-frame'
        className='group/scroll rounded-12 border border-border-primary-light'
      >
        {/*
          Sticky header. It must sit outside the horizontal scroll viewport:
          any overflow other than `visible` makes that viewport the sticky
          containing block, and the viewport itself scrolls away with the
          window, so a header inside it never snaps. The settings slot is
          absolutely positioned, so it rides along with the sticky shell.
        */}
        {/* Leaves the scroll root as the header sticks: see `useStickyHeaderStuck`. */}
        <div ref={stuckSentinelRef} aria-hidden className='-mb-px h-px' />
        <div className='sticky z-30' style={{ top: shellTop }}>
          <div ref={headerScrollRef} className='overflow-hidden'>
            <table className={tableStyles} style={{ width: tableWidth }} role='presentation'>
              <TableColGroup tableWidth={tableWidth} />
              <TableHead />
            </table>
          </div>
          {showSettings && <TableSettingsMenuSlot hasConsumerMenu={hasConsumerSettingsMenu} />}
          {/* Rows dissolve under the stuck header instead of being cut by its edge. */}
          <div
            aria-hidden
            data-slot='table-header-fade'
            className={cn(
              tableHeaderFadeClasses,
              'top-full h-24 opacity-0 transition-opacity duration-fade group-data-[header-stuck]/scroll:opacity-100 motion-reduce:transition-none',
            )}
          />
          {/* The stuck group row, under the header for the same reason. */}
          {hasSubRowGrouping && (
            <div
              ref={groupScrollRef}
              className='pointer-events-none absolute inset-x-0 top-full overflow-hidden'
            >
              <StickyGroupParent
                tableWidth={tableWidth}
                headerHeight={headerHeight}
                windowScrollRoot={scrollRoot}
                headerRef={headerScrollRef}
              />
            </div>
          )}
        </div>
        <div
          ref={containerRef}
          data-table-scroll-container
          data-slot='table-viewport'
          data-testid={testId ? `${testId}--viewport` : undefined}
          tabIndex={-1}
          className='overflow-x-auto overflow-y-hidden overscroll-x-none'
        >
          {/* Body */}
          <table className={tableStyles} style={{ width: tableWidth }} role='presentation'>
            <TableColGroup tableWidth={tableWidth} />
            {!isEmpty && (
              <WindowScrollRootContext.Provider value={scrollRoot}>
                <TableBody />
              </WindowScrollRootContext.Provider>
            )}
          </table>
        </div>
        {children}
      </div>
    </div>
  );
};

TableInnerWindow.displayName = 'TableInnerWindow';
