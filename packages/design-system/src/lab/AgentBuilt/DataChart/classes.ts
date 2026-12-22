import {
  chartCursorClasses,
  chartDotClasses,
  chartGridLineClasses,
  chartLegendItemClasses,
  chartTickClasses,
  chartTooltipClasses,
  chartTooltipRowClasses,
  cn,
  focusRingClasses,
} from '../../../recipes';

export const dataChartClasses = 'relative flex w-full flex-col gap-12';
export const plotClasses = cn(
  focusRingClasses,
  'relative h-240 w-full rounded-8 outline-none text-text-secondary',
  '[&>svg]:absolute [&>svg]:inset-0 [&>svg]:overflow-visible',
);
export const cursorClasses = chartCursorClasses;
export const tooltipClasses = cn(chartTooltipClasses, 'z-30');
export const tooltipRowClasses = chartTooltipRowClasses;
export const dotClasses = cn(chartDotClasses, 'shrink-0 bg-current');
export const legendClasses = 'flex flex-wrap items-center gap-6';
export const legendItemClasses = cn(focusRingClasses, chartLegendItemClasses);
export const gridLineClasses = chartGridLineClasses;
export const tickClasses = chartTickClasses;
export const emptyClasses =
  'flex h-240 items-center justify-center text-sm text-text-secondary data-loading:animate-pulse';
