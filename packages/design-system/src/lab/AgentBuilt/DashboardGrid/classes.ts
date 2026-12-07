import { buttonBaseRecipe, buttonRecipe, cardRecipe, cn } from '../../../recipes';

export const gridClasses =
  'group/dashboard relative grid grid-cols-[repeat(var(--dashboard-columns),minmax(0,1fr))] auto-rows-[88px] gap-16';

export const widgetClasses = cn(
  cardRecipe({ color: 'primary', interactive: false, disabled: false }),
  'relative flex min-w-0 flex-col gap-8 [grid-column:var(--dashboard-column)] [grid-row:var(--dashboard-row)]',
  // The widget left behind while dragging, or while resizing, is the drop preview: where it lands.
  'data-[dragging]:border-dashed data-[dragging]:border-border-brand data-[dragging]:bg-bg-light-brand data-[dragging]:text-text-secondary data-[dragging]:shadow-none',
  'data-[resizing]:border-dashed data-[resizing]:border-border-brand data-[resizing]:bg-bg-light-brand',
);

/** The floating copy's box: a surface, not `surfaceClasses`, whose enter animation would fade it in. */
export const previewClasses =
  'rounded-12 border border-border-primary-light bg-bg-surface-2 shadow-lg scale-[1.02]';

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

export const handleClasses = cn(iconButton, 'cursor-grab');

export const resizeClasses = cn(
  iconButton,
  'absolute end-4 bottom-4 cursor-nwse-resize rtl:cursor-nesw-resize rtl:[&_svg]:-scale-x-100',
);

export const hintClasses = 'sr-only';
