import {
  createContext,
  type FC,
  Fragment,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useContext,
} from 'react';
import type { PathNode } from '@wallarm-org/behaviors';
import {
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectRetryTrigger,
  useSelectState,
} from '@wallarm-org/behaviors/react';
import { Button } from '../../components/Button';
import { Checkmark } from '../../components/Checkmark';
import {
  dropdownMenuItemIndicatorClassName,
  dropdownMenuItemVariants,
  dropdownMenuLabelVariants,
} from '../../components/DropdownMenu/classes';
import { Skeleton } from '../../components/Skeleton';
import { Check, ChevronRight } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import type { SelectDataItem } from './collection';
import { useSelectContext } from './SelectContext';

// Copies of FilterCascadeItem / FilterCascadeGroupLabel / FilterCascadeEmpty recipes: those files
// reach Ark through `components/DropdownMenu/index.ts`.

export interface SelectLevelItemState {
  /** The row opens a level, a content one too (a search result never does, as FilterCascade's). */
  branch: boolean;
  /** Selected; with `multiple`, a branch is `'indeterminate'` while only some of its leaves are. */
  checked: boolean | 'indeterminate';
}

/** One open level, as `SelectLevels` hands it to its render function (FilterCascade's). */
export interface SelectLevelData {
  /** The branch that opened the level; `null` for the top one. */
  parent: string | null;
  depth: number;
  /** The level's rows, without its parent row. */
  items: PathNode[];
  /** The branch's parent row («Deployment level»), with the root's `parentLabel`. */
  parentItem?: PathNode;
  status: 'ready' | 'loading' | 'error';
}

interface LevelContextValue {
  level: SelectLevelData;
  renderItem?: (item: SelectDataItem, state: SelectLevelItemState) => ReactNode;
}

/** @internal What `SelectLevels` gives the parts of the level it renders. */
export const LevelContext = createContext<LevelContextValue | null>(null);

const useLevel = (part: string): LevelContextValue => {
  const level = useContext(LevelContext);
  if (!level) throw new Error(`${part} must be rendered inside <SelectLevels>`);
  return level;
};

/** @internal A copy of FilterCascadeLevel's panel recipe: a level's and a content level's box. */
export const LEVEL_PANEL = cn(
  // Figma `select-menu`: the `DropdownMenu` panel, 320px wide.
  'flex w-320 shrink-0 flex-col gap-1 overflow-y-auto overscroll-none',
  'max-h-[min(400px,var(--available-height))]',
  'rounded-12 border border-border-primary-light bg-bg-surface-2 p-8 shadow-md',
  // Each next level overlaps the previous panel's edge, as nested menus do.
  'not-first:-ml-4',
);

const LEVEL_ITEM = cn(
  dropdownMenuItemVariants({ variant: 'default' }),
  'items-start gap-4 data-[state=checked]:bg-states-primary-active',
);

const isMultiple = (state: { multiple: boolean }) => state.multiple;

export interface SelectLevelItemProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
  /** A row of the level: an entry of `items`, or its `parentItem`. */
  node: PathNode;
  /**
   * Its place in the level's rows, the parent row first (a window's row): sets `aria-posinset` and
   * `aria-setsize`, and the open list then walks its data, not the page.
   */
  index?: number;
}

interface LevelRowProps extends SelectLevelItemProps {
  /** A search result's ancestors, joined. */
  path?: string;
  /** The row's item when the collection has none for `node` (a parent row). */
  item?: SelectDataItem;
}

/**
 * One row (FilterCascadeItem, `--item`): a `treeitem` in a level, an `option` in the search list.
 * The consumer's attributes and `ref` land on that element.
 */
const LevelRow: FC<LevelRowProps> = ({
  node,
  path,
  item: own,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('item', testIdProp);
  const renderItem = useContext(LevelContext)?.renderItem;
  const { itemOf } = useSelectContext();
  const item = own ?? itemOf(node.value) ?? { value: node.value, label: node.label };
  const multiple = useSelectState(isMultiple) ?? false;
  // R23: the draft while Apply is mounted.
  const check = useSelectState((state, api) =>
    api.checked(state.draft ?? state.value, state.multiple, node.value),
  );
  const checked = check === 'indeterminate' ? check : check === 'checked';
  const branch = path === undefined && Boolean(node.children || node.lazy || node.content);
  const Icon = item.icon;
  const description = path || item.description;

  return (
    <SelectItem
      {...props}
      value={node.value}
      disabled={node.disabled}
      data-testid={testId}
      className={cn(LEVEL_ITEM, className)}
    >
      <span className='flex min-w-0 flex-1 items-start gap-8'>
        {multiple && (
          <span aria-hidden data-slot='select-level-checkbox' className='flex shrink-0'>
            <Checkmark checkedState={checked} />
          </span>
        )}
        {renderItem ? (
          renderItem(item, { branch, checked })
        ) : (
          <>
            {(item.leading ?? Icon) && (
              <span className='flex h-20 w-16 shrink-0 items-center justify-center'>
                {item.leading ?? (Icon && <Icon />)}
              </span>
            )}
            <span className='flex min-w-0 flex-1 flex-col'>
              <SelectItemText className='truncate'>{item.label}</SelectItemText>
              {description && (
                <span
                  data-slot={path ? 'select-level-path' : 'select-level-description'}
                  className='truncate text-xs text-text-secondary'
                >
                  {description}
                </span>
              )}
            </span>
          </>
        )}
      </span>
      <span className={cn(dropdownMenuItemIndicatorClassName, 'h-20')}>
        {branch ? (
          <ChevronRight data-slot='select-level-chevron' />
        ) : multiple ? null : (
          <SelectItemIndicator aria-hidden className='flex'>
            <Check />
          </SelectItemIndicator>
        )}
      </span>
    </SelectItem>
  );
};

LevelRow.displayName = 'SelectLevelItem';

/** @internal The row with the search list's and the parent row's extras. */
export { LevelRow };

/** One row of a level (FilterCascadeItem), for a `SelectLevels` render function. */
export const SelectLevelItem: FC<SelectLevelItemProps> = LevelRow;

export interface SelectLevelItemsProps {
  /** Which of the level's rows to render; all of them by default. */
  filter?: (node: PathNode) => boolean;
  /** Renders one row; a default `SelectLevelItem` otherwise. */
  children?: (node: PathNode) => ReactNode;
}

/** The current level's rows (without its parent row), in order (FilterCascadeItems). */
export const SelectLevelItems: FC<SelectLevelItemsProps> = ({ filter, children }) => {
  const { level } = useLevel('SelectLevelItems');
  const nodes = filter ? level.items.filter(filter) : level.items;
  return nodes.map(node =>
    children ? (
      <Fragment key={node.value}>{children(node)}</Fragment>
    ) : (
      <LevelRow key={node.value} node={node} />
    ),
  );
};

SelectLevelItems.displayName = 'SelectLevelItems';

export type SelectLevelParentItemProps = Omit<SelectLevelItemProps, 'node'>;

/** The current level's parent row («Deployment level») when the root has `parentLabel`. */
export const SelectLevelParentItem: FC<SelectLevelParentItemProps> = props => {
  const { level } = useLevel('SelectLevelParentItem');
  const { itemOf } = useSelectContext();
  const node = level.parentItem;
  if (!node) return null;
  // P5: the branch's own item (its icon), with no description.
  const item = {
    ...itemOf(level.parent ?? ''),
    value: node.value,
    label: node.label,
    description: undefined,
  };
  return <LevelRow {...props} node={node} item={item} />;
};

SelectLevelParentItem.displayName = 'SelectLevelParentItem';

export interface SelectLevelGroupLabelProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/** A caption over the rows that follow it — «Deployments», «Applications». No role (Task 1 G1). */
export const SelectLevelGroupLabel: FC<SelectLevelGroupLabelProps> = ({
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('group-label', testIdProp);
  return (
    <div
      {...props}
      data-slot='select-level-group-label'
      data-testid={testId}
      className={cn(dropdownMenuLabelVariants({ inset: false }), className)}
    />
  );
};

SelectLevelGroupLabel.displayName = 'SelectLevelGroupLabel';

export interface SelectLevelEmptyProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/** The row the top panel shows when the search matches nothing. Defaults to «No results». */
export const SelectLevelEmpty: FC<SelectLevelEmptyProps> = ({
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('empty', testIdProp);
  return (
    <div
      {...props}
      data-slot='select-level-empty'
      data-testid={testId}
      className={cn('px-8 py-10 text-center text-sm text-text-secondary', className)}
    >
      {children ?? 'No results'}
    </div>
  );
};

SelectLevelEmpty.displayName = 'SelectLevelEmpty';

// FilterCascadeLevel's LevelLoading: three option outlines (Task 1 L2).
const SKELETON_WIDTHS = [64, 48, 56];

interface LevelStatusProps {
  /** `select-level-…` under a level's parent row, `select-…` after the top list's last row. */
  slot: string;
  'data-testid'?: string;
}

/**
 * @internal FilterCascadeLevel's LevelLoading, without its inner aria-busy: the level group or the
 * listbox has it (R45).
 */
export const LevelLoading: FC<LevelStatusProps> = ({ slot, 'data-testid': testId }) => (
  <div data-slot={slot} data-testid={testId} className='flex flex-col gap-1'>
    {SKELETON_WIDTHS.map(width => (
      <div key={width} className='flex items-center gap-8 px-8 py-8'>
        <Skeleton width='16px' height='16px' rounded='full' />
        <Skeleton width={`${width}%`} height='12px' rounded={4} />
      </div>
    ))}
  </div>
);

// The Retry button unmounts as the level loads again: keep the focus in the list (FilterCascade
// drops it to the body, E2).
const keepFocus = (event: MouseEvent<HTMLButtonElement>) => {
  event.currentTarget.closest<HTMLElement>('[role=listbox]')?.focus({ preventScroll: true });
};

interface LevelErrorProps extends LevelStatusProps {
  /** The failed level's branch; none for the top list's failed page (`onLoadMore` again). */
  parent?: string;
  /** The Retry button's `data-testid`. */
  retryTestId?: string;
}

/** @internal FilterCascadeLevel's error row: `Couldn’t load` and a ghost Retry. */
export const LevelError: FC<LevelErrorProps> = ({
  slot,
  parent,
  retryTestId,
  'data-testid': testId,
}) => (
  <div
    data-slot={slot}
    data-testid={testId}
    className='flex items-center justify-between gap-8 py-2 pl-8 text-sm text-text-secondary'
  >
    Couldn’t load
    <SelectRetryTrigger parent={parent} asChild>
      <Button
        variant='ghost'
        color='neutral'
        size='small'
        data-testid={retryTestId}
        onClick={keepFocus}
      >
        Retry
      </Button>
    </SelectRetryTrigger>
  </div>
);
