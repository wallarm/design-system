import {
  type ComponentProps,
  type ComponentPropsWithRef,
  type FC,
  type ReactNode,
  useState,
} from 'react';
import { cva } from 'class-variance-authority';
import type {
  ChangeDetails,
  ListboxItemData as ListboxItemDataPart,
  ListboxReason,
  ListHighlightDetails,
  ListStatus,
} from '@wallarm-org/behaviors';
import { ListboxRoot, useListboxState, useMergedRef } from '@wallarm-org/behaviors/react';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { ListStatusRows } from '../../lib/listStatus';
import {
  resolveVirtual,
  useDevWarning,
  useVirtualWindows,
  type VirtualOptions,
  VirtualRows,
  VirtualWindows,
} from '../../lib/virtual';
import { ListboxDescription } from './ListboxDescription';
import { ListboxIndicator } from './ListboxIndicator';
import { ListboxItem } from './ListboxItem';
import { ListboxLabel } from './ListboxLabel';

/** What changed the value: a press (click, Space, Enter, a Shift range) or Ctrl/Cmd+A. */
export type ListboxValueChangeReason = ListboxReason;
export type ListboxValueChangeDetails = ChangeDetails<ListboxValueChangeReason>;
/** A keyboard move landed; `details.index` is the row's index in `items`. */
export type ListboxHighlightDetails = ListHighlightDetails;

/** An option as data (UI SDK's `ListboxItem` data), plus a second line for the default row. */
export type ListboxItemData = ListboxItemDataPart & { description?: string };

type ListboxValueProps =
  | {
      multiple?: false;
      /** The selected option; `null` selects none. */
      value?: string | null;
      defaultValue?: string | null;
      /** Called before the change; `details.cancel()` keeps the current value. */
      onValueChange?: (value: string | null, details: ListboxValueChangeDetails) => void;
      /** Whether pressing the selected option clears it. Defaults to `false`. */
      deselectable?: boolean;
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: ListboxValueChangeDetails) => void;
      deselectable?: never;
    };

export type ListboxProps = Omit<
  ComponentPropsWithRef<'div'>,
  'defaultValue' | 'onChange' | 'children'
> &
  TestableProps &
  ListboxValueProps & {
    /** Disables every option. */
    disabled?: boolean;
    /** Which arrows move focus, and the layout. Defaults to vertical. */
    orientation?: 'horizontal' | 'vertical';
    /** Whether the arrows wrap at the ends. Defaults to `false`. */
    loop?: boolean;
    asChild?: boolean;
    /**
     * Every option in order, for a list that renders only some (a window): the keys, typeahead,
     * Shift ranges and Ctrl/Cmd+A run over them, mounted or not. Without children each renders as
     * a default row (label, description, indicator). Pass the same array while they are the same.
     */
    items?: ListboxItemData[];
    /** A keyboard move landed, mounted or not: scroll the window to `details.index`. */
    onHighlight?: (value: string, details: ListboxHighlightDetails) => void;
    /** The options, or UI SDK's render function over `items` (give each option its `index`). */
    children?: ReactNode | ((state: { items: ListboxItemData[] }) => ReactNode);
    /**
     * Renders only the default rows in view (`items` without children): the Listbox becomes the
     * scroller, so give it a max height. `estimate` is a row's height before it is measured
     * (default 33, a row and its gap), `overscan` the rows past each edge (default 4). Groups and
     * separators aren't windowed. Without `items`, with children, or with
     * `orientation='horizontal'` (the window stacks rows vertically), a dev warning and every row.
     * `findable: true` lets find in page (Ctrl/Cmd+F, Chromium) match the rows out of view.
     */
    virtual?: boolean | VirtualOptions;
    /**
     * Loads the next page (UI SDK's, as on Select): once per page, when focus moves onto the last
     * enabled row by a key, End or ArrowDown presses against it, or the root scrolls within 40 px
     * of its end; again at the same count only after an `error`. Scroll paging needs `virtual` or
     * a root that scrolls.
     */
    onLoadMore?: () => void;
    /**
     * The paged list's status: `loading` sets `aria-busy` and shows three outline rows after the
     * last row; `error` shows `Couldn’t load` and a Retry that calls `onLoadMore`. Default `idle`.
     */
    status?: ListStatus;
  };

const labelOf = (item: ListboxItemData) => item.label ?? item.value;

// The default row for an item given as data; with `text`, its label is a find-in-page slot (R111).
const defaultRow = (
  item: ListboxItemData,
  index: number,
  text?: (el: HTMLElement | null) => () => void,
) => (
  <ListboxItem key={item.value} value={item.value} disabled={item.disabled} index={index}>
    {text ? <ListboxLabel ref={text} /> : <ListboxLabel>{labelOf(item)}</ListboxLabel>}
    {item.description && <ListboxDescription>{item.description}</ListboxDescription>}
    <ListboxIndicator />
  </ListboxItem>
);
const defaultRows = ({ items }: { items: ListboxItemData[] }) =>
  items.map((item, index) => defaultRow(item, index));

const stopOf = (state: { stop: string | null }) => state.stop;

// The default rows in view; the tab stop's row stays rendered, so Tab always finds it (R89).
const ListboxWindow: FC<{
  items: ListboxItemData[];
  scroller: HTMLElement | null;
  options: Required<VirtualOptions>;
}> = ({ items, scroller, options }) => {
  const stop = useListboxState(stopOf) ?? null;
  const keyAt = (index: number) => items[index]?.value ?? String(index);
  const keep = () => [items.findIndex(item => item.value === stop)];
  const renderRow = (row: { index: number }, text?: (el: HTMLElement | null) => () => void) => {
    const item = items[row.index];
    return item && defaultRow(item, row.index, text);
  };
  const findableAt = (index: number) => {
    const item = items[index];
    return item ? labelOf(item) : '';
  };
  return (
    <VirtualRows
      {...options}
      count={items.length}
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

// SelectContent's list and its ScrollAreaContent, flattened: the options' column with its inset.
const listboxVariants = cva('flex gap-1 p-8 outline-none', {
  variants: {
    orientation: {
      vertical: 'flex-col',
      horizontal: 'flex-row',
    },
  },
});

/**
 * A list of options on the page, drawn like Select's: one value, `string | null`, or `string[]`
 * with `multiple`. One tab stop; arrows and typeahead move focus, click / Space / Enter select,
 * Shift ranges and Ctrl/Cmd+A with `multiple`.
 */
export const Listbox: FC<ListboxProps> = ({
  orientation = 'vertical',
  className,
  children,
  virtual,
  onHighlight,
  ref,
  'data-testid': testId,
  ...props
}) => {
  const { items, onLoadMore, status } = props;
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const rootRef = useMergedRef(ref, setScroller);
  const { windows, onHighlight: reveal } = useVirtualWindows(onHighlight);
  const options = resolveVirtual(virtual, 33);
  const windowable = Boolean(items) && children === undefined && orientation === 'vertical';
  useDevWarning(
    Boolean(options) && !windowable,
    '[Listbox] `virtual` windows the default rows of `items` in a vertical list only: give `items`, no children and no horizontal orientation. Rendering every row.',
  );
  // ponytail: no horizontal window; VirtualRows would need left/width geometry, add when asked.
  const windowed = options && windowable ? options : undefined;
  const content = windowed ? (
    <ListboxWindow items={items ?? []} scroller={scroller} options={windowed} />
  ) : typeof children === 'function' ? (
    children({ items: items ?? [] })
  ) : (
    (children ?? (items && defaultRows({ items })))
  );

  return (
    <TestIdProvider value={testId}>
      <VirtualWindows value={windows}>
        <ListboxRoot
          // The rest keeps the value union; TS loses it through the destructuring above.
          {...(props as ComponentProps<typeof ListboxRoot>)}
          ref={windowed ? rootRef : ref}
          onHighlight={windowed ? reveal : onHighlight}
          orientation={orientation}
          data-testid={testId}
          className={cn(
            listboxVariants({ orientation }),
            windowed && 'relative overflow-y-auto',
            className,
          )}
        >
          {/* `asChild` needs its one child alone. Otherwise one fixed shape: switching it on a
              status change would remount every option and drop the focus. */}
          {props.asChild ? (
            content
          ) : (
            <>
              {content}
              <ListStatusRows list='listbox' status={status} onRetry={onLoadMore} />
            </>
          )}
        </ListboxRoot>
      </VirtualWindows>
    </TestIdProvider>
  );
};

Listbox.displayName = 'Listbox';
