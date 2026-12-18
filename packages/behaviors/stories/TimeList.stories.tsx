import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  DateInputApi,
  DateInputSegmentData,
  DateInputState,
  EditableType,
  ISOTime,
  TimeListApi,
  TimeListState,
  TimeListOption as TimeOption,
} from '@wallarm-org/behaviors';
import {
  DateInputHiddenInput,
  DateInputLiteral,
  DateInputRoot,
  DateInputSegment,
  TimeInputHiddenInput,
  TimeInputLiteral,
  TimeInputRoot,
  TimeInputSegment,
  TimeListControl,
  TimeListList,
  TimeListOption,
  TimeListRoot,
  useDateInputState,
  useTimeInputState,
  useTimeListState,
} from '@wallarm-org/behaviors/react';
import { Calendar, Check, Clock } from './icons';

const meta = {
  title: 'Behaviors/Primitives/TimeList',
  component: TimeListRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TimeListRoot>;

export default meta;

const selectSegments = (state: DateInputState, _api: DateInputApi) => ({
  segments: state.segments,
  focused: state.focused,
});
const selectList = (state: TimeListState, api: TimeListApi) => ({
  anchor: api.anchorAttrs(state),
  options: api.options(state),
});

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
        {...(item.type === view.focused ? list?.anchor : undefined)}
      >
        {item.text}
      </TimeInputSegment>
    ) : (
      <TimeInputLiteral key={`literal-${index}`} index={index}>
        {item.text}
      </TimeInputLiteral>
    );
  return (
    <>
      <Clock />
      {view.segments.map(renderSegment)}
      <TimeInputHiddenInput />
    </>
  );
}

/** The same for a DateInput root: the list names its highlight from a date segment too. */
function DateTimeField() {
  const view = useDateInputState(selectSegments);
  const list = useTimeListState(selectList);
  if (!view) return null;
  const renderSegment = (item: DateInputSegmentData, index: number) =>
    item.editable ? (
      <DateInputSegment
        key={item.type}
        type={item.type as EditableType}
        {...(item.type === view.focused ? list?.anchor : undefined)}
      >
        {item.text}
      </DateInputSegment>
    ) : (
      <DateInputLiteral key={`literal-${index}`} index={index}>
        {item.text}
      </DateInputLiteral>
    );
  return (
    <>
      <Calendar />
      {view.segments.map(renderSegment)}
      <DateInputHiddenInput />
    </>
  );
}

/** The options of the enclosing TimeList root. */
function Times() {
  const list = useTimeListState(selectList);
  const renderOption = ({ value, label, selected }: TimeOption) => (
    <TimeListOption key={value} value={value}>
      {label}
      {selected && <Check />}
    </TimeListOption>
  );
  return <TimeListList aria-label='Time selection'>{list?.options.map(renderOption)}</TimeListList>;
}

/**
 * Click the hour: the list opens on 09:00, the option closest to 09:05. Press Down Arrow, then
 * Enter: the field reads 09:30, and focus stays on the hour.
 */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('09:05');
  const handleChange = (next: string | null) => setValue(next);
  const handlePick = (time: ISOTime) => setValue(time);
  return (
    <TimeListRoot value={value} step={30} onPick={handlePick}>
      <TimeListControl data-testid='time-list'>
        <TimeInputRoot
          locale='en-US'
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

/** `hourCycle={12}`: the list reads 12:00 AM, 12:30 AM… up to 11:30 PM; the values stay `HH:mm`. */
export const TwelveHour: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>(null);
  const handleChange = (next: string | null) => setValue(next);
  const handlePick = (time: ISOTime) => setValue(time);
  return (
    <TimeListRoot value={value} step={30} hourCycle={12} onPick={handlePick}>
      <TimeListControl data-testid='time-list-12h'>
        <TimeInputRoot
          locale='en-US'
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

/** Under a date and time input. `onPick` hands over the time alone; the story keeps the date: pick 14:00 and the field reads 07/08/2026, 14:00. */
export const DateAndTime: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('2026-07-08T09:00');
  const handleChange = (next: string | null) => setValue(next);
  const handlePick = (time: ISOTime) => setValue(`${value?.slice(0, 10) ?? '2026-07-08'}T${time}`);
  return (
    <TimeListRoot value={value} step={60} onPick={handlePick}>
      <TimeListControl data-testid='time-list'>
        <DateInputRoot
          locale='en-US'
          aria-label='Starts'
          granularity='minute'
          hourCycle={24}
          value={value}
          onValueChange={handleChange}
        >
          <DateTimeField />
        </DateInputRoot>
        <Times />
      </TimeListControl>
    </TimeListRoot>
  );
};

/**
 * The page owns the open state and prints it with the reason. Click the hour: open, by
 * `trigger-focus`. Press Escape: closed, by `escape-key`. Press Enter: open again, by
 * `trigger-press`.
 */
export const ControlledOpen: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('12:00');
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('none');
  const handleChange = (next: string | null) => setValue(next);
  const handlePick = (time: ISOTime) => setValue(time);
  const handleOpenChange = (next: boolean, details: { reason: string }) => {
    setOpen(next);
    setReason(details.reason);
  };
  return (
    <>
      <p data-testid='time-list-open'>
        Open: {String(open)}, by {reason}
      </p>
      <TimeListRoot value={value} open={open} onOpenChange={handleOpenChange} onPick={handlePick}>
        <TimeListControl data-testid='time-list'>
          <TimeInputRoot
            locale='en-US'
            aria-label='Lunch'
            hourCycle={24}
            value={value}
            onValueChange={handleChange}
          >
            <TimeField />
          </TimeInputRoot>
          <Times />
        </TimeListControl>
      </TimeListRoot>
    </>
  );
};

/** `disabled` on the list: focus in the field opens nothing, and the segments still take typing. */
export const Disabled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('18:30');
  const handleChange = (next: string | null) => setValue(next);
  return (
    <TimeListRoot value={value} disabled>
      <TimeListControl data-testid='time-list'>
        <TimeInputRoot
          locale='en-US'
          aria-label='Reminder'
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
