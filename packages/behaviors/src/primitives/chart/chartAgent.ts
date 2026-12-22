// What an agent reads of a chart and does with it. The read stays small at any point count (the
// first 20 series, a summary each); points come in pages through `readPoints`. Labels resolve
// exactly, and a missing or ambiguous one throws before anything changes.
import type { ChartAddress } from '../../collections/chartModel';
import type { AgentSurface } from '../../kernel/types';
import type { ChartState } from './chartPrimitive';
import { pointInfo } from './chartReadout';

const SERIES_READ = 20;
const PAGE = 20;
const MAX_PAGE = 100;

/** The one row or column whose label is `label`, else an error naming what went wrong. */
function resolve(labels: readonly string[], label: string, what: string) {
  const found = labels.flatMap((l, i) => (l === label ? [i] : []));
  const [at] = found;
  if (at === undefined) throw new Error(`No ${what} is labelled "${label}".`);
  if (found.length > 1) throw new Error(`${found.length} ${what}s are labelled "${label}".`);
  return at;
}

/**
 * What the agent surface calls of the chart's api.
 * @experimental
 */
export interface ChartAgentApi {
  state(): ChartState;
  visibleRows(): number[];
  readout(state?: ChartState): string;
  activate(address: ChartAddress | null): boolean;
  toggleRow(key: string, on?: boolean): boolean;
}

/** What `readPoints` takes: a row by its label (all visible rows by default) and a page. */
export interface ChartPointsQuery {
  series?: string;
  from?: number;
  limit?: number;
}

/** The bounded read: the first 20 series, a summary each. */
export function readChart(state: ChartState, api: ChartAgentApi) {
  const { model } = state;
  const last = model.columns.length - 1;
  const series = model.rows.slice(0, SERIES_READ).map((row, index) => {
    let points = 0;
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    let latest: number | null = null;
    for (let column = 0; column <= last; column++) {
      const value = model.value(index, column);
      if (value === null) continue;
      points++;
      min = Math.min(min, value);
      max = Math.max(max, value);
      latest = value;
    }
    const text = (value: number) => model.formatValue(value, index);
    return {
      label: row.label,
      shown: !state.hidden.includes(row.key),
      points,
      missing: model.columns.length - points,
      ...(latest !== null && { min: text(min), max: text(max), last: text(latest) }),
    };
  });
  return {
    shape: model.shape,
    nav: state.nav,
    columns: { count: model.columns.length, from: model.formatX(0), to: model.formatX(last) },
    series,
    moreSeries: Math.max(0, model.rows.length - SERIES_READ),
    active: state.active ? api.readout(state) : null,
  };
}

/** The actions, typed on their arguments (the primitive forwards to them). */
export const chartActions = {
  /** A page of points, row by row: `{ series?, from?, limit? }` (20 by default, 100 at most). */
  readPoints: (api: ChartAgentApi, query: ChartPointsQuery = {}) => {
    const state = api.state();
    const { model } = state;
    const rows =
      query.series === undefined
        ? api.visibleRows()
        : [
            resolve(
              model.rows.map(r => r.label),
              query.series,
              'series',
            ),
          ];
    const total = rows.length * model.columns.length;
    const from = Math.max(0, Math.floor(query.from ?? 0));
    const limit = Math.min(MAX_PAGE, Math.max(1, Math.floor(query.limit ?? PAGE)));
    const page = [];
    for (let i = from; i < Math.min(total, from + limit); i++) {
      const row = rows[Math.floor(i / model.columns.length)];
      if (row === undefined) break;
      const info = pointInfo(model, { row, column: i % model.columns.length });
      page.push({ series: info.rowLabel, x: info.xLabel, value: info.valueText });
    }
    const next = from + page.length;
    return { rows: page, total, nextFrom: next < total ? next : null };
  },
  /** Shows the point of `series` at `x`: it becomes active and its tooltip opens. */
  showPoint: (api: ChartAgentApi, series: string, x: string) => {
    const { model } = api.state();
    const row = resolve(
      model.rows.map(r => r.label),
      series,
      'series',
    );
    const column = resolve(
      model.columns.map((_, c) => model.formatX(c)),
      x,
      'x value',
    );
    if (!api.visibleRows().includes(row)) throw new Error(`"${series}" is hidden.`);
    if (model.value(row, column) === null) throw new Error(`"${series}" has no value at "${x}".`);
    return api.activate({ row, column });
  },
  /** Shows (`true`) or hides (`false`) a series. */
  showSeries: (api: ChartAgentApi, series: string, on: boolean) => {
    const { model } = api.state();
    const row = resolve(
      model.rows.map(r => r.label),
      series,
      'series',
    );
    return api.toggleRow(model.rows[row]?.key ?? '', on !== false);
  },
};

/**
 * The chart's agent surface: a bounded read, `readPoints` (a page of points as text),
 * `showPoint` (moves the active point and shows its tooltip, without focus) and `showSeries`
 * (hides or shows a row).
 * @experimental
 */
export const chartAgent: AgentSurface<ChartState, ChartAgentApi> = {
  read: readChart,
  actions: chartActions,
};
