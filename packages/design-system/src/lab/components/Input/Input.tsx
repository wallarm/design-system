import type { FC, InputHTMLAttributes, Ref } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { InputRoot, useMergedRef } from '@wallarm-org/behaviors/react';
import { inputVariants } from '../../../components/Input/classes';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { definedProps, useField, useFieldControl } from '../Field/FieldContext';

// The primitive's value is text; a native `<input>` takes a number too and shows it as text.
const text = (value: InputHTMLAttributes<HTMLInputElement>['value']) =>
  value === undefined ? undefined : String(value);

const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);

export type InputSize = NonNullable<VariantProps<typeof inputVariants>['size']>;

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    TestableProps {
  size?: InputSize;
  /** The danger look and `aria-invalid`; defaults to the enclosing Field's `invalid` (R56). */
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/**
 * DS Input on the behaviors `input` primitive and the lab Field: a native `<input>` with the
 * field's control attrs under its own props. The value stays the native one (`value`,
 * `defaultValue`, `onChange`); the primitive adds the agent's `setValue`/`clear`, a form reset
 * that returns to `defaultValue` and `data-filled`/`data-disabled`/`data-readonly`/`data-required`,
 * which no DS class reads.
 */
export const Input: FC<InputProps> = ({
  className,
  invalid: invalidProp,
  size = 'default',
  disabled,
  readOnly,
  required,
  value,
  defaultValue,
  ref,
  ...props
}) => {
  // Explicit props win; otherwise the enclosing Field's state applies (R56).
  const field = useField();
  const control = useFieldControl();
  const invalid = invalidProp ?? field?.invalid ?? false;
  const isDisabled = disabled ?? field?.disabled ?? false;
  const attrs = control?.attrs;
  // The native states go to the primitive, which writes them with their data attributes.
  const isReadOnly = readOnly ?? flag(attrs?.readOnly);
  const isRequired = required ?? flag(attrs?.required);
  const mergedRef = useMergedRef<HTMLInputElement>(control?.ref, ref);

  return (
    <InputRoot
      {...attrs}
      {...definedProps(props)}
      value={text(value)}
      defaultValue={text(defaultValue)}
      className={cn(inputVariants({ error: invalid, size }), className)}
      disabled={isDisabled}
      readOnly={isReadOnly}
      required={isRequired}
      aria-invalid={invalid}
      aria-disabled={isDisabled}
      ref={mergedRef}
    />
  );
};

Input.displayName = 'Input';
