import {
  Children,
  type ComponentProps,
  type ComponentPropsWithRef,
  type FC,
  isValidElement,
} from 'react';
import type {
  ChangeDetails,
  TreeCheckStrategy,
  TreeViewExpandReason,
} from '@wallarm-org/behaviors';
import { TreeViewRoot } from '@wallarm-org/behaviors/react';
import { Text } from '../../components/Text';
import { TREE_VIEW_INDENT_STEP } from '../../components/TreeView';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { TreeDepthProvider } from '../../utils/treeDepth';

export type TreeViewSelectDetails = ChangeDetails<'item-press'>;
export type TreeViewExpandDetails = ChangeDetails<TreeViewExpandReason>;
export type TreeViewCheckDetails = ChangeDetails<'item-press'>;

type TreeViewValueProps =
  | {
      multiple?: false;
      /** The selected item; `null` selects none. */
      value?: string | null;
      defaultValue?: string | null;
      /** Called before the change; `details.cancel()` keeps the current value. */
      onValueChange?: (value: string | null, details: TreeViewSelectDetails) => void;
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: TreeViewSelectDetails) => void;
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
    onExpandedChange?: (expanded: string[], details: TreeViewExpandDetails) => void;
    /** The checked items (rows with a TreeViewCheckbox show them), as `checkStrategy` reports them. */
    checked?: string[];
    defaultChecked?: string[];
    onCheckedChange?: (checked: string[], details: TreeViewCheckDetails) => void;
    /** How checks cascade and what `checked` lists. Defaults to `'leaf'`. */
    checkStrategy?: TreeCheckStrategy;
    /** Disables every item. */
    disabled?: boolean;
  };

/**
 * An interactive hierarchy drawn and keyed like components/TreeView: nested `TreeViewItem`s are the
 * subtree. Each branch (or, when selectable, each row) is a tab stop; Enter/Space press it and
 * Right/Left open and close a branch.
 */
export const TreeView: FC<TreeViewProps> = ({
  className,
  children,
  'data-testid': testId,
  ...props
}) => {
  // Show the empty state whenever no items are rendered (e.g. an empty search), as today.
  const hasItems = Children.toArray(children).some(
    child =>
      isValidElement(child) &&
      (child.type as { displayName?: string }).displayName === 'TreeViewItem',
  );

  return (
    <TestIdProvider value={testId}>
      <TreeDepthProvider value={{ depth: 0, indent: TREE_VIEW_INDENT_STEP, gap: undefined }}>
        <TreeViewRoot
          // The rest keeps the value union; TS loses it through the destructuring above.
          {...(props as ComponentProps<typeof TreeViewRoot>)}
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
        </TreeViewRoot>
      </TreeDepthProvider>
    </TestIdProvider>
  );
};

TreeView.displayName = 'TreeView';
