import type { ComponentProps } from 'react';
import { dateInput, timeInput } from '../../../primitives/dateInput/dateInputPrimitive';
import { createParts } from '../../createParts';

const elements = {
  root: 'div',
  segment: 'span',
  literal: 'span',
  clear: 'button',
  description: 'span',
  'hidden-input': 'input',
} as const;

const dateParts = createParts(dateInput, elements);
const timeParts = createParts(timeInput, elements);

type SegmentProps = ComponentProps<typeof dateParts.Segment>;

/**
 * A segment: a contenteditable span whose every edit the kernel prevents, so React keeps its text.
 * @stable
 */
function DateSegment(props: SegmentProps) {
  return <dateParts.Segment suppressContentEditableWarning {...props} />;
}
DateSegment.displayName = 'DateInputSegment';

/** @stable */
function TimeSegment(props: SegmentProps) {
  return <timeParts.Segment suppressContentEditableWarning {...props} />;
}
TimeSegment.displayName = 'TimeInputSegment';

/**
 * Unstyled DateInput parts on the behaviors kernel; published from `./react` as `DateInput<Part>`.
 * @stable
 */
export const {
  Root: DateRoot,
  Literal: DateLiteral,
  Clear: DateClear,
  Description: DateDescription,
  HiddenInput: DateHiddenInput,
} = dateParts;
export { DateSegment };
/**
 * `select(state, api)` of the enclosing DateInput Root (e.g. its `segments`, `api.clear`).
 * @stable
 */
export const useDateInputState = dateParts.useRoot;

/**
 * Unstyled TimeInput parts; published from `./react` as `TimeInput<Part>`.
 * @stable
 */
export const {
  Root: TimeRoot,
  Literal: TimeLiteral,
  Clear: TimeClear,
  Description: TimeDescription,
  HiddenInput: TimeHiddenInput,
} = timeParts;
export { TimeSegment };
/**
 * `select(state, api)` of the enclosing TimeInput Root.
 * @stable
 */
export const useTimeInputState = timeParts.useRoot;
