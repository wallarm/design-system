import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../components/Button';
import * as DsCalendarStories from '../../components/Calendar/Calendar.stories';
import { VStack } from '../../components/Stack';
import { Calendar as CalendarIcon } from '../../icons/Calendar';
import {
  Calendar,
  CalendarBody,
  CalendarContent,
  CalendarGrids,
  type CalendarRangeValue,
  CalendarTrigger,
} from './index';

const DESCRIPTION = [
  'The lab Calendar (behaviors `calendar` and `popover` primitives) above, the DS `Calendar` story (Ark `DatePicker`) below, in the same state.',
  'Same look: a root `div[data-slot=calendar]`, the trigger in `div[data-slot=calendar-control]` (the popover is placed against it), a portaled content and the DS grid classes on the Ark `data-*` names.',
  'API differences (`calendar-api`): `mode` for `type`, ISO string values (`2025-01-15`, a range `[start, end | null]`), `onValueChange(value, details)`, `min` / `max`, `readOnly`, `month` / `defaultMonth` / `onMonthChange` for `focusedValue`, `allowUnavailable` for `disallowDisabledDatesInRange`.',
  'Named fixes: Space selects (OB-C2), a hover never moves focus (OB-C7), one local today (OB-C6), jump to today focuses the today day (OB-C17).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/Calendar',
  component: Calendar,
  subcomponents: { CalendarTrigger, CalendarContent, CalendarBody, CalendarGrids },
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
