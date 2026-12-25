import { type CSSProperties, type FC, type ReactNode, useEffect, useRef } from 'react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { ScrollArea, ScrollAreaScrollbar, ScrollAreaViewport } from '../../ScrollArea';
import { tableContainerVariants, tableHeaderFadeClasses } from '../classes';
import { useInfiniteScroll, useWheelHorizontalScroll } from '../hooks';
import { useContainerWidth } from '../lib';
import { StickyGroupParent } from '../StickyGroupParent';
import { TableBody } from '../TableBody';
import { TableColGroup } from '../TableColGroup';
import { useTableContext } from '../TableContext';
import { TableHead } from '../TableHead';
import { TableSettingsMenuSlot } from '../TableSettingsMenu';

interface TableInnerContainerProps {
  isEmpty: boolean;
  virtualized?: 'container';
  showSettings: boolean;
  hasConsumerSettingsMenu: boolean;
  ariaLabel?: string;
  children?: ReactNode;
}

export const TableInnerContainer: FC<TableInnerContainerProps> = ({
  isEmpty,
  virtualized,
  showSettings,
  hasConsumerSettingsMenu,
  ariaLabel,
  children,
}) => {
  const {
    containerRef,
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
  const testId = useTestId('container');
  const scrollRootRef = useRef<HTMLDivElement>(null);
  const containerWidth = useContainerWidth(containerRef);

  useInfiniteScroll({
    mode: 'container',
    scrollRef: containerRef,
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
    const viewport = containerRef.current;
    const root = scrollRootRef.current;
    if (!viewport || !root) return;

    const handleScroll = () => {
      root.toggleAttribute('data-scrolled', viewport.scrollLeft > 0);
    };

    handleScroll();
    viewport.addEventListener('scroll', handleScroll, { passive: true });
    return () => viewport.removeEventListener('scroll', handleScroll);
  }, [containerRef]);

  useWheelHorizontalScroll(containerRef);

  const totalSize = table.getTotalSize();
  const tableWidth = Math.max(containerWidth, totalSize);

  const hasTextDescription = table
    .getAllLeafColumns()
    .some(col => col.columnDef.meta?.description?.type === 'text');
  const headerHeight = hasTextDescription ? 48 : 32;

  // The horizontal track runs under the columns that scroll, not under the pinned ones.
  const pinnedWidth = (side: 'start' | 'end') =>
    table
      .getAllLeafColumns()
      .filter(column => column.getIsVisible() && column.getIsPinned() === side)
      .reduce((sum, column) => sum + column.getSize(), 0);
  const scrollbarInsets: CSSProperties & {
    '--scroll-area-inset-left': string;
    '--scroll-area-inset-right': string;
  } = {
    '--scroll-area-inset-left': `${pinnedWidth('start')}px`,
    '--scroll-area-inset-right': `${pinnedWidth('end')}px`,
  };

  return (
    <>
      <div
        data-slot='table-container'
        ref={scrollRootRef}
        data-testid={testId}
        className={cn('group/scroll h-full', tableContainerVariants({ virtualized }))}
      >
        {/* The scrollbars are drawn over the table: a native one takes a strip of its own
            beside the header. The vertical track starts under the sticky header. */}
        <ScrollArea
          style={scrollbarInsets}
          className={cn(
            headerHeight === 48
              ? '[--scroll-area-inset-top:--spacing(48)]'
              : '[--scroll-area-inset-top:--spacing(32)]',
            isEmpty && 'h-auto',
          )}
        >
          <ScrollAreaViewport
            ref={containerRef}
            data-slot='table-viewport'
            data-testid={testId ? `${testId}--viewport` : undefined}
            data-table-scroll-container
            tabIndex={-1}
            // The virtualized scrolling performance gate keeps this viewport unmasked.
            className={cn('w-full overscroll-x-none', isEmpty && 'h-auto')}
          >
            {/* Rows dissolve under the sticky header instead of being cut by its edge. A painted
              gradient, not a mask: masking the viewport fails the virtualized scrolling gate.
              It grows with the first pixels scrolled, so a table at its top shows none. */}
            <div
              aria-hidden
              data-slot='table-header-fade'
              className={cn(
                'pointer-events-none sticky left-0 z-[20] h-0',
                headerHeight === 48 ? 'top-48' : 'top-32',
              )}
            >
              <div
                className={cn(
                  tableHeaderFadeClasses,
                  'top-0 h-[min(var(--scroll-area-overflow-y-start,0px),24px)]',
                )}
              />
            </div>
            {hasSubRowGrouping && (
              <StickyGroupParent tableWidth={tableWidth} headerHeight={headerHeight} />
            )}
            {/* Filled to the scroll area so the dividers reach its bottom when the table has a
              definite height (TableFillerRow takes the spare height). Not when empty: the
              header row would take it instead. */}
            <table
              className={cn(
                'table-fixed border-separate border-spacing-0 overflow-clip',
                !isEmpty && 'h-full',
              )}
              style={{ width: tableWidth }}
              aria-label={ariaLabel}
            >
              <TableColGroup tableWidth={tableWidth} />
              <TableHead />
              {!isEmpty && <TableBody />}
            </table>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar orientation='horizontal' />
          <ScrollAreaScrollbar orientation='vertical' />
        </ScrollArea>
        {children}
      </div>
      {showSettings && <TableSettingsMenuSlot hasConsumerMenu={hasConsumerSettingsMenu} />}
    </>
  );
};

TableInnerContainer.displayName = 'TableInnerContainer';
