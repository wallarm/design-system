import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useSyncRef } from '../../../../hooks/useSyncRef';
import type { FilterInputDropdownItem } from '../../types';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import type { ValueOption } from './FilterInputValueMenu';

type ConditionValue = string | number | boolean;

interface UseValueMenuStateOptions {
  values: ValueOption[];
  open: boolean;
  multiSelect: boolean;
  initialValues: ConditionValue[];
  highlightValue?: ConditionValue;
  onSelect: (value: ConditionValue) => void;
  onCommit?: (values: ConditionValue[]) => void;
  onEscape?: () => void;
  onOpenChange?: (open: boolean) => void;
  onBuildingValueChange?: (preview: string | undefined) => void;
  /** Fires only on user-initiated toggles in multi-select (unlike
   *  onBuildingValueChange which also fires on mount). */
  onItemToggle?: () => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  menuRef?: RefObject<HTMLDivElement | null>;
  /** Register blur commit fn — called by blur handler before state reset. */
  blurCommitRef?: RefObject<(() => boolean) | null>;
}

export const useValueMenuState = ({
  values,
  open,
  multiSelect,
  initialValues,
  highlightValue,
  onSelect,
  onCommit,
  onEscape,
  onOpenChange,
  onBuildingValueChange,
  onItemToggle,
  inputRef,
  menuRef,
  blurCommitRef,
}: UseValueMenuStateOptions) => {
  const [checkedValues, setCheckedValues] = useState<ConditionValue[]>(initialValues);
  const checkedValuesRef = useRef(checkedValues);
  useSyncRef(checkedValuesRef, checkedValues);

  // Reset checkedValues only when the editing context changes (initialValues
  // serial changes). Resetting on every open false→true transition would wipe
  // user-entered toggles in a building session — Ark UI's outside-click during
  // a click on the FilterInput area calls `onOpenChange(false)` even when
  // combobox focus retention keeps the menu effectively open, and the next
  // re-open would discard the in-progress multi-select.
  const prevSerializedRef = useRef<string | null>(null);
  useEffect(() => {
    const serialized = initialValues.map(String).sort().join('\0');
    if (serialized === prevSerializedRef.current) return;
    prevSerializedRef.current = serialized;
    setCheckedValues(initialValues);
  }, [initialValues]);

  // The ref is written here, not only after the render: a toggle from Ark's menu
  // renders a few ms later, and an outside click in between commits through the
  // ref — it would drop the last check.
  const toggleValue = (val: ConditionValue) => {
    const prev = checkedValuesRef.current;
    // Loose match — checkedValues may be stringified after parser round-trip
    // (e.g. "1" from paste vs canonical 1); strict .includes would dupe.
    const key = String(val);
    const exists = prev.some(v => String(v) === key);
    const next = exists ? prev.filter(v => String(v) !== key) : [...prev, val];
    checkedValuesRef.current = next;
    setCheckedValues(next);
  };

  const onCommitRef = useRef(onCommit);
  useSyncRef(onCommitRef, onCommit);

  // Re-entry guard: blurCommitRef is read by both handleAreaClick and
  // handleBlur in the same event sequence. Cleanup that nulls the ref runs in
  // the next commit phase, so a back-to-back read in the current tick would
  // re-commit the same checked values. Mirror the discipline in useBlurCommit.
  const committingRef = useRef(false);

  const commitChecked = useCallback((): boolean => {
    if (committingRef.current) return false;
    if (checkedValuesRef.current.length === 0 || !onCommitRef.current) return false;
    committingRef.current = true;
    try {
      onCommitRef.current(checkedValuesRef.current);
      return true;
    } finally {
      committingRef.current = false;
    }
  }, []);

  // Register blur/area-click commit while the value menu is mounted in
  // multi-select mode. NOT gated on `open`: Ark UI's outside-click during a
  // click on the FilterInput area flips `open` to false before our onClick
  // handler runs, and a gated ref would already be null by the time
  // handleAreaClick reads it — the in-progress multi-select would silently
  // fall through to the force-commit branch and lose the checked values.
  // `commitChecked` guards on `checkedValuesRef.current.length > 0` so leaving
  // the ref armed while closed never commits an empty set.
  useEffect(() => {
    if (!blurCommitRef) return;
    if (multiSelect) {
      blurCommitRef.current = commitChecked;
    } else {
      blurCommitRef.current = null;
    }
    return () => {
      blurCommitRef.current = null;
    };
  }, [multiSelect, blurCommitRef, commitChecked]);

  // Memoized: `flatItems` depends on it, and a fresh array each render would
  // defeat that memo.
  const selectedValues = useMemo(
    () => (multiSelect ? checkedValues : highlightValue != null ? [highlightValue] : []),
    [multiSelect, checkedValues, highlightValue],
  );

  const flatItems: FilterInputDropdownItem[] = useMemo(() => {
    const items = values.map(opt => ({
      id: String(opt.value),
      label: opt.label,
      value: opt.value,
    }));
    // Selected values the field doesn't declare (freeform entry on a
    // strictValues:false field) are still rendered — useValueMenuDisplayValues
    // prepends them so they stay visible. They must be in this list too, in the
    // same order: it feeds the controlled `highlightedValue`, and a row Ark can
    // never highlight is inert on click, so an undeclared value could be checked
    // but never unchecked.
    const known = new Set(items.map(item => item.id));
    const orphans = selectedValues
      .filter(value => !known.has(String(value)))
      .map(value => ({ id: String(value), label: String(value), value }));
    return [...orphans, ...items];
  }, [values, selectedValues]);

  const handleItemSelect = (item: FilterInputDropdownItem) => {
    if (multiSelect) {
      toggleValue(item.value as ConditionValue);
      onItemToggle?.();
    } else {
      onSelect(item.value as ConditionValue);
    }
  };

  const handleClose = () => {
    if (multiSelect) commitChecked();
    onOpenChange?.(false);
  };

  const { highlightedValue, onHighlightChange, pendingIds, registerItem } = useKeyboardNav({
    items: flatItems,
    open,
    onSelect: handleItemSelect,
    onClose: onEscape ?? handleClose,
    onArrowRight: multiSelect ? () => commitChecked() : undefined,
    onPendingCommit: multiSelect ? () => commitChecked() : undefined,
    inputRef,
    menuRef,
  });

  const buildingMultiValue =
    multiSelect && checkedValues.length > 0
      ? checkedValues.map(v => values.find(opt => opt.value === v)?.label ?? String(v)).join(', ')
      : undefined;

  useEffect(() => {
    onBuildingValueChange?.(buildingMultiValue);
  }, [buildingMultiValue, onBuildingValueChange]);

  return {
    checkedValues,
    selectedValues,
    highlightedValue,
    onHighlightChange,
    pendingIds,
    registerItem,
    commitChecked,
    handleItemSelect,
  };
};
