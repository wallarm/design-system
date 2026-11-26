import { createContext, useContext } from 'react';
import type { PathMatch } from '@wallarm-org/behaviors';
import { useSelectState } from '@wallarm-org/behaviors/react';
import type { SelectDataItem } from './collection';

interface SelectContextValue {
  loading: boolean;
  /** The item for a value: the collection's, else the one it had when picked (a search hid it). */
  itemOf(value: string): SelectDataItem | undefined;
  /** A nested search's matches (the collection's `matches`): `SelectLevels` lists them flat. */
  matches?: PathMatch[];
}

/** What the lab parts read besides the kernel state. */
export const SelectContext = createContext<SelectContextValue>({
  loading: false,
  itemOf: () => undefined,
});

export const useSelectContext = () => useContext(SelectContext);

const NONE: string[][] = [];
const selectedPaths = (state: { value: string[][] }) => state.value;

/** The selected items, in value order (Ark's `selectedItems`); a value with no item is left out. */
export function useSelectedItems(): SelectDataItem[] {
  const { itemOf } = useSelectContext();
  const value = useSelectState(selectedPaths) ?? NONE;
  return value.flatMap(path => {
    const item = itemOf(path.at(-1) ?? '');
    return item ? [item] : [];
  });
}

/** The enclosing SelectOption's value, for its indicator. */
export const SelectOptionContext = createContext('');
