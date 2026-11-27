import type { FC } from 'react';
import { useMergedRef } from '@wallarm-org/behaviors/react';
import { inputVariants } from '../../components/Input/classes';
import type { InputProps } from '../../components/Input/Input';
import { cn } from '../../utils/cn';
import { definedProps, useField, useFieldControl } from '../Field/FieldContext';

export type { InputProps };

/** DS Input on the lab Field: a native `<input>` with the field's control attrs under its own props. */
export const Input: FC<InputProps> = ({
  className,
  error,
  size = 'default',
  disabled,
  ref,
  ...props
}) => {
  // Explicit props win; otherwise the enclosing Field's state applies (R56).
  const field = useField();
  const control = useFieldControl();
  const invalid = error ?? field?.invalid ?? false;
  const isDisabled = disabled ?? field?.disabled ?? false;
  const mergedRef = useMergedRef<HTMLInputElement>(control?.ref, ref);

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
