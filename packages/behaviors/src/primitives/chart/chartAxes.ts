// The blocks every layout builds its axes from: the plot inside its gutters, thinned tick labels and
// time tick labels. A custom layout uses them too, so its axes look like the others.
import { timeLabeller } from '../../collections/chartData';

/**
 * A box in plot-local pixels.
 * @experimental
 */
export interface ChartBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The room around the plot: `auto` fits the tick labels, `0` none (a sparkline), or given sides
 * (the rest `auto`).
 * @experimental
 */
export type ChartMargin =
  | 'auto'
  | 0
  | Partial<{ top: number; right: number; bottom: number; left: number }>;

/** A label's width at `charWidth` px a character. */
const widthOf = (labels: readonly string[] | undefined, charWidth: number) =>
  Math.max(0, ...(labels ?? []).map(label => label.length * charWidth));

/**
 * The plot inside a `size` chart, leaving gutters for the tick labels: the left one fits the widest
 * `left` label (at `charWidth` px a character, default 6: Geist Mono at 10px) plus 8, the bottom
 * one 20 when there are `bottom` labels, the top 6 (half a label, so the top tick's label stays
 * inside), the right 8. An estimate, not a measurement: layouts stay pure.
 * @experimental
 */
export function chartGutters(
  size: { width: number; height: number },
  labels: { left?: readonly string[]; bottom?: readonly string[] },
  options: { margin?: ChartMargin; charWidth?: number } = {},
): ChartBox {
  const { margin = 'auto', charWidth = 6 } = options;
  const left = labels.left?.length ? Math.ceil(widthOf(labels.left, charWidth)) + 8 : 0;
  const auto = { top: 6, right: 8, bottom: labels.bottom?.length ? 20 : 6, left };
  const sides =
    margin === 0
      ? { top: 0, right: 0, bottom: 0, left: 0 }
      : { ...auto, ...(margin === 'auto' ? {} : margin) };
  return {
    x: sides.left,
    y: sides.top,
    width: Math.max(0, size.width - sides.left - sides.right),
    height: Math.max(0, size.height - sides.top - sides.bottom),
  };
}

/**
 * The indexes of the labels to keep, every k-th from the first, so the widest one plus 8px fits
 * in `k` steps of `step` px.
 * @experimental
 */
export function thinTicks(labels: readonly string[], step: number, charWidth = 6): number[] {
  const every = Math.max(1, Math.ceil((widthOf(labels, charWidth) + 8) / Math.max(1, step)));
  return labels.flatMap((_, i) => (i % every ? [] : [i]));
}

/**
 * Time ticks as labels, by the step between them: `HH:mm` under a day, `MMM d` under 28 days,
 * `MMM yyyy` above, in local time unless `utc`.
 * @experimental
 */
export function formatTimeTicks(
  ticks: readonly Date[],
  options: { utc?: boolean; locale?: string } = {},
): string[] {
  const label = timeLabeller(
    ticks.map(t => t.getTime()),
    options,
  );
  return ticks.map(t => label(t.getTime()));
}
