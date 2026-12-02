import type { ComponentProps } from 'react';
import type { FieldContent } from '../../components/Field/FieldContent';
import type { FieldGroup } from '../../components/Field/FieldGroup';
import type { FieldSeparator } from '../../components/Field/FieldSeparator';
import type { FieldSet } from '../../components/Field/FieldSet';
import type { FieldTitle } from '../../components/Field/FieldTitle';
import type { FieldIndicator } from './FieldIndicator';

export { FieldContent } from '../../components/Field/FieldContent';
export { FieldGroup } from '../../components/Field/FieldGroup';
export { FieldSeparator } from '../../components/Field/FieldSeparator';
export { FieldSet } from '../../components/Field/FieldSet';
export { FieldTitle } from '../../components/Field/FieldTitle';
export { Field, type FieldProps } from './Field';
export { FieldAction, type FieldActionColor, type FieldActionProps } from './FieldAction';
export {
  type FieldContextValue,
  type FieldControl,
  type FieldSetContextValue,
  useField,
  useFieldControl,
  useFieldSet,
} from './FieldContext';
export { FieldDescription, type FieldDescriptionProps } from './FieldDescription';
export { FieldError, type FieldErrorProps } from './FieldError';
export { FieldIndicator } from './FieldIndicator';
export { FieldLabel, type FieldLabelProps } from './FieldLabel';
export { FieldLegend, type FieldLegendProps } from './FieldLegend';

// The DS parts' props types are not exported, so the lab names them (R209).
export type FieldContentProps = ComponentProps<typeof FieldContent>;
export type FieldGroupProps = ComponentProps<typeof FieldGroup>;
export type FieldSeparatorProps = ComponentProps<typeof FieldSeparator>;
export type FieldSetProps = ComponentProps<typeof FieldSet>;
export type FieldTitleProps = ComponentProps<typeof FieldTitle>;
export type FieldIndicatorProps = ComponentProps<typeof FieldIndicator>;
