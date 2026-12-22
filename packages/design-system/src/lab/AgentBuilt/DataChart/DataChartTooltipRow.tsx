import type { ComponentProps } from 'react';
import { cn } from '../../../recipes';
import { dotClasses, tooltipRowClasses } from './classes';

export interface DataChartTooltipRowProps extends ComponentProps<'div'> {
  /** The series' name. */
  label: string;
  /** The value as read (`point.valueText`). */
  value: string;
  /** The series' color class (`seriesColor(i)`). */
  color?: string;
}

/** A row of the hover card: the series' dot, its name and its value. */
export function DataChartTooltipRow({
  label,
  value,
  color,
  className,
  ...props
}: DataChartTooltipRowProps) {
  return (
    <div {...props} data-slot='data-chart-tooltip-row' className={cn(tooltipRowClasses, className)}>
      <span className={cn(dotClasses, 'absolute top-4 left-0', color)} />
      <span className='min-w-0 truncate'>{label}</span>
      <span className='ml-auto shrink-0 font-medium'>{value}</span>
    </div>
  );
}
DataChartTooltipRow.displayName = 'DataChartTooltipRow';
