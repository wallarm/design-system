import { useState } from 'react';
import type { ListCollection, SelectDataItem } from './collection';

export interface UseSelectSearchOptions<T extends SelectDataItem> {
  /**
   * Overrides the default case-insensitive substring match against the item's string (its
   * `itemToString`), with the raw item for matching other fields (e.g. `description`).
   */
  filterFn?: (itemString: string, item: T, query: string) => boolean;
}

export interface UseSelectSearchResult<T extends SelectDataItem> {
  searchValue: string;
  onSearchChange: (value: string) => void;
  /**
   * Pass this to `Select` as `collection` and render it, so keyboard navigation skips hidden
   * items. Selected values the search hides stay selected, in the trigger and the form value.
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

  const filteredCollection = searchValue
    ? collection.filter((itemString, _index, item) =>
        filterFn
          ? filterFn(itemString, item, searchValue)
          : defaultFilterFn(itemString, searchValue),
      )
    : collection;

  return { searchValue, onSearchChange: setSearchValue, filteredCollection };
};
