import { useState } from 'react';
import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  ChangeDetails,
  DateInputApi,
  DateInputSegmentData,
  DateInputState,
  EditableType,
  ISOTime,
  TimeListApi,
  TimeListState,
} from '@wallarm-org/behaviors';
import {
  TimeInputHiddenInput,
  TimeInputLiteral,
  TimeInputRoot,
  TimeInputSegment,
  TimeListControl,
  TimeListList,
  TimeListOption,
  TimeListRoot,
  useTimeInputState,
  useTimeListState,
} from '@wallarm-org/behaviors/react';
import { Check, Clock } from '../../icons';
import { cn, inputGroupRecipe, menuItemRecipe, menuPanelClasses } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/TimeList',
  component: TimeListRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TimeListRoot>;

export default meta;

// The DS TimeInput with its time dropdown: the field is the DateInput story's, the list is the
// menu panel under it, as DS TemporalCore/TimeDropdown draws it.
const control = 'relative';
const field = cn(
  inputGroupRecipe({ size: 'default' }),
  'w-180 gap-0.5 px-12',
  'not-data-disabled:hover:border-component-border-input-hover',
  'focus-within:ring-3 focus-within:border-border-strong-primary',
);
const icon = 'me-7 size-16 shrink-0 text-icon-secondary';
const segment = cn(
  'relative px-1 font-sans text-sm text-text-primary caret-transparent outline-none transition-all',
  'cursor-text hover:bg-states-primary-default-alt data-placeholder:text-text-secondary',
  'focus:bg-bg-fill-brand focus:text-text-primary-alt',
);
const literal = 'select-none whitespace-pre font-sans text-sm text-text-primary';
const listClasses = cn(
  menuPanelClasses,
  'absolute start-0 top-full z-50 mt-4 flex h-240 min-w-full flex-col gap-1 overflow-y-auto p-8',
);
const option = cn(
  menuItemRecipe({ variant: 'default' }),
  'gap-4 data-selected:bg-states-primary-active data-highlighted:bg-states-primary-hover',
);

const withEnglishPage: Decorator = Story => (
  <div lang='en-US' className='h-320'>
    <Story />
  </div>
);

const selectSegments = (state: DateInputState, _api: DateInputApi) => ({
  segments: state.segments,
  focused: state.focused,
});
const selectList = (state: TimeListState, api: TimeListApi) => ({
  anchor: api.anchorAttrs(state),
  options: api.options(state),
});

const renderOption = ({ value, label, selected }: ReturnType<TimeListApi['options']>[number]) => (
  <TimeListOption key={value} value={value} className={option}>
    <span className='flex-1'>{label}</span>
    {selected && <Check className='size-16 text-icon-primary' />}
  </TimeListOption>
);

/** The segments of the enclosing TimeInput root; the focused one names the list's highlight. */
function TimeField() {
  const view = useTimeInputState(selectSegments);
  const list = useTimeListState(selectList);
  if (!view) return null;
  const renderSegment = (item: DateInputSegmentData, index: number) =>
    item.editable ? (
      <TimeInputSegment
        key={item.type}
        type={item.type as EditableType}
        className={segment}
        {...(item.type === view.focused ? list?.anchor : undefined)}
      >
        {item.text}
      </TimeInputSegment>
    ) : (
      <TimeInputLiteral key={`literal-${index}`} index={index} className={literal}>
        {item.text}
      </TimeInputLiteral>
    );
  return (
    <>
      <Clock className={icon} />
      {view.segments.map(renderSegment)}
      <TimeInputHiddenInput />
    </>
  );
}

/** The options of the enclosing TimeList root. */
function Times() {
  const list = useTimeListState(selectList);
  return (
    <TimeListList aria-label='Time selection' className={listClasses}>
      {list?.options.map(renderOption)}
    </TimeListList>
  );
}

/**
 * Click the hour: the list opens on 09:00, the option closest to 09:05. Press Down Arrow, then
 * Enter: the field reads 09:30, and focus stays on the hour.
 */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('09:05');
  const handleChange = (next: string | null, _details: ChangeDetails) => setValue(next);
  const handlePick = (time: ISOTime) => setValue(time);
  return (
    <TimeListRoot value={value} step={30} onPick={handlePick}>
      <TimeListControl className={control} data-testid='time-list'>
        <TimeInputRoot
          className={field}
          aria-label='Alarm'
          hourCycle={24}
          value={value}
          onValueChange={handleChange}
        >
          <TimeField />
        </TimeInputRoot>
        <Times />
      </TimeListControl>
    </TimeListRoot>
  );
};
Basic.decorators = [withEnglishPage];

/** `hourCycle={12}` and `step={15}`: the list reads 12:00 AM, 12:15 AM… up to 11:45 PM. */
export const TwelveHour: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>(null);
  const handleChange = (next: string | null, _details: ChangeDetails) => setValue(next);
  const handlePick = (time: ISOTime) => setValue(time);
  return (
    <TimeListRoot value={value} step={15} hourCycle={12} onPick={handlePick}>
      <TimeListControl className={control} data-testid='time-list-12h'>
        <TimeInputRoot
          className={field}
          aria-label='Meeting'
          hourCycle={12}
          value={value}
          onValueChange={handleChange}
        >
          <TimeField />
        </TimeInputRoot>
        <Times />
      </TimeListControl>
    </TimeListRoot>
  );
};
TwelveHour.decorators = [withEnglishPage];
