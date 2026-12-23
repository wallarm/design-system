import { Children, type ComponentPropsWithRef, type FC, isValidElement, useState } from 'react';
import type {
  ChangeDetails,
  ListHighlightDetails,
  ListStatus,
  TreeCheckReason,
  TreeCheckStrategy,
  TreeItemData,
  TreeSelectReason,
} from '@wallarm-org/behaviors';
import { visibleTreeRows } from '@wallarm-org/behaviors';
import { TreeRoot, useMergedRef, useTreeState } from '@wallarm-org/behaviors/react';
import { Text } from '../../../components/Text';
import { TREE_VIEW_INDENT_STEP } from '../../../components/TreeView';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { TreeDepthProvider } from '../../../utils/treeDepth';
import { ListStatusRows } from '../../lib/listStatus';
import {
  resolveVirtual,
  useDevWarning,
  useVirtualWindows,
  type VirtualOptions,
  VirtualRows,
  VirtualWindows,
} from '../../lib/virtual';
import { TreeViewItem } from './TreeViewItem';

export type TreeViewValueChangeReason = TreeSelectReason;
export type TreeViewValueChangeDetails = ChangeDetails<TreeViewValueChangeReason>;
export type TreeViewCheckedChangeReason = TreeCheckReason;
export type TreeViewCheckedChangeDetails = ChangeDetails<TreeViewCheckedChangeReason>;
/**
 * A branch row's press (click, Enter, Space: `item-press`, UI SDK's), its toggle (`trigger-press`)
 * or an arrow key / `*` (`list-navigation`). The kernel's `imperative` is sent only by its api
 * calls and `current`, which the lab doesn't expose.
 */
export type TreeViewExpandedChangeReason = 'item-press' | 'trigger-press' | 'list-navigation';
export type TreeViewExpandedChangeDetails = ChangeDetails<TreeViewExpandedChangeReason>;
/** Flat mode: a keyboard move landed; `details.index` is the row's index in the visible rows. */
export type TreeViewHighlightDetails = ListHighlightDetails;

type TreeViewValueProps =
  | {
      multiple?: false;
      /** The selected item; `null` selects none. */
      value?: string | null;
      defaultValue?: string | null;
      /** Called before the change; `details.cancel()` keeps the current value. */
      onValueChange?: (value: string | null, details: TreeViewValueChangeDetails) => void;
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: TreeViewValueChangeDetails) => void;
    };

export type TreeViewProps = Omit<
  ComponentPropsWithRef<'div'>,
  'defaultValue' | 'defaultChecked' | 'onChange'
> &
  TestableProps &
  TreeViewValueProps & {
    /** Rows select on press; otherwise a branch row's press opens or closes it. */
    selectable?: boolean;
    /** The open branches, by item value. */
    expanded?: string[];
    defaultExpanded?: string[];
    onExpandedChange?: (expanded: string[], details: TreeViewExpandedChangeDetails) => void;
    /** The checked items (rows with a TreeViewCheckbox show them), as `checkStrategy` reports them. */
    checked?: string[];
    defaultChecked?: string[];
    onCheckedChange?: (checked: string[], details: TreeViewCheckedChangeDetails) => void;
    /** How checks cascade and what `checked` lists. Defaults to `'leaf'`. */
    checkStrategy?: TreeCheckStrategy;
    /** Disables every item. */
    disabled?: boolean;
    /**
     * The whole tree as data: flat mode (UI SDK's), for a list that renders only some rows (a
     * window). Render the rows of `visibleTreeRows(items, expanded)` as sibling `TreeViewItem`s, with
     * no nested ones: level, branch and `disabled` come from the data. One tab stop, UI SDK's keys
     * over every row that shows, mounted or not, and the check cascade over the data. Pass the
     * same array while the tree is the same.
     */
    items?: TreeItemData[];
    /** Flat mode: a keyboard move landed, mounted or not: scroll the window to `details.index`. */
    onHighlight?: (value: string, details: TreeViewHighlightDetails) => void;
    /**
     * Flat mode: renders only the rows in view, each its item's label (`items` without children).
     * The TreeView becomes the scroller, so give it a max height. `estimate` is a row's height before it
     * is measured (default 28), `overscan` the rows past each edge (default 4). Without `items`, or
     * with children, a dev warning and every row. `findable: true` lets find in page (Ctrl/Cmd+F,
     * Chromium) match the rows out of view.
     */
    virtual?: boolean | VirtualOptions;
    /**
     * Flat mode: loads the next page of root rows (UI SDK's, as on Select); nested mode ignores it
     * with a dev warning. Once per page, when focus moves onto the last row by a key, End or
     * ArrowDown presses against it, or the root scrolls within 40 px of its end; again at the same
     * count only after an `error`. Scroll paging needs `virtual` or a root that scrolls.
     */
    onLoadMore?: () => void;
    /**
     * The paged list's status: `loading` sets `aria-busy`, shows three outline rows after the last
     * row and hides "No results"; `error` shows `Couldn’t load` and a Retry that calls
     * `onLoadMore`. Default `idle`.
     */
    status?: ListStatus;
  };

const windowState = (state: { expanded: string[]; stop: string | null }) => ({
  expanded: state.expanded,
  stop: state.stop,
});

// The visible rows in view; the tab stop's row stays rendered, so Tab always finds it (R89).
const TreeViewWindow: FC<{
  items: TreeItemData[];
  scroller: HTMLElement | null;
  options: Required<VirtualOptions>;
}> = ({ items, scroller, options }) => {
  const { expanded = [], stop = null } = useTreeState(windowState) ?? {};
  const rows = visibleTreeRows(items, expanded);
  const keyAt = (index: number) => rows[index]?.item.value ?? String(index);
  const keep = () => [rows.findIndex(row => row.item.value === stop)];
  const renderRow = (at: { index: number }, text?: (el: HTMLElement | null) => () => void) => {
    const row = rows[at.index];
    return (
      row && (
        <TreeViewItem key={row.item.value} value={row.item.value}>
          {/* With find in page, an empty slot the window fills (TreeViewItem's bare-text label, R111). */}
          {text ? <span ref={text} className='min-w-0 flex-1 truncate' /> : row.item.label}
        </TreeViewItem>
      )
    );
  };
  const findableAt = (index: number) => rows[index]?.item.label ?? '';
  return (
    <VirtualRows
      {...options}
      count={rows.length}
      keyAt={keyAt}
      keep={keep}
      scroller={scroller}
      findableAt={findableAt}
    >
      {renderRow}
    </VirtualRows>
  );
};

/**
 * An interactive hierarchy drawn and keyed like components/TreeView: nested `TreeViewItem`s are the
 * subtree. Each branch (or, when selectable, each row) is a tab stop; Enter/Space press it and
 * Right/Left open and close a branch. With `items`, flat mode: the rows are siblings (see `items`).
 */
export const TreeView: FC<TreeViewProps> = ({
  className,
  children,
  virtual,
  onHighlight,
  onExpandedChange,
  ref,
  'data-testid': testId,
  ...props
}) => {
  const { items, onLoadMore, status } = props;
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const rootRef = useMergedRef(ref, setScroller);
  const { windows, onHighlight: reveal } = useVirtualWindows(onHighlight);
  const options = resolveVirtual(virtual, 28);
  useDevWarning(
    Boolean(options) && (!items || children !== undefined),
    '[TreeView] `virtual` windows the rows of `items` only: give `items` and no children. Rendering every row.',
  );
  const windowed = options && items && children === undefined ? options : undefined;
  // Show the empty state whenever no items are rendered (e.g. an empty search), as today.
  const hasItems = windowed
    ? (items ?? []).length > 0
    : Children.toArray(children).some(
        child =>
          isValidElement(child) &&
          typeof child.type !== 'string' &&
          'displayName' in child.type &&
          child.type.displayName === 'TreeViewItem',
      );

  return (
    <TestIdProvider value={testId}>
      <TreeDepthProvider value={{ depth: 0, indent: TREE_VIEW_INDENT_STEP, gap: undefined }}>
        <VirtualWindows value={windows}>
          <TreeRoot
            {...props}
            // The kernel's other reasons (`imperative`, `find-in-page`) never come from a tree the
            // lab renders; the filter only narrows the details to the lab's reasons.
            onExpandedChange={
              onExpandedChange &&
              ((expanded, details) => {
                if (details.reason !== 'imperative' && details.reason !== 'find-in-page')
                  onExpandedChange(expanded, details);
              })
            }
            ref={windowed ? rootRef : ref}
            onHighlight={windowed ? reveal : onHighlight}
            data-testid={testId}
            className={cn(
              'flex w-full flex-col',
              windowed && 'relative overflow-y-auto',
              className,
            )}
          >
            {windowed ? (
              <TreeViewWindow items={items ?? []} scroller={scroller} options={windowed} />
            ) : (
              children
            )}
            {/* Nested mode ignores `onLoadMore`, so its error row has no Retry. */}
            <ListStatusRows list='tree' status={status} onRetry={items && onLoadMore} />
            {!hasItems && status !== 'loading' && (
              <div data-slot='tree-view-empty' className='flex h-32 items-center justify-center'>
                <Text size='sm' color='secondary'>
                  No results
                </Text>
              </div>
            )}
          </TreeRoot>
        </VirtualWindows>
      </TreeDepthProvider>
    </TestIdProvider>
  );
};

TreeView.displayName = 'TreeView';
