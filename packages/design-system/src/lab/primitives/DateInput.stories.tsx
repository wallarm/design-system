import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails, DateInputSegmentData, EditableType } from '@wallarm-org/behaviors';
import {
  DateInputDescription,
  DateInputHiddenInput,
  DateInputLiteral,
  DateInputRoot,
  DateInputSegment,
  TimeInputDescription,
  TimeInputHiddenInput,
  TimeInputLiteral,
  TimeInputRoot,
  TimeInputSegment,
  useDateInputState,
  useTimeInputState,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/DateInput',
  component: DateInputRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled `dateInput` / `timeInput` primitives on the behaviors kernel. Each segment is a contenteditable `span[role=spinbutton]` whose every `beforeinput` is prevented, so React alone writes its text: digits fill a segment and move on once no other digit fits, ↑/↓ step, Page Up / Page Down take a page step (minutes round to 15), Home / End go to the ends, ←/→ move between segments, Backspace and Delete drop the last digit. A segment emits once it is finished; a value that becomes partial emits `null`; blur fits an impossible day to its month. The order, literals, placeholders and hour cycle follow the user language once connected (`en-US` before), or the `locale` option. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof DateInputRoot>;

export default meta;

const rootClass =
  'inline-flex items-center rounded-8 border border-border-primary px-8 py-4 text-sm data-invalid:border-border-danger';
const segmentClass =
  'rounded-2 px-1 caret-transparent outline-none focus:bg-bg-fill-brand focus:text-text-primary-alt data-placeholder:text-text-secondary';

const withEnglishPage: Decorator = Story => (
  <div lang='en-US'>
    <Story />
  </div>
);
const withRussianPage: Decorator = Story => (
  <div lang='ru-RU'>
    <Story />
  </div>
);

const logChange = (value: string | null, details: ChangeDetails) => {
  // biome-ignore lint/suspicious/noConsole: the story shows what the primitive emits
  console.info('onValueChange', value, details.reason);
};

const renderDateSegment = (segment: DateInputSegmentData, index: number) =>
  segment.editable ? (
    <DateInputSegment
      key={segment.type}
      type={segment.type as EditableType}
      className={segmentClass}
    >
      {segment.text}
    </DateInputSegment>
  ) : (
    <DateInputLiteral key={`literal-${index}`} index={index}>
      {segment.text}
    </DateInputLiteral>
  );

const renderTimeSegment = (segment: DateInputSegmentData, index: number) =>
  segment.editable ? (
    <TimeInputSegment
      key={segment.type}
      type={segment.type as EditableType}
      className={segmentClass}
    >
      {segment.text}
    </TimeInputSegment>
  ) : (
    <TimeInputLiteral key={`literal-${index}`} index={index}>
      {segment.text}
    </TimeInputLiteral>
  );

/** The segments of the enclosing DateInput root, its description and hidden input. */
function DateSegments() {
  const segments = useDateInputState(state => state.segments) ?? [];
  const description = useDateInputState(state => state.description);
  return (
    <>
      {segments.map(renderDateSegment)}
      <DateInputDescription>{description}</DateInputDescription>
      <DateInputHiddenInput />
    </>
  );
}

/** The segments of the enclosing TimeInput root, its description and hidden input. */
function TimeSegments() {
  const segments = useTimeInputState(state => state.segments) ?? [];
  const description = useTimeInputState(state => state.description);
  return (
    <>
      {segments.map(renderTimeSegment)}
      <TimeInputDescription>{description}</TimeInputDescription>
      <TimeInputHiddenInput />
    </>
  );
}

/** A date in the user's language (`en-US` page). */
export const DateOnly: StoryFn<typeof meta> = () => (
  <DateInputRoot
    className={rootClass}
    name='date'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);
DateOnly.decorators = [withEnglishPage];

/** A date and time down to the minute, filled. */
export const DateTime: StoryFn<typeof meta> = () => (
  <DateInputRoot
    className={rootClass}
    granularity='minute'
    defaultValue='2026-07-08T14:30'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);
DateTime.decorators = [withEnglishPage];

/** A time down to the second. */
export const Time: StoryFn<typeof meta> = () => (
  <TimeInputRoot
    className={rootClass}
    granularity='second'
    defaultValue='09:05:00'
    data-testid='time-input'
    onValueChange={logChange}
  >
    <TimeSegments />
  </TimeInputRoot>
);
Time.decorators = [withEnglishPage];

/** A date and time in Russian (`ru-RU` page, `locale='ru-RU'`): `дд.мм.гггг`, 24 hour clock. */
export const Russian: StoryFn<typeof meta> = () => (
  <DateInputRoot
    className={rootClass}
    locale='ru-RU'
    granularity='minute'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);
Russian.decorators = [withRussianPage];
