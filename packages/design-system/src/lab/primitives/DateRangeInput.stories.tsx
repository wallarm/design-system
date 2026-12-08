import { useState } from 'react';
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
import { Calendar, X } from '../../icons';
import { cn, inputGroupRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/DateRangeInput',
  component: DateRangeInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DateRangeInputRoot>;

export default meta;

// The DS DateRangeInput look. The root is the InputGroup box: the recipe keys its focus, hover and
// disabled looks on a `data-slot="input"` child, which the fields are not, so they are added here
// on the parts' own attributes. The error border comes from the recipe: the fields write
// `aria-invalid`. Segment, literal, separator and clear classes are the DS TemporalCore ones.
const root = cn(
  inputGroupRecipe({ size: 'default' }),
  'group/range gap-4 px-12',
  'not-data-disabled:not-data-readonly:hover:border-component-border-input-hover',
  'has-[[data-slot=date-range-input-segment]:focus]:ring-3',
  'has-[[data-slot=date-range-input-segment]:focus]:border-border-strong-primary',
  'data-disabled:cursor-not-allowed data-disabled:opacity-50 data-readonly:cursor-not-allowed',
);
const dates = cn(root, 'w-360');
const minutes = cn(root, 'w-480');
const icon = 'me-4 size-16 shrink-0 text-icon-secondary';
const field = 'flex h-full items-center';
const segment = cn(
  'relative px-1 font-sans text-sm text-text-primary caret-transparent outline-none transition-all',
  'data-placeholder:text-text-secondary focus:bg-bg-fill-brand focus:text-text-primary-alt',
  // An attribute variant outranks `focus:`, so a focused placeholder needs its own rule.
  'data-placeholder:focus:text-text-primary-alt',
  'cursor-text hover:bg-states-primary-default-alt',
  'aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent',
  'aria-readonly:cursor-not-allowed aria-readonly:hover:bg-transparent',
);
const literal = 'select-none whitespace-pre font-sans text-sm text-text-primary';
const separator = 'select-none text-sm text-text-secondary';
const clear = cn(
  'ms-auto inline-flex cursor-pointer items-center justify-center rounded-4 border-0 bg-transparent p-0',
  'icon-md text-icon-primary outline-none focus-visible:ring-3 focus-visible:ring-focus-primary',
  'disabled:cursor-not-allowed disabled:opacity-50 group-data-empty/range:invisible',
);
const note = 'font-sans text-sm text-text-secondary';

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

const renderStartSegment = (item: DateInputSegmentData, index: number) =>
  item.editable ? (
    <DateRangeInputSegment key={item.type} type={item.type as EditableType} className={segment}>
      {item.text}
    </DateRangeInputSegment>
  ) : (
    <DateRangeInputLiteral key={`literal-${index}`} index={index} className={literal}>
      {item.text}
    </DateRangeInputLiteral>
  );

const renderEndSegment = (item: DateInputSegmentData, index: number) =>
  item.editable ? (
    <DateRangeInputSegment key={item.type} type={item.type as EditableType} end className={segment}>
      {item.text}
    </DateRangeInputSegment>
  ) : (
    <DateRangeInputLiteral key={`literal-${index}`} index={index} end className={literal}>
      {item.text}
    </DateRangeInputLiteral>
  );

/** Both fields of the enclosing root, the separator, Clear, the description and hidden inputs. */
function RangeParts() {
  const start = useDateRangeInputState(selectStart) ?? [];
  const end = useDateRangeInputState(selectEnd) ?? [];
  const description = useDateRangeInputState(selectDescription);
  return (
    <>
      <Calendar className={icon} />
      <DateRangeInputField className={field}>{start.map(renderStartSegment)}</DateRangeInputField>
      <DateRangeInputSeparator className={separator}>→</DateRangeInputSeparator>
      <DateRangeInputField end className={field}>
        {end.map(renderEndSegment)}
      </DateRangeInputField>
      <DateRangeInputClear className={clear}>
        <X size='md' />
      </DateRangeInputClear>
      <DateRangeInputDescription>{description}</DateRangeInputDescription>
      <DateRangeInputHiddenInput />
      <DateRangeInputHiddenInput end />
    </>
  );
}

/** Click mm in the start and type 01012026: focus crosses into the end. Type 01162026 and the console logs `["2026-01-01", "2026-01-16"]` once. Clear empties both fields. */
export const Dates: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    className={dates}
    aria-label='Period'
    name='period'
    data-testid='date-range-input'
    onValueChange={logChange}
  >
    <RangeParts />
  </DateRangeInputRoot>
);
Dates.decorators = [withEnglishPage];

/** Click the start hour and press Up Arrow: 10 becomes 11. Type A or P in the last segment of an end to pick AM or PM. */
export const Minutes: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    className={minutes}
    aria-label='Maintenance window'
    granularity='minute'
    defaultValue={['2026-01-01T22:00', '2026-01-16T22:00']}
    data-testid='date-range-input'
    onValueChange={logChange}
  >
    <RangeParts />
  </DateRangeInputRoot>
);
Minutes.decorators = [withEnglishPage];

/** The page owns the range and prints it. Click the start year and type 2027: the start is after the end, the box turns red and the printed range stays. Set the end year to 2027 too and the range updates. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<DateRangeInputValue | null>(['2026-01-01', '2026-01-16']);

  const handleValueChange = (next: DateRangeInputValue | null) => setValue(next);

  return (
    <div className='flex flex-col gap-8'>
      <p data-testid='date-range-input-value' className={note}>
        Range: {value ? value.join(' → ') : 'none'}
      </p>
      <DateRangeInputRoot
        className={dates}
        aria-label='Period'
        value={value}
        data-testid='date-range-input'
        onValueChange={handleValueChange}
      >
        <RangeParts />
      </DateRangeInputRoot>
    </div>
  );
};
Controlled.decorators = [withEnglishPage];

/** The range shows but can't change. Press Tab from the page: focus skips the segments, and there is no Clear button. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    className={dates}
    aria-label='Period'
    readOnly
    defaultValue={['2026-01-01', '2026-01-16']}
    data-testid='date-range-input'
  >
    <RangeParts />
  </DateRangeInputRoot>
);
ReadOnly.decorators = [withEnglishPage];

/** Press Tab from the page: focus skips the whole range, and Clear is disabled. */
export const Disabled: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    className={dates}
    aria-label='Period'
    disabled
    defaultValue={['2026-01-01', '2026-01-16']}
    data-testid='date-range-input'
  >
    <RangeParts />
  </DateRangeInputRoot>
);
Disabled.decorators = [withEnglishPage];
