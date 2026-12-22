import { tickClasses } from './classes';

export interface DataChartXAxisProps {
  /**
   * The ticks: where each sits on x and what it reads. From columns:
   * `model.columns.map((c, i) => ({ x: layout.x.center(i), label: c.label }))`; from a time scale:
   * `layout.x.ticks(6).map(t => ({ x: layout.x(t), label: format(t) }))`.
   */
  ticks: readonly { x: number; label: string }[];
  /** The labels' baseline in the plot's svg: reserve the room under the value range. */
  y: number;
}

/** The x axis' tick labels, inside the plot's svg, centered under their places. */
export function DataChartXAxis({ ticks, y }: DataChartXAxisProps) {
  return (
    <g data-slot='data-chart-x-axis'>
      {ticks.map(tick => (
        <text
          key={`${tick.x}:${tick.label}`}
          x={tick.x}
          y={y}
          textAnchor='middle'
          className={tickClasses}
        >
          {tick.label}
        </text>
      ))}
    </g>
  );
}
DataChartXAxis.displayName = 'DataChartXAxis';
