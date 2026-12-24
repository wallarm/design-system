/**
 * The widget kinds. A kind is the design-system component that draws it, in kebab-case:
 * `BarList` is `bar-list`. Append-only: `number` is the value's number in the generated protobuf
 * enum and never changes, `aliases` are former spellings still accepted on input.
 */
export const WIDGET_TYPES = {
  metric: { number: 1, aliases: ['single-value'], description: 'One number.' },
  'line-chart': {
    number: 2,
    aliases: ['timeseries'],
    description: 'A value per time bucket, oldest first.',
  },
  'pie-chart': { number: 3, aliases: [], description: 'A share per dimension value.' },
  'bar-list': {
    number: 4,
    aliases: ['top-list'],
    description: 'The highest values of a dimension, with their share.',
  },
} as const satisfies Record<
  string,
  { number: number; aliases: readonly string[]; description: string }
>;

export type WidgetType = keyof typeof WIDGET_TYPES;
