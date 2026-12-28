import type { RefObject } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { FilterInputDropdownItem } from '../../../../../components/FilterInput/types';

/** A menu item whose `value` keeps the type its menu built it with. */
export type NavItem<V> = Omit<FilterInputDropdownItem, 'value'> & { value: V };

interface UseKeyboardNavOptions<V> {
  items: NavItem<V>[];
  open: boolean;
  onSelect: (item: NavItem<V>) => void;
  onClose?: () => void;
  onArrowRight?: () => void;
  /** ArrowLeft handler — used to exit a submenu level back to its parent. */
  onArrowLeft?: () => void;
  /** Called after all pending items are selected via Cmd+Enter */
  onPendingCommit?: () => void;
  /** When true, ArrowRight selects the active item (like Enter) instead of calling onArrowRight */
  arrowRightSelectsActive?: boolean;
  /** When provided, ArrowUp on the first item returns focus to this input */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Ref to the menu content element for scoped queries. */
  menuRef?: RefObject<HTMLDivElement | null>;
}

/**
 * Keyboard navigation for filter dropdown menus.
 *
 * Uses a capture-phase listener on `window` to intercept ArrowUp/Down/Enter/Escape
 * before Ark UI Menu handles them (Menu.Content steals focus from the input).
 *
 * Multi-select shortcut: Cmd/Ctrl+Arrow marks items as pending (highlighted),
 * then Enter selects all pending items at once.
 */
export const useKeyboardNav = <V>({
  items,
  open,
  onSelect,
  onClose,
  onArrowRight,
  onArrowLeft,
  onPendingCommit,
  arrowRightSelectsActive = false,
  inputRef,
  menuRef,
}: UseKeyboardNavOptions<V>) => {
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  // Item DOM registry keyed by id — avoids querySelector lookup.
  const itemRegistryRef = useRef<Map<string, HTMLElement>>(new Map());

  const registerItem = (id: string) => (el: HTMLElement | null) => {
    if (el) itemRegistryRef.current.set(id, el);
    else itemRegistryRef.current.delete(id);
  };

  // Live element lookup for callers that anchor floating UI to an item (e.g. the
  // field-menu description popover).
  const getItemElement = (id: string): HTMLElement | null =>
    itemRegistryRef.current.get(id) ?? null;

  // Mutable ref to avoid stale closures in navigate.
  const activeIndexRef = useRef(-1);

  const pendingIdsRef = useRef(pendingIds);

  const stateRef = useRef({
    items,
    onSelect,
    onClose,
    onArrowRight,
    onArrowLeft,
    onPendingCommit,
    arrowRightSelectsActive,
    inputRef,
    menuRef,
  });
  // Latest values for the window listeners, written after render (React Compiler: no
  // render-time ref writes; DS wrote them in render).
  useLayoutEffect(() => {
    pendingIdsRef.current = pendingIds;
    stateRef.current = {
      items,
      onSelect,
      onClose,
      onArrowRight,
      onArrowLeft,
      onPendingCommit,
      arrowRightSelectsActive,
      inputRef,
      menuRef,
    };
  });

  const prevOpenRef = useRef(open);
  const prevItemsLenRef = useRef(items.length);
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setActiveIndex(-1);
      activeIndexRef.current = -1;
      setPendingIds(new Set());
    }
    prevOpenRef.current = open;
  }, [open]);

  // Clamp activeIndex when items list changes (e.g. filtering).
  useEffect(() => {
    if (items.length !== prevItemsLenRef.current) {
      prevItemsLenRef.current = items.length;
      if (activeIndexRef.current >= items.length) {
        const clamped = items.length > 0 ? items.length - 1 : -1;
        activeIndexRef.current = clamped;
        setActiveIndex(clamped);
      }
    }
  }, [items.length]);

  // Navigate to next enabled item; returns the new index synchronously.
  const navigate = (direction: 1 | -1): number => {
    const { items: list } = stateRef.current;
    const total = list.length;
    if (total === 0) return activeIndexRef.current;

    const current = activeIndexRef.current;
    const start =
      current === -1 ? (direction === 1 ? 0 : total - 1) : (current + direction + total) % total;

    const next =
      Array.from({ length: total }, (_, i) => (start + i * direction + total * total) % total).find(
        idx => !list[idx]?.disabled,
      ) ?? start;

    activeIndexRef.current = next;
    setActiveIndex(next);

    // Deferred so Ark UI applies data-highlighted before we scroll.
    const itemId = list[next]?.id;
    if (itemId) {
      requestAnimationFrame(() => {
        itemRegistryRef.current.get(itemId)?.scrollIntoView({ block: 'nearest' });
      });
    }

    return next;
  };

  // Cmd/Ctrl+Arrow multi-select: marks current + next items as pending.
  const suppressHighlightRef = useRef(false);
  const handleModArrow = (e: KeyboardEvent) => {
    const { items: list } = stateRef.current;
    e.preventDefault();
    // stopImmediatePropagation prevents zag.js from treating Cmd+Arrow as
    // "jump to end". Side-effect: other global Cmd+Arrow listeners won't fire.
    e.stopImmediatePropagation();
    suppressHighlightRef.current = true;
    const currentItem = list[activeIndexRef.current];
    const nextIdx = navigate(e.key === 'ArrowDown' ? 1 : -1);
    const nextItem = list[nextIdx];
    setPendingIds(prev => {
      const next = new Set(prev);
      if (currentItem && !currentItem.disabled) next.add(currentItem.id);
      if (nextItem && !nextItem.disabled) next.add(nextItem.id);
      return next;
    });
    // Assumes Ark UI fires onHighlightChange this frame; if it defers further,
    // this rAF window is too short.
    requestAnimationFrame(() => {
      suppressHighlightRef.current = false;
    });
  };

  // Capture-phase keydown
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only intercept events from our FilterInput menu, not nested dropdowns.
      const target = e.target instanceof Node ? e.target : null;
      const inMenu = menuRef?.current?.contains(target);
      const isMod = e.metaKey || e.ctrlKey;

      if (inMenu) {
        if (isMod && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          handleModArrow(e);
          return;
        }
        if (e.key === 'Enter' && pendingIdsRef.current.size > 0) {
          e.preventDefault();
          e.stopPropagation();
          const { items: list, onSelect: select, onPendingCommit: commit } = stateRef.current;
          pendingIdsRef.current.forEach(id => {
            const item = list.find(i => i.id === id);
            if (item && !item.disabled) select(item);
          });
          setPendingIds(new Set());
          // Defer commit so toggled state is flushed first.
          queueMicrotask(() => commit?.());
          return;
        }
        if (e.key === 'ArrowRight') {
          const {
            onArrowRight: arrowRight,
            arrowRightSelectsActive: selectsActive,
            items: list,
            onSelect: select,
          } = stateRef.current;
          if (!arrowRight) return;
          e.preventDefault();
          e.stopPropagation();
          if (pendingIdsRef.current.size > 0) {
            pendingIdsRef.current.forEach(id => {
              const item = list.find(i => i.id === id);
              if (item && !item.disabled) select(item);
            });
            setPendingIds(new Set());
            queueMicrotask(() => arrowRight());
          } else if (selectsActive && activeIndexRef.current >= 0) {
            const item = list[activeIndexRef.current];
            if (item && !item.disabled) select(item);
          } else {
            arrowRight();
          }
          return;
        }
        if (e.key === 'ArrowLeft') {
          const { onArrowLeft: arrowLeft } = stateRef.current;
          if (!arrowLeft) return;
          e.preventDefault();
          e.stopPropagation();
          arrowLeft();
          return;
        }
        // ArrowUp on first item returns focus to input.
        const { inputRef: iRef } = stateRef.current;
        if (e.key === 'ArrowUp' && iRef?.current && activeIndexRef.current === 0) {
          e.preventDefault();
          e.stopPropagation();
          iRef.current.focus();
        }
        return;
      }

      // Segment inline-edit input: intercept arrows/Escape and Enter only when
      // an item is highlighted — otherwise Enter must reach the segment for
      // free-form value commit instead of selecting an unrelated menu item.
      const isSegmentInput =
        e.target instanceof Element && e.target.closest('[data-slot^="segment-"]');
      if (isSegmentInput) {
        const isEnterWithHighlight = e.key === 'Enter' && activeIndexRef.current >= 0;
        const isNavOrClose = e.key === 'Escape' || e.key === 'ArrowDown' || e.key === 'ArrowUp';
        if (!isNavOrClose && !isEnterWithHighlight) return;
      }

      const {
        items: list,
        onSelect: select,
        onClose: close,
        onArrowRight: arrowRight,
      } = stateRef.current;
      if (list.length === 0) return;

      switch (e.key) {
        case 'ArrowDown':
        case 'ArrowUp': {
          if (isMod) {
            handleModArrow(e);
            break;
          }
          // Combobox pattern: navigate controlled highlightedValue while DOM
          // focus stays on the input.
          e.preventDefault();
          e.stopPropagation();
          navigate(e.key === 'ArrowDown' ? 1 : -1);
          break;
        }

        case 'Enter': {
          const { onPendingCommit: commit } = stateRef.current;
          if (pendingIdsRef.current.size > 0) {
            e.preventDefault();
            e.stopPropagation();
            pendingIdsRef.current.forEach(id => {
              const item = list.find(i => i.id === id);
              if (item && !item.disabled) select(item);
            });
            setPendingIds(new Set());
            queueMicrotask(() => commit?.());
          } else if (activeIndexRef.current >= 0) {
            e.preventDefault();
            e.stopPropagation();
            const item = list[activeIndexRef.current];
            if (item && !item.disabled) select(item);
          }
          // No pending or active item — let Enter propagate so segment input
          // can handle custom value commit.
          break;
        }

        case 'ArrowRight': {
          if (!arrowRight) break;
          e.preventDefault();
          e.stopPropagation();
          const { arrowRightSelectsActive: selectsActive } = stateRef.current;
          if (pendingIdsRef.current.size > 0) {
            pendingIdsRef.current.forEach(id => {
              const item = list.find(i => i.id === id);
              if (item && !item.disabled) select(item);
            });
            setPendingIds(new Set());
            queueMicrotask(() => arrowRight());
          } else if (selectsActive && activeIndexRef.current >= 0) {
            const item = list[activeIndexRef.current];
            if (item && !item.disabled) select(item);
          } else {
            arrowRight();
          }
          break;
        }

        case 'ArrowLeft': {
          const { onArrowLeft: arrowLeft } = stateRef.current;
          if (!arrowLeft) break;
          e.preventDefault();
          e.stopPropagation();
          arrowLeft();
          break;
        }

        case 'Escape':
          e.preventDefault();
          e.stopPropagation();
          close?.();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- React Compiler memoizes `navigate` and `handleModArrow` (DS useCallback'd them)
  }, [open, navigate, handleModArrow, menuRef]);

  // Sync mouse hover / Ark UI keyboard nav with our state + scroll into view.
  // The lab DropdownMenu's `(value, details)`; DS (Ark) passed `{ highlightedValue }`.
  const onHighlightChange = (highlightedValue: string | null) => {
    if (!highlightedValue) return;
    // During Cmd+Arrow multi-select, navigate() owns activeIndex.
    if (suppressHighlightRef.current) return;
    const idx = stateRef.current.items.findIndex(item => item.id === highlightedValue);
    if (idx >= 0) {
      setActiveIndex(idx);
      activeIndexRef.current = idx;
    }
    itemRegistryRef.current.get(highlightedValue)?.scrollIntoView({ block: 'nearest' });
  };

  // `null` is the lab DropdownMenu's controlled-empty highlight (DS passed '' so Ark would not
  // auto-highlight the first item).
  const highlightedValue = items[activeIndex]?.id ?? null;

  return {
    activeIndex,
    setActiveIndex,
    highlightedValue,
    onHighlightChange,
    pendingIds,
    registerItem,
    getItemElement,
  };
};
