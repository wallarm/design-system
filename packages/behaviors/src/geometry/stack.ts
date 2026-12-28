// Stacked values by index (row = series, column = x): where each segment starts and ends, for
// stacked columns and areas. Index-based, so a hidden series leaves the stack by leaving `rows`.

/**
 * The stacked segments: `lo` and `hi` of a row at a column (NaN for a row not stacked), and the
 * lowest and highest end across the stack, for the value scale's domain.
 * @experimental
 */
export interface Stacked {
  lo(row: number, column: number): number;
  hi(row: number, column: number): number;
  readonly min: number;
  readonly max: number;
}

/**
 * Stacks `value(row, column)` for each column, in the order of `options.rows` (the visible rows;
 * all by default). `offset: 'none'` adds every value onto the one below, so a negative value
 * overlaps the segment under it: pass `'diverging'` when values can be negative, which stacks
 * positive values up from 0 and negative ones down from it, as d3's `stackOffsetDiverging` does. A missing value (null or NaN) is an
 * empty segment, never a zero that hides the gap from a reader.
 * @experimental
 */
export function stack(
  rows: number,
  columns: number,
  value: (row: number, column: number) => number | null | undefined,
  options: { offset?: 'none' | 'diverging'; rows?: readonly number[] } = {},
): Stacked {
  const order = options.rows ?? Array.from({ length: rows }, (_, i) => i);
  const lo = new Float64Array(rows * columns).fill(Number.NaN);
  const hi = new Float64Array(rows * columns).fill(Number.NaN);
  let min = 0;
  let max = 0;
  for (let column = 0; column < columns; column++) {
    let up = 0;
    let down = 0;
    for (const row of order) {
      const raw = value(row, column);
      const v = raw == null || Number.isNaN(raw) ? 0 : raw;
      const at = row * columns + column;
      let start: number;
      let end: number;
      if (options.offset === 'diverging' && v < 0) {
        end = down;
        start = down += v;
      } else if (options.offset === 'diverging' && v === 0) {
        // d3's `stackOffsetDiverging`: a zero (or missing) value sits at [0, 0], on neither stack.
        start = 0;
        end = 0;
      } else {
        start = up;
        end = up += v;
      }
      lo[at] = start;
      hi[at] = end;
      min = Math.min(min, start, end);
      max = Math.max(max, start, end);
    }
  }
  return {
    lo: (row, column) => lo[row * columns + column] ?? Number.NaN,
    hi: (row, column) => hi[row * columns + column] ?? Number.NaN,
    min,
    max,
  };
}
