import type { HTMLAttributes, Ref } from 'react';
import type { ChangeDetails, DateInputOptions } from '@wallarm-org/behaviors';
import type { TestableProps } from '../../utils/testId';
import { DateInputBody } from './internal/DateInputBody';

/** The smallest unit shown: a date alone, or a date and time down to the hour, minute or second. */
export type DateInputGranularity = 'day' | 'hour' | 'minute' | 'second';

/**
 * Why the value changed: typing (`input-change`), arrows, Page and Home/End keys (`step-key`),
 * a paste, the Clear button, a time picked from the list (`item-press`), a form reset.
 */
export type DateInputValueChangeReason =
  | 'input-change'
  | 'step-key'
  | 'paste'
  | 'clear-press'
  | 'item-press'
  | 'reset';

/** The kernel details as they are: `reason`, `event`, `cancel()` (R134). */
export type DateInputValueChangeDetails = ChangeDetails<DateInputValueChangeReason>;

export interface DateInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    TestableProps {
  /** `'YYYY-MM-DD'`, or `'YYYY-MM-DDTHH:mm[:ss]'` by granularity (`'hour'` → `THH:00`); `null` for none. */
  value?: string | null;
  defaultValue?: string | null;
  /**
   * Once a segment is finished and every segment holds something; `null` when a segment of a
   * value empties. `details.cancel()` keeps the value.
   */
  onValueChange?: (value: string | null, details: DateInputValueChangeDetails) => void;
  /** Default `'day'`. */
  granularity?: DateInputGranularity;
  /** ISO; a date-only bound covers the whole day. A value outside is invalid. */
  min?: string;
  max?: string;
  /** The name the ISO value submits under. */
  name?: string;
  form?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  /** Default: the enclosing lab Field's; out of range is invalid too. */
  invalid?: boolean;
  autoFocus?: boolean;
  /** Default `true`. */
  showIcon?: boolean;
  /** The overlay text while empty; default "Select a date" / "Select date and time". */
  placeholder?: string;
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  /** A list of times under a field with time segments (ignored for `'day'`). */
  showTimeDropdown?: boolean;
  /** Minutes between the listed times; default 30. */
  timeStep?: number;
  /** The segment group (`role=group`), as DS. */
  ref?: Ref<HTMLDivElement>;
}

/** DS DateInput on the behaviors `dateInput` primitive; values are ISO strings. */
export const DateInput = ({ onValueChange, ...props }: DateInputProps) => (
  <DateInputBody
    {...props}
    kind='date'
    // The kernel reports a wider reason union (`imperative`), which the lab never triggers (R134).
    onValueChange={onValueChange as DateInputOptions['onValueChange']}
  />
);

DateInput.displayName = 'DateInput';
