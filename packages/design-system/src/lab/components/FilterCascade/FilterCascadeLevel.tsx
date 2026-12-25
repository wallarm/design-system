import {
  createContext,
  type FC,
  Fragment,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useContext,
} from 'react';

import { select } from '@wallarm-org/behaviors';
import { usePart, useSelectState } from '@wallarm-org/behaviors/react';

import {
  dropdownMenuItemIndicatorClassName,
  dropdownMenuItemVariants,
  dropdownMenuLabelVariants,
} from '../../../components/DropdownMenu/classes';
import {
  filterCascadeEmptyClassNames,
  filterCascadeItemClassNames,
  filterCascadePanelClassNames,
} from '../../../components/FilterCascade/classes';
import { Check, ChevronRight } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { LevelLoading } from '../../lib/listStatus';
import { LevelError } from '../Select/LevelError';
import { SelectListbox } from '../Select/SelectListbox';
import {
  type FilterCascadeEntry,
  type FilterCascadeLevelData,
  PanelSlotsContext,
  useFilterCascade,
  useFilterCascadeContext,
} from './FilterCascadeContext';
import { keyOf } from './lib';

// ----------------------------------------------------------------------------------------- Item

const ItemContext = createContext<FilterCascadeEntry | null>(null);
// The kernel key of the enclosing level's branch, `null` for the top one.
const ParentKey = createContext<string | null>(null);

interface IndicatorProps {
  item: string;
  disabled?: boolean;
  level: string | null;
}

// The kernel's indicator: the ✓, always rendered and faded in while the option is picked, as DS.
const Indicator: FC<IndicatorProps> = slotProps =>
  usePart(
    select,
    'item-indicator',
    { ...slotProps },
    {
      'aria-hidden': true,
      hidden: false,
      className: 'flex transition-opacity duration-fade ease-out data-[state=unchecked]:opacity-0',
      children: <Check />,
    },
  );

const useItem = (part: string): FilterCascadeEntry => {
  const entry = useContext(ItemContext);
  if (!entry) throw new Error(`${part} must be rendered inside <FilterCascadeItem>`);
  return entry;
};

export interface FilterCascadeItemProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
  /** An entry of a level's `items` (or its `parentItem`) from `useFilterCascade`. */
  item: FilterCascadeEntry;
  /** Defaults to the icon, label and description the collection's accessors give. */
  children?: ReactNode;
}

/**
 * One option (Figma `_select-item`), the kernel's `treeitem`: 32px on one line, 48px with a
 * description. Hovering a branch opens its level beside this panel; clicking picks the item. The
 * end of the row is the item's own: › on a branch, ✓ on the picked option. A search match is a
 * leaf.
 */
export const FilterCascadeItem: FC<FilterCascadeItemProps> = ({
  item,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const { accessors } = useFilterCascadeContext();
  const testId = useTestId('item', testIdProp);
  const { node } = item;
  const level = useContext(ParentKey);
  const data = node.data;
  const key = keyOf(node);
  const branch = !node.trail && (Boolean(node.children) || node.childrenCount === 0);
  const hasIcon = data !== undefined && accessors.getIcon?.(data) != null;
  const hasDescription =
    Boolean(node.trail?.length) ||
    (data !== undefined && !node.isParent && accessors.getDescription?.(data) != null);

  // Zag's: an open branch owns its level, which nests under it in the accessibility tree.
  const owns = useSelectState((state: { highlighted: string[] }, _api: unknown, id) =>
    branch && state.highlighted.includes(key) ? id('level', key) : undefined,
  );

  // The kernel's treeitem under DS's data-slot.
  const row = usePart(
    select,
    'item',
    { value: key, disabled: node.disabled, level },
    {
      // The kernel marks a parent option `data-parent="true"`, as DS.
      'aria-owns': owns,
      ...props,
      'data-testid': testId,
      className: cn(
        dropdownMenuItemVariants({ variant: 'default' }),
        filterCascadeItemClassNames,
        className,
      ),
      children: (
        <>
          <span className='flex min-w-0 flex-1 items-start gap-8'>
            {children ?? (
              <>
                {hasIcon && <FilterCascadeItemIcon />}
                <span className='flex min-w-0 flex-1 flex-col'>
                  <FilterCascadeItemText />
                  {hasDescription && <FilterCascadeItemDescription />}
                </span>
              </>
            )}
          </span>
          <span className={cn(dropdownMenuItemIndicatorClassName, 'h-20')}>
            {branch ? (
              <ChevronRight />
            ) : (
              <Indicator item={key} disabled={node.disabled} level={level} />
            )}
          </span>
        </>
      ),
    },
    'div',
    'filter-cascade-item',
  );

  return <ItemContext value={item}>{row}</ItemContext>;
};

FilterCascadeItem.displayName = 'FilterCascadeItem';

export interface FilterCascadeItemPartProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
}

/** The label. Defaults to the item's label; it is what typeahead and the trigger read. */
export const FilterCascadeItemText: FC<FilterCascadeItemPartProps> = ({
  className,
  children,
  ...props
}) => {
  const { node } = useItem('FilterCascadeItemText');
  const level = useContext(ParentKey);
  return usePart(
    select,
    'item-text',
    { item: keyOf(node), disabled: node.disabled, level },
    { ...props, className: cn('truncate', className), children: children ?? node.label },
    'span',
    'filter-cascade-item-text',
  );
};

FilterCascadeItemText.displayName = 'FilterCascadeItemText';

/**
 * The second line. Defaults to the accessors' description; in the search list, to where the match
 * sits — «Production US › checkout».
 */
export const FilterCascadeItemDescription: FC<FilterCascadeItemPartProps> = ({
  className,
  children,
  ...props
}) => {
  const { accessors } = useFilterCascadeContext();
  const { node } = useItem('FilterCascadeItemDescription');
  const fallback = node.trail?.length
    ? node.trail.join(' › ')
    : node.data === undefined
      ? null
      : accessors.getDescription?.(node.data);
  return (
    <span
      {...props}
      data-slot='filter-cascade-item-description'
      className={cn('truncate text-xs text-text-secondary', className)}
    >
      {children ?? fallback}
    </span>
  );
};

FilterCascadeItemDescription.displayName = 'FilterCascadeItemDescription';

/** Before the label, level with its first line (a 16px slot). Defaults to the accessors' icon. */
export const FilterCascadeItemIcon: FC<FilterCascadeItemPartProps> = ({
  className,
  children,
  ...props
}) => {
  const { accessors } = useFilterCascadeContext();
  const { node } = useItem('FilterCascadeItemIcon');
  return (
    <span
      {...props}
      data-slot='filter-cascade-item-icon'
      className={cn('flex h-20 w-16 shrink-0 items-center justify-center', className)}
    >
      {children ?? (node.data === undefined ? null : accessors.getIcon?.(node.data))}
    </span>
  );
};

FilterCascadeItemIcon.displayName = 'FilterCascadeItemIcon';

// ---------------------------------------------------------------------------------------- Level

const CurrentLevel = createContext<FilterCascadeLevelData | null>(null);

const useLevel = (part: string): FilterCascadeLevelData => {
  const level = useContext(CurrentLevel);
  if (!level) throw new Error(`${part} must be rendered inside <FilterCascadeLevel>`);
  return level;
};

export interface FilterCascadeLevelProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
  /** An entry of `levels` from `useFilterCascade`. */
  level: FilterCascadeLevelData;
  /** Defaults to the level's parent option, then its options. */
  children?: ReactNode;
}

/**
 * One level as its own panel (Figma `select-menu`, 320px), the kernel's level group: the top
 * level opens under the trigger, each next one beside the option that opened it. The top level
 * also holds the search and the sections. While lazy options load the panel shows their outline,
 * if they fail a Retry, both under the parent option (DS hides it, R44).
 */
export const FilterCascadeLevel: FC<FilterCascadeLevelProps> = ({
  level,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const { header, footer } = useContext(PanelSlotsContext);
  const testId = useTestId('level', testIdProp);
  const loadingTestId = useTestId('level-loading');
  const retryTestId = useTestId('retry');
  const top = level.depth === 0;
  const parent = top ? null : keyOf(level.node);

  let body: ReactNode;
  if (level.status === 'loading') {
    body = (
      <>
        <FilterCascadeParentItem />
        <LevelLoading slot='filter-cascade-level-loading' data-testid={loadingTestId} />
      </>
    );
  } else if (level.status === 'error' && parent !== null) {
    body = (
      <>
        <FilterCascadeParentItem />
        <LevelError slot='filter-cascade-level-error' parent={parent} retryTestId={retryTestId} />
      </>
    );
  } else {
    body = children ?? (
      <>
        <FilterCascadeParentItem />
        <FilterCascadeItems />
      </>
    );
  }

  // `data-*` beyond the test id isn't a typed part prop; spread, it passes as on any element.
  const own = {
    ...props,
    'data-level': level.depth,
    'data-testid': testId,
    className: cn(
      filterCascadePanelClassNames,
      'transition-opacity duration-fade ease-out starting:opacity-0',
      className,
    ),
  };
  const rows = <ParentKey value={parent}>{body}</ParentKey>;
  // A deeper panel is the kernel's level group. The top one holds the search and the sections
  // too, which a tree can't (DS keeps them in its list): its group is in the kernel's List, the
  // tree, beside them, and the deeper levels join that tree through `aria-owns`.
  const group = usePart(
    select,
    'level',
    { parent },
    top ? { className: 'flex flex-col gap-1', children: rows } : { ...own, children: rows },
    'div',
    top ? 'filter-cascade-level-group' : 'filter-cascade-level',
  );

  return (
    <CurrentLevel value={level}>
      {top ? (
        <div {...own} data-slot='filter-cascade-level'>
          {header}
          <SelectListbox>{group}</SelectListbox>
          {footer}
        </div>
      ) : (
        group
      )}
    </CurrentLevel>
  );
};

FilterCascadeLevel.displayName = 'FilterCascadeLevel';

export interface FilterCascadeItemsProps {
  /** Which of the level's options to render; all of them by default. */
  filter?: (item: FilterCascadeEntry) => boolean;
  /** Renders one option; a default `FilterCascadeItem` otherwise. */
  children?: (item: FilterCascadeEntry) => ReactNode;
}

/** The current level's options (without its parent option), in order. */
export const FilterCascadeItems: FC<FilterCascadeItemsProps> = ({ filter, children }) => {
  const level = useLevel('FilterCascadeItems');
  const items = filter ? level.items.filter(filter) : level.items;
  return items.map(item =>
    children ? (
      <Fragment key={item.node.value}>{children(item)}</Fragment>
    ) : (
      <FilterCascadeItem key={item.node.value} item={item} />
    ),
  );
};

FilterCascadeItems.displayName = 'FilterCascadeItems';

export type FilterCascadeParentItemProps = Omit<FilterCascadeItemProps, 'item'>;

/** The current level's parent option — «Deployment level» — when the root has `parentLabel`. */
export const FilterCascadeParentItem: FC<FilterCascadeParentItemProps> = props => {
  const level = useLevel('FilterCascadeParentItem');
  return level.parentItem ? <FilterCascadeItem {...props} item={level.parentItem} /> : null;
};

FilterCascadeParentItem.displayName = 'FilterCascadeParentItem';

export interface FilterCascadeLevelsProps {
  /** Lays a level's rows out; the default is its parent option, then its options. */
  children?: (level: FilterCascadeLevelData) => ReactNode;
}

/**
 * Every open level as a `FilterCascadeLevel` — what `FilterCascadeContent` renders on its own.
 * Pass a function to lay a level's rows out: group labels, an option set apart. While the search
 * shows its list, the top panel holds the matches as treeitems; when it matches nothing, says so.
 */
export const FilterCascadeLevels: FC<FilterCascadeLevelsProps> = ({ children }) => {
  const { levels, isEmpty, isSearchList } = useFilterCascade();
  const rows = (level: FilterCascadeLevelData) => {
    if (isEmpty) return <FilterCascadeEmpty />;
    // The search list is one plain level — matches with their paths, no groups to lay out.
    if (isSearchList) return;
    return children?.(level);
  };
  return levels.map(level => (
    <FilterCascadeLevel key={level.depth} level={level}>
      {rows(level)}
    </FilterCascadeLevel>
  ));
};

FilterCascadeLevels.displayName = 'FilterCascadeLevels';

export interface FilterCascadeGroupLabelProps
  extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/** A caption over the options that follow it — «Deployments», «Applications». */
export const FilterCascadeGroupLabel: FC<FilterCascadeGroupLabelProps> = ({
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('group-label', testIdProp);
  return (
    <div
      {...props}
      data-slot='filter-cascade-group-label'
      data-testid={testId}
      className={cn(dropdownMenuLabelVariants({ inset: false }), className)}
    />
  );
};

FilterCascadeGroupLabel.displayName = 'FilterCascadeGroupLabel';

export interface FilterCascadeEmptyProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/** The row the top panel shows when the search matches nothing. Defaults to «No results». */
export const FilterCascadeEmpty: FC<FilterCascadeEmptyProps> = ({
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('empty', testIdProp);
  return (
    <div
      {...props}
      data-slot='filter-cascade-empty'
      data-testid={testId}
      className={cn(filterCascadeEmptyClassNames, className)}
    >
      {children ?? 'No results'}
    </div>
  );
};

FilterCascadeEmpty.displayName = 'FilterCascadeEmpty';
