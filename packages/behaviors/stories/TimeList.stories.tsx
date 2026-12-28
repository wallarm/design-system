import { useState } from 'react';

import type { ISOTime } from '@wallarm-org/behaviors';
import {
  DateInputHiddenInput,
  DateInputLiteral,
  DateInputRoot,
  DateInputSegment,
  DateInputSegments,
  TimeInputHiddenInput,
  TimeInputLiteral,
  TimeInputRoot,
  TimeInputSegment,
  TimeInputSegments,
  TimeListAnchor,
  TimeListControl,
  TimeListList,
  TimeListOption,
  TimeListRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Calendar, Check, Clock } from './icons';

const meta = {
  title: 'Behaviors/Primitives/TimeList',
  component: TimeListRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TimeListRoot>;

export default meta;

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
          <Clock />
          <TimeInputSegments>
            {(segment, index) =>
              segment.editable ? (
                <TimeListAnchor>
                  <TimeInputSegment type={segment.type}>{segment.text}</TimeInputSegment>
                </TimeListAnchor>
              ) : (
                <TimeInputLiteral index={index}>{segment.text}</TimeInputLiteral>
              )
            }
          </TimeInputSegments>
          <TimeInputHiddenInput />
        </TimeInputRoot>
        <TimeListList aria-label='Time selection'>
          {option => (
            <TimeListOption value={option.value}>
              {option.label}
              {option.selected && <Check />}
            </TimeListOption>
          )}
        </TimeListList>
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
          <Clock />
          <TimeInputSegments>
            {(segment, index) =>
              segment.editable ? (
                <TimeListAnchor>
                  <TimeInputSegment type={segment.type}>{segment.text}</TimeInputSegment>
                </TimeListAnchor>
              ) : (
                <TimeInputLiteral index={index}>{segment.text}</TimeInputLiteral>
              )
            }
          </TimeInputSegments>
          <TimeInputHiddenInput />
        </TimeInputRoot>
        <TimeListList aria-label='Time selection'>
          {option => (
            <TimeListOption value={option.value}>
              {option.label}
              {option.selected && <Check />}
            </TimeListOption>
          )}
        </TimeListList>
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
          <Calendar />
          <DateInputSegments>
            {(segment, index) =>
              segment.editable ? (
                <TimeListAnchor>
                  <DateInputSegment type={segment.type}>{segment.text}</DateInputSegment>
                </TimeListAnchor>
              ) : (
                <DateInputLiteral index={index}>{segment.text}</DateInputLiteral>
              )
            }
          </DateInputSegments>
          <DateInputHiddenInput />
        </DateInputRoot>
        <TimeListList aria-label='Time selection'>
          {option => (
            <TimeListOption value={option.value}>
              {option.label}
              {option.selected && <Check />}
            </TimeListOption>
          )}
        </TimeListList>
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
            <Clock />
            <TimeInputSegments>
              {(segment, index) =>
                segment.editable ? (
                  <TimeListAnchor>
                    <TimeInputSegment type={segment.type}>{segment.text}</TimeInputSegment>
                  </TimeListAnchor>
                ) : (
                  <TimeInputLiteral index={index}>{segment.text}</TimeInputLiteral>
                )
              }
            </TimeInputSegments>
            <TimeInputHiddenInput />
          </TimeInputRoot>
          <TimeListList aria-label='Time selection'>
            {option => (
              <TimeListOption value={option.value}>
                {option.label}
                {option.selected && <Check />}
              </TimeListOption>
            )}
          </TimeListList>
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
          <Clock />
          <TimeInputSegments>
            {(segment, index) =>
              segment.editable ? (
                <TimeListAnchor>
                  <TimeInputSegment type={segment.type}>{segment.text}</TimeInputSegment>
                </TimeListAnchor>
              ) : (
                <TimeInputLiteral index={index}>{segment.text}</TimeInputLiteral>
              )
            }
          </TimeInputSegments>
          <TimeInputHiddenInput />
        </TimeInputRoot>
        <TimeListList aria-label='Time selection'>
          {option => (
            <TimeListOption value={option.value}>
              {option.label}
              {option.selected && <Check />}
            </TimeListOption>
          )}
        </TimeListList>
      </TimeListControl>
    </TimeListRoot>
  );
};
