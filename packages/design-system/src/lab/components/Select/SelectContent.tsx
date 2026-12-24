import {
  Children,
  type ComponentPropsWithRef,
  type FC,
  type ReactNode,
  type Ref,
  useState,
} from 'react';

import type { PathNode } from '@wallarm-org/behaviors';
import { useMergedRef, useSelectState } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { LevelLoading } from '../../lib/listStatus';
import { useDevWarning, type VirtualOptions, VirtualRows } from '../../lib/virtual';
import { ScrollAreaContent } from '../ScrollArea/ScrollAreaContent';
import { ScrollAreaCorner } from '../ScrollArea/ScrollAreaCorner';
import { ScrollAreaRoot } from '../ScrollArea/ScrollAreaRoot';
import { ScrollAreaScrollbar } from '../ScrollArea/ScrollAreaScrollbar';
import { ScrollAreaViewport } from '../ScrollArea/ScrollAreaViewport';
import type { SelectDataItem } from './collection';
import { LevelError } from './LevelError';
import { useSelectContext } from './SelectContext';
import { SelectEmptyState } from './SelectEmptyState';
import { SelectListbox } from './SelectListbox';
import { SelectOption } from './SelectOption';
import { SelectOptionDescription } from './SelectOptionDescription';
import { SelectOptionIndicator } from './SelectOptionIndicator';
import { SelectOptionText } from './SelectOptionText';

export type SelectContentProps = Omit<ComponentPropsWithRef<'div'>, 'className' | 'children'> &
  TestableProps & {
    /**
     * The options, or UI SDK's render function: `items` are the list's visible items in order (the
     * filtered ones while a search runs), so a window renders only some, each with its `index`.
     */
    children?: ReactNode | ((state: { items: SelectDataItem[] }) => ReactNode);
    /** The scroller: a virtualizer's `connect` binds here. */
    viewportRef?: Ref<HTMLDivElement>;
    /** Merged over the options' column (`flex flex-col gap-1`); a window passes `h-auto min-h-full`. */
    contentClassName?: string;
  };

const NO_ROWS: readonly PathNode[] = [];

const activeKey = (state: { highlighted: string[] }) => state.highlighted.at(-1);

// The visible items in view, as the WithSearch row; the highlighted row stays rendered (R89).
const SelectWindow: FC<{
  rows: readonly PathNode[];
  scroller: HTMLElement | null;
  options: Required<VirtualOptions>;
}> = ({ rows, scroller, options }) => {
  const { itemOf } = useSelectContext();
  const active = useSelectState(activeKey);
  const keyAt = (index: number) => rows[index]?.value ?? String(index);
  const keep = () => [rows.findIndex(row => row.value === active)];
  // The collection's label getter (`itemToString`), which typeahead and search match too.
  const findableAt = (index: number) => rows[index]?.label ?? '';
  const renderRow = (
    { index }: { index: number },
    text?: (el: HTMLElement | null) => () => void,
  ) => {
    const row = rows[index];
    if (!row) return null;
    const item = itemOf(row.value) ?? { value: row.value, label: row.label };
    return (
      <SelectOption item={item} index={index}>
        {/* With find in page, the label is an empty slot the window fills (R111, R114). */}
        {text ? <SelectOptionText ref={text} /> : <SelectOptionText>{item.label}</SelectOptionText>}
        {item.description && <SelectOptionDescription>{item.description}</SelectOptionDescription>}
        <SelectOptionIndicator />
      </SelectOption>
    );
  };
  return (
    <VirtualRows
      {...options}
      count={rows.length}
      keyAt={keyAt}
      keep={keep}
      scroller={scroller}
      findableAt={findableAt}
      rowClassName='pb-1'
    >
      {renderRow}
    </VirtualRows>
  );
};

/**
 * The scrolling list of options (Ark's `Select.List` on the DS `ScrollArea`), drawn with the lab
 * ScrollArea. With no children (or, for a render function, no items) it shows `SelectEmptyState`. Other props land on the list root, as
 * the DS forwards Ark's `ContentProps` to `Select.List`.
 */
export const SelectContent: FC<SelectContentProps> = ({
  children,
  viewportRef,
  contentClassName,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content', testIdProp);
  const { itemOf, virtual, tree, status, paged, trigger } = useSelectContext();
  // The Select root's id: the status rows are `{select}--loading-more`, as on its levels.
  const rootTestId = useTestId();
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const scrollerRef = useMergedRef(viewportRef, setScroller);
  // The visible list: the kernel's search results while a nested search runs (R86), else this
  // render's collection (the kernel's options commit after this render, so its rows lag one).
  const results = useSelectState((_state, api) => api.results() && api.rows(undefined));
  const rows = results ?? tree ?? NO_ROWS;
  useDevWarning(
    Boolean(virtual) && children !== undefined,
    '[Select] `virtual` windows a SelectContent with no children: rendering its children, every row.',
  );
  const windowed = children === undefined ? virtual : undefined;
  let content: ReactNode;
  let isEmpty: boolean;
  if (windowed) {
    content = <SelectWindow rows={rows} scroller={scroller} options={windowed} />;
    isEmpty = rows.length === 0;
  } else if (typeof children === 'function') {
    const items = rows.flatMap(row => {
      const item = itemOf(row.value);
      return item ? [item] : [];
    });
    content = children({ items });
    // A window always returns its sizer, so emptiness is the list's, not the returned nodes'.
    isEmpty = items.length === 0;
  } else {
    content = children;
    isEmpty = Children.count(content) === 0;
  }

  return (
    // An active-descendant list: the viewport is never a tab stop.
    <ScrollAreaRoot
      {...props}
      slot='select-list'
      tabStop={false}
      data-testid={testId}
      className='flex flex-col overflow-hidden p-8 outline-none'
    >
      {/* The positioner's `[&_[data-part=viewport]]:overscroll-none`, on the viewport itself. The
          paged list scrolls to `data-load-more` (R103). */}
      <ScrollAreaViewport
        ref={windowed ? scrollerRef : viewportRef}
        data-load-more={paged ? '' : undefined}
        data-no-autofocus=''
        className='overscroll-none'
      >
        {/* R94: the content grows with the sizer, so the thumb's ResizeObserver sees it. */}
        <ScrollAreaContent
          className={cn('flex flex-col gap-1', windowed && 'h-auto min-h-full', contentClassName)}
        >
          {/* The listbox (the kernel's List): the options, while the popup around it holds the
              header, the footer and the page's status rows (DS keeps them in the listbox). */}
          <SelectListbox aria-labelledby={trigger?.['aria-labelledby']}>
            <TestIdProvider value={testId}>
              {/* While a page loads, its outlines stand in for the empty state (UI SDK's `empty && !loading`). */}
              {isEmpty && status !== 'loading' ? <SelectEmptyState /> : content}
            </TestIdProvider>
          </SelectListbox>
          {/* After the last row (after the window's sizer): FilterCascadeLevel's loading and error rows. */}
          {status === 'loading' && (
            <LevelLoading
              slot='select-loading-more'
              data-testid={rootTestId && `${rootTestId}--loading-more`}
            />
          )}
          {status === 'error' && (
            <LevelError
              slot='select-load-error'
              data-testid={rootTestId && `${rootTestId}--load-error`}
              retryTestId={rootTestId && `${rootTestId}--load-more-retry`}
            />
          )}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar />
      <ScrollAreaCorner />
    </ScrollAreaRoot>
  );
};

SelectContent.displayName = 'SelectContent';
