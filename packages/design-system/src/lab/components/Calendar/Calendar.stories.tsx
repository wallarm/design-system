import { useState } from 'react';
import type { DatePicker } from '@ark-ui/react';
import { getLocalTimeZone, today } from '@internationalized/date';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { addDays, addMonths, weekday } from '@wallarm-org/behaviors';
import { Button } from '../../../components/Button';
import { VStack } from '../../../components/Stack';
import { Calendar as CalendarIcon } from '../../../icons/Calendar';
import * as DS from '../../../index';
import {
  Calendar,
  CalendarApplyButton,
  CalendarBody,
  CalendarContent,
  CalendarFooter,
  CalendarFooterControls,
  CalendarGrids,
  CalendarInputHeader,
  CalendarKeyboardHints,
  CalendarPresetItem,
  CalendarPresets,
  type CalendarRangeValue,
  CalendarResetButton,
  CalendarTrigger,
  DEFAULT_RANGE_PRESETS,
} from './index';

const DESCRIPTION = [
  'The lab Calendar (behaviors `calendar` and `popover` primitives) above, the DS `Calendar` story (Ark `DatePicker`) below, in the same state.',
  'Same look: a root `div[data-slot=calendar]`, the trigger in `div[data-slot=calendar-control]` (the popover is placed against it), a portaled content and the DS grid classes on the Ark `data-*` names.',
  'API differences (`calendar-api`): `mode` for `type`, ISO string values (`2025-01-15`, a range `[start, end | null]`), `onValueChange(value, details)`, `min` / `max`, `readOnly`, `month` / `defaultMonth` / `onMonthChange` for `focusedValue`, `allowUnavailable` for `disallowDisabledDatesInRange`.',
  'Named fixes: Space selects (OB-C2), a hover never moves focus (OB-C7), one local today (OB-C6), jump to today focuses the today day (OB-C17), Reset focuses the today day (OB-C16), Apply returns focus to the trigger (OB-C14), `allowUnavailable={false}` works uncontrolled (OB-C5).',
  'Presets are read from today at the press (OB-C8) and their keys answer only while focus is in the calendar, never with a modifier or in a field (OB-C9); the input header is lab DateInputs and a half-typed field writes nothing.',
  'The read-only stories start closed (the DS ones open by `defaultOpen`). Inline is lab-only: a Calendar with no `CalendarContent` renders in place.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Calendar',
  component: Calendar,
  subcomponents: {
    CalendarTrigger,
    CalendarContent,
    CalendarBody,
    CalendarPresets,
    CalendarPresetItem,
    CalendarInputHeader,
    CalendarGrids,
    CalendarFooter,
    CalendarFooterControls,
    CalendarKeyboardHints,
    CalendarResetButton,
    CalendarApplyButton,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Calendar>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

const RANGE: CalendarRangeValue = ['2025-01-15', '2025-02-10'];
const READONLY_RANGE: CalendarRangeValue = ['2025-01-10', '2025-01-20'];

const READONLY_PRESETS_RANGE: CalendarRangeValue = ['2025-01-05', '2025-01-15'];

const isWeekend = (date: string) => [0, 6].includes(weekday(date));

// SingleCustomPresets: values are functions of today, read at the press (no date at module load).
const sameDay = (today: string) => today;
const tomorrow = (today: string) => addDays(today, 1);
const nextWeek = (today: string) => addDays(today, 7);
const nextMonth = (today: string) => addMonths(today, 1);

const rangeLabel = (value: CalendarRangeValue | null) => {
  if (!value) return 'Select date range';
  const [start, end] = value;
  return end === null ? start : `${start} - ${end}`;
};

/** One date. */
export const Single: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' closeOnSelect={false}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: Single (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar type='single' closeOnSelect={false}>
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarBody>
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

type DateValue = DatePicker.DateValue;

const createDate = (year: number, month: number, day: number) =>
  today(getLocalTimeZone()).set({ year, month, day }) as unknown as DateValue;

/** A start and an end over two months. */
export const Range: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' mode='range' closeOnSelect={false} defaultValue={RANGE}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date range
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: Range (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar
        type='range'
        closeOnSelect={false}
        defaultValue={[createDate(2025, 1, 15), createDate(2025, 2, 10)]}
      >
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date range
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarBody>
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** The DS default range presets beside the grids; keys answer while focus is inside. */
export const RangeWithPresets: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' mode='range' closeOnSelect={false}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date range
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarPresets presets={DEFAULT_RANGE_PRESETS} />
          <CalendarBody>
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: RangeWithPresets (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar type='range' closeOnSelect={false}>
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date range
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarPresets presets={DS.DEFAULT_RANGE_PRESETS} />
          <DS.CalendarBody>
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** A typed start and end above the grids (lab DateInputs). */
export const RangeWithInput: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' mode='range' closeOnSelect={false}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date range
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarInputHeader />
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: RangeWithInput (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar type='range' closeOnSelect={false}>
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date range
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarBody>
            <DS.CalendarInputHeader />
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** Reset and Apply under the grids: a deliberate commit. */
export const RangeWithFooter: Story = () => {
  const [value, setValue] = useState<CalendarRangeValue | null>(null);
  const handleReset = () => setValue(null);
  // DS: RangeWithFooter (from components/Calendar/Calendar.stories.tsx)
  const [dsValue, setDsValue] = useState<DateValue[]>([]);
  const handleDsValue = () => setDsValue([]);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Calendar data-testid='calendar' mode='range' value={value} onValueChange={setValue}>
          <CalendarTrigger>
            <Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              Select date range
            </Button>
          </CalendarTrigger>
          <CalendarContent>
            <CalendarBody>
              <CalendarGrids />
              <CalendarFooter>
                <CalendarKeyboardHints />
                <CalendarFooterControls>
                  <CalendarResetButton onClick={handleReset} />
                  <CalendarApplyButton />
                </CalendarFooterControls>
              </CalendarFooter>
            </CalendarBody>
          </CalendarContent>
        </Calendar>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Calendar type='range' value={dsValue} onChange={setDsValue}>
          <DS.CalendarTrigger>
            <DS.Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              Select date range
            </DS.Button>
          </DS.CalendarTrigger>
          <DS.CalendarContent>
            <DS.CalendarBody>
              <DS.CalendarGrids />
              <DS.CalendarFooter>
                <DS.CalendarKeyboardHints />
                <DS.CalendarFooterControls>
                  <DS.CalendarResetButton onClick={handleDsValue} />
                  <DS.CalendarApplyButton />
                </DS.CalendarFooterControls>
              </DS.CalendarFooter>
            </DS.CalendarBody>
          </DS.CalendarContent>
        </DS.Calendar>
      </div>
    </DS.VStack>
  );
};

/** Presets, the input header and the footer together: the filter-bar shape. */
export const RangeFullFeatured: Story = () => {
  const [value, setValue] = useState<CalendarRangeValue | null>(null);
  const handleReset = () => setValue(null);
  // DS: RangeFullFeatured (from components/Calendar/Calendar.stories.tsx)
  const [dsValue, setDsValue] = useState<DateValue[]>([]);
  const handleDsValue = () => setDsValue([]);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Calendar data-testid='calendar' mode='range' value={value} onValueChange={setValue}>
          <CalendarTrigger>
            <Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              Select date range
            </Button>
          </CalendarTrigger>
          <CalendarContent>
            <CalendarPresets presets={DEFAULT_RANGE_PRESETS} />
            <CalendarBody>
              <CalendarInputHeader />
              <CalendarGrids />
              <CalendarFooter>
                <CalendarKeyboardHints />
                <CalendarFooterControls>
                  <CalendarResetButton onClick={handleReset} />
                  <CalendarApplyButton />
                </CalendarFooterControls>
              </CalendarFooter>
            </CalendarBody>
          </CalendarContent>
        </Calendar>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Calendar type='range' value={dsValue} onChange={setDsValue}>
          <DS.CalendarTrigger>
            <DS.Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              Select date range
            </DS.Button>
          </DS.CalendarTrigger>
          <DS.CalendarContent>
            <DS.CalendarPresets presets={DS.DEFAULT_RANGE_PRESETS} />
            <DS.CalendarBody>
              <DS.CalendarInputHeader />
              <DS.CalendarGrids />
              <DS.CalendarFooter>
                <DS.CalendarKeyboardHints />
                <DS.CalendarFooterControls>
                  <DS.CalendarResetButton onClick={handleDsValue} />
                  <DS.CalendarApplyButton />
                </DS.CalendarFooterControls>
              </DS.CalendarFooter>
            </DS.CalendarBody>
          </DS.CalendarContent>
        </DS.Calendar>
      </div>
    </DS.VStack>
  );
};

/** The typed header on a single calendar. */
export const SingleWithInput: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' closeOnSelect={false}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarInputHeader />
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: SingleWithInput (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar type='single' closeOnSelect={false}>
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarBody>
            <DS.CalendarInputHeader />
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** A date and a time: the header goes to the minute with the time list; a grid pick keeps the time. */
export const SingleWithDateTime: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' showTime closeOnSelect={false}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date and time
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarInputHeader />
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: SingleWithDateTime (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar type='single' showTime closeOnSelect={false}>
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date and time
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarBody>
            <DS.CalendarInputHeader />
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** The DS default single presets (today, yesterday, first of the month…). */
export const SingleWithPresets: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' closeOnSelect={false}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarPresets />
          <CalendarBody>
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: SingleWithPresets (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar type='single' closeOnSelect={false}>
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarPresets />
          <DS.CalendarBody>
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** Weekends can't be picked: struck through, still focusable. */
export const RangeWithDisabledDates: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar
        data-testid='calendar'
        mode='range'
        closeOnSelect={false}
        isDateUnavailable={isWeekend}
      >
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date range (weekends disabled)
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: RangeWithDisabledDates (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar
        type='range'
        closeOnSelect={false}
        isDateUnavailable={date => {
          const dayOfWeek = new Date(date.year, date.month - 1, date.day).getDay();
          return dayOfWeek === 0 || dayOfWeek === 6;
        }}
      >
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            Select date range (weekends disabled)
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarBody>
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** A range can't span a weekend; uncontrolled works too (OB-C5), the DS story needs control. */
export const RangeDisallowDisabled: Story = () => {
  // DS: RangeDisallowDisabled (from components/Calendar/Calendar.stories.tsx)
  const [value, setValue] = useState<DateValue[]>([]);
  const dsIsWeekend = (date: DateValue) => {
    const dayOfWeek = new Date(date.year, date.month - 1, date.day).getDay();
    return dayOfWeek === 0 || dayOfWeek === 6;
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Calendar
          data-testid='calendar'
          mode='range'
          closeOnSelect={false}
          isDateUnavailable={isWeekend}
          allowUnavailable={false}
        >
          <CalendarTrigger>
            <Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              Range cannot span weekends
            </Button>
          </CalendarTrigger>
          <CalendarContent>
            <CalendarBody>
              <CalendarGrids />
            </CalendarBody>
          </CalendarContent>
        </Calendar>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Calendar
          type='range'
          closeOnSelect={false}
          value={value}
          onChange={setValue}
          isDateUnavailable={dsIsWeekend}
          disallowDisabledDatesInRange
        >
          <DS.CalendarTrigger>
            <DS.Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              Range cannot span weekends
            </DS.Button>
          </DS.CalendarTrigger>
          <DS.CalendarContent>
            <DS.CalendarBody>
              <DS.CalendarGrids />
            </DS.CalendarBody>
          </DS.CalendarContent>
        </DS.Calendar>
      </div>
    </DS.VStack>
  );
};

/** Value and open owned by the story; the label reads the ISO strings. */
export const RangeControlled: Story = () => {
  const [value, setValue] = useState<CalendarRangeValue | null>(null);
  const [open, setOpen] = useState(false);
  const handleReset = () => setValue(null);
  const handleApply = () => setOpen(false);
  // DS: RangeControlled (from components/Calendar/Calendar.stories.tsx)
  const [dsValue, setDsValue] = useState<DateValue[]>([]);
  const [dsOpen, setDsOpen] = useState(false);
  const getButtonLabel = () => {
    if (!dsValue || dsValue.length === 0 || !dsValue[0]) return 'Select date range';
    if (dsValue.length === 1 || !dsValue[1]) return dsValue[0].toString();
    return `${dsValue[0].toString()} - ${dsValue[1].toString()}`;
  };
  const handleDsValue = () => setDsValue([]);
  const handleDsOpen = () => setDsOpen(false);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Calendar
          data-testid='calendar'
          mode='range'
          value={value}
          onValueChange={setValue}
          open={open}
          onOpenChange={setOpen}
        >
          <CalendarTrigger>
            <Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              {rangeLabel(value)}
            </Button>
          </CalendarTrigger>
          <CalendarContent>
            <CalendarPresets presets={DEFAULT_RANGE_PRESETS} />
            <CalendarBody>
              <CalendarInputHeader />
              <CalendarGrids />
              <CalendarFooter>
                <CalendarKeyboardHints />
                <CalendarFooterControls>
                  <CalendarResetButton onClick={handleReset} />
                  <CalendarApplyButton onClick={handleApply} />
                </CalendarFooterControls>
              </CalendarFooter>
            </CalendarBody>
          </CalendarContent>
        </Calendar>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Calendar
          type='range'
          value={dsValue}
          onChange={setDsValue}
          open={dsOpen}
          onOpenChange={setDsOpen}
        >
          <DS.CalendarTrigger>
            <DS.Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              {getButtonLabel()}
            </DS.Button>
          </DS.CalendarTrigger>
          <DS.CalendarContent>
            <DS.CalendarPresets presets={DS.DEFAULT_RANGE_PRESETS} />
            <DS.CalendarBody>
              <DS.CalendarInputHeader />
              <DS.CalendarGrids />
              <DS.CalendarFooter>
                <DS.CalendarKeyboardHints />
                <DS.CalendarFooterControls>
                  <DS.CalendarResetButton onClick={handleDsValue} />
                  <DS.CalendarApplyButton onClick={handleDsOpen} />
                </DS.CalendarFooterControls>
              </DS.CalendarFooter>
            </DS.CalendarBody>
          </DS.CalendarContent>
        </DS.Calendar>
      </div>
    </DS.VStack>
  );
};

/** Your own items; their values are functions of today. Children items register no keys (DS). */
export const SingleCustomPresets: Story = () => {
  // DS: SingleCustomPresets (from components/Calendar/Calendar.stories.tsx)
  const now = today(getLocalTimeZone()) as unknown as DateValue;

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Calendar data-testid='calendar' closeOnSelect={false}>
          <CalendarTrigger>
            <Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              Select date
            </Button>
          </CalendarTrigger>
          <CalendarContent>
            <CalendarPresets>
              <CalendarPresetItem label='Today' value={sameDay} shortcut='T' />
              <CalendarPresetItem label='Tomorrow' value={tomorrow} shortcut='O' />
              <CalendarPresetItem label='Next Week' value={nextWeek} shortcut='W' />
              <CalendarPresetItem label='Next Month' value={nextMonth} shortcut='M' />
            </CalendarPresets>
            <CalendarBody>
              <CalendarGrids />
            </CalendarBody>
          </CalendarContent>
        </Calendar>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Calendar type='single' closeOnSelect={false}>
          <DS.CalendarTrigger>
            <DS.Button variant='outline' color='neutral'>
              <CalendarIcon size='sm' />
              Select date
            </DS.Button>
          </DS.CalendarTrigger>
          <DS.CalendarContent>
            <DS.CalendarPresets>
              <DS.CalendarPresetItem label='Today' value={[now]} shortcut='T' />
              <DS.CalendarPresetItem
                label='Tomorrow'
                value={[
                  createDate(
                    new Date().getFullYear(),
                    new Date().getMonth() + 1,
                    new Date().getDate() + 1,
                  ),
                ]}
                shortcut='O'
              />
              <DS.CalendarPresetItem
                label='Next Week'
                value={[
                  createDate(
                    new Date().getFullYear(),
                    new Date().getMonth() + 1,
                    new Date().getDate() + 7,
                  ),
                ]}
                shortcut='W'
              />
              <DS.CalendarPresetItem
                label='Next Month'
                value={[
                  createDate(
                    new Date().getFullYear(),
                    new Date().getMonth() + 2,
                    new Date().getDate(),
                  ),
                ]}
                shortcut='M'
              />
            </DS.CalendarPresets>
            <DS.CalendarBody>
              <DS.CalendarGrids />
            </DS.CalendarBody>
          </DS.CalendarContent>
        </DS.Calendar>
      </div>
    </DS.VStack>
  );
};

/** A range shown, not editable. Starts closed (the DS story opens by default). */
export const RangeReadonly: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' mode='range' readOnly defaultValue={READONLY_RANGE}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            View date range
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: RangeReadonly (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar
        type='range'
        readonly
        defaultOpen
        defaultValue={[createDate(2025, 1, 10), createDate(2025, 1, 20)]}
      >
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            View date range
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarBody>
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** Presets shown but disabled. Starts closed (the DS story opens by default). */
export const RangeReadonlyWithPresets: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' mode='range' readOnly defaultValue={READONLY_PRESETS_RANGE}>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            View date range
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarPresets presets={DEFAULT_RANGE_PRESETS} />
          <CalendarBody>
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: RangeReadonlyWithPresets (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar
        type='range'
        readonly
        defaultOpen
        defaultValue={[createDate(2025, 1, 5), createDate(2025, 1, 15)]}
      >
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            View date range
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarPresets presets={DS.DEFAULT_RANGE_PRESETS} />
          <DS.CalendarBody>
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/** One date shown, not editable. Starts closed (the DS story opens by default). */
export const SingleReadonly: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Calendar data-testid='calendar' readOnly defaultValue='2025-01-15'>
        <CalendarTrigger>
          <Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            View date
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarBody>
            <CalendarGrids />
          </CalendarBody>
        </CalendarContent>
      </Calendar>
    </div>
    {/* DS: SingleReadonly (from components/Calendar/Calendar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Calendar type='single' readonly defaultOpen defaultValue={[createDate(2025, 1, 15)]}>
        <DS.CalendarTrigger>
          <DS.Button variant='outline' color='neutral'>
            <CalendarIcon size='sm' />
            View date
          </DS.Button>
        </DS.CalendarTrigger>
        <DS.CalendarContent>
          <DS.CalendarBody>
            <DS.CalendarGrids />
          </DS.CalendarBody>
        </DS.CalendarContent>
      </DS.Calendar>
    </div>
  </DS.VStack>
);

/**
 * Lab only: no `CalendarContent`, so the calendar renders in place (FilterInput's date menu). The
 * value, month and focus live on the root; Apply calls its `onClick` and closes nothing.
 */
export const Inline: Story = () => (
  <div data-testid='lab'>
    <p className={label}>Lab (no DS story)</p>
    <Calendar data-testid='calendar' mode='range' defaultMonth='2025-01' closeOnSelect={false}>
      <CalendarBody className='border border-border-primary-light rounded-12'>
        <CalendarGrids />
        <CalendarFooter>
          <CalendarKeyboardHints />
          <CalendarFooterControls>
            <CalendarResetButton />
            <CalendarApplyButton />
          </CalendarFooterControls>
        </CalendarFooter>
      </CalendarBody>
    </Calendar>
  </div>
);
