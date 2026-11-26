import { useState } from 'react';
import { pathSearch } from '@wallarm-org/behaviors';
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
   * With nested items and a query, it holds the matches at every depth (branches too) as a flat
   * list, and `SelectLevels` shows them with their paths.
   */
  filteredCollection: ListCollection<T>;
}

// Nested: the matches at any depth as one flat list (`items`, without their children), keeping the
// whole tree so a pick still resolves its full path.
const searchTree = <T extends SelectDataItem>(
  collection: ListCollection<T>,
  query: string,
  filterFn?: (itemString: string, item: T, query: string) => boolean,
): ListCollection<T> => {
  const matches = pathSearch(collection.tree, query, {
    branches: true,
    match: filterFn
      ? (label, node) => {
          const item = collection.find(node.value);
          return item ? filterFn(label, item, query) : false;
        }
      : undefined,
  });
  const found = matches.flatMap(match => {
    const item = collection.find(match.value);
    return item ? [{ ...item, children: undefined }] : [];
  });
  return {
    ...collection,
    items: found,
    size: found.length,
    firstValue: found.find(item => !collection.isItemDisabled(item))?.value ?? null,
    // The search list is one plain level, as FilterCascade's: no groups.
    group: () => [['', found]],
    matches,
  };
};

const defaultFilterFn = (itemString: string, query: string) =>
  itemString.toLowerCase().includes(query.toLowerCase());

/** components/Select/useSelectSearch on the lab collection. */
export const useSelectSearch = <T extends SelectDataItem>(
  collection: ListCollection<T>,
  options?: UseSelectSearchOptions<T>,
): UseSelectSearchResult<T> => {
  const [searchValue, setSearchValue] = useState('');
  const filterFn = options?.filterFn;

  const nested = collection.tree.some(node => node.children?.length);

  const filteredCollection = !searchValue
    ? collection
    : nested
      ? searchTree(collection, searchValue, filterFn)
      : collection.filter((itemString, _index, item) =>
          filterFn
            ? filterFn(itemString, item, searchValue)
            : defaultFilterFn(itemString, searchValue),
        );

  return { searchValue, onSearchChange: setSearchValue, filteredCollection };
};
