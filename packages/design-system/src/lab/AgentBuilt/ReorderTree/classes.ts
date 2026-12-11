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
  // A row picked up by the keyboard: lifted in place while the arrows move it.
  'data-moving:bg-bg-light-brand data-moving:ring-2 data-moving:ring-inset data-moving:ring-border-brand',
  // A row a pointer drags stays as the slot it would drop into; the copy follows the pointer.
  'data-dragging:ring-0 data-dragging:border data-dragging:border-dashed data-dragging:border-border-brand data-dragging:text-text-secondary',
  // The copy (`data-drag-preview`), with a badge counting the rows a folder carries. Opaque over
  // the background it copied inline, a hovered row's see-through one.
  'data-drag-preview:bg-bg-surface-2! data-drag-preview:shadow-lg data-drag-preview:cursor-grabbing',
  'data-drag-count:after:absolute data-drag-count:after:-end-8 data-drag-count:after:-top-8 data-drag-count:after:grid data-drag-count:after:h-20 data-drag-count:after:min-w-20 data-drag-count:after:place-items-center data-drag-count:after:rounded-full data-drag-count:after:bg-bg-fill-brand data-drag-count:after:px-4 data-drag-count:after:text-xs data-drag-count:after:text-text-primary-alt-fixed data-drag-count:after:content-[attr(data-drag-count)]',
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
