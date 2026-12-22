import {
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { bindOverflowFit } from '@wallarm-org/behaviors';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { type OverflowListContextValue, OverflowListProvider } from './OverflowListContext';
import { OverflowListMore } from './OverflowListMore';

type CollapseDirection = 'start' | 'end';

export interface OverflowListOverflowMeta<T> {
  /** Full source list, in order. */
  allItems: T[];
  /** Items rendered in the row. Empty in the hidden measurement layer. */
  visibleItems: T[];
}

export type OverflowListRenderer<T> = (
  hiddenItems: T[],
  meta: OverflowListOverflowMeta<T>,
) => ReactNode;

export interface OverflowListProps<T> extends HTMLAttributes<HTMLDivElement>, TestableProps {
  /** A new array measures again. */
  items: T[];
  itemRenderer: (item: T, index: number) => ReactNode;
  /**
   * Renders the overflow indicator. Also called once in the hidden measurement
   * layer with every item hidden, so it must be pure. Compose it from the
   * `OverflowListMore` parts; defaults to `<OverflowListMore />`.
   */
  overflowRenderer?: OverflowListRenderer<T>;
  /** Keep at least this many items visible however narrow the row gets. */
  minVisibleItems?: number;
  onOverflow?: (hiddenItems: T[]) => void;
  /** Fold the last items by default. With `start`, fold the first items and lead with the chip. */
  collapseFrom?: CollapseDirection;
  /**
   * Call `overflowRenderer` even when nothing is hidden. `OverflowListMore`
   * itself renders nothing at zero hidden items.
   */
  alwaysRenderOverflow?: boolean;
}

const NO_ITEMS: never[] = [];

const renderDefaultOverflow = () => <OverflowListMore />;

const sameItems = <T,>(a: T[] | null, b: T[]) =>
  a !== null && a.length === b.length && b.every((item, index) => item === a[index]);

/**
 * A row that shows the items that fit and folds the rest into "+N more", on the behaviors
 * `bindOverflowFit` over a hidden layer with every item, as `components/OverflowList`.
 */
export const OverflowList = <T,>({
  items,
  itemRenderer,
  overflowRenderer = renderDefaultOverflow,
  className,
  collapseFrom = 'end',
  minVisibleItems = 0,
  alwaysRenderOverflow = false,
  onOverflow,
  'data-testid': testId,
  ...props
}: OverflowListProps<T>) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  // DS starts with one item and grows once measured.
  const [shown, setShown] = useState<{ items: T[]; count: number } | null>(null);
  const count =
    shown?.items === items ? shown.count : Math.min(items.length, Math.max(1, minVisibleItems));

  useLayoutEffect(() => {
    const container = containerRef.current;
    const layer = layerRef.current;
    if (!container || !layer) return;
    const measured = () => [...layer.children] as HTMLElement[];
    return bindOverflowFit(container, {
      from: collapseFrom,
      items: () => measured().slice(0, items.length),
      overflow: () => measured()[items.length],
      // As DS: at least one; the floor holds only when the list is that long.
      min: items.length >= minVisibleItems ? Math.max(1, minVisibleItems) : 1,
      report: visible => setShown({ items, count: visible ? visible.length : items.length }),
    });
  }, [items, minVisibleItems, collapseFrom]);

  const start = collapseFrom === 'start' ? items.length - count : 0;
  const visibleItems = items.slice(start, start + count);
  const hiddenItems = collapseFrom === 'start' ? items.slice(0, start) : items.slice(count);

  // Fires when the hidden set changes, not every render.
  const reported = useRef<T[] | null>(null);
  useEffect(() => {
    if (onOverflow && hiddenItems.length && !sameItems(reported.current, hiddenItems)) {
      onOverflow(hiddenItems);
    }
    reported.current = hiddenItems;
  });

  const context: OverflowListContextValue<T> = {
    allItems: items,
    collapseFrom,
    visibleItems,
    hiddenItems,
    itemRenderer,
    containerRef,
    measuring: false,
    testId,
  };
  const measuring: OverflowListContextValue<T> = {
    ...context,
    visibleItems: NO_ITEMS,
    hiddenItems: items,
    measuring: true,
    testId: undefined,
  };

  const overflowElement =
    hiddenItems.length === 0 && !alwaysRenderOverflow
      ? null
      : overflowRenderer(hiddenItems, { allItems: items, visibleItems });
  const overflow = overflowElement && (
    <OverflowListProvider value={context as OverflowListContextValue}>
      {overflowElement}
    </OverflowListProvider>
  );

  return (
    <>
      <OverflowListProvider value={measuring as OverflowListContextValue}>
        <div ref={layerRef} className='absolute invisible pointer-events-none' aria-hidden='true'>
          {items.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: items carry no identity; a new array measures again
            <div key={index} className='inline-flex'>
              {itemRenderer(item, index)}
            </div>
          ))}
          <div className='inline-flex'>
            {overflowRenderer(items, { allItems: items, visibleItems: NO_ITEMS })}
          </div>
        </div>
      </OverflowListProvider>
      {/* `w-full` pins the width to the parent track, so folding never feeds back into it. */}
      <div
        {...props}
        ref={containerRef}
        data-slot='overflow-list'
        data-testid={testId}
        className={cn('flex w-full min-w-0', className)}
      >
        {collapseFrom === 'start' && overflow}
        {visibleItems.map((item, index) => itemRenderer(item, start + index))}
        {collapseFrom === 'end' && overflow}
      </div>
    </>
  );
};

OverflowList.displayName = 'OverflowList';
