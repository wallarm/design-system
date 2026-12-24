// components/Calendar/CalendarGrid.tsx and CalendarHeader.tsx class strings, copied verbatim (the
// DS files reach Ark); the day trigger's keyed on the Ark `data-*` names the kernel emits.
import { cn } from '../../../../utils/cn';

export const tableClass = cn('w-280 border-collapse focus:outline-none');

export const weekdayClass = cn(
  'h-24 w-40',
  'font-mono text-xs leading-xs font-medium',
  'text-center text-text-secondary',
);

export const cellClass = cn('relative flex items-center justify-center', 'h-40 w-40 p-2');

export const triggerClass = cn(
  'relative flex items-center justify-center',
  'h-40 w-40 p-2',
  'cursor-pointer select-none',
  'outline-none',
);

export const triggerDayClass = cn(
  'flex items-center justify-center',
  'h-36 w-36 rounded-8',
  'font-mono text-sm leading-sm',
  'transition-colors',
  '[[data-selected]_&]:bg-bg-fill-brand [[data-selected]_&]:font-medium [[data-selected]_&]:text-text-primary-alt',
  '[[data-in-range]_&]:bg-states-primary-pressed',
  '[[data-outside-range]_&]:text-text-secondary',
  '[[data-disabled]_&]:cursor-not-allowed [[data-disabled]_&]:text-text-secondary [[data-disabled]_&]:line-through',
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
    'h-36 w-36 rounded-8',
    'font-mono text-sm leading-sm',
    outside ? 'text-text-secondary' : 'text-text-primary',
    flags.inRange && 'bg-states-primary-pressed',
    flags.selected && 'bg-bg-fill-brand font-medium text-text-primary-alt',
  );

export const todayDotClass = cn(
  'absolute bottom-7 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full',
  'bg-bg-fill-brand',
);

export const headerClass = cn('flex h-36 w-280 items-center justify-between');
export const headingClass = cn('flex items-center gap-4 pl-8', 'font-sans text-sm leading-sm');
