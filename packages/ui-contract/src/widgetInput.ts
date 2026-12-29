import * as z from 'zod';

import { NUMBER_FORMATS, TIME_FORMATS } from './formats';
import { widgetResult } from './widgetResult';

/** What every renderer of a widget takes. */
export const widgetInput = z.object({
  result: widgetResult,
  title: z.string().optional().describe('Overrides result.displayName'),
  format: z.enum(NUMBER_FORMATS).optional().describe('How values print; number by default'),
  timeFormat: z
    .enum(TIME_FORMATS)
    .optional()
    .describe('How the time axis of a line chart prints; datetime by default'),
});

export type WidgetInput = z.infer<typeof widgetInput>;
