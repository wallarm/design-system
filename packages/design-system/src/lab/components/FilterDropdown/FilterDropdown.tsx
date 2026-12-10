import { type ReactNode, useRef, useState } from 'react';
import { type ChangeSource, changeDetails, type PathNode } from '@wallarm-org/behaviors';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import type { ListCollection, SelectDataItem } from '../Select/collection';
import {
  Select,
  type SelectHighlightChangeDetails,
  type SelectOpenChangeDetails,
  type SelectOpenChangeReason,
  type SelectProps,
  type SelectValueChangeDetails,
  type SelectValueChangeReason,
} from '../Select/Select';
import { type UseSelectSearchOptions, useSelectSearch } from '../Select/useSelectSearch';
import {
  ALL_VALUE,
  FilterDropdownContext,
  type FilterDropdownContextValue,
  SELECTED_PREFIX,
} from './FilterDropdownContext';

export interface FilterDropdownValueChangeDetails<T extends SelectDataItem = SelectDataItem> {
  /** Picked values; `[]` means unset («All» in single mode). */
  value: string[];
  items: T[];
  /** Ours: why, the Select's words; `clear-press` for the ✕, the footer Clear and Backspace. */
  reason: SelectValueChangeReason;
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
}

export interface FilterDropdownOpenChangeDetails {
  open: boolean;
  value: string[];
  /** Ours: why it opens or closes, the Select's words. */
  reason: SelectOpenChangeReason;
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
}

/**
 * Select props FilterDropdown owns itself, as DS: the value model, the highlight (reset when the
 * query changes) and form wiring.
 */
type FilterDropdownOmittedSelectProps =
  | 'collection'
  | 'multiple'
  | 'valueMode'
  | 'value'
  | 'defaultValue'
  | 'onValueChange'
  | 'onOpenChange'
  | 'highlightedValue'
  | 'defaultHighlightedValue'
  | 'onHighlightChange'
  | 'deselectable'
  | 'name'
  | 'form'
  | 'loading'
  | 'children';

export type FilterDropdownProps<T extends SelectDataItem = SelectDataItem> = Omit<
  SelectProps<T, boolean, 'leaf'>,
  FilterDropdownOmittedSelectProps
> &
  TestableProps & {
    /** Attribute name: trigger text in multi mode, the trigger's aria-label, «Clear {label}». */
    label: string;
    /** Single mode: trigger text while unset and the default text of `FilterDropdownAllOption`. */
    allLabel?: string;
    /** Items to pick from (the lab `createListCollection`). `groupBy` is supported. */
    collection: ListCollection<T>;
    /** Checkbox mode: several values, OR-ed, the menu stays open. */
    multiple?: boolean;
    /** Controlled picked values; `[]` = unset. */
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (details: FilterDropdownValueChangeDetails<T>) => void;
    onOpenChange?: (details: FilterDropdownOpenChangeDetails) => void;
    /** Item count from which the search field and (multi) the "Selected" section appear. Default 8. */
    searchThreshold?: number;
    /** Overrides the default case-insensitive match on the item label. */
    filterFn?: UseSelectSearchOptions<T>['filterFn'];
    /** Multi: pin the picked values under «Selected» on top of the list. Default true. */
    selectedOnTop?: boolean;
    children?: ReactNode;
  };

const EMPTY: string[] = [];

/**
 * A lightweight filter on the lab Select (behaviors `select`): a 36px pill trigger
 * (`filterPillRecipe`) that opens a menu narrowing a list by one attribute. The single-mode «All»
 * is the kernel's sentinel row (`clears`), and the multi "Selected" section's rows are its alias
 * rows (`alias`): neither is ever a value, so no value mapping sits between the menu and the
 * consumer (DS maps Ark's internal values, `lib/values.ts`).
 */
export const FilterDropdown = <T extends SelectDataItem>({
  label,
  allLabel = 'All',
  collection,
  multiple = false,
  value: valueProp,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen,
  onOpenChange,
  searchThreshold = 8,
  filterFn,
  selectedOnTop = true,
  disabled = false,
  className,
  children,
  'data-testid': testId,
  ...props
}: FilterDropdownProps<T>) => {
  const [valueState, setValueState] = useState<string[]>(defaultValue ?? EMPTY);
  const value = valueProp ?? valueState;
  const [openState, setOpenState] = useState(defaultOpen ?? false);
  const open = openProp ?? openState;

  const base = collection as unknown as ListCollection<SelectDataItem>;
  const {
    searchValue: query,
    onSearchChange,
    filteredCollection,
  } = useSelectSearch(base, {
    filterFn: filterFn as UseSelectSearchOptions<SelectDataItem>['filterFn'],
  });

  // "Selected" is a snapshot (DS): taken on open and when the query clears.
  const [snapshot, setSnapshot] = useState<string[]>(value);
  const [lockedWidth, setLockedWidth] = useState<number>();
  const [highlightState, setHighlightState] = useState<string | null>(null);
  const [resetHighlight, setResetHighlight] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    onSearchChange('');
    setLockedWidth(undefined);
    setResetHighlight(false);
    if (open) setSnapshot(value);
  }
  const selectedValues = open ? snapshot : value;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const isSearchable = base.size >= searchThreshold;
  const isSearchActive = isSearchable && query.length > 0;
  const showAll = !multiple && !isSearchActive;
  const showSelected =
    selectedOnTop && multiple && isSearchable && !isSearchActive && selectedValues.length > 0;
  const allItem: SelectDataItem = { value: ALL_VALUE, label: allLabel };
  const groups = filteredCollection.group();
  const selectedItems = showSelected
    ? selectedValues.flatMap(item => {
        const found = base.find(item);
        return found ? [found] : [];
      })
    : [];

  // The rows in the order they render: «All», the "Selected" aliases, then the groups.
  const listed = groups.flatMap(([, items]) => items);
  const specials: PathNode[] = [
    ...(showAll ? [{ value: ALL_VALUE, label: allLabel, clears: true as const }] : []),
    ...selectedItems.map(item => ({
      value: `${SELECTED_PREFIX}${item.value}`,
      label: base.stringify(item.value),
      alias: item.value,
      ...(base.isItemDisabled(item) ? { disabled: true } : {}),
    })),
  ];
  const tree = [...specials, ...filteredCollection.toNodes(listed)];
  const menuCollection: ListCollection<SelectDataItem> = {
    ...filteredCollection,
    items: listed,
    tree,
    firstValue: tree.find(node => !node.disabled)?.value ?? null,
    find: item =>
      item === ALL_VALUE
        ? allItem
        : item.startsWith(SELECTED_PREFIX)
          ? base.find(item.slice(SELECTED_PREFIX.length))
          : filteredCollection.find(item),
  };
  const highlightedValue = resetHighlight ? menuCollection.firstValue : highlightState;

  const commit = (
    next: string[],
    { reason, event, source }: Pick<SelectValueChangeDetails, 'reason' | 'event' | 'source'>,
  ) => {
    if (valueProp === undefined) setValueState(next);
    onValueChange?.({
      reason,
      event,
      source,
      value: next,
      items: next.flatMap(item => {
        const found = collection.find(item);
        return found ? [found] : [];
      }),
    });
  };
  const clear = (event?: Event) => {
    if (disabled || value.length === 0) return;
    const { reason, source } = changeDetails('clear-press', event);
    commit([], { reason, event, source });
  };
  const handleValueChange = (
    next: string | object | string[] | null,
    details: SelectValueChangeDetails,
  ) => commit(Array.isArray(next) ? next : typeof next === 'string' ? [next] : [], details);
  const handleOpenChange = (nextOpen: boolean, details: SelectOpenChangeDetails) => {
    setOpenState(nextOpen);
    const { reason, event, source } = details;
    onOpenChange?.({ open: nextOpen, value, reason, event, source });
  };
  const handleHighlightChange = (next: string | null, _details: SelectHighlightChangeDetails) => {
    setHighlightState(next);
    setResetHighlight(false);
  };
  const setQuery = (next: string) => {
    // Pin the width the user first saw before rows start dropping out.
    if (!query && next) setLockedWidth(contentRef.current?.offsetWidth || undefined);
    // Clearing the query brings "Selected" back with what is picked now.
    if (query && !next) setSnapshot(value);
    onSearchChange(next);
    setResetHighlight(true);
  };

  const context: FilterDropdownContextValue = {
    label,
    allLabel,
    multiple,
    disabled,
    value,
    collection: base,
    filteredCollection,
    groups,
    query,
    setQuery,
    isSearchable,
    isSearchActive,
    showAll,
    allItem,
    showSelected,
    selectedItems,
    clear,
    triggerRef,
    contentRef,
    lockedWidth,
  };

  return (
    <FilterDropdownContext value={context}>
      <Select<SelectDataItem, boolean, 'leaf'>
        {...(props as Omit<SelectProps<SelectDataItem, boolean, 'leaf'>, 'collection'>)}
        data-slot='filter-dropdown'
        data-testid={testId}
        className={cn('inline-flex max-w-full', className)}
        collection={menuCollection}
        multiple={multiple}
        disabled={disabled}
        value={multiple ? value : (value[0] ?? null)}
        onValueChange={handleValueChange}
        open={openProp}
        defaultOpen={defaultOpen}
        onOpenChange={handleOpenChange}
        highlightedValue={highlightedValue}
        onHighlightChange={handleHighlightChange}
      >
        {children}
      </Select>
    </FilterDropdownContext>
  );
};

FilterDropdown.displayName = 'FilterDropdown';
