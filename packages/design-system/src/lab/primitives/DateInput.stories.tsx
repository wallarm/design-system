import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  ChangeDetails,
  DateInputApi,
  DateInputSegmentData,
  DateInputState,
  EditableType,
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
import { Calendar, Clock, X } from '../../icons';
import { cn, inputGroupRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/DateInput',
  component: DateInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DateInputRoot>;

export default meta;

// The DS DateInput look. The root is the InputGroup box: the recipe keys its hover, focus and
// disabled looks on a `data-slot="input"` child, which the root is not, so they are added here on
// the root's own state attributes. Its error look needs nothing: the segments carry `data-slot`
// and `aria-invalid`. Segment, literal and clear classes are the DS TemporalCore ones.
const field = cn(
  inputGroupRecipe({ size: 'default' }),
  'gap-0.5 px-12',
  'not-data-disabled:not-data-readonly:hover:border-component-border-input-hover',
  'focus-within:ring-3 focus-within:border-border-strong-primary',
  'data-disabled:cursor-not-allowed data-disabled:opacity-50 data-readonly:cursor-not-allowed',
);
const dateField = cn(field, 'w-256');
const timeField = cn(field, 'w-180');
const icon = 'me-7 size-16 shrink-0 text-icon-secondary';
const segment = cn(
  'relative px-1 font-sans text-sm text-text-primary caret-transparent outline-none transition-all',
  'cursor-text hover:bg-states-primary-default-alt data-placeholder:text-text-secondary',
  'focus:bg-bg-fill-brand focus:text-text-primary-alt',
  // A read-only or disabled segment is not contenteditable: no hover, as in the DS.
  'not-[[contenteditable]]:cursor-not-allowed not-[[contenteditable]]:hover:bg-transparent',
);
const literal = 'select-none whitespace-pre font-sans text-sm text-text-primary';
const clear = cn(
  'ms-auto inline-flex cursor-pointer items-center justify-center rounded-4 border-0 bg-transparent p-0',
  'icon-md text-icon-primary outline-none focus-visible:ring-3 focus-visible:ring-focus-primary',
  'disabled:cursor-not-allowed disabled:opacity-50',
);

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

interface View {
  segments: DateInputSegmentData[];
  description: string;
  /** Some segment holds something: the DS shows its clear button then. */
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
    <DateInputSegment key={item.type} type={item.type as EditableType} className={segment}>
      {item.text}
    </DateInputSegment>
  ) : (
    <DateInputLiteral key={`literal-${index}`} index={index} className={literal}>
      {item.text}
    </DateInputLiteral>
  );

const renderTimeSegment = (item: DateInputSegmentData, index: number) =>
  item.editable ? (
    <TimeInputSegment key={item.type} type={item.type as EditableType} className={segment}>
      {item.text}
    </TimeInputSegment>
  ) : (
    <TimeInputLiteral key={`literal-${index}`} index={index} className={literal}>
      {item.text}
    </TimeInputLiteral>
  );

/** The segments of the enclosing DateInput root, its clear button, description and hidden input. */
function DateSegments() {
  const view = useDateInputState(selectView);
  if (!view) return null;
  return (
    <>
      <Calendar className={icon} />
      {view.segments.map(renderDateSegment)}
      {view.filled && !view.readOnly && (
        <button
          type='button'
          aria-label='Clear'
          className={clear}
          disabled={view.disabled}
          onClick={view.clear}
        >
          <X size='md' />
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
      <Clock className={icon} />
      {view.segments.map(renderTimeSegment)}
      {view.filled && !view.readOnly && (
        <button
          type='button'
          aria-label='Clear'
          className={clear}
          disabled={view.disabled}
          onClick={view.clear}
        >
          <X size='md' />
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
    className={dateField}
    aria-label='Date'
    name='date'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);
DateOnly.decorators = [withEnglishPage];

/** Click the hour and press Up Arrow: 02 becomes 03. Type A or P in the last segment to pick AM or PM. Clear empties every segment and logs `null`. */
export const DateTime: StoryFn<typeof meta> = () => (
  <DateInputRoot
    className={dateField}
    aria-label='Meeting'
    granularity='minute'
    defaultValue='2026-07-08T14:30'
    data-testid='date-input'
    onValueChange={logChange}
  >
    <DateSegments />
  </DateInputRoot>
);
DateTime.decorators = [withEnglishPage];

/** Click the minutes and press Page Up: 05 jumps to 15, the next quarter hour. Home and End set 00 and 59. */
export const Time: StoryFn<typeof meta> = () => (
  <TimeInputRoot
    className={timeField}
    aria-label='Alarm'
    granularity='second'
    defaultValue='09:05:00'
    data-testid='time-input'
    onValueChange={logChange}
  >
    <TimeSegments />
  </TimeInputRoot>
);
Time.decorators = [withEnglishPage];

/** With `locale='ru-RU'` the date reads дд.мм.гггг and the time runs on a 24 hour clock. Click дд and type 080720261430 to fill every segment. */
export const Russian: StoryFn<typeof meta> = () => (
  <DateInputRoot
    className={dateField}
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

/** 03/10/2027 is after `max`, so the border is red. Click 2027 and press Down Arrow: 2026 is in range and the border goes back. */
export const MinMax: StoryFn<typeof meta> = () => (
  <DateInputRoot
    className={dateField}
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
MinMax.decorators = [withEnglishPage];

/** Press Tab: focus skips the segments, and there is no clear button. The value still submits under its `name`. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <DateInputRoot
    className={dateField}
    aria-label='Created'
    name='created'
    readOnly
    defaultValue='2026-07-08'
    data-testid='date-input'
  >
    <DateSegments />
  </DateInputRoot>
);
ReadOnly.decorators = [withEnglishPage];

/** Nothing takes focus, and the clear button is disabled. The hidden input is disabled too, so a form leaves the value out. */
export const Disabled: StoryFn<typeof meta> = () => (
  <DateInputRoot
    className={dateField}
    aria-label='Expires'
    name='expires'
    disabled
    defaultValue='2026-07-08'
    data-testid='date-input'
  >
    <DateSegments />
  </DateInputRoot>
);
Disabled.decorators = [withEnglishPage];
