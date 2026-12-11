import type { ComponentProps } from 'react';
import { dateRangeInput } from '../../../primitives/dateInput/dateRangeInputPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(dateRangeInput, {
  root: 'div',
  field: 'div',
  segment: 'span',
  literal: 'span',
  separator: 'span',
  clear: 'button',
  description: 'span',
  'hidden-input': 'input',
} as const);

/**
 * A segment: a contenteditable span whose every edit the kernel prevents, so React keeps its text.
 * @stable
 */
function Segment(props: ComponentProps<typeof parts.Segment>) {
  return <parts.Segment suppressContentEditableWarning {...props} />;
}
Segment.displayName = 'DateRangeInputSegment';

/**
 * Unstyled DateRangeInput parts on the behaviors kernel; published from `./react` as `DateRangeInput<Part>`.
 * @stable
 */
export const {
  Root: DateRangeInputRoot,
  Field: DateRangeInputField,
  Literal: DateRangeInputLiteral,
  Separator: DateRangeInputSeparator,
  Clear: DateRangeInputClear,
  Description: DateRangeInputDescription,
  HiddenInput: DateRangeInputHiddenInput,
} = parts;
export { Segment as DateRangeInputSegment };
/**
 * `select(state, api)` of the enclosing DateRangeInput Root (e.g. its `segments`, `api.clear`).
 * @stable
 */
export const useDateRangeInputState = parts.useRoot;
