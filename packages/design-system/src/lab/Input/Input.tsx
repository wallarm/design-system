import type { FC, InputHTMLAttributes, Ref } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { useMergedRef, useNativeField } from '@wallarm-org/behaviors/react';
import { inputVariants } from '../../components/Input/classes';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { definedProps, useField, useFieldControl } from '../Field/FieldContext';

export type InputSize = NonNullable<VariantProps<typeof inputVariants>['size']>;

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    TestableProps {
  size?: InputSize;
  /** The danger look and `aria-invalid`; defaults to the enclosing Field's `invalid` (R56). */
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/** DS Input on the lab Field: a native `<input>` with the field's control attrs under its own props. */
export const Input: FC<InputProps> = ({
  className,
  invalid: invalidProp,
  size = 'default',
  disabled,
  ref,
  ...props
}) => {
  // Explicit props win; otherwise the enclosing Field's state applies (R56).
  const field = useField();
  const control = useFieldControl();
  const invalid = invalidProp ?? field?.invalid ?? false;
  const isDisabled = disabled ?? field?.disabled ?? false;
  const mergedRef = useMergedRef<HTMLInputElement>(
    useNativeField(),
    useMergedRef<HTMLInputElement>(control?.ref, ref),
  );

  return (
    <input
      {...control?.attrs}
      {...definedProps(props)}
      className={cn(inputVariants({ error: invalid, size }), className)}
      disabled={isDisabled}
      aria-invalid={invalid}
      aria-disabled={isDisabled}
      ref={mergedRef}
      data-slot='input'
    />
  );
};

Input.displayName = 'Input';
