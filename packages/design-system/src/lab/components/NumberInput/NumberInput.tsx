import type { FC, HTMLAttributes, Ref } from 'react';

import type {
  ChangeDetails,
  ChangeSource,
  NumberInputCommitDetails,
  NumberInputReason,
} from '@wallarm-org/behaviors';
import {
  NumberInputControl,
  NumberInputDecrementTrigger,
  NumberInputIncrementTrigger,
  NumberInputInput,
  NumberInputRoot,
  TestIdProvider,
} from '@wallarm-org/behaviors/react';
import type { VariantProps } from 'class-variance-authority';

import {
  numberInputControlVariants,
  numberInputFieldVariants,
  numberInputRootVariants,
  numberInputTriggerVariants,
} from '../../../components/NumberInput/classes';
import { ChevronDown, ChevronUp } from '../../../icons';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { controlAttr, useField, useFieldControl } from '../Field/FieldContext';

/** What changed the value: a user action, or `imperative` for an agent's `setValue`. */
export type NumberInputValueChangeReason = NumberInputReason;
/** `valueAsString`: the text the input shows (raw while typing, so `1.` while the value is 1). */
export type NumberInputValueChangeDetails = ChangeDetails<NumberInputValueChangeReason> & {
  valueAsString: string;
};
/** Enter and blur are the only commits. */
export type NumberInputValueCommitReason = Extract<NumberInputValueChangeReason, 'input-commit'>;
/** A notification: the value is already set, so no `cancel()`. */
export interface NumberInputValueCommitDetails {
  reason: NumberInputValueCommitReason;
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
  valueAsString: string;
}
export type NumberInputValueInvalidReason = 'range-overflow' | 'range-underflow';
/** A notification: the value is already set, so no `cancel()`. */
export interface NumberInputValueInvalidDetails {
  reason: NumberInputValueInvalidReason;
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
  valueAsString: string;
}
export interface NumberInputFocusChangeDetails {
  event: FocusEvent;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
}

type KernelValueCommit = (value: number | null, details: NumberInputCommitDetails) => void;

interface NumberInputOwnProps {
  /** The number; `null` when the field is empty or holds a partial number (`-`). */
  value?: number | null;
  /** Default `0`, as DS. */
  defaultValue?: number | null;
  /** Before each text change, even one that keeps the number (`1` → `1.`); `cancel()` keeps the text. */
  onValueChange?: (value: number | null, details: NumberInputValueChangeDetails) => void;
  /** On Enter and on blur, with the value they leave (formatted, and clamped on blur). */
  onValueCommit?: (value: number | null, details: NumberInputValueCommitDetails) => void;
  /** When a change other than typing (or a blur that doesn't clamp) leaves the range. */
  onValueInvalid?: (value: number | null, details: NumberInputValueInvalidDetails) => void;
  /** When the input gains or loses DOM focus. */
  onFocusChange?: (focused: boolean, details: NumberInputFocusChangeDetails) => void;
  /** Default `Number.MIN_SAFE_INTEGER`. */
  min?: number;
  /** Default `Number.MAX_SAFE_INTEGER`. */
  max?: number;
  /** Default 1, or 0.01 for a percent format. */
  step?: number;
  /** Shift+Arrow. Default 10 steps. */
  largeStep?: number;
  /** Alt+Arrow. Default a tenth of a step. */
  smallStep?: number;
  /** The wheel steps while the input has focus. */
  allowMouseWheel?: boolean;
  /** Steps and blur may leave the range; the steppers stay enabled. */
  allowOverflow?: boolean;
  /** Default `!allowOverflow`. */
  clampValueOnBlur?: boolean;
  /** A stepper press focuses the input. Default true. */
  focusInputOnChange?: boolean;
  /** Holding a stepper repeats. Default true. */
  spinOnPress?: boolean;
  formatOptions?: Intl.NumberFormatOptions;
  /** Default `en-US`. */
  locale?: string;
  /** The steppers' names. Default `increment value` / `decrease value`. */
  translations?: { increment?: string; decrement?: string };
  /** Default `decimal`. */
  inputMode?: 'decimal' | 'numeric' | 'text';
  /** Default `-?[0-9]*(.[0-9]+)?`; dropped with `formatOptions`. */
  pattern?: string;
  name?: string;
  form?: string;
  /** Default: the enclosing lab Field's. */
  disabled?: boolean;
  /** Default: the enclosing lab Field's. */
  readOnly?: boolean;
  /** Default: the enclosing lab Field's. */
  required?: boolean;
  /** Default: the enclosing lab Field's `invalid`; outside a Field, out of range is invalid (Zag). */
  invalid?: boolean;
  /** The root `div`. */
  ref?: Ref<HTMLDivElement>;
}

/** The lab's own props (R67, NI2); the rest go on the root `div`. */
export interface NumberInputProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, keyof NumberInputOwnProps | 'className' | 'dir'>,
    NumberInputOwnProps,
    VariantProps<typeof numberInputRootVariants>,
    TestableProps {}

/**
 * DS NumberInput on the behaviors `numberInput` primitive: a root `div` (rest props, `ref`,
 * `data-testid`: the wrapper-level analytics target, R71), the input and two steppers. In a lab
 * Field the input is the control part: the control id, the description, the error message while
 * invalid, and `disabled` / `readOnly` / `required` under its own props (R70).
 */
export const NumberInput: FC<NumberInputProps> = ({
  invalid: ownInvalid,
  size = 'default',
  defaultValue = 0,
  onValueChange,
  onValueCommit,
  disabled,
  readOnly,
  required,
  ref,
  ...props
}) => {
  const field = useField();
  const control = useFieldControl();
  const invalid = ownInvalid ?? field?.invalid;
  const controlId = controlAttr(control, 'id');
  // Enter and blur are the kernel's only commits.
  const handleValueCommit: KernelValueCommit | undefined =
    onValueCommit &&
    ((value, details) => {
      const { reason } = details;
      if (reason === 'input-commit') onValueCommit(value, { ...details, reason });
    });

  return (
    <NumberInputRoot
      {...props}
      ref={ref}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      onValueCommit={handleValueCommit}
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
          aria-describedby={controlAttr(control, 'aria-describedby')}
          aria-errormessage={invalid ? controlAttr(control, 'aria-errormessage') : undefined}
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
