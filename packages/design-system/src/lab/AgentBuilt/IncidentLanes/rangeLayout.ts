import {
  bandScale,
  type ChartAddress,
  type ChartGeometry,
  type ChartModel,
  chartGutters,
  fitTicks,
  formatTimeTicks,
  nearestIndex,
  timeScale,
} from '@wallarm-org/behaviors';

/**
 * Lanes (the model's rows, one a service) on y; a cell is a range from its column's time to that
 * time plus its value in ms. A geometry for `ChartPlot`'s `layout`: the parts draw its boxes and
 * ticks, the chart's pointer and tooltip read the same boxes. A cell is keyed by lane and start,
 * so two ranges of one lane with the same start are one range (`rowsToMatrix` sums their
 * durations): key x by an incident id with a time `formatX` when starts can repeat.
 */
export function rangeLayout(
  model: ChartModel,
  size: { width: number; height: number },
  rows: readonly number[],
): ChartGeometry {
  const start = (column: number) => Number(model.columns[column]?.raw);
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const row of rows) {
    for (let c = 0; c < model.columns.length; c++) {
      const v = model.value(row, c);
      if (v === null) continue;
      lo = Math.min(lo, start(c));
      hi = Math.max(hi, start(c) + v);
    }
  }
  if (!(lo <= hi)) [lo, hi] = [0, 1];
  const labels = rows.map(row => model.rows[row]?.label ?? '');
  const ticks = timeScale([lo, hi], [0, 1], { utc: model.utc }).ticks(6);
  const tickLabels = formatTimeTicks(ticks, { utc: model.utc, locale: model.locale });
  const plot = chartGutters(size, { left: labels, bottom: tickLabels });
  const x = timeScale([lo, hi], [plot.x, plot.x + plot.width], { utc: model.utc });
  const y = bandScale(rows.length, [plot.y, plot.y + plot.height], {
    paddingInner: 0.3,
    paddingOuter: 0.15,
  });
  const box = ({ row, column }: ChartAddress) => {
    const lane = rows.indexOf(row);
    const v = model.value(row, column);
    if (lane < 0 || v === null) return null;
    const left = x(start(column));
    return {
      x: left,
      y: y(lane),
      width: Math.max(2, x(start(column) + v) - left),
      height: y.bandwidth,
    };
  };
  // Each lane's columns and their left px, by start: a pointer move allocates nothing.
  const lanes = rows.map(row =>
    model.columns.flatMap((_, c) => (model.value(row, c) === null ? [] : [c])),
  );
  const lanePx = lanes.map(columns => Float64Array.from(columns, c => x(start(c))));
  return {
    width: size.width,
    height: size.height,
    plot,
    xTicks: fitTicks(
      ticks.map((t, i) => ({ value: t.getTime(), offset: x(t), label: tickLabels[i] ?? '' })),
      plot,
    ),
    yTicks: labels.map((label, i) => ({ value: i, offset: y.center(i), label })),
    box,
    locate: box,
    point: address => {
      const b = box(address);
      return b && { x: b.x + b.width / 2, y: b.y + b.height / 2, y0: b.y + b.height };
    },
    pick(px, py) {
      const at = y.indexAt(py);
      const row = rows[at];
      const lane = lanes[at];
      const starts = lanePx[at];
      if (row === undefined || !lane?.length || !starts) return null;
      // The range under the pointer (the latest to start, when they overlap), else the range
      // whose start is nearest.
      let column: number | undefined;
      lane.forEach(c => {
        const b = box({ row, column: c });
        if (b && px >= b.x && px <= b.x + b.width) column = c;
      });
      column ??= lane[nearestIndex(starts, px)];
      return column === undefined ? null : { row, column };
    },
  };
}
