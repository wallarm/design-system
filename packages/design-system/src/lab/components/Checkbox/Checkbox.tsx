import type { ComponentPropsWithRef, FC, ReactNode } from 'react';

import type { ChangeDetails, CheckboxReason, CheckedState } from '@wallarm-org/behaviors';
import { CheckboxInput, CheckboxRoot, useMergedRef } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { definedProps, fieldInputAttrs, useField, useFieldControl } from '../Field/FieldContext';
import { useCheckboxGroupVariant } from './CheckboxContext';
import { checkboxVariants } from './classes';

export type CheckboxCheckedState = CheckedState;
export type CheckboxCheckedChangeReason = CheckboxReason;
export type CheckboxCheckedChangeDetails = ChangeDetails<CheckboxCheckedChangeReason>;

export interface CheckboxProps
  extends
    Omit<
      ComponentPropsWithRef<'input'>,
      'type' | 'checked' | 'defaultChecked' | 'value' | 'onChange' | 'children'
    >,
    TestableProps {
  checked?: CheckboxCheckedState;
  defaultChecked?: CheckboxCheckedState;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: CheckboxCheckedState, details: CheckboxCheckedChangeDetails) => void;
  /** Sent as `name=value` while checked (default "on"); inside a CheckboxGroup, its key. */
  value?: string;
  /** `aria-invalid` on the input, `data-invalid` on the parts. Default: the enclosing Field's. */
  invalid?: boolean;
  /**
   * Inside a CheckboxGroup: the group's "select all" (new, behaviors `parent`). Checked,
   * unchecked or indeterminate from the group; a press checks every enabled checkbox, or unchecks
   * them once all are; its input names theirs in `aria-controls` and submits nothing.
   */
  parent?: boolean;
  children?: ReactNode;
}

/**
 * A checkbox: a `<label>` (layout: `className`, `style`, `data-testid`) holding the children and a
 * visually hidden native `<input type="checkbox">`, which takes `ref` and every other prop. In a
 * Field (not in a CheckboxGroup) the input is the Field's control, as Ark's (R66).
 */
export const Checkbox: FC<CheckboxProps> = ({
  checked,
  defaultChecked,
  onCheckedChange,
  value,
  name,
  disabled,
  required,
  invalid,
  readOnly,
  parent,
  className,
  style,
  children,
  'data-testid': testId,
  ref,
  ...props
}) => {
  const variant = useCheckboxGroupVariant();
  // In a group every checkbox keeps its own ids and takes nothing from the Field (DS `ids: {}`).
  const inGroup = variant !== undefined;
  const ownField = useField();
  const ownControl = useFieldControl();
  const field = inGroup ? undefined : ownField;
  const control = inGroup ? undefined : ownControl;
  const mergedRef = useMergedRef<HTMLInputElement>(control?.ref, ref);

  return (
    <TestIdProvider value={testId}>
      <CheckboxRoot
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        value={value}
        parent={parent}
        name={name}
        disabled={disabled ?? field?.disabled}
        required={required ?? field?.required}
        invalid={invalid ?? field?.invalid}
        readOnly={readOnly ?? field?.readOnly}
        style={style}
        data-testid={testId}
        className={cn(checkboxVariants({ card: variant === 'card' }), className)}
      >
        {children}
        <CheckboxInput
          {...fieldInputAttrs(control)}
          {...definedProps(props)}
          ref={mergedRef}
          data-testid={testId && `${testId}--input`}
          className='sr-only'
        />
      </CheckboxRoot>
    </TestIdProvider>
  );
};

Checkbox.displayName = 'Checkbox';
