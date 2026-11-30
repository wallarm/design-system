import {
  Children,
  type ComponentProps,
  type ComponentPropsWithRef,
  type FC,
  isValidElement,
} from 'react';
import type {
  ChangeDetails,
  ListHighlightDetails,
  TreeCheckStrategy,
  TreeExpandReason,
  TreeItemData,
} from '@wallarm-org/behaviors';
import { TreeRoot } from '@wallarm-org/behaviors/react';
import { Text } from '../../components/Text';
import { TREE_VIEW_INDENT_STEP } from '../../components/TreeView';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { TreeDepthProvider } from '../../utils/treeDepth';

export type TreeSelectDetails = ChangeDetails<'item-press'>;
export type TreeExpandDetails = ChangeDetails<TreeExpandReason>;
export type TreeCheckDetails = ChangeDetails<'item-press'>;

type TreeValueProps =
  | {
      multiple?: false;
      /** The selected item; `null` selects none. */
      value?: string | null;
      defaultValue?: string | null;
      /** Called before the change; `details.cancel()` keeps the current value. */
      onValueChange?: (value: string | null, details: TreeSelectDetails) => void;
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: TreeSelectDetails) => void;
    };

export type TreeProps = Omit<
  ComponentPropsWithRef<'div'>,
  'defaultValue' | 'defaultChecked' | 'onChange'
> &
  TestableProps &
  TreeValueProps & {
    /** Rows select on press; otherwise a branch row's press opens or closes it. */
    selectable?: boolean;
    /** The open branches, by item value. */
    expanded?: string[];
    defaultExpanded?: string[];
    onExpandedChange?: (expanded: string[], details: TreeExpandDetails) => void;
    /** The checked items (rows with a TreeCheckbox show them), as `checkStrategy` reports them. */
    checked?: string[];
    defaultChecked?: string[];
    onCheckedChange?: (checked: string[], details: TreeCheckDetails) => void;
    /** How checks cascade and what `checked` lists. Defaults to `'leaf'`. */
    checkStrategy?: TreeCheckStrategy;
    /** Disables every item. */
    disabled?: boolean;
    /**
     * The whole tree as data: flat mode (UI SDK's), for a list that renders only some rows (a
     * window). Render the rows of `visibleTreeRows(items, expanded)` as sibling `TreeItem`s, with
     * no nested ones: level, branch and `disabled` come from the data. One tab stop, UI SDK's keys
     * over every row that shows, mounted or not, and the check cascade over the data. Pass the
     * same array while the tree is the same.
     */
    items?: TreeItemData[];
    /** Flat mode: a keyboard move landed, mounted or not: scroll the window to `details.index`. */
    onHighlight?: (value: string, details: ListHighlightDetails) => void;
  };

/**
 * An interactive hierarchy drawn and keyed like components/TreeView: nested `TreeItem`s are the
 * subtree. Each branch (or, when selectable, each row) is a tab stop; Enter/Space press it and
 * Right/Left open and close a branch. With `items`, flat mode: the rows are siblings (see `items`).
 */
export const Tree: FC<TreeProps> = ({ className, children, 'data-testid': testId, ...props }) => {
  // Show the empty state whenever no items are rendered (e.g. an empty search), as today.
  const hasItems = Children.toArray(children).some(
    child =>
      isValidElement(child) && (child.type as { displayName?: string }).displayName === 'TreeItem',
  );

  return (
    <TestIdProvider value={testId}>
      <TreeDepthProvider value={{ depth: 0, indent: TREE_VIEW_INDENT_STEP, gap: undefined }}>
        <TreeRoot
          // The rest keeps the value union; TS loses it through the destructuring above.
          {...(props as ComponentProps<typeof TreeRoot>)}
          data-testid={testId}
          className={cn('flex w-full flex-col', className)}
        >
          {children}
          {!hasItems && (
            <div data-slot='tree-view-empty' className='flex h-32 items-center justify-center'>
              <Text size='sm' color='secondary'>
                No results
              </Text>
            </div>
          )}
        </TreeRoot>
      </TreeDepthProvider>
    </TestIdProvider>
  );
};

Tree.displayName = 'Tree';
