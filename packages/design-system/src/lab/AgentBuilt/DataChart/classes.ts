import { cn, focusRingClasses } from '../../../recipes';

export const dataChartClasses = 'relative flex w-full flex-col gap-12';
export const plotClasses = cn(
  focusRingClasses,
  'relative h-240 w-full rounded-8 outline-none text-text-secondary',
  '[&>svg]:absolute [&>svg]:inset-0 [&>svg]:overflow-visible',
);
// The hairline at the active column: `--chart-x` is painted by the chart, no render a move.
export const cursorClasses =
  'pointer-events-none absolute inset-y-0 left-(--chart-x) w-px bg-border-primary';
// The DS charts' hover card (`Chart/internal/ChartHoverCard`).
export const tooltipClasses = cn(
  'z-30 flex min-w-160 flex-col gap-4 rounded-12 border border-border-primary-light',
  'bg-bg-surface-2 px-12 py-8 shadow-md pointer-events-none',
);
export const tooltipTitleClasses = 'text-xs font-medium text-text-secondary';
export const tooltipRowClasses =
  'relative flex h-16 w-full items-center gap-8 pl-12 font-mono text-xs text-text-primary';
export const dotClasses = 'inline-block size-8 shrink-0 rounded-2 bg-current';
export const legendClasses = 'flex flex-wrap items-center gap-6';
export const legendItemClasses = cn(
  focusRingClasses,
  'flex cursor-pointer items-center gap-4 rounded-4 px-4 py-2 text-xs text-text-primary outline-none',
  'transition-colors hover:bg-states-primary-hover',
  'aria-[pressed=false]:text-text-secondary aria-[pressed=false]:[&>span:first-child]:bg-transparent',
  'aria-[pressed=false]:[&>span:first-child]:ring-1 aria-[pressed=false]:[&>span:first-child]:ring-current',
);
export const gridLineClasses = 'stroke-border-primary-light';
export const tickClasses = 'fill-text-secondary font-mono text-[10px]';
export const emptyClasses =
  'flex h-240 items-center justify-center text-sm text-text-secondary data-loading:animate-pulse';
