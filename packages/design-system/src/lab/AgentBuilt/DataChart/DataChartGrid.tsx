import type { LinearScale } from '@wallarm-org/behaviors';
import { gridLineClasses, tickClasses } from './classes';

export interface DataChartGridProps {
  /** The value scale. */
  y: LinearScale;
  /** The plot's width. */
  width: number;
  /** About how many lines. Default 4. */
  count?: number;
  /** A tick's text. Default the number in en-US. */
  format?: (value: number) => string;
}

/** Horizontal grid lines with their values, inside the plot's svg. */
export function DataChartGrid({ y, width, count = 4, format }: DataChartGridProps) {
  return (
    <g data-slot='data-chart-grid'>
      {y.ticks(count).map(tick => (
        <g key={tick}>
          <line x1={0} x2={width} y1={y(tick)} y2={y(tick)} className={gridLineClasses} />
          <text x={0} y={y(tick) - 4} className={tickClasses}>
            {format ? format(tick) : tick.toLocaleString('en-US')}
          </text>
        </g>
      ))}
    </g>
  );
}
DataChartGrid.displayName = 'DataChartGrid';
