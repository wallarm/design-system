import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  listPanelClasses,
  treeRowRecipe,
} from '../../../recipes';

export const treeClasses = cn(listPanelClasses, 'flex flex-col gap-1 p-8 overflow-y-auto');

export const itemClasses = cn(
  treeRowRecipe({ interactive: true, selected: false, disabled: false }),
  focusRingClasses,
  'relative gap-4 ps-[calc(var(--reorder-tree-level)*20px+8px)]',
  // The dragged row stays as the slot it came from.
  'data-dragging:border data-dragging:border-dashed data-dragging:border-border-brand data-dragging:bg-bg-light-brand data-dragging:text-text-secondary',
  // Where a drop lands: a line above or below the row, or the folder itself.
  // The line starts at the row's own indent, so it shows the depth the row lands at.
  'after:pointer-events-none after:absolute after:end-0 after:start-[calc(var(--reorder-tree-level)*20px+8px)] after:h-2 after:rounded-full after:bg-bg-brand after:opacity-0',
  'data-[drop=before]:after:top-0 data-[drop=before]:after:opacity-100',
  'data-[drop=after]:after:bottom-0 data-[drop=after]:after:opacity-100',
  'data-[drop=inside]:bg-bg-light-brand data-[drop=inside]:ring-2 data-[drop=inside]:ring-inset data-[drop=inside]:ring-border-brand',
);

export const toggleClasses = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  'size-20 shrink-0 text-icon-secondary [&_svg]:transition-transform data-open:[&_svg]:rotate-90 rtl:[&_svg]:-scale-x-100 rtl:data-open:[&_svg]:-rotate-90 data-leaf:opacity-0 data-leaf:pointer-events-none',
);

export const handleClasses =
  'ms-auto flex shrink-0 cursor-grab touch-none items-center text-icon-secondary active:cursor-grabbing';

// A surface without surfaceClasses: its enter animation would fade the copy in. It floats below
// the row it was grabbed by, so the drop line under the pointer stays in view.
export const previewClasses =
  'rounded-8 border border-border-primary bg-bg-surface-2 shadow-lg scale-[1.02] translate-y-full';
