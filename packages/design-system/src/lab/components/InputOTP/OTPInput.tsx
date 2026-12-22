import type { ComponentProps, FC, ReactNode, Ref } from 'react';
import type { ChangeDetails, ChangeSource, OtpInputOptions } from '@wallarm-org/behaviors';
import {
  OtpInputControl,
  OtpInputGroup,
  OtpInputHiddenInput,
  OtpInputInput,
  OtpInputRoot,
  OtpInputSeparator,
  TestIdProvider,
} from '@wallarm-org/behaviors/react';
import {
  otpInputCellVariants,
  otpInputControlVariants,
  otpInputGroupVariants,
  otpInputSeparatorVariants,
} from '../../../components/InputOTP/classes';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { useField, useFieldControl } from '../Field/FieldContext';

/** Why the code changed. Only user edits reach `onValueChange` today (Backspace and Delete too). */
export type OTPInputValueChangeReason = 'input-change' | 'paste';

/** `reason`, `event?`, `cancel()` (keeps the current code), `canceled`. */
export type OTPInputValueChangeDetails = ChangeDetails<OTPInputValueChangeReason>;

/** Why the code became complete. `'imperative'`: the parent's controlled `value` filled it. */
export type OTPInputValueCommitReason = 'input-change' | 'paste' | 'imperative';

/** Notification details: no `cancel()`. */
export interface OTPInputValueCommitDetails {
  reason: OTPInputValueCommitReason;
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
}

export interface OTPInputValueInvalidDetails {
  /** The focused cell. */
  index: number;
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
}

export interface OTPInputTranslations {
  /** Default `pin code ${index + 1} of ${count}`. */
  inputLabel?: (index: number, count: number) => string;
}

type OwnKeys =
  | 'value'
  | 'defaultValue'
  | 'onValueChange'
  | 'onValueCommit'
  | 'onValueInvalid'
  | 'count'
  | 'groupSize'
  | 'separator'
  | 'placeholder'
  | 'type'
  | 'pattern'
  | 'sanitizeValue'
  | 'mask'
  | 'otp'
  | 'selectOnFocus'
  | 'blurOnComplete'
  | 'autoSubmit'
  | 'autoFocus'
  | 'disabled'
  | 'readOnly'
  | 'required'
  | 'invalid'
  | 'name'
  | 'form'
  | 'id'
  | 'translations';

/** The step 9b API (R142; breaks against DS: `otp-input-api` in `lab/MIGRATION.md`). */
export interface OTPInputProps
  extends Omit<ComponentProps<'div'>, OwnKeys | 'dir' | 'ref'>,
    TestableProps {
  /** The joined code, `''` empty. The cells are `value.split('')`, padded / cut to `count`. */
  value?: string;
  /** Default `''`. */
  defaultValue?: string;
  /** Before the change; `details.cancel()` keeps the current code. Never on mount. */
  onValueChange?: (value: string, details: OTPInputValueChangeDetails) => void;
  /** Only on the change INTO complete (Zag), never on mount, never while it stays full. */
  onValueCommit?: (value: string, details: OTPInputValueCommitDetails) => void;
  /** A typed or pasted string failed `type` / `pattern`; `value` is that rejected string. */
  onValueInvalid?: (value: string, details: OTPInputValueInvalidDetails) => void;
  /** Default 6. */
  count?: number;
  /** Number of inputs per group (separator shown between groups). Set to 0 to disable grouping. */
  groupSize?: number;
  /** Separator element rendered between groups. Default `'—'`. */
  separator?: ReactNode;
  /** Default `''`. */
  placeholder?: string;
  /** Cell size. `default` is the form field; `display` is the large one for a code step that is the whole screen. */
  size?: 'default' | 'display';
  /** Default `'numeric'`. Ignored when `pattern` is set. */
  type?: 'numeric' | 'alphanumeric' | 'alphabetic';
  /** Tested unanchored over a cell's whole string, as Zag. */
  pattern?: string;
  /** Applied to pasted text before it is validated. */
  sanitizeValue?: (value: string) => string;
  mask?: boolean;
  /** `autocomplete="one-time-code"` and `inputmode="numeric"`. */
  otp?: boolean;
  selectOnFocus?: boolean;
  blurOnComplete?: boolean;
  autoSubmit?: boolean;
  autoFocus?: boolean;
  /** Default: the enclosing lab Field's (R56), as `readOnly`, `required` and `invalid`. */
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** The hidden input's name. */
  name?: string;
  form?: string;
  /** Verbatim on the root. */
  id?: string;
  translations?: OTPInputTranslations;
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
  placeholder = '',
  size = 'default',
  value,
  defaultValue,
  invalid,
  disabled,
  readOnly,
  required,
  onValueChange,
  onValueCommit,
  onValueInvalid,
  className,
  ref,
  ...props
}) => {
  const field = useField();
  const control = useFieldControl();
  const controlId = control?.attrs.id as string | undefined;

  // The kernel's details object as is (a copy would freeze `canceled`); the lab narrows its reasons.
  const handleValueChange: OtpInputOptions['onValueChange'] = (_cells, details) =>
    onValueChange?.(details.valueAsString, details as OTPInputValueChangeDetails);
  const handleValueCommit: OtpInputOptions['onValueCommit'] = (_cells, details) =>
    onValueCommit?.(details.valueAsString, {
      reason: details.reason,
      event: details.event,
      source: details.source,
    });

  // groupSize 0: one group, no separator. The last group is short when count % groupSize ≠ 0.
  const perGroup = groupSize > 0 ? groupSize : count;
  const groups: ReactNode[] = [];
  for (let start = 0; start < count; start += perGroup) {
    if (start > 0)
      groups.push(
        <OtpInputSeparator key={`sep-${start}`} asChild>
          <span className={otpInputSeparatorVariants({ size })}>{separator}</span>
        </OtpInputSeparator>,
      );
    groups.push(
      <OtpInputGroup key={`group-${start}`} className={otpInputGroupVariants({ size })}>
        {Array.from({ length: Math.min(perGroup, count - start) }, (_, i) => start + i).map(
          index => (
            <OtpInputInput key={index} index={index} className={otpInputCellVariants({ size })} />
          ),
        )}
      </OtpInputGroup>,
    );
  }

  return (
    <OtpInputRoot
      {...props}
      ref={ref}
      count={count}
      placeholder={placeholder}
      // split(''), not Array.from: a surrogate pair split across two cells must round-trip.
      value={value?.split('')}
      defaultValue={defaultValue?.split('')}
      invalid={invalid ?? field?.invalid}
      disabled={disabled ?? field?.disabled}
      readOnly={readOnly ?? field?.readOnly}
      required={required ?? field?.required}
      onValueChange={handleValueChange}
      onValueCommit={handleValueCommit}
      onValueInvalid={onValueInvalid}
      // The hidden input takes the Field's id, so the label's `for` names it (as Ark).
      ids={controlId === undefined ? undefined : { 'hidden-input': () => controlId }}
      className={cn('flex flex-col gap-4', className)}
    >
      {/* The root's test id derives none for the parts, as DS (R71). */}
      <TestIdProvider value={undefined}>
        <OtpInputControl className={otpInputControlVariants({ size })}>{groups}</OtpInputControl>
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
