// A chart's data as a table of rows (series, or y categories) by columns (x positions), read by
// index: the one source the drawing, the keys, the readout, the tooltip and the agent all read.
import { DEV, devWarn } from '#dev';
import { formatNumber } from '../text/number';

/**
 * A row or a column: its stable key and the label people read.
 * @experimental
 */
export interface ChartLabelled {
  key: string;
  label: string;
}

/**
 * A column: its key, label and the raw x value it came from (a renderer's own scale takes it).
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
 * The table a chart draws: `shape` is `series` (lines, columns: a row a series) or `cells` (a
 * heatmap: a row a y category). `value` is null where the value is missing.
 * @experimental
 */
export interface ChartModel {
  shape: 'series' | 'cells';
  rows: readonly ChartLabelled[];
  columns: readonly ChartColumn[];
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

const rawOf = (x: string | number | Date) => (x instanceof Date ? x.getTime() : x);

function tableModel(
  shape: ChartModel['shape'],
  rows: readonly ChartLabelled[],
  columns: readonly ChartColumn[],
  values: Float64Array,
  data: unknown[],
  formatValue: (value: number, row: number) => string,
): ChartModel {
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
    shape,
    rows,
    columns,
    value: (row, column) => {
      if (row < 0 || column < 0 || row >= rows.length || column >= width) return null;
      const value = values[row * width + column] as number;
      return Number.isNaN(value) ? null : value;
    },
    datum: (row, column) => data[row * width + column],
    formatX: column => columns[column]?.label ?? '',
    formatValue,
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
      const row = rowIndex.get(pair[0]);
      const column = columnIndex.get(pair[1]);
      return row === undefined || column === undefined ? null : { row, column };
    },
    rowIndex: key => rowIndex.get(key) ?? -1,
  };
}

/**
 * The model of a series chart (line, area, column, bar): a row a series, a column a datum of
 * `data` at its `x` (a Date becomes its time in `column.raw`: a continuous x is `linearScale` or
 * `timeScale` over `raw`). Keep x unique: two data at one x share a key. A value that is null,
 * undefined or NaN is missing. Values read in the locale (`formatNumber`) unless `formatValue`
 * says otherwise.
 * @experimental
 */
export function seriesModel<T, X extends string | number | Date = string | number | Date>(
  data: readonly T[],
  options: {
    x: (datum: T) => X;
    series: readonly {
      key: string;
      label: string;
      value: (datum: T) => number | null | undefined;
    }[];
    /** Labels a column; gets the x as `x` returned it (a Date stays a Date). */
    formatX?: (x: X) => string;
    formatValue?: (value: number, seriesKey: string) => string;
    locale?: string;
  },
): ChartModel {
  const { series, locale = 'en-US' } = options;
  const columns = data.map(datum => {
    const x = options.x(datum);
    const raw = rawOf(x);
    return { key: String(raw), label: options.formatX?.(x) ?? String(raw), raw };
  });
  const values = new Float64Array(series.length * data.length);
  const cells: unknown[] = [];
  series.forEach((s, row) => {
    data.forEach((datum, column) => {
      values[row * data.length + column] = s.value(datum) ?? Number.NaN;
      cells[row * data.length + column] = datum;
    });
  });
  const format = options.formatValue;
  return tableModel(
    'series',
    series.map(({ key, label }) => ({ key, label })),
    columns,
    values,
    cells,
    format
      ? (value, row) => format(value, series[row]?.key ?? '')
      : value => formatNumber(value, locale),
  );
}

/** The distinct values in first-seen order, or `order` when given. */
const keysOf = <T>(
  items: readonly T[],
  at: (item: T) => string | number,
  order?: readonly (string | number)[],
) => (order ? [...order] : [...new Set(items.map(at))]);

/**
 * The model of a cell chart (a heatmap, a matrix): a row a distinct `y`, a column a distinct `x`,
 * in first-seen order or `yOrder` / `xOrder`. A cell left out is missing. One pass over `cells`.
 * @experimental
 */
export function cellModel<T>(
  cells: readonly T[],
  options: {
    x: (cell: T) => string | number;
    y: (cell: T) => string | number;
    value: (cell: T) => number | null | undefined;
    xOrder?: readonly (string | number)[];
    yOrder?: readonly (string | number)[];
    formatX?: (x: string | number) => string;
    formatY?: (y: string | number) => string;
    formatValue?: (value: number) => string;
    locale?: string;
  },
): ChartModel {
  const xs = keysOf(cells, options.x, options.xOrder);
  const ys = keysOf(cells, options.y, options.yOrder);
  const xIndex = new Map(xs.map((x, i) => [x, i]));
  const yIndex = new Map(ys.map((y, i) => [y, i]));
  const values = new Float64Array(xs.length * ys.length).fill(Number.NaN);
  const data: unknown[] = [];
  for (const cell of cells) {
    const column = xIndex.get(options.x(cell));
    const row = yIndex.get(options.y(cell));
    if (column === undefined || row === undefined) continue;
    values[row * xs.length + column] = options.value(cell) ?? Number.NaN;
    data[row * xs.length + column] = cell;
  }
  const locale = options.locale ?? 'en-US';
  return tableModel(
    'cells',
    ys.map(y => ({ key: String(y), label: options.formatY?.(y) ?? String(y) })),
    xs.map(x => ({ key: String(x), label: options.formatX?.(x) ?? String(x), raw: x })),
    values,
    data,
    options.formatValue ?? (value => formatNumber(value, locale)),
  );
}
