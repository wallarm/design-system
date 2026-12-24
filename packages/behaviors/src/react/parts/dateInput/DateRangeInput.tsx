import { type ComponentProps, Fragment, type ReactNode } from 'react';

import type { DateInputSegmentData } from '../../../primitives/dateInput/dateInputModel';
import { dateRangeInput } from '../../../primitives/dateInput/dateRangeInputPrimitive';
import { createParts } from '../../createParts';
import type { DateInputSegmentItem } from './DateInput';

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

/** @stable */
export type DateRangeInputFieldProps = Omit<ComponentProps<typeof parts.Field>, 'children'> & {
  /**
   * A function of each segment of its end and the segment's index that renders its `Segment` or
   * `Literal`, or content of your own. With none, a `Segment` or `Literal` with its text each.
   */
  children?: ReactNode | ((segment: DateInputSegmentItem, index: number) => ReactNode);
};

interface RangeState {
  segments: { start: DateInputSegmentData[]; end: DateInputSegmentData[] };
  description: string;
}

// Every segment the model makes is one: an editable one has an editable type.
const isItem = (segment: DateInputSegmentData): segment is DateInputSegmentItem =>
  !segment.editable || (segment.type !== 'literal' && segment.type !== 'era');
const selectStart = (state: RangeState) => state.segments.start.filter(isItem);
const selectEnd = (state: RangeState) => state.segments.end.filter(isItem);
const selectDescription = (state: RangeState) => state.description;

/**
 * A segment: a contenteditable span whose every edit the kernel prevents, so React keeps its text.
 * @stable
 */
function Segment(props: ComponentProps<typeof parts.Segment>) {
  return <parts.Segment suppressContentEditableWarning {...props} />;
}
Segment.displayName = 'DateRangeInputSegment';

/**
 * One end's segments (`end` for the second). Function children render once per segment of that
 * end; with none, it renders each segment itself.
 * @stable
 */
function Field({ children, ...props }: DateRangeInputFieldProps) {
  const segments = parts.useRoot(props.end ? selectEnd : selectStart) ?? [];
  const renderSegment = (segment: DateInputSegmentItem, index: number) => (
    <Fragment key={segment.editable ? segment.type : `literal-${index}`}>
      {typeof children === 'function' ? (
        children(segment, index)
      ) : segment.editable ? (
        <Segment type={segment.type} end={props.end}>
          {segment.text}
        </Segment>
      ) : (
        <parts.Literal index={index} end={props.end}>
          {segment.text}
        </parts.Literal>
      )}
    </Fragment>
  );
  return (
    <parts.Field {...props}>
      {children === undefined || typeof children === 'function'
        ? segments.map(renderSegment)
        : children}
    </parts.Field>
  );
}
Field.displayName = 'DateRangeInputField';

/** The hidden description; with no children it prints the Root's `description`. @stable */
function Description({ children, ...props }: ComponentProps<typeof parts.Description>) {
  const description = parts.useRoot(selectDescription);
  return <parts.Description {...props}>{children ?? description}</parts.Description>;
}
Description.displayName = 'DateRangeInputDescription';

/**
 * Unstyled DateRangeInput parts on the behaviors kernel; published from `./react` as `DateRangeInput<Part>`.
 * @stable
 */
export const {
  Root: DateRangeInputRoot,
  Literal: DateRangeInputLiteral,
  Separator: DateRangeInputSeparator,
  Clear: DateRangeInputClear,
  HiddenInput: DateRangeInputHiddenInput,
} = parts;
export {
  Description as DateRangeInputDescription,
  Field as DateRangeInputField,
  Segment as DateRangeInputSegment,
};
/**
 * `select(state, api)` of the enclosing DateRangeInput Root (e.g. its `segments`, `api.clear`).
 * @stable
 */
export const useDateRangeInputState = parts.useRoot;
