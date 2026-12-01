import type { ComponentProps, FC, ReactNode, Ref } from 'react';
import type { OtpInputOptions, OtpInputReason } from '@wallarm-org/behaviors';
import {
  OtpInputControl,
  OtpInputHiddenInput,
  OtpInputInput,
  OtpInputRoot,
  TestIdProvider,
} from '@wallarm-org/behaviors/react';
import {
  otpInputCellClassName,
  otpInputGroupClassName,
  otpInputSeparatorClassName,
} from '../../components/InputOTP/classes';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { useField, useFieldControl } from '../Field/FieldContext';

interface OTPInputValueChangeDetails {
  value: string[];
  valueAsString: string;
  reason: OtpInputReason;
}

type OwnOptions = Omit<
  OtpInputOptions,
  'invalid' | 'onValueChange' | 'onValueCommit' | 'onValueInvalid' | 'translations'
>;

/**
 * The DS props (R115, R129): Zag's pin-input props under their names and DS callback shapes, plus
 * the root `div` props. Ark's `asChild` and `ids` are dropped, and so is `dir` (R5).
 */
export interface OTPInputProps
  extends Omit<ComponentProps<'div'>, keyof OwnOptions | 'dir' | 'ref'>,
    OwnOptions,
    TestableProps {
  onValueChange?: ((details: OTPInputValueChangeDetails) => void) | undefined;
  onValueComplete?: ((details: { value: string[]; valueAsString: string }) => void) | undefined;
  onValueInvalid?: ((details: { value: string; index: number }) => void) | undefined;
  translations?:
    | { inputLabel?: ((index: number, length: number) => string) | undefined }
    | undefined;
  /** Number of inputs per group (separator shown between groups). Set to 0 to disable grouping. */
  groupSize?: number;
  /** Separator element rendered between groups */
  separator?: ReactNode;
  /** Error state; default: the enclosing lab Field's `invalid` (O1 not copied). */
  error?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * DS OTPInput on the behaviors `otpInput` primitive (Zag pin-input model, R128): a root `div`
 * (rest props, `ref`, `data-testid`: the wrapper-level analytics target, R71), the cells in
 * groups with separators, then the hidden input. In a lab Field the hidden input is the control
 * part: the control id (a `FieldLabel` click lands there and moves on to the tab-stop cell, O2
 * fixed), the description (O3, copied), and `disabled` / `readOnly` / `required` under its own
 * props (R56).
 */
export const OTPInput: FC<OTPInputProps> = ({
  count = 6,
  groupSize = 2,
  separator = '—',
  error,
  placeholder = '',
  disabled,
  readOnly,
  required,
  onValueChange,
  onValueComplete,
  onValueInvalid,
  className,
  ref,
  ...props
}) => {
  const field = useField();
  const control = useFieldControl();
  const controlId = control?.attrs.id as string | undefined;

  const handleValueChange = (
    value: string[],
    { valueAsString, reason }: Omit<OTPInputValueChangeDetails, 'value'>,
  ) => onValueChange?.({ value, valueAsString, reason });
  const handleValueCommit = (value: string[], { valueAsString }: { valueAsString: string }) =>
    onValueComplete?.({ value, valueAsString });
  const handleValueInvalid = (value: string, { index }: { index: number }) =>
    onValueInvalid?.({ value, index });

  // groupSize 0: one group, no separator. The last group is short when count % groupSize ≠ 0.
  const size = groupSize > 0 ? groupSize : count;
  const groups: ReactNode[] = [];
  for (let start = 0; start < count; start += size) {
    if (start > 0)
      groups.push(
        <span key={`sep-${start}`} aria-hidden='true' className={otpInputSeparatorClassName}>
          {separator}
        </span>,
      );
    groups.push(
      <div key={`group-${start}`} className={otpInputGroupClassName}>
        {Array.from({ length: Math.min(size, count - start) }, (_, i) => start + i).map(index => (
          <OtpInputInput key={index} index={index} className={otpInputCellClassName} />
        ))}
      </div>,
    );
  }

  return (
    <OtpInputRoot
      {...props}
      ref={ref}
      count={count}
      placeholder={placeholder}
      invalid={error ?? field?.invalid}
      disabled={disabled ?? field?.disabled}
      readOnly={readOnly ?? field?.readOnly}
      required={required ?? field?.required}
      onValueChange={handleValueChange}
      onValueCommit={handleValueCommit}
      onValueInvalid={handleValueInvalid}
      // The hidden input takes the Field's id, so the label's `for` names it (as Ark).
      ids={controlId === undefined ? undefined : { 'hidden-input': () => controlId }}
      className={cn('flex flex-col gap-4', className)}
    >
      {/* The root's test id derives none for the parts, as DS (R71). */}
      <TestIdProvider value={undefined}>
        <OtpInputControl className='flex items-center gap-8'>{groups}</OtpInputControl>
        <OtpInputHiddenInput
          ref={control?.ref}
          aria-describedby={control?.attrs['aria-describedby'] as string | undefined}
          className='sr-only'
        />
      </TestIdProvider>
    </OtpInputRoot>
  );
};

OTPInput.displayName = 'OTPInput';
