import type { MouseEvent, RefObject } from 'react';
import { useRef } from 'react';

import { DRAG_THRESHOLD, getVisualEntries, resolveAnchorChipId, updateDragSelection } from './lib';

/** Elements that should keep default behavior instead of starting a drag */
const DRAG_IGNORE_SELECTOR = 'input, [role="combobox"]';

interface UseDragSelectionOptions {
  chipRegistryRef: RefObject<Map<string, HTMLElement>>;
  inputRef: RefObject<HTMLInputElement | null>;
  closeMenu: () => void;
}

export const useDragSelection = ({
  chipRegistryRef,
  inputRef,
  closeMenu,
}: UseDragSelectionOptions) => {
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const anchorChipIdRef = useRef<string | null>(null);
  const visualEntriesRef = useRef<ReturnType<typeof getVisualEntries>>([]);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target;
    if (!(target instanceof Element)) return;
    // Drag may start from buttons — click handlers fire on mouseup; 4px
    // drag threshold prevents conflict.
    if (target.closest(DRAG_IGNORE_SELECTOR)) return;
    // resolveAnchorChipId takes an HTMLElement: a hit on an SVG icon resolves to its HTML host.
    let host: Element | null = target;
    while (host && !(host instanceof HTMLElement)) host = host.parentElement;
    if (!host) return;

    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    isDraggingRef.current = false;
    anchorChipIdRef.current = resolveAnchorChipId(
      chipRegistryRef.current,
      host,
      e.clientX,
      e.clientY,
    );
    // Cache rects once — they don't change during a drag.
    visualEntriesRef.current = getVisualEntries(chipRegistryRef.current);

    const handleMouseMove = (moveEvent: globalThis.MouseEvent) => {
      const dx = moveEvent.clientX - dragStartXRef.current;
      const dy = moveEvent.clientY - dragStartYRef.current;
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;

      if (!isDraggingRef.current) {
        isDraggingRef.current = true;
        document.body.style.userSelect = 'none';
        closeMenu();
        inputRef.current?.blur();
      }

      if (anchorChipIdRef.current) {
        updateDragSelection(
          visualEntriesRef.current,
          anchorChipIdRef.current,
          moveEvent.clientX,
          moveEvent.clientY,
        );
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
      isDraggingRef.current = false;
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  return { handleMouseDown };
};
