import { chartDotClasses, chartTooltipClasses, cn } from '../../../recipes';

export const dataChartClasses = 'relative flex w-full flex-col gap-12';
export const tooltipClasses = cn(chartTooltipClasses, 'z-30');
export const tooltipTitleClasses = 'text-xs font-medium text-text-primary';
export const dotClasses = cn(chartDotClasses, 'shrink-0 bg-current');
export const emptyClasses =
  'flex h-240 items-center justify-center text-sm text-text-secondary data-loading:animate-pulse';
