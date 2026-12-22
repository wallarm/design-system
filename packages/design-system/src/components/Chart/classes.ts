import { cva } from 'class-variance-authority';

export const chartRootClasses = [
  'group/chart',
  'relative flex flex-col',
  'w-full',
  'bg-bg-surface-1',
  'border border-border-primary-light',
  'rounded-8',
  'overflow-clip',
].join(' ');

export const chartHeaderClasses = [
  'flex items-center justify-between',
  'h-32 shrink-0',
  'pl-12 pr-4',
  'text-text-primary',
].join(' ');

export const chartEmptyClasses = [
  'flex flex-1 items-center justify-center',
  'px-12 py-24',
  'text-center',
].join(' ');

export const chartActionsVariants = cva('ml-auto flex items-center gap-4', {
  variants: {
    alwaysVisible: {
      true: '',
      false: [
        'w-0 overflow-hidden opacity-0 pointer-events-none transition-opacity',
        'group-hover/chart:w-auto group-hover/chart:overflow-visible group-hover/chart:opacity-100 group-hover/chart:pointer-events-auto',
        'group-focus-within/chart:w-auto group-focus-within/chart:overflow-visible group-focus-within/chart:opacity-100 group-focus-within/chart:pointer-events-auto',
      ].join(' '),
    },
  },
  defaultVariants: {
    alwaysVisible: false,
  },
});

// The family's hover card (`internal/ChartHoverCard`): a series' name and value on chart hover.
export const chartHoverCardClasses = [
  'bg-bg-surface-2 border border-border-primary-light rounded-12 shadow-md',
  'px-12 py-8 min-w-160',
  'flex flex-col gap-4',
  'pointer-events-none',
].join(' ');

export const chartHoverCardRowClasses = [
  'relative h-16 w-full pl-12',
  'flex items-center gap-8',
  'text-xs font-mono text-text-primary',
].join(' ');
export const chartHoverCardRowDotClasses = 'absolute left-0 top-4';
export const chartHoverCardRowLabelClasses = 'truncate min-w-0 font-normal';
export const chartHoverCardRowValueClasses = 'ml-auto shrink-0 font-medium';
export const chartHoverCardDotClasses = 'inline-block size-8 rounded-2';
