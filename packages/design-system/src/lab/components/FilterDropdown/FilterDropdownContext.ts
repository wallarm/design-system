import { createContext, type RefObject, useContext } from 'react';

import type { ListCollection, SelectDataItem } from '../Select/collection';

/** The «All» sentinel row's value: the kernel's `clears` row, never a value (DS `ALL_VALUE`). */
export const ALL_VALUE = '__all__';
/** The "Selected" alias rows' prefix: the kernel's `alias` rows (DS `SELECTED_PREFIX`). */
export const SELECTED_PREFIX = '__selected__:';

export interface FilterDropdownContextValue {
  /** Attribute name: trigger text in multi, aria labels, «Clear {label}». */
  label: string;
  /** Single mode: trigger text while unset and the default «All» option text. */
  allLabel: string;
  multiple: boolean;
  disabled: boolean;
  /** The consumer value (`[]` = unset). */
  value: string[];
  /** The consumer's collection, unfiltered. */
  collection: ListCollection<SelectDataItem>;
  /** The consumer's collection narrowed by the search query. */
  filteredCollection: ListCollection<SelectDataItem>;
  /** `filteredCollection.group()`: groups with no matches are absent. */
  groups: [string, SelectDataItem[]][];
  query: string;
  setQuery: (query: string) => void;
  /** The search field is shown: the collection has at least `searchThreshold` items. */
  isSearchable: boolean;
  /** A non-empty query is narrowing the list. */
  isSearchActive: boolean;
  /** Single mode and no query: «All» is part of the list. */
  showAll: boolean;
  allItem: SelectDataItem;
  /** Multi, `selectedOnTop`, searchable, no query and something was picked when the menu opened. */
  showSelected: boolean;
  /** The "Selected" snapshot's items, in pick order; each row is an alias of its item. */
  selectedItems: SelectDataItem[];
  /** Clears the value (`clear-press`). */
  clear: (event?: MouseEvent | KeyboardEvent) => void;
  contentRef: RefObject<HTMLDivElement | null>;
  /** Width the menu is pinned to while a query is active, so it does not jump as rows drop. */
  lockedWidth: number | undefined;
}

export const FilterDropdownContext = createContext<FilterDropdownContextValue | null>(null);

export const useFilterDropdownContext = (): FilterDropdownContextValue => {
  const context = useContext(FilterDropdownContext);
  if (!context) throw new Error('FilterDropdown parts must be rendered inside <FilterDropdown>');
  return context;
};

/** Set by `FilterDropdownSelected` around each of its rows: the alias row's value. */
export const FilterDropdownAliasContext = createContext<string | null>(null);

export interface UseFilterDropdownResult<T extends SelectDataItem = SelectDataItem> {
  /** The collection narrowed by the current query (the whole collection when it is empty). */
  filteredCollection: ListCollection<T>;
  /** `filteredCollection.group()`; render these so the list follows the search. */
  groups: [string, T[]][];
  query: string;
  isSearchActive: boolean;
  multiple: boolean;
  value: string[];
  clear: (event?: MouseEvent | KeyboardEvent) => void;
}

/**
 * The state of the surrounding `FilterDropdown`: chiefly the filtered items and groups. They come
 * as `SelectDataItem`s: the context can't carry the collection's item type. `T` stays only so
 * `useFilterDropdown<Item>()` still compiles; it changes nothing.
 */
export const useFilterDropdown = <
  _T extends SelectDataItem = SelectDataItem,
>(): UseFilterDropdownResult => {
  const { filteredCollection, groups, query, isSearchActive, multiple, value, clear } =
    useFilterDropdownContext();
  return { filteredCollection, groups, query, isSearchActive, multiple, value, clear };
};
