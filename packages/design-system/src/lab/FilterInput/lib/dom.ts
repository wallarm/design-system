import type { PositionOptions, VirtualReference } from '@wallarm-org/behaviors';
import type { DropdownMenuOpenChangeDetails } from '../../DropdownMenu';

/**
 * True if element belongs to a FilterInput-owned menu overlay. Marked by
 * `data-filter-input-menu` on DropdownMenuContent — generic Ark UI selectors
 * are intentionally NOT used so blur handlers don't confuse unrelated page
 * popups (tenant switcher etc.) for FilterInput's own menu. AS-882.
 */
export const isMenuRelated = (el: HTMLElement | null): boolean =>
  !!el?.closest('[data-filter-input-menu]');

/**
 * Twin of DS `keepOpenOnMenuHandoff` (Ark `onRequestDismiss`), as a lab DropdownMenu
 * `onOpenChange` veto: a close by an outside press or focus moving into another FilterInput menu
 * (the field → operator → value hand-off, the field-menu popover) is canceled. Returns whether it
 * was, so the caller does not forward the close.
 */
export const vetoMenuHandoff = (open: boolean, details: DropdownMenuOpenChangeDetails): boolean => {
  if (open) return false;
  if (details.reason !== 'outside-press' && details.reason !== 'focus-out') return false;
  const target = details.event?.target;
  if (!(target instanceof HTMLElement) || !isMenuRelated(target)) return false;
  details.cancel();
  return true;
};

type AnchorRect = Pick<
  DOMRect,
  'x' | 'y' | 'width' | 'height' | 'top' | 'left' | 'right' | 'bottom'
>;

/** DS's Ark-shaped `positioning` (`{ placement, gutter, getAnchorRect, ... }`), as the menus take it. */
export type FilterInputMenuPositioning = Record<string, unknown>;

const EMPTY_RECT: AnchorRect = {
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
};

/**
 * DS's Ark `positioning` split into the kernel shape: `getAnchorRect` becomes a virtual `anchor`
 * (read on every compute, as Zag re-reads it); the rest passes as is. A `null` rect keeps the last
 * one (Zag fell back to the trigger, which FilterInput's menus don't have).
 */
export const toKernelPositioning = (
  positioning: FilterInputMenuPositioning | undefined,
): { positioning: PositionOptions | undefined; anchor: VirtualReference | undefined } => {
  if (!positioning) return { positioning: undefined, anchor: undefined };
  const { getAnchorRect, ...rest } = positioning as PositionOptions & {
    getAnchorRect?: () => AnchorRect | null;
  };
  if (!getAnchorRect) return { positioning: rest, anchor: undefined };
  let last = EMPTY_RECT;
  const anchor: VirtualReference = {
    getBoundingClientRect: () => {
      last = getAnchorRect() ?? last;
      return last;
    },
  };
  return { positioning: rest, anchor };
};

export interface AnchorBounds {
  top: number;
  bottom: number;
  left: number;
}

/** Extract anchor bounds from a DOMRect (right edge is computed at build time). */
export const toAnchorBounds = (rect: DOMRect): AnchorBounds => ({
  top: rect.top,
  bottom: rect.bottom,
  left: rect.left,
});

/**
 * Build a DOMRect-compatible object from the anchor's vertical bounds + left
 * edge; right edge stays at the container's right so the dropdown can expand
 * to full container width below the actual interaction target.
 */
export const buildAnchoredRect = (
  anchor: AnchorBounds,
  containerRect: DOMRect,
  anchorRight = containerRect.right,
) => ({
  x: anchor.left,
  y: anchor.top,
  width: anchorRight - anchor.left,
  height: anchor.bottom - anchor.top,
  top: anchor.top,
  bottom: anchor.bottom,
  left: anchor.left,
  right: anchorRight,
});
