import { WIDGET_TYPES, type WidgetType } from './widgetTypes';

const isWidgetType = (type: string): type is WidgetType => Object.hasOwn(WIDGET_TYPES, type);

const BY_ALIAS = new Map<string, WidgetType>();
for (const kind of Object.keys(WIDGET_TYPES)) {
  if (!isWidgetType(kind)) continue;
  for (const alias of WIDGET_TYPES[kind].aliases) BY_ALIAS.set(alias, kind);
}

/** The kind a `type` string names, a former spelling included; `undefined` for an unknown one. */
export const toWidgetType = (type: string): WidgetType | undefined =>
  isWidgetType(type) ? type : BY_ALIAS.get(type);
