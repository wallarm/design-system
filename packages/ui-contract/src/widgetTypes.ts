import * as z from 'zod';

import { widgetDataPoint } from './widgetDataPoint';

const value = widgetDataPoint.pick({ value: true });

/**
 * The widget kinds, and the one place that says what data each takes: `data` is the schema of a
 * result's `data` for that kind. A kind is the design-system component that draws it, in kebab-case:
 * `BarList` is `bar-list`. Append-only: `number` is the value's number in the generated protobuf
 * enum and never changes, `aliases` are former spellings still accepted on input.
 * `widgetResult` stays loose on purpose (an unknown kind must parse); check a known kind's rows
 * with `WIDGET_TYPES[kind].data`.
 */
export const WIDGET_TYPES = {
  metric: {
    number: 1,
    aliases: ['single-value'],
    description: 'One number.',
    data: z.array(value).max(1).describe('One point; none renders as an em dash'),
  },
  'line-chart': {
    number: 2,
    aliases: ['timeseries'],
    description: 'A value per time bucket, oldest first.',
    data: z
      .array(
        value.extend({
          key: z.iso.datetime({ offset: true }).describe('Start of the bucket, RFC 3339'),
        }),
      )
      .describe('One series, oldest first, every bucket present'),
  },
  'pie-chart': {
    number: 3,
    aliases: [],
    description: 'A share per dimension value.',
    data: z
      .array(widgetDataPoint)
      .describe('One point per slice; the label is displayName, or key when it is empty'),
  },
  'bar-list': {
    number: 4,
    aliases: ['top-list'],
    description: 'The highest values of a dimension, with their share.',
    data: z
      .array(widgetDataPoint)
      .describe('Rows in the server order, labelled like a slice; the percent is percentage'),
  },
} as const satisfies Record<
  string,
  { number: number; aliases: readonly string[]; description: string; data: z.ZodType }
>;

export type WidgetType = keyof typeof WIDGET_TYPES;
