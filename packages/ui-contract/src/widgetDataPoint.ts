import * as z from 'zod';

/** One row of a widget's result, as the REST API returns it. */
export const widgetDataPoint = z.object({
  displayName: z.string().optional().describe('Label of the dimension value; render as is'),
  key: z.string().optional().describe('Raw dimension value; an RFC 3339 time for a line chart'),
  value: z.number(),
  percentage: z.number().optional().describe('Share of the total, 0-100, as the server counted it'),
});

export type WidgetDataPoint = z.infer<typeof widgetDataPoint>;
