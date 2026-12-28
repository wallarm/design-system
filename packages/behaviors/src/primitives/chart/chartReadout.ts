// Every text a chart says about its data, from one place: the active cell's name, the tooltip's
// rows and the agent's `readPoints` all call these, so they can never disagree.
import type { ChartAddress, ChartModel } from '../../collections/chartModel';

/**
 * One point as the readout, the tooltip and the agent see it.
 * @experimental
 */
export interface ChartPointInfo {
  address: ChartAddress;
  pointKey: string;
  rowKey: string;
  rowLabel: string;
  /** The row's palette tone, when its model gives one. */
  tone: string | undefined;
  xLabel: string;
  /** Null when the value is missing. */
  value: number | null;
  /** The value as people read it, `No data` when missing. */
  valueText: string;
  datum: unknown;
}

/**
 * A point's info: labels, value and the text of its value.
 * @experimental
 */
export function pointInfo(model: ChartModel, address: ChartAddress): ChartPointInfo {
  const { row, column } = address;
  const value = model.value(row, column);
  return {
    address,
    pointKey: model.pointKey(address),
    rowKey: model.rows[row]?.key ?? '',
    rowLabel: model.rows[row]?.label ?? '',
    tone: model.rows[row]?.tone,
    xLabel: model.formatX(column),
    value,
    valueText: value === null ? 'No data' : model.formatValue(value, row),
    datum: model.datum(row, column),
  };
}

/**
 * What a point reads as: `Attacks, 14:00: 312` (series), `14:00: 312` (one series) or
 * `Tuesday 14:00: 312` (cells).
 * @experimental
 */
export function pointText(model: ChartModel, info: ChartPointInfo): string {
  if (model.shape === 'cells') return `${info.rowLabel} ${info.xLabel}: ${info.valueText}`;
  if (model.rows.length === 1) return `${info.xLabel}: ${info.valueText}`;
  return `${info.rowLabel}, ${info.xLabel}: ${info.valueText}`;
}

/**
 * The points of a column in the visible rows: what a shared tooltip lists.
 * @experimental
 */
export function columnInfo(
  model: ChartModel,
  column: number,
  rows: readonly number[],
): ChartPointInfo[] {
  return rows.map(row => pointInfo(model, { row, column }));
}

/**
 * A column as one line: `14:00: Attacks 312, Blocked 20`.
 * @experimental
 */
export function columnText(model: ChartModel, column: number, rows: readonly number[]): string {
  const items = columnInfo(model, column, rows).map(p => `${p.rowLabel} ${p.valueText}`);
  return `${model.formatX(column)}: ${items.join(', ')}`;
}

/**
 * The chart in a sentence, for its description: `2 series, 24 points, values 0 to 1,204.`
 * @experimental
 */
export function chartSummary(model: ChartModel, rows: readonly number[]): string {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let points = 0;
  for (const row of rows) {
    for (let column = 0; column < model.columns.length; column++) {
      const value = model.value(row, column);
      if (value === null) continue;
      points++;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  if (!points) return 'No data.';
  const kind = model.shape === 'cells' ? (rows.length === 1 ? 'row' : 'rows') : 'series';
  const range = `values ${model.formatValue(min, rows[0] ?? 0)} to ${model.formatValue(max, rows[0] ?? 0)}`;
  return `${rows.length} ${kind}, ${points} ${points === 1 ? 'point' : 'points'}, ${range}.`;
}

/**
 * How the keys move, for the chart's description.
 * @experimental
 */
export function chartKeyHelp(nav: 'list' | 'grid'): string {
  return nav === 'grid'
    ? 'Left and Right move along a row, Up and Down across rows, Home and End to the ends.'
    : 'Arrow keys move between points, Home and End to the ends.';
}
