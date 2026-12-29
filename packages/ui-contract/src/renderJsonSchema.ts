import * as z from 'zod';

import { widgetInput } from './widgetInput';
import { widgetResult } from './widgetResult';
import { WIDGET_TYPES } from './widgetTypes';

// What a reader accepts, not what a parse returns: a field a newer API adds must not fail it.
const INPUT = { io: 'input' } as const;

/** The contract for readers outside TypeScript, shipped as `ui-contract.schema.json`. */
export const renderJsonSchema = (): string => {
  const { $schema, ...result } = z.toJSONSchema(widgetResult, INPUT);
  const { $schema: _, ...input } = z.toJSONSchema(widgetInput, INPUT);
  const widgetTypes = Object.fromEntries(
    Object.entries(WIDGET_TYPES).map(([kind, { data, ...rest }]) => {
      const { $schema: __, ...schema } = z.toJSONSchema(data, INPUT);
      return [kind, { ...rest, data: schema }];
    }),
  );
  return `${JSON.stringify(
    {
      $schema,
      title: '@wallarm-org/ui-contract',
      widgetTypes,
      $defs: { WidgetResult: result, WidgetInput: input },
    },
    null,
    2,
  )}\n`;
};
