import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  DateInputSegmentData,
  DateRangeInputChangeDetails,
  DateRangeInputValue,
  EditableType,
} from '@wallarm-org/behaviors';
import {
  DateRangeInputClear,
  DateRangeInputDescription,
  DateRangeInputField,
  DateRangeInputHiddenInput,
  DateRangeInputLiteral,
  DateRangeInputRoot,
  DateRangeInputSegment,
  DateRangeInputSeparator,
  useDateRangeInputState,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/DateRangeInput',
  component: DateRangeInputRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled `dateRangeInput` primitive on the behaviors kernel: two segmented date fields under one root, with one focus order across both, so ←/→, auto-advance and Backspace on an empty segment cross from the start into the end. The value `[start, end]` commits only once both ends are complete; a reversed range is invalid (`aria-invalid` on the root) and commits nothing; a complete range that loses a segment emits `null`. Clear empties both fields and focuses the start. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof DateRangeInputRoot>;

export default meta;

const rootClass =
  'inline-flex items-center gap-8 rounded-8 border border-border-primary px-8 py-4 text-sm data-invalid:border-border-danger';
const segmentClass =
  'rounded-2 px-1 caret-transparent outline-none focus:bg-bg-fill-brand focus:text-text-primary-alt data-placeholder:text-text-secondary';

const withEnglishPage: Decorator = Story => (
  <div lang='en-US'>
    <Story />
  </div>
);

const logChange = (value: DateRangeInputValue | null, details: DateRangeInputChangeDetails) => {
  // biome-ignore lint/suspicious/noConsole: the story shows what the primitive emits
  console.info('onValueChange', value, details.reason, details.field);
};

const selectStart = (state: { segments: { start: DateInputSegmentData[] } }) =>
  state.segments.start;
const selectEnd = (state: { segments: { end: DateInputSegmentData[] } }) => state.segments.end;
const selectDescription = (state: { description: string }) => state.description;

const renderStartSegment = (segment: DateInputSegmentData, index: number) =>
  segment.editable ? (
    <DateRangeInputSegment
      key={segment.type}
      type={segment.type as EditableType}
      className={segmentClass}
    >
      {segment.text}
    </DateRangeInputSegment>
  ) : (
    <DateRangeInputLiteral key={`literal-${index}`} index={index}>
      {segment.text}
    </DateRangeInputLiteral>
  );

const renderEndSegment = (segment: DateInputSegmentData, index: number) =>
  segment.editable ? (
    <DateRangeInputSegment
      key={segment.type}
      type={segment.type as EditableType}
      end
      className={segmentClass}
    >
      {segment.text}
    </DateRangeInputSegment>
  ) : (
    <DateRangeInputLiteral key={`literal-${index}`} index={index} end>
      {segment.text}
    </DateRangeInputLiteral>
  );

/** Both fields of the enclosing root, the separator, Clear, the description and hidden inputs. */
function RangeParts() {
  const start = useDateRangeInputState(selectStart) ?? [];
  const end = useDateRangeInputState(selectEnd) ?? [];
  const description = useDateRangeInputState(selectDescription);
  return (
    <>
      <DateRangeInputField>{start.map(renderStartSegment)}</DateRangeInputField>
      <DateRangeInputSeparator>→</DateRangeInputSeparator>
      <DateRangeInputField end>{end.map(renderEndSegment)}</DateRangeInputField>
      <DateRangeInputClear className='disabled:opacity-50'>×</DateRangeInputClear>
      <DateRangeInputDescription>{description}</DateRangeInputDescription>
      <DateRangeInputHiddenInput />
      <DateRangeInputHiddenInput end />
    </>
  );
}

/** A date range in the user's language (`en-US` page); both ends submit under `period`. */
export const Dates: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    className={rootClass}
    name='period'
    data-testid='date-range-input'
    onValueChange={logChange}
  >
    <RangeParts />
  </DateRangeInputRoot>
);
Dates.decorators = [withEnglishPage];

/** A range of dates and times down to the minute, filled. */
export const Minutes: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    className={rootClass}
    granularity='minute'
    defaultValue={['2026-01-01T22:00', '2026-01-16T22:00']}
    data-testid='date-range-input'
    onValueChange={logChange}
  >
    <RangeParts />
  </DateRangeInputRoot>
);
Minutes.decorators = [withEnglishPage];
