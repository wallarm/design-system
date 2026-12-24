import type { RefObject } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type {
  Condition,
  ExprNode,
  FieldMetadata,
} from '../../../../../components/FilterInput/types';
import { clearDragAttributes, hasDragSelection } from './lib';
import { useDragSelection } from './useDragSelection';
import { useSelectionClipboard } from './useSelectionClipboard';
import { useSelectionKeyboard } from './useSelectionKeyboard';

interface UseFilterInputSelectionOptions {
  conditions: Condition[];
  connectors: Array<'and' | 'or'>;
  fields: FieldMetadata[];
  containerRef: RefObject<HTMLDivElement | null>;
  chipRegistryRef: RefObject<Map<string, HTMLElement>>;
  inputRef: RefObject<HTMLInputElement | null>;
  clearAll: () => void;
  setInputText: (text: string) => void;
  closeMenu: () => void;
  /** Replace the entire expression (paste path keeps local state in sync). */
  replaceExpression: (expression: ExprNode | null) => void;
  /** Reset transient autocomplete state after paste. */
  resetAutocompleteState: () => void;
}

export const useFilterInputSelection = ({
  conditions,
  connectors,
  fields,
  containerRef,
  chipRegistryRef,
  inputRef,
  clearAll,
  setInputText,
  closeMenu,
  replaceExpression,
  resetAutocompleteState,
}: UseFilterInputSelectionOptions) => {
  const [allSelected, setAllSelected] = useState(false);
  const [pasteError, setPasteError] = useState<string | null>(null);

  const onSelectAll = () => setAllSelected(true);

  const clearSelection = () => {
    setAllSelected(false);
    clearDragAttributes(chipRegistryRef.current);
  };

  const dismissPasteError = () => setPasteError(null);

  // Clear chip selection when clicking outside the filter input.
  const allSelectedRef = useRef(false);
  // Written after render (React Compiler: DS wrote it in render).
  useLayoutEffect(() => {
    allSelectedRef.current = allSelected;
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      if (!containerRef.current?.contains(target)) {
        if (allSelectedRef.current || hasDragSelection(chipRegistryRef.current)) {
          clearSelection();
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- React Compiler memoizes `clearSelection` on chipRegistryRef (DS useCallback'd it)
  }, [containerRef, chipRegistryRef, clearSelection]);

  const { handleMouseDown } = useDragSelection({
    chipRegistryRef,
    inputRef,
    closeMenu,
  });

  const { handleKeyDown } = useSelectionKeyboard({
    allSelected,
    conditionsCount: conditions.length,
    chipRegistryRef,
    containerRef,
    inputRef,
    clearAll,
    clearSelection,
    onSelectAll,
  });

  const { handleCopy, handlePaste, retryParse } = useSelectionClipboard({
    conditions,
    connectors,
    fields,
    chipRegistryRef,
    clearSelection,
    setPasteError,
    setInputText,
    closeMenu,
    replaceExpression,
    resetAutocompleteState,
  });

  return {
    allSelected,
    pasteError,
    clearSelection,
    dismissPasteError,
    handleMouseDown,
    handleKeyDown,
    handleCopy,
    handlePaste,
    retryParse,
  };
};
