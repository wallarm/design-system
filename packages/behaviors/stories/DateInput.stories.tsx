import { type FormEvent, useState } from 'react';
import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  ChangeDetails,
  DateInputApi,
  DateInputSegmentData,
  DateInputState,
  EditableType,
  LayoutItem,
} from '@wallarm-org/behaviors';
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
import { Calendar, Clock, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/DateInput',
  component: DateInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DateInputRoot>;

export default meta;

const withRussianPage: Decorator = Story => (
  <div lang='ru-RU'>
    <Story />
  </div>
);

const logChange = (value: string | null, details: ChangeDetails) => {
  // biome-ignore lint/suspicious/noConsole: the story shows what the primitive emits
  console.info('onValueChange', value, details.reason);
};

interface View {
  segments: DateInputSegmentData[];
  description: string;
  /** Some segment holds something: the clear button shows then. */
  filled: boolean;
  readOnly: boolean;
  disabled: boolean;
  clear: () => void;
}

const selectView = (state: DateInputState, api: DateInputApi): View => ({
  segments: state.segments,
  description: state.description,
  filled: state.segments.some(item => item.editable && !item.placeholder),
  readOnly: state.readOnly,
  disabled: state.disabled,
  clear: () => api.clear(),
});

const renderDateSegment = (item: DateInputSegmentData, index: number) =>
  item.editable ? (
    <DateInputSegment key={item.type} type={item.type as EditableType}>
      {item.text}
    </DateInputSegment>
  ) : (
    <DateInputLiteral key={`literal-${index}`} index={index}>
      {item.text}
    </DateInputLiteral>
  );

const renderTimeSegment = (item: DateInputSegmentData, index: number) =>
  item.editable ? (
    <TimeInputSegment key={item.type} type={item.type as EditableType}>
      {item.text}
    </TimeInputSegment>
  ) : (
    <TimeInputLiteral key={`literal-${index}`} index={index}>
      {item.text}
    </TimeInputLiteral>
  );

/** The segments of the enclosing DateInput root, its clear button, description and hidden input. */
function DateSegments() {
  const view = useDateInputState(selectView);
  if (!view) return null;
  return (
    <>
      <Calendar />
      {view.segments.map(renderDateSegment)}
      {view.filled && !view.readOnly && (
        <button type='button' aria-label='Clear' disabled={view.disabled} onClick={view.clear}>
          <X />
        </button>
      )}
      <DateInputDescription>{view.description}</DateInputDescription>
      <DateInputHiddenInput />
    </>
  );
}

/** The segments of the enclosing TimeInput root, its clear button, description and hidden input. */
function TimeSegments() {
  const view = useTimeInputState(selectView);
  if (!view) return null;
  return (
    <>
      <Clock />
      {view.segments.map(renderTimeSegment)}
      {view.filled && !view.readOnly && (
        <button type='button' aria-label='Clear' disabled={view.disabled} onClick={view.clear}>
          <X />
        </button>
      )}
      <TimeInputDescription>{view.description}</TimeInputDescription>
      <TimeInputHiddenInput />
    </>
  );
}

/** Click mm and type 11042026: each segment moves on once no other digit fits, and the console logs `2026-11-04` once, when the year is done. */
export const DateOnly: StoryFn<typeof meta> = () => (
  <DateInputRoot
    locale='en-US'
    aria-label='Date'
    name='date'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);

/** Click the hour and press Up Arrow: 02 becomes 03. Type A or P in the last segment to pick AM or PM. Clear empties every segment and logs `null`. */
export const DateTime: StoryFn<typeof meta> = () => (
  <DateInputRoot
    locale='en-US'
    aria-label='Meeting'
    granularity='minute'
    defaultValue='2026-07-08T14:30'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);

/** A time alone, on the `TimeInput` parts. Click the minutes and press Page Up: 05 jumps to 15, the next quarter hour. Home and End set 00 and 59. */
export const Time: StoryFn<typeof meta> = () => (
  <TimeInputRoot
    locale='en-US'
    aria-label='Alarm'
    granularity='second'
    defaultValue='09:05:00'
    data-testid='time-input'
    onValueChange={logChange}
  >
    <TimeSegments />
  </TimeInputRoot>
);

/** With `locale='ru-RU'` the date reads дд.мм.гггг and the time runs on a 24 hour clock. Click дд and type 080720261430 to fill every segment. */
export const Russian: StoryFn<typeof meta> = () => (
  <DateInputRoot
    aria-label='Дата и время'
    locale='ru-RU'
    granularity='minute'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);
Russian.decorators = [withRussianPage];

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });

/** Year, month and day, in that order, with dashes. */
const isoLayout = (): LayoutItem[] => [
  { type: 'year', text: '' },
  { type: 'literal', text: '-' },
  { type: 'month', text: '' },
  { type: 'literal', text: '-' },
  { type: 'day', text: '' },
];

/** A filled month shows its short name. */
const monthName = (segment: DateInputSegmentData) =>
  segment.type === 'month' && !segment.placeholder && segment.value !== null
    ? MONTH.format(Date.UTC(2026, segment.value - 1, 1))
    : segment.text;

/** `layout` puts the year first with dashes, and `segmentText` shows the month as Jul. Click the month and press Up Arrow: Aug. Typing still takes digits: 1 then 2 gives Dec. */
export const CustomLayout: StoryFn<typeof meta> = () => (
  <DateInputRoot
    locale='en-US'
    aria-label='Release'
    layout={isoLayout}
    segmentText={monthName}
    defaultValue='2026-07-08'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);

/** 03/10/2027 is after `max`, so the box is invalid. Click 2027 and press Down Arrow: 2026 is in range and the box is valid again. */
export const MinMax: StoryFn<typeof meta> = () => (
  <DateInputRoot
    locale='en-US'
    aria-label='Report date'
    min='2026-01-01'
    max='2026-12-31'
    defaultValue='2027-03-10'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);

const isWeekend = (date: string) => [0, 6].includes(new Date(`${date}T00:00Z`).getUTCDay());

/** `unavailable` refuses weekends: July 11, 2026 is a Saturday, so the box is invalid. Click the day and press Up Arrow twice: Monday the 13th is valid. The second input is `invalid` for a reason of the page's own. */
export const UnavailableAndInvalid: StoryFn<typeof meta> = () => (
  <>
    <DateInputRoot
      locale='en-US'
      aria-label='Delivery day'
      unavailable={isWeekend}
      defaultValue='2026-07-11'
      data-testid='date-input'
      onValueChange={logChange}
    >
      <DateSegments />
    </DateInputRoot>
    <DateInputRoot
      locale='en-US'
      aria-label='Taken date'
      invalid
      defaultValue='2026-07-08'
      data-testid='date-input-invalid'
    >
      <DateSegments />
    </DateInputRoot>
  </>
);

/** Press Tab: focus skips the segments, and there is no clear button. The value still submits under its `name`. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <DateInputRoot
    locale='en-US'
    aria-label='Created'
    name='created'
    readOnly
    defaultValue='2026-07-08'
    data-testid='date-input'
  >
    <DateSegments />
  </DateInputRoot>
);

/** Nothing takes focus, and the clear button is disabled. The hidden input is disabled too, so a form leaves the value out. */
export const Disabled: StoryFn<typeof meta> = () => (
  <DateInputRoot
    locale='en-US'
    aria-label='Expires'
    name='expires'
    disabled
    defaultValue='2026-07-08'
    data-testid='date-input'
  >
    <DateSegments />
  </DateInputRoot>
);

/** The page owns the value and prints it. Type a year: the text changes once, when the year is done. Set 02/31 and leave the field: it fits to 02/28. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('2026-07-08');

  const handleValueChange = (next: string | null) => setValue(next);

  return (
    <>
      <p data-testid='date-input-value'>Value: {String(value)}</p>
      <DateInputRoot
        locale='en-US'
        aria-label='Due date'
        value={value}
        onValueChange={handleValueChange}
        data-testid='date-input'
      >
        <DateSegments />
      </DateInputRoot>
    </>
  );
};

/** `name` and `required` in a form. Press Submit while empty: the page prints `birthday=`, as `required` only marks the field. Type a date and press Enter in a segment: the form submits `birthday=2026-…`. Reset goes back to `defaultValue`, empty here. */
export const Form: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('nothing yet');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entries = [...new FormData(event.currentTarget)];
    setSent(entries.map(([key, value]) => `${key}=${String(value)}`).join('&') || 'nothing');
  };

  return (
    <form onSubmit={handleSubmit} data-testid='date-input-form'>
      <DateInputRoot
        locale='en-US'
        aria-label='Birthday'
        name='birthday'
        required
        data-testid='date-input'
      >
        <DateSegments />
      </DateInputRoot>
      <div>
        <button type='reset'>Reset</button>
        <button type='submit'>Submit</button>
      </div>
      <p data-testid='date-input-sent'>Sent: {sent}</p>
    </form>
  );
};
