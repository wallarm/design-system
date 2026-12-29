import * as z from 'zod';

import { widgetDataPoint } from './widgetDataPoint';

/**
 * One computed widget, as the REST API returns it. `type` is a plain string, so a kind this
 * version does not know still parses and a renderer can fall back; `toWidgetType` resolves it.
 */
export const widgetResult = z.object({
  type: z.string().describe('The widget kind, e.g. bar-list'),
  displayName: z.string().optional(),
  data: z.array(widgetDataPoint),
});

export type WidgetResult = z.infer<typeof widgetResult>;
