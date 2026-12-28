import { badgeRecipe, cardRecipe, cn } from '../../../recipes';

export const rootClasses = cn(cardRecipe(), 'h-auto max-w-640 gap-12 px-16');
export const headerClasses = 'flex items-center justify-between';
export const titleClasses = 'font-medium text-text-primary';
export const countClasses = 'text-text-secondary';
export const brushClasses = 'cursor-pointer touch-none select-none';
export const controlClasses = 'relative flex h-64 items-center';
// Everything in the brush sits half a thumb in, where the slider maps the pointer.
export const trackClasses = 'absolute inset-x-6 inset-y-0 rounded-4 bg-bg-light-primary';
export const rangeClasses =
  'absolute inset-y-0 left-[var(--slider-range-start)] right-[calc(100%-var(--slider-range-end))] bg-bg-light-brand';
export const barsClasses = 'absolute inset-x-6 inset-y-0 flex items-end';
export const barClasses =
  'mx-1 h-[var(--share)] flex-1 rounded-t-2 bg-bg-strong-primary data-active:bg-bg-fill-brand';
export const thumbsClasses = 'absolute inset-x-6 inset-y-0 flex items-center';
export const thumbClasses = cn(
  'absolute left-[var(--slider-thumb-position)] h-32 w-12 -translate-x-1/2 cursor-grab rounded-4 border-2 border-bg-fill-brand bg-bg-surface-3 shadow-sm',
  'outline-none focus-visible:z-1 focus-visible:ring-3 focus-visible:ring-focus-brand data-dragging:cursor-grabbing',
);
export const scaleClasses = 'flex justify-between text-xs text-text-secondary';
export const listClasses = 'flex flex-col';
export const itemClasses =
  'flex items-center gap-12 border-t border-border-primary-light py-8 text-text-primary';
export const timeClasses = 'font-mono text-xs text-text-secondary';
export const itemTitleClasses = 'min-w-0 flex-1';

const badge = { type: 'secondary', size: 'medium', textVariant: 'default', muted: false } as const;
export const severityClasses = {
  high: badgeRecipe({ ...badge, color: 'red' }),
  medium: badgeRecipe({ ...badge, color: 'amber' }),
};
