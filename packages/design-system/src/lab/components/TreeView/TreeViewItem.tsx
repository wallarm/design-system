import {
  Children,
  type ComponentPropsWithRef,
  type FC,
  isValidElement,
  type ReactNode,
} from 'react';
import {
  TreeGroup as GroupPart,
  TreeItem as ItemPart,
  TreeRow as RowPart,
  TreeToggle as TogglePart,
  useTreeState,
} from '@wallarm-org/behaviors/react';
import { TREE_VIEW_INDENT_STEP } from '../../../components/TreeView';
import { treeViewRowVariants } from '../../../components/TreeView/classes';
import { SquareMinus, SquarePlus } from '../../../icons';
import { Collapse } from '../../../utils/Collapse';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { TreeDepthProvider, useTreeDepth } from '../../../utils/treeDepth';
import { useDevWarning } from '../../lib/virtual';

/** X position (px) of the first connector rail, measured from the row's left edge. */
const RAIL_BASE_LEFT = 14;

export interface TreeViewItemProps
  extends Omit<ComponentPropsWithRef<'div'>, 'value'>,
    TestableProps {
  /** Its key in the tree's value, expanded and checked. */
  value: string;
  disabled?: boolean;
  /** A branch (with a toggle) even before its children are known, e.g. while they load. */
  expandable?: boolean;
  /** `false`: a selectable tree can't select this row (a folder in a file picker). */
  selectable?: boolean;
  /** Row content, then nested `TreeViewItem`s: the collapsible subtree. */
  children?: ReactNode;
}

const keysOf = (value: string | null | string[]) =>
  Array.isArray(value) ? value : value === null ? [] : [value];

/**
 * A `role="treeitem"`, which takes `ref` and every prop but `className` (the drawn row's, as today).
 * Nested `TreeViewItem` children are its subtree and make it a branch. In a flat-mode TreeView (`items`)
 * it is one row: its level and branch come from the data, and it renders no subtree.
 */
export const TreeViewItem: FC<TreeViewItemProps> = ({
  value,
  disabled = false,
  expandable,
  selectable: ownSelectable = true,
  className,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const nestedDepth = useTreeDepth();
  const testId = useTestId('item', ownTestId);
  const toggleTestId = useTestId('toggle');
  const spacerTestId = useTestId('toggle-spacer');
  const groupTestId = useTestId('group');
  const tree = useTreeState((state, api) => {
    // Flat mode (R87): level, branch and `disabled` come from this render's data.
    const shape = state.items && api.collection(state.items);
    return {
      open: state.expanded.includes(value),
      selected: state.selectable && ownSelectable && keysOf(state.value).includes(value),
      selectable: state.selectable,
      off: state.disabled || Boolean(api.flags(state, value, { disabled }).disabled),
      flat: shape ? { level: shape.level(value), branch: shape.isBranch(value) } : undefined,
    };
  });
  const { open = false, selected = false, selectable = false, off = disabled, flat } = tree ?? {};
  const depth = flat ? Math.max(0, flat.level - 1) : nestedDepth;

  // Split children: nested items form the subtree, the rest is row content.
  const nestedItems: ReactNode[] = [];
  const content: ReactNode[] = [];
  let labelIndex = 0;
  for (const child of Children.toArray(children)) {
    if (isValidElement(child) && child.type === TreeViewItem) {
      nestedItems.push(child);
    } else if (typeof child === 'string' || typeof child === 'number') {
      // Wrap bare text so long titles truncate while inline slots keep their size.
      labelIndex += 1;
      content.push(
        <span key={`label-${labelIndex}`} className='min-w-0 flex-1 truncate'>
          {child}
        </span>,
      );
    } else {
      content.push(child);
    }
  }

  useDevWarning(
    Boolean(flat) && nestedItems.length > 0,
    `[TreeView] TreeViewItem "${value}" has nested TreeItems, but the TreeView has \`items\` (flat mode): ` +
      'render the rows of visibleTreeRows(items, expanded) as siblings instead.',
  );

  const branch = flat ? flat.branch : Boolean(expandable) || nestedItems.length > 0;
  // In a selectable tree a row presses to select (an unselectable one not at all), else a branch toggles.
  const interactive = !off && (selectable ? ownSelectable : branch);
  const paddingLeft = depth * TREE_VIEW_INDENT_STEP;

  return (
    <ItemPart
      {...props}
      value={value}
      branch={branch}
      disabled={disabled}
      selectable={ownSelectable}
      data-testid={testId}
    >
      <RowPart
        className={cn(treeViewRowVariants({ interactive, selected, disabled: off }), className)}
      >
        {/* Connector rails for each ancestor level (keyed by unique x-offset) */}
        {Array.from({ length: depth }, (_, k) => RAIL_BASE_LEFT + k * TREE_VIEW_INDENT_STEP).map(
          left => (
            <span
              key={left}
              aria-hidden
              data-slot='tree-view-rail'
              className='pointer-events-none absolute inset-y-0 w-px bg-border-primary-light'
              style={{ left }}
            />
          ),
        )}

        <div
          className='flex h-24 min-w-0 flex-1 items-center gap-4 text-xs text-text-primary [&>svg]:icon-xs [&>svg]:shrink-0 [&>svg]:text-text-secondary'
          style={{ paddingLeft }}
          data-slot='tree-view-left'
        >
          {branch ? (
            <TogglePart
              data-testid={toggleTestId}
              aria-label={open ? 'Collapse' : 'Expand'}
              className='flex shrink-0 cursor-pointer items-center justify-center text-text-secondary disabled:cursor-not-allowed'
            >
              {open ? <SquareMinus size='xs' /> : <SquarePlus size='xs' />}
            </TogglePart>
          ) : (
            <span
              aria-hidden
              className='size-12 shrink-0'
              data-slot='tree-view-toggle-spacer'
              data-testid={spacerTestId}
            />
          )}

          {content}
        </div>
      </RowPart>

      {/* Flat mode has no group: the subtree's rows are siblings. */}
      {branch && !flat && (
        <GroupPart asChild data-testid={groupTestId}>
          <Collapse open={open}>
            <TreeDepthProvider
              value={{ depth: depth + 1, indent: TREE_VIEW_INDENT_STEP, gap: undefined }}
            >
              {nestedItems}
            </TreeDepthProvider>
          </Collapse>
        </GroupPart>
      )}
    </ItemPart>
  );
};

TreeViewItem.displayName = 'TreeViewItem';
