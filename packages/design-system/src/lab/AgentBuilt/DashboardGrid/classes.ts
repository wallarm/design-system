import { buttonBaseRecipe, buttonRecipe, cardRecipe, cn } from '../../../recipes';

export const gridClasses = cn(
  'group/dashboard relative grid grid-cols-[repeat(var(--dashboard-columns),minmax(0,1fr))] auto-rows-[88px] gap-16',
  // The cell a dragged widget would land in: a dashed slot the grid draws there, under the widget
  // that rides the pointer.
  "before:hidden before:content-[''] data-dropping:before:block",
  'before:[grid-column:var(--dashboard-drop-column)] before:[grid-row:var(--dashboard-drop-row)]',
  'before:rounded-12 before:border before:border-dashed before:border-border-brand before:bg-bg-light-brand',
  'data-dragging:cursor-grabbing data-dragging:select-none',
);

export const widgetClasses = cn(
  cardRecipe({ color: 'primary', interactive: false, disabled: false }),
  'relative flex min-w-0 flex-col gap-8 [grid-column:var(--dashboard-column)] [grid-row:var(--dashboard-row)]',
  // Picked up to move, by the keyboard or a pointer: lifted, with a brand outline.
  'data-moving:z-10 data-moving:border-border-brand data-moving:shadow-lg',
  // Dragged, the widget itself rides the pointer: `--drag-x` and `--drag-y` keep it under the pointer
  // while the grid moves its cell and the others make room.
  'data-dragging:bg-bg-surface-2 data-dragging:[translate:var(--drag-x,0)_var(--drag-y,0)]',
  // With a preview, a copy rides the pointer and the dragged widget stays as the dashed slot it lands in.
  'group-data-preview/dashboard:data-dragging:[translate:none] group-data-preview/dashboard:data-dragging:shadow-none',
  'group-data-preview/dashboard:data-dragging:border-dashed group-data-preview/dashboard:data-dragging:bg-bg-light-brand group-data-preview/dashboard:data-dragging:text-text-secondary',
  // The floating copy: a raised surface.
  'data-drag-preview:bg-bg-surface-2! data-drag-preview:shadow-lg data-drag-preview:cursor-grabbing',
  // Resized, the widget is the dashed slot it grows into.
  'data-resizing:border-dashed data-resizing:border-border-brand data-resizing:bg-bg-light-brand',
);

const iconButton = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  'touch-none text-icon-secondary',
  // A read-only grid shows no grips or corners to suggest a move.
  'group-data-disabled/dashboard:invisible',
);

export const handleClasses = cn(
  iconButton,
  'cursor-grab group-data-dragging/dashboard:cursor-grabbing',
);

export const resizeClasses = cn(
  iconButton,
  'absolute end-4 bottom-4 cursor-nwse-resize rtl:cursor-nesw-resize rtl:[&_svg]:-scale-x-100',
);

export const hintClasses = 'sr-only';
