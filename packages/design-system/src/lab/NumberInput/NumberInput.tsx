import type { FC, HTMLAttributes, Ref } from 'react';
import type { VariantProps } from 'class-variance-authority';
import type { NumberInputOptions } from '@wallarm-org/behaviors';
import {
  NumberInputControl,
  NumberInputDecrementTrigger,
  NumberInputIncrementTrigger,
  NumberInputInput,
  NumberInputRoot,
  TestIdProvider,
} from '@wallarm-org/behaviors/react';
import {
  numberInputControlVariants,
  numberInputFieldVariants,
  numberInputRootVariants,
  numberInputTriggerVariants,
} from '../../components/NumberInput/classes';
import { ChevronDown, ChevronUp } from '../../icons';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { useField, useFieldControl } from '../Field/FieldContext';

type NumberInputOwnOptions = Omit<NumberInputOptions, 'invalid'>;

/** R67: the DS props under their Ark names, the lab callback shapes; the rest go on the root `div`. */
export interface NumberInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, keyof NumberInputOwnOptions | 'className' | 'dir'>,
    NumberInputOwnOptions,
    VariantProps<typeof numberInputRootVariants>,
    TestableProps {
  /** Default: the enclosing lab Field's `invalid`; outside a Field, out of range is invalid (Zag). */
  error?: boolean;
  /** The root `div`. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * DS NumberInput on the behaviors `numberInput` primitive: a root `div` (rest props, `ref`,
 * `data-testid`: the wrapper-level analytics target, R71), the input and two steppers. In a lab
 * Field the input is the control part: the control id, the description, the error message while
 * invalid, and `disabled` / `readOnly` / `required` under its own props (R70).
 */
export const NumberInput: FC<NumberInputProps> = ({
  error,
  size = 'default',
  defaultValue = '0',
  disabled,
  readOnly,
  required,
  ref,
  ...props
}) => {
  const field = useField();
  const control = useFieldControl();
  const invalid = error ?? field?.invalid;
  const controlId = control?.attrs.id as string | undefined;

  return (
    <NumberInputRoot
      {...props}
      ref={ref}
      defaultValue={defaultValue}
      invalid={invalid}
      disabled={disabled ?? field?.disabled}
      readOnly={readOnly ?? field?.readOnly}
      required={required ?? field?.required}
      // The input takes the Field's id, so the label's `for` and the steppers' aria-controls name it.
      ids={controlId === undefined ? undefined : { input: () => controlId }}
      className={numberInputRootVariants({ size })}
    >
      {/* The root's test id derives none for the parts, as DS (R71). */}
      <TestIdProvider value={undefined}>
        <NumberInputInput
          ref={control?.ref}
          aria-describedby={control?.attrs['aria-describedby'] as string | undefined}
          aria-errormessage={
            invalid ? (control?.attrs['aria-errormessage'] as string | undefined) : undefined
          }
          className={numberInputFieldVariants({ size })}
        />
        <NumberInputControl
          className={cn(numberInputControlVariants({ size }), '[&_svg]:text-icon-secondary')}
        >
          <NumberInputIncrementTrigger className={numberInputTriggerVariants({ size })}>
            <ChevronUp />
          </NumberInputIncrementTrigger>
          <NumberInputDecrementTrigger className={numberInputTriggerVariants({ size })}>
            <ChevronDown />
          </NumberInputDecrementTrigger>
        </NumberInputControl>
      </TestIdProvider>
    </NumberInputRoot>
  );
};

NumberInput.displayName = 'NumberInput';
