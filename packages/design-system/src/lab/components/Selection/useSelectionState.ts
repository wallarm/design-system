import { useLayoutEffect, useState } from 'react';

import { createKeySelection } from '@wallarm-org/behaviors';

import type {
  ToggleItemOptions,
  UseSelectionStateParams,
  UseSelectionStateResult,
} from '../../../components/Selection/useSelectionState';

export type { ToggleItemOptions, UseSelectionStateParams, UseSelectionStateResult };

const EMPTY_DISABLED: ReadonlySet<string> = new Set();

type Reason = 'item-press' | 'select-all';

/**
 * DS `useSelectionState` on the behaviors `createKeySelection`: a press toggles an item and moves
 * the anchor; Shift extends from the anchor in `toggle` mode, so the range takes the pressed item's
 * new state (selects or clears it, DS's rule). The value keeps ids no item has, after the items'.
 */
export const useSelectionState = <T>({
  items,
  getItemId,
  value,
  onChange,
  disabledIds,
}: UseSelectionStateParams<T>): UseSelectionStateResult => {
  const itemIds = items.map(getItemId);
  const disabled = disabledIds ?? EMPTY_DISABLED;
  const enabledItemIds = itemIds.filter(id => !disabled.has(id));
  const selectedIds = new Set(value);
  const enabledSelected = enabledItemIds.filter(id => selectedIds.has(id)).length;

  // The model reads the committed props, written after each commit.
  const [model] = useState(() => {
    let latest = { itemIds, disabled, value, onChange };
    // In item order, then the ids no item has in the order the value had them (DS's emitOrdered).
    const emit = (next: readonly string[]) => {
      const chosen = new Set(next);
      const listed = new Set(latest.itemIds);
      latest.onChange([
        ...latest.itemIds.filter(id => chosen.has(id)),
        ...latest.value.filter(id => !listed.has(id) && chosen.has(id)),
      ]);
      return true;
    };
    return {
      emit,
      commit: (next: typeof latest) => {
        latest = next;
      },
      keys: createKeySelection<Reason>({
        keys: () => latest.value,
        order: () => latest.itemIds,
        selectable: key => latest.itemIds.includes(key) && !latest.disabled.has(key),
        set: next => emit(next),
      }),
    };
  });
  useLayoutEffect(() => {
    model.commit({ itemIds, disabled, value, onChange });
  });

  const toggleItem = (id: string, opts?: ToggleItemOptions) => {
    if (!itemIds.includes(id) || disabled.has(id)) return;
    const why = { reason: 'item-press' as const };
    if (opts?.shiftKey) model.keys.extend(id, { from: null, additive: true, toggle: true }, why);
    else model.keys.toggle(id, why);
  };

  return {
    itemIds,
    enabledItemIds,
    selectedIds,
    isSelected: id => selectedIds.has(id),
    isAllSelected: enabledItemIds.length > 0 && enabledSelected === enabledItemIds.length,
    isIndeterminate: enabledSelected > 0 && enabledSelected < enabledItemIds.length,
    toggleItem,
    selectAll: () => model.emit(enabledItemIds),
    clear: () => onChange([]),
  };
};
