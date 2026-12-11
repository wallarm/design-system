import type { FC, ReactNode } from 'react';
import type { VirtualItem } from '@tanstack/react-virtual';
import type { DisplayItem } from '../lib/foldUtils';
import { useVirtualized } from './VirtualizedContext';
import { VirtualizedSpacer } from './VirtualizedSpacer';

export interface VirtualizedItemsProps {
  visibleDisplayItems: DisplayItem[];
  /**
   * Render callback. In virtualized mode the corresponding `VirtualItem` is
   * passed as the second argument so callers can attach measurement refs or
   * use the stable key.
   */
  renderItem: (item: DisplayItem, virtualItem?: VirtualItem) => ReactNode;
}

/**
 * Renders either a virtualized or non-virtualized list of display items.
 *
 * When virtualization is active (via `VirtualizedContext`), renders only
 * the visible window with top/bottom spacers. Otherwise renders all items.
 */
export const VirtualizedItems: FC<VirtualizedItemsProps> = ({
  visibleDisplayItems,
  renderItem,
}) => {
  const virtualized = useVirtualized();

  if (virtualized) {
    const { virtualItems, totalSize, scrollMargin } = virtualized;
    const topHeight = (virtualItems[0]?.start ?? 0) - scrollMargin;
    const bottomHeight =
      totalSize + scrollMargin - (virtualItems[virtualItems.length - 1]?.end ?? 0);

    return (
      <>
        <VirtualizedSpacer height={topHeight} />
        {virtualItems.map(vi => {
          const item = visibleDisplayItems[vi.index];
          return item ? renderItem(item, vi) : null;
        })}
        <VirtualizedSpacer height={bottomHeight} />
      </>
    );
  }

  return <>{visibleDisplayItems.map(item => renderItem(item))}</>;
};

VirtualizedItems.displayName = 'VirtualizedItems';
