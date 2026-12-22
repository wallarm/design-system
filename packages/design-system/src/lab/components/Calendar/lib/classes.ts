// components/Calendar/CalendarGrid.tsx and CalendarHeader.tsx class strings, copied verbatim (the
// DS files reach Ark); the day trigger's keyed on the Ark `data-*` names the kernel emits.
import { cn } from '../../../../utils/cn';

export const tableClass = cn('w-280 border-collapse focus:outline-none');

export const weekdayClass = cn(
  'w-40 h-24',
  'font-mono font-medium text-xs leading-xs',
  'text-text-secondary text-center',
);

export const cellClass = cn('flex items-center justify-center relative', 'w-40 h-40 p-2');

export const triggerClass = cn(
  'flex items-center justify-center relative',
  'w-40 h-40 p-2',
  'cursor-pointer select-none',
  'outline-none',
);

export const triggerDayClass = cn(
  'flex items-center justify-center',
  'w-36 h-36 rounded-8',
  'font-mono text-sm leading-sm',
  'transition-colors',
  '[[data-selected]_&]:bg-bg-fill-brand [[data-selected]_&]:text-text-primary-alt [[data-selected]_&]:font-medium',
  '[[data-in-range]_&]:bg-states-primary-pressed',
  '[[data-outside-range]_&]:text-text-secondary',
  '[[data-disabled]_&]:cursor-not-allowed [[data-disabled]_&]:line-through [[data-disabled]_&]:text-text-secondary',
  'not-[[data-selected]_&]:not-[[data-disabled]_&]:hover:bg-states-primary-hover',
  'not-[[data-selected]_&]:not-[[data-disabled]_&]:active:bg-states-primary-pressed',
  // Focus ring on the background element (matches Figma)
  // Use :focus-visible on parent to only show on keyboard navigation
  '[:focus-visible_&]:ring-3 [:focus-visible_&]:ring-focus-primary',
  '[[data-selected]:focus-visible_&]:ring-focus-brand',
);

/** An outside-month or read-only day: no trigger, styled from its flags. */
export const staticDayClass = (outside: boolean, flags: { selected: boolean; inRange: boolean }) =>
  cn(
    'flex items-center justify-center',
    'w-36 h-36 rounded-8',
    'font-mono text-sm leading-sm',
    outside ? 'text-text-secondary' : 'text-text-primary',
    flags.inRange && 'bg-states-primary-pressed',
    flags.selected && 'bg-bg-fill-brand text-text-primary-alt font-medium',
  );

export const todayDotClass = cn(
  'absolute bottom-7 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full',
  'bg-bg-fill-brand',
);

export const headerClass = cn('flex items-center justify-between w-280 h-36');
export const headingClass = cn('flex items-center gap-4 pl-8', 'font-sans text-sm leading-sm');
