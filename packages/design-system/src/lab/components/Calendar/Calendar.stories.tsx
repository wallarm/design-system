import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { addDays, addMonths, weekday } from '@wallarm-org/behaviors';
import { Button } from '../../../components/Button';
import * as DsCalendarStories from '../../../components/Calendar/Calendar.stories';
import { VStack } from '../../../components/Stack';
import { Calendar as CalendarIcon } from '../../../icons/Calendar';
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

// The DS stories, rendered as components below the lab version.
const Ds = DsCalendarStories as unknown as Record<
  Exclude<keyof typeof DsCalendarStories, 'default'>,
  FC
>;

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
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Single />
    </div>
  </VStack>
);

/** A start and an end over two months. */
export const Range: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Range />
    </div>
  </VStack>
);

/** The DS default range presets beside the grids; keys answer while focus is inside. */
export const RangeWithPresets: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.RangeWithPresets />
    </div>
  </VStack>
);

/** A typed start and end above the grids (lab DateInputs). */
export const RangeWithInput: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.RangeWithInput />
    </div>
  </VStack>
);

/** Reset and Apply under the grids: a deliberate commit. */
export const RangeWithFooter: Story = () => {
  const [value, setValue] = useState<CalendarRangeValue | null>(null);
  const handleReset = () => setValue(null);

  return (
    <VStack gap={32}>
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
        <Ds.RangeWithFooter />
      </div>
    </VStack>
  );
};

/** Presets, the input header and the footer together: the filter-bar shape. */
export const RangeFullFeatured: Story = () => {
  const [value, setValue] = useState<CalendarRangeValue | null>(null);
  const handleReset = () => setValue(null);

  return (
    <VStack gap={32}>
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
        <Ds.RangeFullFeatured />
      </div>
    </VStack>
  );
};

/** The typed header on a single calendar. */
export const SingleWithInput: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.SingleWithInput />
    </div>
  </VStack>
);

/** A date and a time: the header goes to the minute with the time list; a grid pick keeps the time. */
export const SingleWithDateTime: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.SingleWithDateTime />
    </div>
  </VStack>
);

/** The DS default single presets (today, yesterday, first of the month…). */
export const SingleWithPresets: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.SingleWithPresets />
    </div>
  </VStack>
);

/** Weekends can't be picked: struck through, still focusable. */
export const RangeWithDisabledDates: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.RangeWithDisabledDates />
    </div>
  </VStack>
);

/** A range can't span a weekend; uncontrolled works too (OB-C5), the DS story needs control. */
export const RangeDisallowDisabled: Story = () => (
  <VStack gap={32}>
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
      <Ds.RangeDisallowDisabled />
    </div>
  </VStack>
);

/** Value and open owned by the story; the label reads the ISO strings. */
export const RangeControlled: Story = () => {
  const [value, setValue] = useState<CalendarRangeValue | null>(null);
  const [open, setOpen] = useState(false);
  const handleReset = () => setValue(null);
  const handleApply = () => setOpen(false);

  return (
    <VStack gap={32}>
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
        <Ds.RangeControlled />
      </div>
    </VStack>
  );
};

/** Your own items; their values are functions of today. Children items register no keys (DS). */
export const SingleCustomPresets: Story = () => (
  <VStack gap={32}>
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
      <Ds.SingleCustomPresets />
    </div>
  </VStack>
);

/** A range shown, not editable. Starts closed (the DS story opens by default). */
export const RangeReadonly: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.RangeReadonly />
    </div>
  </VStack>
);

/** Presets shown but disabled. Starts closed (the DS story opens by default). */
export const RangeReadonlyWithPresets: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.RangeReadonlyWithPresets />
    </div>
  </VStack>
);

/** One date shown, not editable. Starts closed (the DS story opens by default). */
export const SingleReadonly: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.SingleReadonly />
    </div>
  </VStack>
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
