// Where a key moves a chart's active point: pure address math over a model, its visible rows and
// the navigation options. Moves clamp and never wrap; missing values are skipped.
import type { ChartAddress, ChartModel } from './chartModel';

/**
 * How keys move: `list` (one series: every arrow walks the points) or `grid` (Left and Right along
 * a row, Up and Down across rows); `crossBy` orders the rows Up and Down cross (`value` keeps Up
 * going up on screen across crossing lines, `reverse` climbs a stack); `flow: 'vertical'` swaps the
 * arrow pairs for horizontal bars; `rtl` mirrors Left and Right.
 * @experimental
 */
export interface ChartNavOptions {
  nav: 'list' | 'grid';
  crossBy?: 'order' | 'reverse' | 'value';
  flow?: 'horizontal' | 'vertical';
  rtl?: boolean;
}

const present = (model: ChartModel, row: number, column: number) =>
  model.value(row, column) !== null;

/**
 * The first point to show when the chart gets focus with nothing active: the first value of the
 * first visible row that has one. Null when every value is missing.
 * @experimental
 */
export function firstAddress(model: ChartModel, rows: readonly number[]): ChartAddress | null {
  for (const row of rows) {
    for (let column = 0; column < model.columns.length; column++) {
      if (present(model, row, column)) return { row, column };
    }
  }
  return null;
}

/** The next column of `row` from `column` in `step` (±1), skipping missing values, or null. */
function along(model: ChartModel, row: number, column: number, step: number, count = 1) {
  let found: number | null = null;
  let left = count;
  for (let c = column + step; c >= 0 && c < model.columns.length; c += step) {
    if (!present(model, row, c)) continue;
    found = c;
    if (--left === 0) break;
  }
  return found;
}

/** The end column of `row` (first or last with a value). */
function end(model: ChartModel, row: number, last: boolean) {
  const n = model.columns.length;
  return along(model, row, last ? n : -1, last ? -1 : 1);
}

/** The next visible row from `row` at `column` toward `up`, by `crossBy`, with a value there. */
function across(
  model: ChartModel,
  rows: readonly number[],
  from: ChartAddress,
  up: boolean,
  crossBy: NonNullable<ChartNavOptions['crossBy']>,
) {
  const candidates = rows.filter(row => row !== from.row && present(model, row, from.column));
  if (crossBy === 'value') {
    const at = model.value(from.row, from.column) ?? 0;
    const position = rows.indexOf(from.row);
    // Up is the nearest larger value (a tie goes by order); Down the nearest smaller.
    const ranked = candidates
      .map(row => ({ row, v: model.value(row, from.column) ?? 0, order: rows.indexOf(row) }))
      .filter(c =>
        up
          ? c.v > at || (c.v === at && c.order > position)
          : c.v < at || (c.v === at && c.order < position),
      )
      .sort((a, b) => (up ? a.v - b.v || a.order - b.order : b.v - a.v || b.order - a.order));
    return ranked[0]?.row ?? null;
  }
  const forward = crossBy === 'reverse' ? up : !up;
  const position = rows.indexOf(from.row);
  const ordered = forward ? rows.slice(position + 1) : rows.slice(0, position).reverse();
  return ordered.find(row => present(model, row, from.column)) ?? null;
}

/**
 * Where `key` (with `ctrl` for Ctrl+Home / Ctrl+End) moves the active point `from`, or null when
 * the key isn't a chart key. A key at an edge returns `from` itself: handled, nothing moves.
 * @experimental
 */
export function chartMove(
  model: ChartModel,
  rows: readonly number[],
  from: ChartAddress,
  key: string,
  options: ChartNavOptions & { ctrl?: boolean },
): ChartAddress | null {
  const { nav, crossBy = 'order', flow = 'horizontal', rtl = false } = options;
  const vertical = flow === 'vertical';
  // The keys that walk along a row, and those that cross rows, in this layout.
  const next = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
  const previous = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
  const up = vertical ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowUp';
  const down = vertical ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowDown';
  const list = nav === 'list';
  // A list walks its points with either pair.
  const pressed = list && key === up ? previous : list && key === down ? next : key;
  const stay = (column: number | null) => ({ row: from.row, column: column ?? from.column });
  const page = Math.max(1, Math.ceil(model.columns.length / 10));
  switch (pressed) {
    case next:
      return stay(along(model, from.row, from.column, 1));
    case previous:
      return stay(along(model, from.row, from.column, -1));
    case 'PageDown':
      return stay(along(model, from.row, from.column, 1, page) ?? end(model, from.row, true));
    case 'PageUp':
      return stay(along(model, from.row, from.column, -1, page) ?? end(model, from.row, false));
    case 'Home':
    case 'End': {
      const last = pressed === 'End';
      if (options.ctrl && !list) {
        const row = last ? rows.at(-1) : rows[0];
        if (row === undefined) return from;
        const column = end(model, row, last);
        return column === null ? from : { row, column };
      }
      return stay(end(model, from.row, last));
    }
    case up:
    case down: {
      const row = across(model, rows, from, pressed === up, crossBy);
      return row === null ? from : { row, column: from.column };
    }
    default:
      return null;
  }
}
