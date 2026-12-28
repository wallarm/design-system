import { createContext, type RefCallback, type RefObject, useContext } from 'react';

import type { ListStatus, PathNode } from '@wallarm-org/behaviors';
import { useSelectState } from '@wallarm-org/behaviors/react';

import type { VirtualOptions } from '../../lib/virtual';
import type { SelectDataItem, SelectSearch } from './collection';

interface SelectContextValue {
  loading: boolean;
  /** The Select's `valueMode`: a `SelectFilterButton` reads a path as its segments. */
  valueMode?: 'leaf' | 'path';
  /** The item for a value: the collection's, else the one it had when picked (a search hid it). */
  itemOf: (value: string) => SelectDataItem | undefined;
  /** This render's collection as the kernel's tree: the flat list's rows. */
  tree?: PathNode[];
  /** The collection's `useSelectSearch` state, if it is a search result. */
  search?: SelectSearch<SelectDataItem>;
  /** The Select's resolved `virtual`: SelectContent and SelectLevels window their rows. */
  virtual?: Required<VirtualOptions>;
  /** The Select's `status`: the top list's page loading or failed, shown after its last row. */
  status?: ListStatus;
  /** The Select has `onLoadMore`: the top list's scroller is marked `data-load-more` (R103). */
  paged?: boolean;
  /** The Select's `formatCustom`: the value text of a content level's custom value. */
  formatCustom?: (custom: unknown) => string;
  /** What the trigger takes from an enclosing lab Field (R65), under its own props. */
  trigger?: {
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
    'aria-errormessage'?: string;
  };
  /** An enclosing lab Field's control part: the trigger registers, so the label follows its id. */
  controlRef?: RefCallback<HTMLElement>;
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

/** What `SelectFilterButton` hands its ✕ (`SelectFilterClear`). */
export interface SelectFilterContextValue {
  label: string;
  /** Something is picked and the pill shows a ✕: a path, or values of a multiple select. */
  clearable: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
}

export const SelectFilterContext = createContext<SelectFilterContextValue | null>(null);
