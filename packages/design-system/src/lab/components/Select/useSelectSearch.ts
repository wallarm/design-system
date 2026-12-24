import { useState } from 'react';

import type { ListCollection, SelectDataItem, SelectSearch } from './collection';

export interface UseSelectSearchOptions<T extends SelectDataItem> {
  /**
   * Overrides the default case-insensitive substring match against the item's string (its
   * `itemToString`), with the raw item for matching other fields (e.g. `description`).
   */
  filterFn?: (itemString: string, item: T, query: string) => boolean;
  /**
   * Nested items: `'all'` (default) matches at every loaded depth, branches too, and
   * `SelectLevels` lists the matches flat with their paths; `'top'` narrows the top level only,
   * and its levels still open beside the kept items (FilterCascade's `searchIn`).
   */
  searchIn?: 'all' | 'top';
  /**
   * `SelectSearchInput` renders only while the unfiltered top level has at least this many items.
   * Default 8 with nested items (FilterCascade's), 0 flat (DS Select has none).
   */
  searchThreshold?: number;
  /**
   * `false`: the items are already the answer to the query (a server search, UI SDK's
   * `filter={false}`, e.g. `useAsyncOptions` fed from `onSearchChange`). The collection comes back
   * unfiltered, the search runs on the top list even with nested items (R106: the kernel never
   * filters the server's results again), and the field always renders: `searchThreshold` is ignored.
   */
  filter?: false;
}

export interface UseSelectSearchResult<T extends SelectDataItem> {
  searchValue: string;
  onSearchChange: (value: string) => void;
  /**
   * Pass this to `Select` as `collection` and render it, so keyboard navigation skips hidden
   * items. Selected values the search hides stay selected, in the trigger and the form value.
   * With nested items, `searchIn: 'all'` and a query, it is the whole collection, and
   * `SelectLevels` shows the matches at every loaded depth with their paths.
   */
  filteredCollection: ListCollection<T>;
}

const defaultFilterFn = (itemString: string, query: string) =>
  itemString.toLowerCase().includes(query.toLowerCase());

/** components/Select/useSelectSearch on the lab collection. */
export const useSelectSearch = <T extends SelectDataItem>(
  collection: ListCollection<T>,
  options?: UseSelectSearchOptions<T>,
): UseSelectSearchResult<T> => {
  const [searchValue, setSearchValue] = useState('');
  const filterFn = options?.filterFn;

  // A lazy item opens a level too.
  const nested = collection.tree.some(node => node.children?.length || node.lazy);
  // R49: FilterCascade counts the unfiltered top level.
  const searchable = collection.size >= (options?.searchThreshold ?? (nested ? 8 : 0));
  // FilterCascade trims the nested query; DS Select does not trim a flat one.
  const query = nested ? searchValue.trim() : searchValue;
  // A flat search filters the top level.
  const search: SelectSearch<T> = {
    query,
    in: nested ? (options?.searchIn ?? 'all') : 'top',
    searchable,
    filterFn,
  };

  // R106: the server filtered; never again here or in the kernel's path search.
  if (options?.filter === false) {
    return {
      searchValue,
      onSearchChange: setSearchValue,
      filteredCollection: { ...collection, search: { ...search, in: 'top', searchable: true } },
    };
  }

  // R50: a nested 'all' search runs in `SelectLevels`, over the levels loaded so far.
  const filteredCollection: ListCollection<T> = !query
    ? searchable
      ? collection
      : { ...collection, search }
    : search.in === 'all'
      ? { ...collection, search }
      : {
          ...collection.filter((itemString, _index, item) =>
            filterFn ? filterFn(itemString, item, query) : defaultFilterFn(itemString, query),
          ),
          search,
        };

  return { searchValue, onSearchChange: setSearchValue, filteredCollection };
};
