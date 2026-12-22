import { type FC, type ReactNode, useEffect, useRef } from 'react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import {
  ScrollArea,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from '../../ScrollArea';
import { tableContainerVariants } from '../classes';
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

  return (
    <>
      <ScrollArea
        ref={scrollRootRef}
        data-testid={testId}
        className={cn('group/scroll', tableContainerVariants({ virtualized }))}
      >
        <ScrollAreaViewport ref={containerRef} data-table-scroll-container tabIndex={-1}>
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
          {children}
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation='horizontal' />
        <ScrollAreaScrollbar orientation='vertical' />
        <ScrollAreaCorner />
      </ScrollArea>
      {showSettings && <TableSettingsMenuSlot hasConsumerMenu={hasConsumerSettingsMenu} />}
    </>
  );
};

TableInnerContainer.displayName = 'TableInnerContainer';
