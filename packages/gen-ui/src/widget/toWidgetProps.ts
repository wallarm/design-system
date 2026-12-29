import { toWidgetType, type WidgetDataPoint, type WidgetInput } from '@wallarm-org/ui-contract';
import type * as z from 'zod';

import { type BarListComponent, type CHART_COLORS } from '../components/BarList';
import { LineChartComponent } from '../components/LineChart';
import type { MetricComponent } from '../components/Metric';
import type { PieChartComponent } from '../components/PieChart';

type PropsOf<C extends { props: z.ZodType }> = z.infer<C['props']>;

/** The catalog entry that draws a widget, by name, with the props its View takes. */
export type WidgetProps =
  | { component: 'Metric'; props: PropsOf<typeof MetricComponent> }
  | { component: 'LineChart'; props: PropsOf<typeof LineChartComponent> }
  | { component: 'PieChart'; props: PropsOf<typeof PieChartComponent> }
  | { component: 'BarList'; props: PropsOf<typeof BarListComponent> };

/**
 * The contract carries no colour, so a slice takes one by its position, and the cycle repeats past
 * the last. Ordered so that the first six are easy to tell apart; slate, the default, comes late.
 */
const PIE_COLORS = [
  'blue',
  'green',
  'amber',
  'purple',
  'red',
  'slate',
  'brand',
] as const satisfies readonly (typeof CHART_COLORS)[number][];

/**
 * A label per point, unique as PieChart and BarList require: `displayName`, or `key` when it is
 * empty; points that share a label get their key appended, and their position when that is not
 * enough.
 */
const toLabels = (data: readonly WidgetDataPoint[]): string[] => {
  const plain = data.map(point => point.displayName || point.key || '');
  const seen = new Set<string>();
  return data.map(({ key }, i) => {
    const label = plain[i] ?? '';
    const shared = plain.indexOf(label) !== plain.lastIndexOf(label);
    const named = shared && key && key !== label ? `${label} (${key})` : label;
    let unique = named;
    for (let n = 2; seen.has(unique); n++) unique = `${named} (${n})`;
    seen.add(unique);
    return unique;
  });
};

/**
 * The one mapping from the contract to the catalog: the entry a widget's kind names and that
 * entry's props, or `undefined` for a kind this version does not know. A former spelling
 * (`top-list`) maps like its kind.
 */
export const toWidgetProps = (input: WidgetInput): WidgetProps | undefined => {
  const { result, format = 'number', timeFormat = 'datetime' } = input;
  const { data } = result;
  const title = input.title ?? result.displayName ?? '';
  switch (toWidgetType(result.type)) {
    case 'metric':
      // No point: NaN, which `formatNumber` prints as an em dash. The value never leaves the
      // process (JSON has no NaN), and Metric's schema keeps refusing it from an agent.
      return { component: 'Metric', props: { title, format, value: data[0]?.value ?? Number.NaN } };
    case 'line-chart':
      return {
        component: 'LineChart',
        props: {
          title,
          series: [{ key: 'value', label: title || 'Value' }],
          // Parsed, not built: the type of a point (`x` next to open series keys) has no literal.
          // A string `x` and the finite `value` the contract's schema lets through always pass.
          points: LineChartComponent.props.shape.points.parse(
            data.map(point => ({ x: point.key ?? '', value: point.value })),
          ),
          xFormat: timeFormat,
          yFormat: format,
        },
      };
    case 'pie-chart': {
      const labels = toLabels(data);
      const items = data.map((point, i) => ({
        label: labels[i] ?? '',
        value: point.value,
        color: PIE_COLORS[i % PIE_COLORS.length],
      }));
      return { component: 'PieChart', props: { title, format, items } };
    }
    case 'bar-list': {
      const labels = toLabels(data);
      const items = data.map((point, i) => ({
        label: labels[i] ?? '',
        value: point.value,
        percent: point.percentage ?? undefined,
      }));
      return { component: 'BarList', props: { title, format, items } };
    }
    default:
      return undefined;
  }
};
