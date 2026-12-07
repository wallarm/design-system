import { cardRecipe, cn, focusRingClasses, listPanelClasses } from '../../../recipes';

export const boardClasses = 'flex items-start gap-16 overflow-x-auto';
export const instructionsClasses = 'sr-only';
export const columnClasses = cn(
  listPanelClasses,
  'relative flex w-280 min-h-120 shrink-0 flex-col gap-8 p-8 transition-colors',
  // The column a drag would drop into.
  'data-[drop-target]:border-border-strong-brand data-[drop-target]:bg-bg-light-primary',
);
export const columnTitleClasses = 'px-4 py-4 text-sm leading-20 font-medium text-text-primary';
export const cardClasses = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  focusRingClasses,
  'relative cursor-grab touch-none p-12 text-sm leading-20 text-text-primary select-none',
  // The dragged card stays as the slot it would drop into; its preview floats above.
  'data-[dragging]:border-dashed data-[dragging]:border-border-brand data-[dragging]:bg-bg-light-brand data-[dragging]:text-text-secondary data-[dragging]:shadow-none',
);
/** The floating copy of a dragged card: raised, a little larger, grabbing. */
export const cardPreviewClasses = 'rounded-8 shadow-lg scale-[1.02] cursor-grabbing';
