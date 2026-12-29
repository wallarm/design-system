import * as z from 'zod';

import { widgetInput } from './widgetInput';
import { widgetResult } from './widgetResult';
import { WIDGET_TYPES } from './widgetTypes';

/** The contract for readers outside TypeScript, shipped as `ui-contract.schema.json`. */
export const renderJsonSchema = (): string => {
  const { $schema, ...result } = z.toJSONSchema(widgetResult);
  const { $schema: _, ...input } = z.toJSONSchema(widgetInput);
  return `${JSON.stringify(
    {
      $schema,
      title: '@wallarm-org/ui-contract',
      widgetTypes: WIDGET_TYPES,
      $defs: { WidgetResult: result, WidgetInput: input },
    },
    null,
    2,
  )}\n`;
};
