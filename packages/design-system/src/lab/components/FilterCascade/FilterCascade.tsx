import { type HTMLAttributes, type ReactNode, useRef, useState } from 'react';
import { type ChangeSource, changeDetails } from '@wallarm-org/behaviors';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import type { ListCollection, SelectDataItem } from '../Select/collection';
import {
  Select,
  type SelectOpenChangeDetails,
  type SelectValueChangeDetails,
  type SelectValueChangeReason,
} from '../Select/Select';
import { useSelectSearch } from '../Select/useSelectSearch';
import { FilterCascadeContext, type FilterCascadeContextValue } from './FilterCascadeContext';
import {
  type CascadeItem,
  type FilterCascadeCollection,
  fromPathKey,
  toCascadeItems,
  toKernelPath,
  toListCollection,
} from './lib';

export interface FilterCascadeValueChangeDetails<T = unknown> {
  /** The picked path, top level first; `[]` once cleared. */
  value: string[];
  /** The consumer's items along the path. */
  items: T[];
  /** Ours: why, the Select's words; `clear-press` for the ✕ and Backspace. */
  reason: SelectValueChangeReason;
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
}

export interface FilterCascadeProps<T = unknown>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'>,
    TestableProps {
  /** Attribute name: the trigger text, its aria-label, «Clear {label}», «Search {label}». */
  label: string;
  /** From `createFilterCascadeCollection`. */
  collection: FilterCascadeCollection<T>;
  /** Controlled path, top level first; `[]` = unset. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (details: FilterCascadeValueChangeDetails<T>) => void;
  open?: boolean;
  defaultOpen?: boolean;
  /** Ours: the second argument, the Select's details (`reason`, `event`, `source`). */
  onOpenChange?: (open: boolean, details: SelectOpenChangeDetails) => void;
  /**
   * Loads the next level of an item the collection marks with `hasChildren` — when the item is
   * first highlighted, or when it is on the picked path.
   */
  loadChildren?: (item: T, path: string[]) => Promise<T[]>;
  /**
   * Puts an option at the top of every next level that picks the item which opened it —
   * «Deployment level». With it, a row that opens a level only opens it; without it, the row
   * itself is picked.
   */
  parentLabel?: string | ((item: T) => string);
  /**
   * What the search matches: every loaded level, as one list with each match's path (`'all'`),
   * or the top level only, its levels still opening beside it (`'top'`).
   * @default 'all'
   */
  searchIn?: 'all' | 'top';
  /**
   * Top-level option count from which `FilterCascadeSearch` renders.
   * @default 8
   */
  searchThreshold?: number;
  disabled?: boolean;
  children?: ReactNode;
}

const DEFAULT_SEARCH_THRESHOLD = 8;
const EMPTY: string[] = [];

/**
 * A filter over a hierarchy on the lab Select (behaviors `select`, `valueMode: 'path'`): the 36px
 * pill of `FilterDropdown`, and a menu whose levels open beside each other, each its own panel.
 * Kernel keys are whole value paths, so a value may repeat across levels (DS R27).
 */
export const FilterCascade = <T,>({
  label,
  collection,
  value: valueProp,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  loadChildren,
  parentLabel,
  searchIn = 'all',
  searchThreshold = DEFAULT_SEARCH_THRESHOLD,
  disabled = false,
  className,
  children,
  'data-testid': testId,
  ...props
}: FilterCascadeProps<T>) => {
  const [valueState, setValueState] = useState<string[]>(defaultValue ?? EMPTY);
  const value = valueProp ?? valueState;
  const base = toListCollection(collection);
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(base, {
    searchIn,
    searchThreshold,
  });
  // The items `loadChildren` gave, by kernel key: `items` in the change details reads them.
  const loaded = useRef(new Map<string, CascadeItem<T>>());
  const triggerRef = useRef<HTMLButtonElement>(null);

  const itemsOf = (path: string[]) =>
    toKernelPath(path).flatMap(key => {
      const item = base.find(key) ?? loaded.current.get(key);
      return item ? [item.data] : [];
    });
  const pick = (
    next: string[],
    { reason, event, source }: Pick<SelectValueChangeDetails, 'reason' | 'event' | 'source'>,
  ) => {
    setValueState(next);
    onSearchChange('');
    onValueChange?.({ value: next, items: itemsOf(next), reason, event, source });
  };
  const clear = (event?: Event) => {
    if (disabled || value.length === 0) return;
    const { reason, source } = changeDetails('clear-press', event);
    pick(EMPTY, { reason, event, source });
  };
  const handleValueChange = (keys: Array<string | object>, details: SelectValueChangeDetails) => {
    const last = keys.at(-1);
    pick(typeof last === 'string' ? fromPathKey(last) : EMPTY, details);
  };
  const handleOpenChange = (next: boolean, details: SelectOpenChangeDetails) => {
    // Every session starts from the full list.
    if (!next) onSearchChange('');
    onOpenChange?.(next, details);
  };
  const handleLoadChildren =
    loadChildren &&
    (async (item: CascadeItem<T>) => {
      const list = await loadChildren(item.data, item.path);
      const children = toCascadeItems(list, collection.accessors, item.path);
      for (const child of children) loaded.current.set(child.value, child);
      return children;
    });
  const labelOfParent =
    typeof parentLabel === 'function'
      ? (item: CascadeItem<T>) => parentLabel(item.data)
      : parentLabel;

  const context: FilterCascadeContextValue = {
    accessors: collection.accessors as FilterCascadeContextValue['accessors'],
    label,
    value,
    clear,
    triggerRef,
    query: searchValue,
    setQuery: onSearchChange,
    isSearchable: collection.items.length >= searchThreshold,
    disabled,
  };

  return (
    <FilterCascadeContext value={context}>
      <Select<SelectDataItem, false, 'path'>
        rootProps={props}
        data-slot='filter-cascade'
        data-testid={testId}
        className={cn('inline-flex min-w-0', className)}
        collection={filteredCollection as unknown as ListCollection<SelectDataItem>}
        valueMode='path'
        value={toKernelPath(value)}
        onValueChange={handleValueChange}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={handleOpenChange}
        loadChildren={
          handleLoadChildren as ((item: SelectDataItem) => Promise<SelectDataItem[]>) | undefined
        }
        parentLabel={labelOfParent as string | ((item: SelectDataItem) => string) | undefined}
        // Without a parent option the row that opens a level is picked itself (DS).
        allowParentSelection={parentLabel === undefined}
        // DS opens on the top level with nothing highlighted, a picked path aside.
        highlightOnOpen={false}
        disabled={disabled}
      >
        {children}
      </Select>
    </FilterCascadeContext>
  );
};

FilterCascade.displayName = 'FilterCascade';
