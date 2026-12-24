import { WIDGET_TYPES } from './widgetTypes';

const option = (name: string, value: string) => `(wallarm.api.v1.${name}) = "${value}"`;

/**
 * The protobuf enum of the widget kinds, shipped as `proto/wallarm/type/v1/widget_type.proto`.
 * Each value carries its REST spelling; the field that holds a kind stays a string on the wire.
 */
export const renderWidgetTypeProto = (): string => {
  const values = Object.entries(WIDGET_TYPES).map(([kind, { number, aliases, description }]) => {
    const options = [option('constant', kind), ...aliases.map(a => option('constant_aliases', a))];
    const name = `WIDGET_TYPE_${kind.replaceAll('-', '_').toUpperCase()}`;
    return `  // ${description}\n  ${name} = ${number} [\n    ${options.join(',\n    ')}\n  ];`;
  });
  return `// Generated from @wallarm-org/ui-contract. Do not edit.

syntax = "proto3";

package wallarm.type.v1;

import "wallarm/api/v1/constant.proto";

// WidgetType is a kind of widget, named after the design-system component
// that draws it. Meaning and data: @wallarm-org/ui-contract.
enum WidgetType {
  // Not a widget kind. Never valid in a request or a response.
  WIDGET_TYPE_UNSPECIFIED = 0;
${values.join('\n')}
}
`;
};
