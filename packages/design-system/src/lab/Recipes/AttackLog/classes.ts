import {
  badgeRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
} from '../../../recipes';

export const rootClasses = cn(cardRecipe(), 'relative h-auto max-w-800 gap-0 py-0');
export const headerClasses =
  'flex items-center justify-between border-b border-border-primary-light px-16 py-8';
export const titleClasses = 'font-medium text-text-primary';
export const statusClasses = 'text-text-secondary';
export const viewportClasses = cn(focusRingClasses, 'h-320 overflow-auto ring-inset');
export const listClasses = 'relative h-[var(--log-height)]';
export const rowClasses =
  'absolute inset-x-0 grid h-32 grid-cols-[64px_112px_112px_1fr] items-center gap-12 px-16 hover:bg-states-primary-hover';
export const timeClasses = 'font-mono text-xs text-text-secondary';
export const ipClasses = 'font-mono text-xs text-text-primary';
export const pathClasses = 'truncate font-mono text-xs text-text-secondary';

export type AttackColor = NonNullable<NonNullable<Parameters<typeof badgeRecipe>[0]>['color']>;
export const attackClasses = (color: AttackColor) =>
  badgeRecipe({ type: 'secondary', size: 'medium', textVariant: 'default', muted: false, color });

// Placed by a wrapper: the button's hover overlay sets its own position, and its fill is
// translucent in the dark theme.
export const latestWrapperClasses =
  'absolute bottom-12 left-1/2 -translate-x-1/2 rounded-8 bg-bg-surface-2';
export const latestClasses = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
