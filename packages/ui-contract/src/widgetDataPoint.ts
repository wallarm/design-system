import * as z from 'zod';

/**
 * One row of a widget's result, as the REST API returns it. A `null` in an optional field reads as
 * the field left out: a server that writes it must not cost the page the whole widget.
 */
export const widgetDataPoint = z.object({
  displayName: z.string().nullish().describe('Label of the dimension value; render as is'),
  key: z.string().nullish().describe('Raw dimension value; an RFC 3339 time for a line chart'),
  value: z.number(),
  percentage: z.number().nullish().describe('Share of the total, 0-100, as the server counted it'),
});

export type WidgetDataPoint = z.infer<typeof widgetDataPoint>;
