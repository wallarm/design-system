import { WIDGET_TYPES, type WidgetType } from './widgetTypes';

const BY_SPELLING = new Map<string, WidgetType>(
  Object.entries(WIDGET_TYPES).flatMap(([kind, { aliases }]) =>
    [kind, ...aliases].map(spelling => [spelling, kind as WidgetType] as const),
  ),
);

/** The kind a `type` string names, a former spelling included; `undefined` for an unknown one. */
export const toWidgetType = (type: string): WidgetType | undefined => BY_SPELLING.get(type);
