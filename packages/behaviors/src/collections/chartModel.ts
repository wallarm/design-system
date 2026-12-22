// A chart's data as a table of rows (series, or y categories) by columns (x positions), read by
// index: the one source the drawing, the keys, the readout, the tooltip and the agent all read.
// The data utilities (`chartData.ts`) build it from raw rows.
import { DEV, devWarn } from '#dev';

/**
 * A row or a column: its stable key and the label people read.
 * @experimental
 */
export interface ChartLabelled {
  key: string;
  label: string;
}

/**
 * A row: a series, or a y category. `tone` is an opaque palette name the marks, the legend and the
 * tooltip color it by; none cycles the palette by index.
 * @experimental
 */
export interface ChartRow extends ChartLabelled {
  tone?: string;
}

/**
 * A column: its key, label and the raw x value it came from (a Date as its time in ms).
 * @experimental
 */
export interface ChartColumn extends ChartLabelled {
  raw: string | number;
}

/**
 * A cell of the table: a row and a column, by index.
 * @experimental
 */
export interface ChartAddress {
  row: number;
  column: number;
}

/**
 * What the x values are: `time` (Dates, raw in ms), `number` or `category`.
 * @experimental
 */
export type XType = 'category' | 'number' | 'time';

/**
 * The table a chart draws: `shape` is `series` (lines, columns: a row a series) or `cells` (a
 * heatmap: a row a y category). `value` is null where the value is missing. Build it with a data
 * utility: `rowsToSeries`, `pivotSeries`, `bucketByTime`, `rowsToMatrix`.
 * @experimental
 */
export interface ChartModel {
  shape: 'series' | 'cells';
  rows: readonly ChartRow[];
  columns: readonly ChartColumn[];
  /** What the x values are; a layout picks its x scale by it. */
  xType: XType;
  /** Whether time x reads in UTC. */
  utc: boolean;
  /** What a value is (`Attacks`): a cell chart's tooltip and the agent say it. */
  valueLabel: string;
  /** The locale numbers and dates read in. */
  locale: string;
  value(row: number, column: number): number | null;
  /** The source datum behind a cell, for a tooltip that shows more than the value. */
  datum(row: number, column: number): unknown;
  formatX(column: number): string;
  formatValue(value: number, row: number): string;
  /**
   * The row and column keys as a JSON pair: stays the same across a data refresh, unlike an
   * address, and holds any key (a path like `/api/v1`, a date like `2024/01/02`).
   */
  pointKey(address: ChartAddress): string;
  addressOf(pointKey: string): ChartAddress | null;
  /** The index of the row with `key`, or -1. */
  rowIndex(key: string): number;
}

/**
 * A model from its parts: `values` row by row (NaN is missing), `data` the datum of each cell.
 * The data utilities call it; a custom one may too.
 * @experimental
 */
export function tableModel(table: {
  shape: ChartModel['shape'];
  rows: readonly ChartRow[];
  columns: readonly ChartColumn[];
  values: Float64Array;
  data?: readonly unknown[];
  formatValue: (value: number, row: number) => string;
  xType?: XType;
  utc?: boolean;
  valueLabel?: string;
  locale?: string;
}): ChartModel {
  const { rows, columns, values, data = [] } = table;
  const width = columns.length;
  const rowIndex = new Map(rows.map((row, i) => [row.key, i]));
  const columnIndex = new Map(columns.map((column, i) => [column.key, i]));
  if (DEV && (rowIndex.size < rows.length || columnIndex.size < width)) {
    devWarn(
      'WDS-B007',
      'Two chart rows or two columns share a key: the point keys collide and the last one wins.',
    );
  }
  return {
    shape: table.shape,
    rows,
    columns,
    xType: table.xType ?? 'category',
    utc: !!table.utc,
    valueLabel: table.valueLabel ?? 'Value',
    locale: table.locale ?? 'en-US',
    value: (row, column) => {
      if (row < 0 || column < 0 || row >= rows.length || column >= width) return null;
      const value = values[row * width + column] ?? Number.NaN;
      return Number.isNaN(value) ? null : value;
    },
    datum: (row, column) => data[row * width + column],
    formatX: column => columns[column]?.label ?? '',
    formatValue: table.formatValue,
    pointKey: ({ row, column }) =>
      JSON.stringify([rows[row]?.key ?? '', columns[column]?.key ?? '']),
    addressOf: pointKey => {
      let pair: unknown;
      try {
        pair = JSON.parse(pointKey);
      } catch {
        return null;
      }
      if (!Array.isArray(pair)) return null;
      const [rowKey, columnKey]: unknown[] = pair;
      if (typeof rowKey !== 'string' || typeof columnKey !== 'string') return null;
      const row = rowIndex.get(rowKey);
      const column = columnIndex.get(columnKey);
      return row === undefined || column === undefined ? null : { row, column };
    },
    rowIndex: key => rowIndex.get(key) ?? -1,
  };
}
