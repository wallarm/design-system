/**
 * `@wallarm-org/ui-contract`: the contract between Wallarm APIs and the UI. No React, no
 * design-system components: a kind's name is the shared vocabulary, not an import.
 */
export { NUMBER_FORMATS, type NumberFormat, TIME_FORMATS, type TimeFormat } from './formats';
export { renderJsonSchema } from './renderJsonSchema';
export { renderWidgetTypeProto } from './renderWidgetTypeProto';
export { toWidgetType } from './toWidgetType';
export { type WidgetDataPoint, widgetDataPoint } from './widgetDataPoint';
export { type WidgetInput, widgetInput } from './widgetInput';
export { type WidgetResult, widgetResult } from './widgetResult';
export { WIDGET_TYPES, type WidgetType } from './widgetTypes';
