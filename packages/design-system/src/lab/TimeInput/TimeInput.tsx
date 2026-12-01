import type { ChangeDetails, DateInputOptions } from '@wallarm-org/behaviors';
import type { DateInputProps, DateInputValueChangeReason } from '../DateInput';
import { DateInputBody } from '../DateInput/internal/DateInputBody';

/** As DateInput: typing, keys, paste, Clear, a time picked from the list, a form reset. */
export type TimeInputValueChangeReason = DateInputValueChangeReason;

/** The kernel details as they are: `reason`, `event`, `cancel()` (R134). */
export type TimeInputValueChangeDetails = ChangeDetails<TimeInputValueChangeReason>;

/**
 * DateInput's props with ISO times: `value` / `defaultValue` / `min` / `max` are `'HH:mm'` or
 * `'HH:mm:ss'` (`'hour'` → `'HH:00'`), `null` for none; placeholder default "Select time".
 */
export interface TimeInputProps extends Omit<DateInputProps, 'granularity' | 'onValueChange'> {
  /** The smallest unit shown; default `'minute'`. */
  granularity?: 'hour' | 'minute' | 'second';
  /**
   * Once a segment is finished and every segment holds something; `null` when a segment of a
   * value empties. `details.cancel()` keeps the value.
   */
  onValueChange?: (value: string | null, details: TimeInputValueChangeDetails) => void;
}

/** DS TimeInput on the behaviors `timeInput` primitive; values are ISO times. */
export const TimeInput = ({ onValueChange, ...props }: TimeInputProps) => (
  <DateInputBody
    {...props}
    kind='time'
    // The kernel reports a wider reason union (`imperative`), which the lab never triggers (R134).
    onValueChange={onValueChange as DateInputOptions['onValueChange']}
  />
);

TimeInput.displayName = 'TimeInput';
