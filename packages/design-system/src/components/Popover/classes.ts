import { cn } from '../../utils/cn';

/** The overlay surface shared by PopoverContent and HoverCardContent. Internal, not exported from index.ts. */
export const popoverSurfaceClassNames = cn(
  // Visual
  'rounded-12 border border-border-primary-light bg-bg-surface-2 p-12 text-text-primary shadow-md',
  // Leveling: layer-aware so an overlay opened inside a nested drawer/dialog stacks above that
  // dialog's positioner — zag sets --layer-index inline on this node when it opens, and popper
  // mirrors the computed z-index into the positioner's --z-index (same mechanism as
  // DropdownMenu/Select, see DropdownMenu/classes.ts).
  'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
  // Contain wheel chaining on this scroll container so wheel events past the scroll boundary don't
  // propagate to whatever scrollable lives below — overlays are portaled and frequently open above a
  // non-modal surface (e.g. a `modal={false}` Drawer), where chained scroll would otherwise move the
  // page underneath.
  'overscroll-contain',
  // Interruptible enter/exit with Presence retention.
  'origin-(--transform-origin) motion-popup',
);
