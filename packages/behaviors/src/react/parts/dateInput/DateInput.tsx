import { type ComponentProps, Fragment, type ReactNode } from 'react';

import type {
  DateInputSegmentData,
  EditableType,
} from '../../../primitives/dateInput/dateInputModel';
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
type DescriptionProps = ComponentProps<typeof dateParts.Description>;

/**
 * A segment as `DateInputSegments` hands it out: an editable one names its `EditableType`, the
 * text between segments is a `literal`.
 * @stable
 */
export type DateInputSegmentItem = DateInputSegmentData &
  ({ editable: true; type: EditableType } | { editable: false });

/** @stable */
export interface SegmentsProps {
  /**
   * A function of each segment and its index that renders its `Segment` (by `type`) or `Literal`
   * (by `index`). With none, a `Segment` or `Literal` with its text each.
   */
  children?: (segment: DateInputSegmentItem, index: number) => ReactNode;
}

const selectSegments = (state: { segments: DateInputSegmentData[] }) => state.segments;

// A segment with its `editable` flag tied to its type, as `DateInputSegmentItem` promises.
function itemOf(segment: DateInputSegmentData): DateInputSegmentItem {
  const { type } = segment;
  return segment.editable && type !== 'literal' && type !== 'era'
    ? { ...segment, editable: true, type }
    : { ...segment, editable: false };
}
const selectDescription = (state: { description: string }) => state.description;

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
 * No element of its own: renders its children once per segment of the enclosing Root, in the
 * layout's order (published as `DateInputSegments`).
 * @stable
 */
function DateSegments({ children }: SegmentsProps) {
  const segments = dateParts.useRoot(selectSegments) ?? [];
  const renderSegment = (data: DateInputSegmentData, index: number) => {
    const segment = itemOf(data);
    return (
      <Fragment key={segment.editable ? segment.type : `literal-${index}`}>
        {children ? (
          children(segment, index)
        ) : segment.editable ? (
          <DateSegment type={segment.type}>{segment.text}</DateSegment>
        ) : (
          <dateParts.Literal index={index}>{segment.text}</dateParts.Literal>
        )}
      </Fragment>
    );
  };
  return segments.map(renderSegment);
}
DateSegments.displayName = 'DateInputSegments';

/** The segments of the enclosing TimeInput Root (published as `TimeInputSegments`). @stable */
function TimeSegments({ children }: SegmentsProps) {
  const segments = timeParts.useRoot(selectSegments) ?? [];
  const renderSegment = (data: DateInputSegmentData, index: number) => {
    const segment = itemOf(data);
    return (
      <Fragment key={segment.editable ? segment.type : `literal-${index}`}>
        {children ? (
          children(segment, index)
        ) : segment.editable ? (
          <TimeSegment type={segment.type}>{segment.text}</TimeSegment>
        ) : (
          <timeParts.Literal index={index}>{segment.text}</timeParts.Literal>
        )}
      </Fragment>
    );
  };
  return segments.map(renderSegment);
}
TimeSegments.displayName = 'TimeInputSegments';

/**
 * The hidden description the segments are read with; with no children it prints the Root's
 * `description` (`Selected Date: …`).
 * @stable
 */
function DateDescription({ children, ...props }: DescriptionProps) {
  const description = dateParts.useRoot(selectDescription);
  return <dateParts.Description {...props}>{children ?? description}</dateParts.Description>;
}
DateDescription.displayName = 'DateInputDescription';

/** @stable */
function TimeDescription({ children, ...props }: DescriptionProps) {
  const description = timeParts.useRoot(selectDescription);
  return <timeParts.Description {...props}>{children ?? description}</timeParts.Description>;
}
TimeDescription.displayName = 'TimeInputDescription';

/**
 * Unstyled DateInput parts on the behaviors kernel; published from `./react` as `DateInput<Part>`.
 * @stable
 */
export const {
  Root: DateRoot,
  Literal: DateLiteral,
  Clear: DateClear,
  HiddenInput: DateHiddenInput,
} = dateParts;
export { DateDescription, DateSegment, DateSegments };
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
  HiddenInput: TimeHiddenInput,
} = timeParts;
export { TimeDescription, TimeSegment, TimeSegments };
/**
 * `select(state, api)` of the enclosing TimeInput Root.
 * @stable
 */
export const useTimeInputState = timeParts.useRoot;
