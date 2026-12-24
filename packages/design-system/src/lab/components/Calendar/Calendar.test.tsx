// The lab Calendar (root, trigger, content, grids) against DS Calendar on Ark: the DS unit tests of
// these parts by test id, the Calendar.e2e.ts scenarios, the recon calendar.md §6 rows P2–P8, P11
// and P13 as jsdom tests, the named fixes (spec §4 calendar-api) and the public API; the footer
// (DS Calendar.test.tsx:69-158 on Apply / Reset, P10), the inline mode and lookParity against the
// DS stories. Presets and the input header are Task 14.
import { type FC, type MouseEventHandler, type ReactNode, type RefObject, useEffect } from 'react';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { type ChangeDetails, weekday } from '@wallarm-org/behaviors';

import { Button } from '../../../components/Button';
import type { CalendarProps as DsCalendarProps } from '../../../components/Calendar/Calendar';
import * as DsStories from '../../../components/Calendar/Calendar.stories';
import type { CalendarApplyButtonProps as DsApplyProps } from '../../../components/Calendar/CalendarApplyButton';
import type { CalendarFooterProps as DsFooterProps } from '../../../components/Calendar/CalendarFooter';
import type { CalendarFooterControlsProps as DsFooterControlsProps } from '../../../components/Calendar/CalendarFooterControls';
import type { CalendarKeyboardHintsProps as DsKeyboardHintsProps } from '../../../components/Calendar/CalendarKeyboardHints';
import type { CalendarPresetItemProps as DsPresetItemProps } from '../../../components/Calendar/CalendarPresetItem';
import type { CalendarPresetsProps as DsPresetsProps } from '../../../components/Calendar/CalendarPresets';
import type { CalendarResetButtonProps as DsResetProps } from '../../../components/Calendar/CalendarResetButton';
import type { DateRangePreset as DsDateRangePreset } from '../../../components/Calendar/types';
import { DateFormatProvider } from '../../../components/DateFormatProvider/DateFormatProvider';
import { Calendar as CalendarIcon } from '../../../icons/Calendar';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import { defined, ofType, query } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import type { Assignable, Equals, HasKey } from '../../testing/typeEquals';
import { DateInput } from '../DateInput';
import * as LabStories from './Calendar.stories';
import { useCalendarContext } from './CalendarContext';
import * as LabIndex from './index';
import {
  Calendar,
  CalendarApplyButton,
  type CalendarApplyButtonProps,
  CalendarBody,
  CalendarContent,
  CalendarFooter,
  CalendarFooterControls,
  type CalendarFooterControlsProps,
  type CalendarFooterProps,
  CalendarGrids,
  CalendarInputHeader,
  type CalendarInputHeaderProps,
  CalendarKeyboardHints,
  type CalendarKeyboardHintsProps,
  type CalendarMode,
  type CalendarMonthChangeDetails,
  type CalendarMonthChangeReason,
  type CalendarOpenChangeDetails,
  type CalendarOpenChangeReason,
  CalendarPresetItem,
  type CalendarPresetItemProps,
  CalendarPresets,
  type CalendarPresetsProps,
  type CalendarProps,
  type CalendarRangeProps,
  type CalendarRangeValue,
  CalendarResetButton,
  type CalendarResetButtonProps,
  type CalendarSingleProps,
  CalendarTrigger,
  type CalendarValueChangeDetails,
  type CalendarValueChangeReason,
  type DateRangePreset,
  DEFAULT_RANGE_PRESETS,
  type DEFAULT_SINGLE_PRESETS,
  type PresetConfig,
} from './index';

type SingleFixture = Omit<CalendarSingleProps, 'children'> & { extra?: ReactNode };
type RangeFixture = Omit<CalendarRangeProps, 'children' | 'mode'>;

const parts = (extra?: ReactNode) => (
  <>
    <CalendarTrigger>
      <Button>Open</Button>
    </CalendarTrigger>
    <CalendarContent>
      <CalendarBody>
        {extra}
        <CalendarGrids />
      </CalendarBody>
    </CalendarContent>
  </>
);
const Single = ({ extra, ...props }: SingleFixture) => (
  <Calendar data-testid='cal' {...props}>
    {parts(extra)}
  </Calendar>
);
const Range = (props: RangeFixture) => (
  <Calendar data-testid='cal' mode='range' {...props}>
    {parts()}
  </Calendar>
);

const trigger = () => screen.getByTestId('cal--trigger');
const content = () => screen.queryByTestId('cal--content');
const day = (date: string) => {
  const found = screen
    .getAllByTestId('cal--day')
    .find(el => el.getAttribute('data-value') === date);
  if (!found) throw new Error(`no day trigger for ${date}`);
  return found;
};
const cell = (date: string) => ofType(day(date).parentElement, HTMLElement, 'cell');
const grids = () => screen.getAllByTestId('cal--grid').map(grid => grid.getAttribute('aria-label'));
const active = () => document.activeElement?.getAttribute('data-value') ?? null;
const stops = () =>
  screen.queryAllByTestId('cal--day').filter(el => el.getAttribute('tabindex') === '0');
const reasonOf = (details: unknown) =>
  typeof details === 'object' && details !== null && 'reason' in details
    ? details.reason
    : undefined;
const calls = (fn: { mock: { calls: unknown[][] } }) =>
  fn.mock.calls.map(([value, details]) => [value, reasonOf(details)]);
// rAF is not faked: one frame for the open focus, then a task for a focus a mount schedules.
const frame = () =>
  act(() => new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve))));
const user = () => userEvent.setup();
async function open() {
  await user().click(trigger());
  await frame();
}
const hover = (date: string) => fireEvent.pointerMove(day(date), { pointerType: 'mouse' });

beforeEach(() => {
  rs.useFakeTimers({ toFake: ['Date'] });
  rs.setSystemTime(new Date('2026-07-08T12:00:00'));
});

afterEach(() => {
  rs.useRealTimers();
});

describe('Attribute pass-through (DS Calendar.test.tsx)', () => {
  it('forwards data-analytics-id to the CalendarTrigger child via asChild', () => {
    render(
      <Calendar closeOnSelect={false}>
        <CalendarTrigger>
          <Button data-testid='trigger' data-analytics-id='OPEN_CALENDAR'>
            Open
          </Button>
        </CalendarTrigger>
        <CalendarContent>
          <CalendarGrids />
        </CalendarContent>
      </Calendar>,
    );
    const button = screen.getByTestId('trigger');
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('data-analytics-id', 'OPEN_CALENDAR');
  });

  it('does not expose per-day analytics ids; day cells are dynamic (documented gap)', async () => {
    render(<Single closeOnSelect={false} />);
    await open();
    const days = screen.getAllByTestId('cal--day');
    expect(screen.getAllByRole('gridcell').length).toBeGreaterThan(0);
    expect(days.length).toBe(31);
    for (const el of days) expect(el).not.toHaveAttribute('data-analytics-id');
  });

  it('showTime: a grid pick keeps the time of the value (2026-06-15T14:30 → the 20th at 14:30)', async () => {
    const onValueChange = rs.fn();
    render(
      <Single
        showTime
        defaultOpen
        closeOnSelect={false}
        value='2026-06-15T14:30'
        onValueChange={onValueChange}
      />,
    );
    await frame();
    await user().click(day('2026-06-20'));
    expect(calls(onValueChange)).toEqual([['2026-06-20T14:30', 'item-press']]);
  });
});

describe('Calendar.e2e.ts scenarios (by test id)', () => {
  it('opens the popover when the trigger is clicked', async () => {
    render(<Single closeOnSelect={false} />);
    expect(content()).toBeNull();
    await open();
    expect(content()).toBeVisible();
  });

  it('a11y: the read-only content holds the month and year of its value', async () => {
    render(<Single readOnly defaultValue='2025-01-15' />);
    await open();
    expect(content()).toHaveTextContent('January');
    expect(content()).toHaveTextContent('2025');
  });
});

describe('Structure', () => {
  it('one root div[data-slot=calendar] with data-state, data-empty, data-readonly; the trigger sits in the control', async () => {
    const { container, rerender } = render(<Single closeOnSelect={false} />);
    const control = ofType(trigger().parentElement, HTMLElement, 'control');
    const root = ofType(control.parentElement, HTMLElement, 'root');
    expect(root.parentElement).toBe(container);
    expect(root).toHaveAttribute('data-slot', 'calendar');
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveAttribute('data-state', 'closed');
    expect(root).toHaveAttribute('data-empty', '');
    expect(root).not.toHaveAttribute('data-readonly');
    expect(control.tagName).toBe('DIV');
    expect(control).toHaveAttribute('data-slot', 'calendar-control');
    await open();
    expect(root).toHaveAttribute('data-state', 'open');
    rerender(<Single closeOnSelect={false} readOnly defaultValue='2026-07-01' />);
    expect(root).toHaveAttribute('data-readonly', '');
  });

  it('the content is placed against the control, not the trigger (Zag getControlEl)', async () => {
    render(<Single closeOnSelect={false} />);
    const control = ofType(trigger().parentElement, HTMLElement, 'control');
    const measured = rs.spyOn(control, 'getBoundingClientRect');
    const button = rs.spyOn(trigger(), 'getBoundingClientRect');
    await open();
    expect(measured).toHaveBeenCalled();
    expect(button).not.toHaveBeenCalled();
  });

  it('the popover is a named dialog', async () => {
    render(<Single />);
    await open();
    expect(content()).toHaveAccessibleName('Calendar');
  });

  it('containerRef (lab-internal) is the content while open, else the root div', async () => {
    let container: RefObject<HTMLElement | null> | undefined;
    const Probe = () => {
      const ref = useCalendarContext().containerRef;
      useEffect(() => {
        container = ref;
      });
      return null;
    };
    render(<Single closeOnSelect={false} extra={<Probe />} />);
    // The root div holds the control, which holds the trigger.
    const root = trigger().parentElement?.parentElement;
    // The probe sits in the content; read the ref once it has rendered there.
    await open();
    expect(container?.current).toBe(content());
    await user().keyboard('{Escape}');
    await frame();
    expect(container?.current).toBe(root);
  });

  it('the trigger keeps its own name: no "Open calendar" label', () => {
    render(<Single />);
    expect(trigger()).not.toHaveAttribute('aria-label');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('Recon calendar.md §6 (P2–P8, P11, P13)', () => {
  it('P2: an open focuses today one frame later, with one tab stop', async () => {
    render(<Single closeOnSelect={false} />);
    fireEvent.click(trigger());
    expect(active()).toBe(null);
    await frame();
    expect(active()).toBe('2026-07-08');
    expect(stops()).toHaveLength(1);
    expect(cell('2026-07-08')).toHaveAttribute('aria-current', 'date');
  });

  it('P3: arrows, Page keys and Home / End move the focus across month edges (Zag)', async () => {
    render(<Single closeOnSelect={false} />);
    await open();
    const steps: [string, string, string][] = [
      ['{ArrowRight}', '2026-07-09', 'July 2026'],
      ['{ArrowDown}', '2026-07-16', 'July 2026'],
      ['{End}', '2026-07-31', 'July 2026'],
      ['{ArrowRight}', '2026-08-01', 'August 2026'],
      ['{Home}', '2026-08-01', 'August 2026'],
      ['{ArrowLeft}', '2026-07-31', 'July 2026'],
      ['{ArrowUp}', '2026-07-24', 'July 2026'],
      ['{PageDown}', '2026-08-24', 'August 2026'],
      ['{Shift>}{PageUp}{/Shift}', '2025-08-24', 'August 2025'],
      ['{PageUp}', '2025-07-24', 'July 2025'],
    ];
    for (const [keys, date, month] of steps) {
      await user().keyboard(keys);
      await frame();
      expect([keys, active(), grids()[0]]).toEqual([keys, date, month]);
    }
  });

  it('P4: Enter selects and closes with item-press, focus back on the trigger', async () => {
    const onValueChange = rs.fn();
    const onOpenChange = rs.fn();
    render(<Single onValueChange={onValueChange} onOpenChange={onOpenChange} />);
    await open();
    await user().keyboard('{ArrowRight}{Enter}');
    expect(calls(onValueChange)).toEqual([['2026-07-09', 'item-press']]);
    expect(calls(onOpenChange)).toEqual([
      [true, 'trigger-press'],
      [false, 'item-press'],
    ]);
    await frame();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('P4: Space selects too (OB-C2 fix); closeOnSelect false keeps it open', async () => {
    const onValueChange = rs.fn();
    render(<Single closeOnSelect={false} onValueChange={onValueChange} />);
    await open();
    await user().keyboard(' ');
    expect(calls(onValueChange)).toEqual([['2026-07-08', 'item-press']]);
    expect(content()).toBeVisible();
    expect(day('2026-07-08')).toHaveAttribute('data-selected', '');
  });

  it('P5: a range start, a hover preview without moving focus, a sorted end, a restart', async () => {
    const onValueChange = rs.fn();
    render(<Range closeOnSelect={false} onValueChange={onValueChange} />);
    await open();
    await user().click(day('2026-07-10'));
    hover('2026-07-14');
    for (const date of ['2026-07-10', '2026-07-12', '2026-07-14']) {
      expect(day(date)).toHaveAttribute('data-in-range', '');
    }
    expect(day('2026-07-15')).not.toHaveAttribute('data-in-range');
    // OB-C7 fix: DOM focus stays where the click put it.
    expect(active()).toBe('2026-07-10');
    await user().click(day('2026-07-06'));
    expect(cell('2026-07-08')).toHaveAttribute('aria-selected', 'true');
    expect(cell('2026-07-11')).toHaveAttribute('aria-selected', 'false');
    expect(day('2026-07-06')).toHaveAttribute('data-selected', '');
    expect(day('2026-07-08')).not.toHaveAttribute('data-selected');
    await user().click(day('2026-07-20'));
    expect(calls(onValueChange)).toEqual([
      [['2026-07-10', null], 'item-press'],
      [['2026-07-06', '2026-07-10'], 'item-press'],
      [['2026-07-20', null], 'item-press'],
    ]);
  });

  it('P5: Enter on a range start focuses the next day with a 2-day preview (Zag focusNextDay)', async () => {
    const onValueChange = rs.fn();
    render(<Range closeOnSelect={false} onValueChange={onValueChange} />);
    await open();
    await user().keyboard('{Enter}');
    await frame();
    expect(calls(onValueChange)).toEqual([[['2026-07-08', null], 'item-press']]);
    expect(active()).toBe('2026-07-09');
    expect(day('2026-07-08')).toHaveAttribute('data-in-range', '');
    expect(day('2026-07-09')).toHaveAttribute('data-in-range', '');
  });

  it('P6: Next turns 2 months in range; far-side outside days are empty; jump to today focuses today (OB-C17)', async () => {
    render(<Range closeOnSelect={false} />);
    await open();
    expect(grids()).toEqual(['July 2026', 'August 2026']);
    expect(screen.queryByTestId('cal--today')).toBeNull();
    // Only the right grid has arrows.
    expect(screen.getAllByTestId('cal--next')).toHaveLength(1);
    const [left, right] = screen.getAllByTestId('cal--grid');
    if (!left || !right) throw new Error('Expected two grids');
    // July 2026 ends on a Friday: the left grid's Saturday (1 August) is an empty cell.
    const leftLast = query(left, 'tbody tr:last-child td:last-child', HTMLElement);
    expect(leftLast.textContent).toBe('');
    // August 2026 starts on a Saturday: the right grid's leading days are empty.
    const rightFirst = query(right, 'tbody tr td', HTMLElement);
    expect(rightFirst.textContent).toBe('');
    // The left grid's leading days (June 28–30) show, without a trigger.
    const leftFirst = query(left, 'tbody tr td', HTMLElement);
    expect(leftFirst.textContent).toBe('28');
    expect(leftFirst.querySelector('[role=button]')).toBeNull();
    await user().click(screen.getByTestId('cal--next'));
    expect(grids()).toEqual(['September 2026', 'October 2026']);
    await user().click(screen.getByTestId('cal--today'));
    await frame();
    expect(grids()).toEqual(['July 2026', 'August 2026']);
    expect(active()).toBe('2026-07-08');
    expect(screen.queryByTestId('cal--today')).toBeNull();
  });

  it('P7: weekends unavailable: struck through, focusable, Enter and click ignored', async () => {
    const onValueChange = rs.fn();
    const isWeekend = (date: string) => [0, 6].includes(weekday(date));
    render(
      <Range closeOnSelect={false} isDateUnavailable={isWeekend} onValueChange={onValueChange} />,
    );
    await open();
    expect(day('2026-07-11')).toHaveAttribute('data-disabled', '');
    expect(day('2026-07-11').firstElementChild?.className).toContain(
      '[[data-disabled]_&]:line-through',
    );
    await user().keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(active()).toBe('2026-07-11');
    await user().keyboard('{Enter}');
    await user().click(day('2026-07-12'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('P8: allowUnavailable={false} refuses a span over a weekend, uncontrolled too (OB-C5), and stays open', async () => {
    const onValueChange = rs.fn();
    const isWeekend = (date: string) => [0, 6].includes(weekday(date));
    render(
      <Range
        closeOnSelect={false}
        allowUnavailable={false}
        isDateUnavailable={isWeekend}
        onValueChange={onValueChange}
      />,
    );
    await open();
    await user().click(day('2026-07-10'));
    await user().click(day('2026-07-14'));
    expect(calls(onValueChange)).toEqual([[['2026-07-10', null], 'item-press']]);
    expect(day('2026-07-14')).not.toHaveAttribute('data-selected');
    expect(day('2026-07-10')).toHaveAttribute('data-selected', '');
    expect(content()).toBeVisible();
  });

  it('P11: Escape closes and focuses the trigger', async () => {
    const onOpenChange = rs.fn();
    render(<Single closeOnSelect={false} onOpenChange={onOpenChange} />);
    await open();
    await user().keyboard('{Escape}');
    await frame();
    expect(calls(onOpenChange).at(-1)).toEqual([false, 'escape-key']);
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('P13: read-only has no day trigger, no arrows, no jump to today', async () => {
    render(<Range readOnly defaultValue={['2025-01-15', '2025-02-10']} />);
    await open();
    expect(screen.queryAllByTestId('cal--day')).toHaveLength(0);
    expect(screen.queryByTestId('cal--previous')).toBeNull();
    expect(screen.queryByTestId('cal--next')).toBeNull();
    expect(screen.queryByTestId('cal--today')).toBeNull();
    expect(content()?.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
    expect(grids()).toEqual(['January 2025', 'February 2025']);
  });
});

describe('Value boundary', () => {
  it('an invalid ISO value reads as nothing selected, with one dev warning', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { rerender } = render(<Single closeOnSelect={false} value='2026-13-45' />);
    rerender(<Single closeOnSelect={false} value='2026-13-45' />);
    await open();
    expect(screen.getAllByTestId('cal--day').some(el => el.hasAttribute('data-selected'))).toBe(
      false,
    );
    // The name check's warnings are the setup's (KNOWN_UNNAMED `popover.content`).
    const calls = warn.mock.calls.filter(([m]) => !/has no accessible name/.test(String(m)));
    expect(calls).toHaveLength(1);
    expect(String(calls[0]?.[0])).toContain('value "2026-13-45" is not an ISO date');
    warn.mockRestore();
  });
});

describe('Navigation and reopen', () => {
  it('Previous at min is natively disabled and skipped by Tab', async () => {
    render(<Single closeOnSelect={false} min='2026-07-01' />);
    await open();
    expect(screen.getByTestId('cal--previous')).toBeDisabled();
    await user().tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByTestId('cal--next'));
  });

  it('reopening shows the value again: January with the 15th focused (Zag focusFirstSelectedDate)', async () => {
    render(<Single closeOnSelect={false} defaultMonth='2025-01' />);
    await open();
    await user().click(day('2025-01-15'));
    await user().click(screen.getByTestId('cal--next'));
    await user().click(screen.getByTestId('cal--next'));
    expect(grids()).toEqual(['March 2025']);
    await user().keyboard('{Escape}');
    await frame();
    await open();
    expect(grids()).toEqual(['January 2025']);
    expect(active()).toBe('2025-01-15');
  });

  it('with no value, the last focused date stays across close and open', async () => {
    render(<Single closeOnSelect={false} />);
    await open();
    await user().keyboard('{ArrowRight}{ArrowRight}');
    await user().keyboard('{Escape}');
    await frame();
    await open();
    expect(active()).toBe('2026-07-10');
  });
});

// What InlineEdit does: its DateInput takes `--input` from the ambient base (step 10 `scroll-area-api` #4).
const AmbientInput = () => <DateInput data-testid={useTestId('input')} />;

describe('Test ids', () => {
  it('a root with no data-testid keeps the ambient base: a nested DateInput keeps its ids', async () => {
    render(
      <TestIdProvider value='x'>
        <Calendar closeOnSelect={false}>
          <CalendarTrigger>
            <Button>Open</Button>
          </CalendarTrigger>
          <CalendarContent>
            <AmbientInput />
            <CalendarGrids />
          </CalendarContent>
        </Calendar>
      </TestIdProvider>,
    );
    await user().click(screen.getByTestId('x--trigger'));
    await frame();
    expect(screen.getByTestId('x--content')).toBeVisible();
    expect(screen.getByTestId('x--input')).toBeInTheDocument();
    expect(screen.getByTestId('x--input--input-group')).toBeInTheDocument();
  });

  it('an own data-testid gives --trigger, --content, --grid, --previous, --next, --day, --today', async () => {
    render(<Single closeOnSelect={false} defaultMonth='2026-01' />);
    await open();
    for (const id of ['trigger', 'content', 'grid', 'previous', 'next', 'today']) {
      expect(screen.getAllByTestId(`cal--${id}`).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByTestId('cal--day')).toHaveLength(31);
    // The header tooltips add no ids of their own.
    expect(document.querySelector('[data-testid="cal--trigger"][aria-label]')).toBeNull();
  });
});

describe('Vetoes (details.cancel(), uncontrolled)', () => {
  it('a canceled value change keeps the value', async () => {
    const onValueChange = (_value: string | null, details: CalendarValueChangeDetails) =>
      details.cancel();
    render(<Single closeOnSelect={false} onValueChange={onValueChange} />);
    await open();
    await user().click(day('2026-07-20'));
    expect(day('2026-07-20')).not.toHaveAttribute('data-selected');
    expect(content()).toBeVisible();
  });

  it('a canceled month change keeps the month', async () => {
    const onMonthChange = (_month: string, details: CalendarMonthChangeDetails) => details.cancel();
    render(<Single closeOnSelect={false} onMonthChange={onMonthChange} />);
    await open();
    await user().click(screen.getByTestId('cal--next'));
    expect(grids()).toEqual(['July 2026']);
  });

  it('a canceled open keeps it closed', async () => {
    const onOpenChange = (_open: boolean, details: CalendarOpenChangeDetails) => details.cancel();
    render(<Single onOpenChange={onOpenChange} />);
    await open();
    expect(content()).toBeNull();
  });
});

describe('Today (OB-C6)', () => {
  it('reads no clock in render', async () => {
    const { rerender } = render(<Single closeOnSelect={false} value='2026-07-09' />);
    await open();
    const now = rs.spyOn(Date, 'now');
    const Real = Date;
    let reads = 0;
    // Counts `new Date()` (the clock); a Date built from a value is not a clock read.
    rs.stubGlobal(
      'Date',
      class extends Real {
        constructor(...args: ConstructorParameters<typeof Date>) {
          super(...args);
          const given: readonly unknown[] = args;
          if (given.length === 0) reads += 1;
        }
      },
    );
    try {
      // Re-renders every day (a new selection, min) with no DOM event (jsdom stamps events).
      rerender(<Single closeOnSelect={false} value='2026-07-20' min='2026-01-01' />);
    } finally {
      rs.unstubAllGlobals();
    }
    expect(now).not.toHaveBeenCalled();
    expect(reads).toBe(0);
    expect(day('2026-07-20')).toHaveAttribute('data-selected', '');
  });

  describe('at 00:30 in Tokyo', () => {
    const zone = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = 'Asia/Tokyo';
    });
    afterAll(() => {
      process.env.TZ = zone;
    });

    it('today is the local day (UTC is still the 7th)', async () => {
      rs.setSystemTime(new Date('2026-07-07T15:30:00Z'));
      render(<Single closeOnSelect={false} />);
      await open();
      expect(active()).toBe('2026-07-08');
      expect(cell('2026-07-08')).toHaveAttribute('aria-current', 'date');
      expect(day('2026-07-08').children).toHaveLength(2);
      expect(day('2026-07-07').children).toHaveLength(1);
    });
  });

  it('after midnight with no visibilitychange, the next open moves the dot and aria-current', async () => {
    rs.setSystemTime(new Date('2026-07-08T23:59:00'));
    render(<Single closeOnSelect={false} />);
    await open();
    await user().keyboard('{Escape}');
    await frame();
    rs.setSystemTime(new Date('2026-07-09T00:01:00'));
    await open();
    expect(cell('2026-07-09')).toHaveAttribute('aria-current', 'date');
    expect(cell('2026-07-08')).not.toHaveAttribute('aria-current');
    expect(day('2026-07-09').children).toHaveLength(2);
    expect(day('2026-07-08').children).toHaveLength(1);
  });
});

// The compile-time list of every exported type is the `./index` import at the top of this file.
// DS Calendar.test.tsx renderCalendar, the footer half (presets are Task 14).
const footer = (extras?: {
  onApplyClick?: CalendarApplyButtonProps['onClick'];
  onResetClick?: CalendarResetButtonProps['onClick'];
}) => (
  <CalendarFooter>
    <CalendarKeyboardHints />
    <CalendarFooterControls>
      <CalendarResetButton
        data-testid='reset'
        data-analytics-id='CALENDAR_RESET'
        onClick={extras?.onResetClick}
      />
      <CalendarApplyButton
        data-testid='apply'
        data-analytics-id='CALENDAR_APPLY'
        onClick={extras?.onApplyClick}
      />
    </CalendarFooterControls>
  </CalendarFooter>
);

describe('Footer: attribute pass-through, click resolution, handlers (DS Calendar.test.tsx:69-158)', () => {
  const renderFooter = (extras?: Parameters<typeof footer>[0]) =>
    render(<Single defaultOpen closeOnSelect={false} extra={footer(extras)} />);

  it('forwards data-analytics-id to CalendarApplyButton <button>', () => {
    renderFooter();
    const apply = screen.getByTestId('apply');
    expect(apply.tagName).toBe('BUTTON');
    expect(apply).toHaveAttribute('data-analytics-id', 'CALENDAR_APPLY');
  });

  it('forwards data-analytics-id to CalendarResetButton <button>', () => {
    renderFooter();
    const reset = screen.getByTestId('reset');
    expect(reset.tagName).toBe('BUTTON');
    expect(reset).toHaveAttribute('data-analytics-id', 'CALENDAR_RESET');
  });

  it('resolves clicks on CalendarApplyButton to its analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    renderFooter();
    await user().click(screen.getByTestId('apply'));
    expect(captured).toHaveBeenCalledWith('CALENDAR_APPLY');
  });

  it('preserves consumer onClick on CalendarApplyButton, called before the close', async () => {
    const order: string[] = [];
    const onApplyClick = rs.fn(() => order.push('click'));
    const onOpenChange = rs.fn(() => order.push('close'));
    render(
      <Single
        defaultOpen
        closeOnSelect={false}
        onOpenChange={onOpenChange}
        extra={footer({ onApplyClick })}
      />,
    );
    await user().click(screen.getByTestId('apply'));
    expect(onApplyClick).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['click', 'close']);
  });

  it('preserves consumer onClick on CalendarResetButton, called after the clear', async () => {
    const order: string[] = [];
    const onResetClick = rs.fn(() => order.push('click'));
    const onValueChange = rs.fn(() => order.push('clear'));
    render(
      <Single
        defaultOpen
        closeOnSelect={false}
        defaultValue='2026-07-10'
        onValueChange={onValueChange}
        extra={footer({ onResetClick })}
      />,
    );
    await user().click(screen.getByTestId('reset'));
    expect(order).toEqual(['clear', 'click']);
  });

  it('the footer parts carry their calendar-* data-slot hooks and test ids --apply / --reset', async () => {
    render(
      <Calendar data-testid='cal' defaultOpen>
        <CalendarContent>
          <CalendarFooter>
            <CalendarKeyboardHints />
            <CalendarFooterControls>
              <CalendarResetButton />
              <CalendarApplyButton />
            </CalendarFooterControls>
          </CalendarFooter>
        </CalendarContent>
      </Calendar>,
    );
    const apply = screen.getByTestId('cal--apply');
    const reset = screen.getByTestId('cal--reset');
    expect(apply).toHaveTextContent('Apply');
    expect(reset).toHaveTextContent('Reset');
    const controls = ofType(apply.parentElement, HTMLElement, 'controls');
    expect(controls).toHaveAttribute('data-slot', 'calendar-footer-controls');
    expect(controls.parentElement).toHaveAttribute('data-slot', 'calendar-footer');
    expect(controls.previousElementSibling).toHaveAttribute('data-slot', 'calendar-keyboard-hints');
    expect(controls.previousElementSibling).toHaveTextContent(
      'to navigateEnterto selectESCto close',
    );
  });
});

describe('Recon calendar.md §6 P10 (footer)', () => {
  it('Reset clears with clear-press, shows today and focuses the today day; the popover stays open (OB-C16)', async () => {
    const onValueChange = rs.fn();
    const onMonthChange = rs.fn();
    render(
      <Calendar
        data-testid='cal'
        mode='range'
        closeOnSelect={false}
        defaultValue={['2025-01-15', '2025-02-10']}
        onValueChange={onValueChange}
        onMonthChange={onMonthChange}
      >
        {parts(footer())}
      </Calendar>,
    );
    await open();
    expect(grids()).toEqual(['January 2025', 'February 2025']);
    await user().click(screen.getByTestId('reset'));
    await frame();
    expect(calls(onValueChange)).toEqual([[null, 'clear-press']]);
    expect(calls(onMonthChange)).toEqual([['2026-07', 'action']]);
    expect(grids()).toEqual(['July 2026', 'August 2026']);
    expect(active()).toBe('2026-07-08');
    expect(stops().map(el => el.getAttribute('data-value'))).toEqual(['2026-07-08']);
    expect(
      screen.queryAllByTestId('cal--day').filter(el => el.hasAttribute('data-selected')),
    ).toEqual([]);
    expect(content()).toBeVisible();
  });

  it('a canceled Reset keeps the value; the consumer onClick still runs', async () => {
    const onValueChange = (_value: string | null, details: CalendarValueChangeDetails) =>
      details.cancel();
    const onResetClick = rs.fn();
    render(
      <Single
        closeOnSelect={false}
        defaultValue='2026-07-10'
        onValueChange={onValueChange}
        extra={footer({ onResetClick })}
      />,
    );
    await open();
    await user().click(screen.getByTestId('reset'));
    expect(day('2026-07-10')).toHaveAttribute('data-selected');
    expect(onResetClick).toHaveBeenCalledTimes(1);
  });

  it('Apply closes with action and focuses the trigger (OB-C14)', async () => {
    const onOpenChange = rs.fn();
    render(<Single closeOnSelect={false} onOpenChange={onOpenChange} extra={footer()} />);
    await open();
    await user().click(day('2026-07-10'));
    await user().click(screen.getByTestId('apply'));
    expect(calls(onOpenChange)).toEqual([
      [true, 'trigger-press'],
      [false, 'action'],
    ]);
    await frame();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('a canceled Apply close keeps the popover open', async () => {
    const onOpenChange = (open: boolean, details: CalendarOpenChangeDetails) => {
      if (!open) details.cancel();
    };
    render(<Single closeOnSelect={false} onOpenChange={onOpenChange} extra={footer()} />);
    await open();
    await user().click(screen.getByTestId('apply'));
    expect(content()).toBeVisible();
  });
});

describe('Inline mode (no CalendarContent)', () => {
  const Inline = (props: Omit<RangeFixture, 'onOpenChange'> & { onApply?: () => void }) => {
    const { onApply, ...rest } = props;
    return (
      <Calendar data-testid='cal' mode='range' {...rest}>
        <CalendarBody>
          <CalendarGrids />
          <CalendarFooter>
            <CalendarApplyButton onClick={onApply} />
          </CalendarFooter>
        </CalendarBody>
      </Calendar>
    );
  };

  it('renders the root div and the grids where they are placed, never portaled', () => {
    const { container } = render(<Inline defaultValue={['2025-01-15', '2025-02-10']} />);
    const root = ofType(container.firstElementChild, HTMLElement, 'root');
    expect(root).toHaveAttribute('data-slot', 'calendar');
    expect(root).toContainElement(screen.getAllByTestId('cal--grid')[0] ?? null);
    expect(grids()).toEqual(['January 2025', 'February 2025']);
    expect(content()).toBeNull();
  });

  it('keeps the value, view and focus across open toggles; Apply only calls onClick', async () => {
    const onOpenChange = rs.fn();
    const onApply = rs.fn();
    const tree = (open?: boolean) => (
      <Calendar data-testid='cal' mode='range' open={open} onOpenChange={onOpenChange}>
        <CalendarBody>
          <CalendarGrids />
          <CalendarFooter>
            <CalendarApplyButton onClick={onApply} />
          </CalendarFooter>
        </CalendarBody>
      </Calendar>
    );
    const { rerender } = render(tree(false));
    await user().click(day('2026-07-10'));
    await user().click(day('2026-07-14'));
    await user().click(screen.getByTestId('cal--next'));
    expect(grids()).toEqual(['September 2026', 'October 2026']);
    const before = document.activeElement;
    rerender(tree(true));
    await frame();
    rerender(tree(false));
    await frame();
    expect(grids()).toEqual(['September 2026', 'October 2026']);
    expect(document.activeElement).toBe(before);
    await user().click(screen.getByTestId('cal--previous'));
    expect(day('2026-07-10')).toHaveAttribute('data-selected');
    expect(day('2026-07-14')).toHaveAttribute('data-selected');
    await user().click(screen.getByTestId('cal--apply'));
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(content()).toBeNull();
  });

  it('a pick with closeOnSelect closes nothing', async () => {
    const onValueChange = rs.fn();
    render(<Inline onValueChange={onValueChange} />);
    await user().click(day('2026-07-10'));
    await user().click(day('2026-07-14'));
    expect(calls(onValueChange)).toEqual([
      [['2026-07-10', null], 'item-press'],
      [['2026-07-10', '2026-07-14'], 'item-press'],
    ]);
    expect(day('2026-07-14')).toBeVisible();
  });
});

// Presets and the input header (Task 14).
const kit = (presets?: ReactNode, header = false, foot = false) => (
  <>
    <CalendarTrigger>
      <Button>Open</Button>
    </CalendarTrigger>
    <CalendarContent>
      {presets}
      <CalendarBody>
        {header && <CalendarInputHeader data-testid='hdr' />}
        <CalendarGrids />
      </CalendarBody>
      {foot && footer()}
    </CalendarContent>
  </>
);
type KitFixture = { presets?: ReactNode; header?: boolean; foot?: boolean };
const SingleKit = ({ presets, header, foot, ...props }: SingleFixture & KitFixture) => (
  <Calendar data-testid='cal' closeOnSelect={false} {...props}>
    {kit(presets, header, foot)}
  </Calendar>
);
const RangeKit = ({ presets, header, foot, ...props }: RangeFixture & KitFixture) => (
  <Calendar data-testid='cal' mode='range' closeOnSelect={false} {...props}>
    {kit(presets, header, foot)}
  </Calendar>
);
const preset = (label: string) => {
  const found = screen
    .getAllByTestId('cal--preset-item')
    .find(el => el.firstElementChild?.textContent === label);
  if (!found) throw new Error(`no preset ${label}`);
  return found;
};
// DS gives the header DateInputs no test ids: reach them through the header's own consumer id,
// the start field first.
const nth = (all: HTMLElement[], end: boolean): HTMLElement => {
  const found = all[end ? all.length - 1 : 0];
  if (!found) throw new Error('not in the header');
  return found;
};
const hseg = (type: string, input = 'input') =>
  nth(
    within(screen.getByTestId('hdr'))
      .getAllByRole('spinbutton')
      .filter(el => el.getAttribute('data-segment') === type),
    input === 'end-input',
  );
const hclear = (input = 'input') =>
  nth(
    within(screen.getByTestId('hdr')).getAllByRole('button', { name: 'Clear' }),
    input === 'end-input',
  );
const focusOn = (el: HTMLElement) =>
  act(async () => {
    el.focus();
  });

describe('Presets: DS pass-through, click resolution, handler composition (DS Calendar.test.tsx:69-158)', () => {
  const items = (onClick?: () => void) => (
    <CalendarPresets>
      <CalendarPresetItem
        label='Today'
        value='last3Days'
        shortcut='T'
        data-testid='preset-today'
        data-analytics-id='PRESET_TODAY'
        onClick={onClick}
      />
      <CalendarPresetItem
        label='This month'
        value='lastMonth'
        shortcut='M'
        data-testid='preset-month'
        data-analytics-id='PRESET_MONTH'
        data-analytics-props='{"range":"month"}'
      />
    </CalendarPresets>
  );

  it('forwards data-analytics-id and data-analytics-props to each CalendarPresetItem <button>', async () => {
    render(<RangeKit presets={items()} />);
    await open();
    const today = screen.getByTestId('preset-today');
    expect(today.tagName).toBe('BUTTON');
    expect(today).toHaveAttribute('data-analytics-id', 'PRESET_TODAY');
    expect(screen.getByTestId('preset-month')).toHaveAttribute('data-analytics-id', 'PRESET_MONTH');
    expect(screen.getByTestId('preset-month')).toHaveAttribute(
      'data-analytics-props',
      '{"range":"month"}',
    );
  });

  it('resolves clicks on CalendarPresetItem to its analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(<RangeKit presets={items()} />);
    await open();
    await user().click(screen.getByTestId('preset-today'));
    expect(captured).toHaveBeenCalledWith('PRESET_TODAY');
  });

  it('preserves consumer onClick, called after the preset selection', async () => {
    const order: string[] = [];
    const handleClick = () => order.push('onClick');
    const handleValue = (value: CalendarRangeValue | null) => order.push(String(value));
    render(<RangeKit presets={items(handleClick)} onValueChange={handleValue} />);
    await open();
    await user().click(screen.getByTestId('preset-today'));
    expect(order).toEqual(['2026-07-06,2026-07-08', 'onClick']);
  });
});

describe('Recon calendar.md §6 P9 (presets and shortcuts)', () => {
  it('a preset click sets the value with preset-press and keeps the popover open', async () => {
    const onValueChange = rs.fn();
    const onOpenChange = rs.fn();
    render(
      <RangeKit
        presets={<CalendarPresets />}
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
        closeOnSelect
      />,
    );
    await open();
    onOpenChange.mockClear();
    await user().click(preset('Last week'));
    expect(calls(onValueChange)).toEqual([[['2026-06-28', '2026-07-04'], 'preset-press']]);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
    expect(cell('2026-06-28')).toHaveAttribute('aria-selected', 'true');
  });

  it('single defaults: a click on "1st of last month" sets 2026-06-01', async () => {
    const onValueChange = rs.fn();
    render(<SingleKit presets={<CalendarPresets />} onValueChange={onValueChange} />);
    await open();
    await user().click(preset('1st of last month'));
    expect(calls(onValueChange)).toEqual([['2026-06-01', 'preset-press']]);
  });

  it('a shortcut letter with focus on a day sets it with shortcut', async () => {
    const onValueChange = rs.fn();
    render(<RangeKit presets={<CalendarPresets />} onValueChange={onValueChange} />);
    await open();
    expect(active()).toBe('2026-07-08');
    await user().keyboard('w');
    expect(calls(onValueChange)).toEqual([[['2026-06-28', '2026-07-04'], 'shortcut']]);
  });

  it('the same letter does nothing with Ctrl / Meta / Shift, held, or in a header segment (OB-C9)', async () => {
    const onValueChange = rs.fn();
    render(<RangeKit presets={<CalendarPresets />} header onValueChange={onValueChange} />);
    await open();
    await user().keyboard('{Control>}w{/Control}{Meta>}w{/Meta}{Shift>}w{/Shift}');
    fireEvent.keyDown(defined(document.activeElement, 'the focus'), { key: 'w', repeat: true });
    await focusOn(hseg('day', 'start-input'));
    await user().keyboard('w');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a header Clear button holding focus answers no shortcut (DS stopped header keys)', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit
        presets={<CalendarPresets />}
        header
        defaultValue={['2026-07-01', '2026-07-03']}
        onValueChange={onValueChange}
      />,
    );
    await open();
    await focusOn(hclear('start-input'));
    await user().keyboard('w');
    await focusOn(hclear('end-input'));
    await user().keyboard('w');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a page <input> outside the calendar and a closed calendar answer no shortcut (OB-C9, OB-C15)', async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <input data-testid='page-input' />
        <RangeKit presets={<CalendarPresets />} onValueChange={onValueChange} />
      </>,
    );
    await focusOn(screen.getByTestId('page-input'));
    await user().keyboard('w');
    await focusOn(trigger());
    await user().keyboard('w');
    expect(content()).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('two mounted calendars: only the focused one answers', async () => {
    const first = rs.fn();
    const second = rs.fn();
    render(
      <>
        <Calendar mode='range' defaultOpen closeOnSelect={false} onValueChange={first}>
          {kit(<CalendarPresets />)}
        </Calendar>
        <Calendar
          data-testid='cal'
          mode='range'
          defaultOpen
          closeOnSelect={false}
          onValueChange={second}
        >
          {kit(<CalendarPresets />)}
        </Calendar>
      </>,
    );
    await frame();
    await focusOn(day('2026-07-08'));
    await user().keyboard('l');
    expect(first).not.toHaveBeenCalled();
    expect(calls(second)).toEqual([[['2026-06-01', '2026-06-30'], 'shortcut']]);
  });

  it('a preset past max is clamped', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit presets={<CalendarPresets />} max='2026-07-07' onValueChange={onValueChange} />,
    );
    await open();
    await user().click(preset('Today'));
    expect(calls(onValueChange)).toEqual([[['2026-07-06', '2026-07-07'], 'preset-press']]);
  });

  it('a preset whose start shows in the right grid keeps the view', async () => {
    const onMonthChange = rs.fn();
    render(
      <RangeKit
        presets={<CalendarPresets />}
        defaultMonth='2026-06'
        onMonthChange={onMonthChange}
      />,
    );
    await open();
    expect(grids()).toEqual(['June 2026', 'July 2026']);
    await user().click(preset('Today'));
    expect(grids()).toEqual(['June 2026', 'July 2026']);
    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it('a preset start before the view shows its month last (Zag alignment), with preset-press', async () => {
    const onMonthChange = rs.fn();
    render(<RangeKit presets={<CalendarPresets />} onMonthChange={onMonthChange} />);
    await open();
    await user().click(preset('Last 3 months'));
    expect(grids()).toEqual(['March 2026', 'April 2026']);
    expect(calls(onMonthChange)).toEqual([['2026-03', 'preset-press']]);
  });

  it('children items only (no presets list) register no shortcut (DS)', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit
        presets={
          <CalendarPresets>
            <CalendarPresetItem label='Last week' value='lastWeek' shortcut='W' />
          </CalendarPresets>
        }
        onValueChange={onValueChange}
      />,
    );
    await open();
    await user().keyboard('w');
    expect(onValueChange).not.toHaveBeenCalled();
    await user().click(preset('Last week'));
    expect(calls(onValueChange)).toEqual([[['2026-06-28', '2026-07-04'], 'preset-press']]);
  });

  it('showShortcuts={false} hides the key chips; the keys still work', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit
        presets={<CalendarPresets showShortcuts={false} />}
        onValueChange={onValueChange}
      />,
    );
    await open();
    for (const item of screen.getAllByTestId('cal--preset-item')) {
      expect(item.children).toHaveLength(1);
    }
    await user().keyboard('w');
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('custom presets: an ISO value, a tuple, a function of today; one date in range is a start', async () => {
    const onValueChange = rs.fn();
    const custom: PresetConfig[] = [
      { label: 'Fixed', value: ['2026-03-02', '2026-03-05'] },
      { label: 'Tomorrow', value: today => [today, today], shortcut: 'O' },
      { label: 'A day', value: '2026-05-04' },
    ];
    render(
      <RangeKit presets={<CalendarPresets presets={custom} />} onValueChange={onValueChange} />,
    );
    await open();
    await user().click(preset('Fixed'));
    await user().keyboard('o');
    await user().click(preset('A day'));
    expect(calls(onValueChange)).toEqual([
      [['2026-03-02', '2026-03-05'], 'preset-press'],
      [['2026-07-08', '2026-07-08'], 'shortcut'],
      [['2026-05-04', null], 'preset-press'],
    ]);
  });

  it('a canceled preset keeps the value, uncontrolled', async () => {
    const cancel = (_value: string | null, details: CalendarValueChangeDetails) => details.cancel();
    render(
      <SingleKit presets={<CalendarPresets />} defaultValue='2026-07-10' onValueChange={cancel} />,
    );
    await open();
    await user().click(preset('Yesterday'));
    expect(cell('2026-07-10')).toHaveAttribute('aria-selected', 'true');
    expect(cell('2026-07-07')).not.toHaveAttribute('aria-selected', 'true');
  });

  it('read-only: the presets are disabled and the keys do nothing', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit
        presets={<CalendarPresets />}
        readOnly
        defaultValue={['2025-01-05', '2025-01-15']}
        onValueChange={onValueChange}
      />,
    );
    await open();
    for (const item of screen.getAllByTestId('cal--preset-item')) expect(item).toBeDisabled();
    await user().keyboard('w');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('after midnight with no visibilitychange, an open and a preset press read the new day (OB-D2, OB-C6)', async () => {
    rs.setSystemTime(new Date('2026-07-08T23:59:00'));
    const onValueChange = rs.fn();
    render(<SingleKit presets={<CalendarPresets />} onValueChange={onValueChange} />);
    await open();
    await user().click(trigger());
    rs.setSystemTime(new Date('2026-07-09T00:01:00'));
    await open();
    await user().click(preset('Today'));
    expect(calls(onValueChange)).toEqual([['2026-07-09', 'preset-press']]);
    expect(day('2026-07-09')).toHaveAttribute('data-today');
    expect(day('2026-07-08')).not.toHaveAttribute('data-today');
  });
});

describe('Recon calendar.md §6 P12 and the input header mapping (spec §3.2)', () => {
  const H24: FC<{ children: ReactNode }> = ({ children }) => (
    <DateFormatProvider order='day-first' hourCycle={24}>
      {children}
    </DateFormatProvider>
  );

  it('showTime: a grid pick keeps the time; a time-only header edit commits with input-change', async () => {
    const onValueChange = rs.fn();
    render(
      <SingleKit header showTime defaultValue='2026-06-15T14:00' onValueChange={onValueChange} />,
      { wrapper: H24 },
    );
    await open();
    await focusOn(hseg('hour'));
    await user().keyboard('09');
    await user().click(day('2026-06-20'));
    expect(calls(onValueChange)).toEqual([
      ['2026-06-15T09:00', 'input-change'],
      ['2026-06-20T09:00', 'item-press'],
    ]);
  });

  it('showTime: focusing a header segment opens the time list; a pick commits with item-press', async () => {
    const onValueChange = rs.fn();
    render(
      <SingleKit header showTime defaultValue='2026-06-15T14:00' onValueChange={onValueChange} />,
      { wrapper: H24 },
    );
    await open();
    await focusOn(hseg('hour'));
    expect(within(screen.getByTestId('hdr')).getByLabelText('Time selection')).toBeVisible();
    await user().keyboard('{ArrowDown}{Enter}');
    expect(calls(onValueChange)).toEqual([['2026-06-15T14:30', 'item-press']]);
  });

  it('a header ArrowUp commits with step-key and its Clear with clear-press', async () => {
    const onValueChange = rs.fn();
    render(<SingleKit header defaultValue='2026-07-10' onValueChange={onValueChange} />);
    await open();
    await focusOn(hseg('day'));
    await user().keyboard('{ArrowUp}');
    await user().click(hclear());
    expect(calls(onValueChange)).toEqual([
      ['2026-07-11', 'step-key'],
      [null, 'clear-press'],
    ]);
  });

  it('range: a typed start shows its month (last, as it is before the view); an end edit keeps the view', async () => {
    const onValueChange = rs.fn();
    render(<RangeKit header onValueChange={onValueChange} />);
    await open();
    await focusOn(hseg('month', 'start-input'));
    await user().keyboard('01');
    await focusOn(hseg('day', 'start-input'));
    await user().keyboard('15');
    await focusOn(hseg('year', 'start-input'));
    await user().keyboard('2025');
    expect(grids()).toEqual(['December 2024', 'January 2025']);
    await focusOn(hseg('month', 'end-input'));
    await user().keyboard('03');
    await focusOn(hseg('day', 'end-input'));
    await user().keyboard('10');
    await focusOn(hseg('year', 'end-input'));
    await user().keyboard('2025');
    expect(calls(onValueChange)).toEqual([
      [['2025-01-15', null], 'input-change'],
      [['2025-01-15', '2025-03-10'], 'input-change'],
    ]);
    expect(grids()).toEqual(['December 2024', 'January 2025']);
  });

  it('a half-typed start writes nothing and keeps its partial after it is left, until the value changes (DS)', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit header defaultValue={['2026-07-06', '2026-07-14']} onValueChange={onValueChange} />,
    );
    await open();
    await focusOn(hseg('day', 'start-input'));
    await user().keyboard('{Backspace}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(hseg('day', 'start-input')).toHaveAttribute('data-placeholder');
    expect(cell('2026-07-06')).toHaveAttribute('aria-selected', 'true');
    expect(cell('2026-07-14')).toHaveAttribute('aria-selected', 'true');
    await focusOn(day('2026-07-08'));
    expect(hseg('day', 'start-input')).toHaveAttribute('data-placeholder');
    expect(hseg('month', 'start-input')).toHaveTextContent('Jul');
    expect(onValueChange).not.toHaveBeenCalled();
    await user().click(day('2026-07-09'));
    expect(calls(onValueChange)).toEqual([[['2026-07-09', null], 'item-press']]);
    expect(hseg('day', 'start-input')).toHaveTextContent(/^9$/);
  });

  it('single: a reset after a half-typed field empties it (DS: the value change rebuilds the display)', async () => {
    const onValueChange = rs.fn();
    render(<SingleKit header foot defaultValue='2026-06-15' onValueChange={onValueChange} />);
    await open();
    await focusOn(hseg('day'));
    await user().keyboard('{Backspace}{Backspace}');
    expect(hseg('day')).toHaveAttribute('data-placeholder');
    expect(hseg('month')).toHaveTextContent('Jun');
    await user().click(screen.getByTestId('reset'));
    expect(calls(onValueChange)).toEqual([[null, 'clear-press']]);
    for (const type of ['month', 'day', 'year']) {
      expect(hseg(type)).toHaveAttribute('data-placeholder');
    }
  });

  it('range: a reset after a half-typed start empties it', async () => {
    render(<RangeKit header foot defaultValue={['2026-07-06', '2026-07-14']} />);
    await open();
    await focusOn(hseg('day', 'start-input'));
    await user().keyboard('{Backspace}');
    await user().click(screen.getByTestId('reset'));
    for (const type of ['month', 'day', 'year']) {
      expect(hseg(type, 'start-input')).toHaveAttribute('data-placeholder');
    }
  });

  const emptyField = async (input: string) => {
    for (const type of ['month', 'day', 'year']) {
      await focusOn(hseg(type, input));
      await user().keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
    }
  };

  it('single: emptying every header segment clears at once with input-change (DS full clear)', async () => {
    const onValueChange = rs.fn();
    render(<SingleKit header defaultValue='2026-07-01' onValueChange={onValueChange} />);
    await open();
    await emptyField('input');
    expect(calls(onValueChange)).toEqual([[null, 'input-change']]);
    await user().tab();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('range: an emptied start gives [b, null]; an emptied end of [a, b] gives [a, null]', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit header defaultValue={['2026-07-06', '2026-07-14']} onValueChange={onValueChange} />,
    );
    await open();
    await emptyField('start-input');
    // At once, focus still in the field (DS): the grid shows b as a lone start.
    expect(hseg('year', 'start-input')).toHaveFocus();
    expect(calls(onValueChange)).toEqual([[['2026-07-14', null], 'input-change']]);
    expect(cell('2026-07-06')).toHaveAttribute('aria-selected', 'false');
    await focusOn(day('2026-07-08'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('range: an emptied end of [a, b] gives [a, null]; then an emptied start, null', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit header defaultValue={['2026-07-06', '2026-07-14']} onValueChange={onValueChange} />,
    );
    await open();
    await emptyField('end-input');
    await focusOn(day('2026-07-08'));
    await emptyField('start-input');
    await focusOn(day('2026-07-08'));
    expect(calls(onValueChange)).toEqual([
      [['2026-07-06', null], 'input-change'],
      [null, 'input-change'],
    ]);
  });

  it('a header Clear of the start of [a, b] gives [b, null]; of the end of [a, null], null', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit header defaultValue={['2026-07-06', '2026-07-14']} onValueChange={onValueChange} />,
    );
    await open();
    await user().click(hclear('start-input'));
    await user().click(hclear('start-input'));
    expect(calls(onValueChange)).toEqual([
      [['2026-07-14', null], 'clear-press'],
      [null, 'clear-press'],
    ]);
  });

  it('a header Clear of the end of [a, b] gives [a, null]', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit header defaultValue={['2026-07-06', '2026-07-14']} onValueChange={onValueChange} />,
    );
    await open();
    await user().click(hclear('end-input'));
    expect(calls(onValueChange)).toEqual([[['2026-07-06', null], 'clear-press']]);
  });

  it('an end typed with no start becomes the start: [end, null] (DS)', async () => {
    const onValueChange = rs.fn();
    render(<RangeKit header onValueChange={onValueChange} />);
    await open();
    await focusOn(hseg('month', 'end-input'));
    await user().keyboard('07');
    await focusOn(hseg('day', 'end-input'));
    await user().keyboard('20');
    await focusOn(hseg('year', 'end-input'));
    await user().keyboard('2026');
    expect(calls(onValueChange)).toEqual([[['2026-07-20', null], 'input-change']]);
  });

  it('a header edit that puts the end before the start is refused (DS guard)', async () => {
    const onValueChange = rs.fn();
    render(
      <RangeKit header defaultValue={['2026-07-10', '2026-07-14']} onValueChange={onValueChange} />,
    );
    await open();
    await focusOn(hseg('day', 'end-input'));
    await user().keyboard('05');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(cell('2026-07-14')).toHaveAttribute('aria-selected', 'true');
  });

  it('header test ids: the DateInputs take none (DS), the header only its own', async () => {
    render(<RangeKit header />);
    await open();
    expect(screen.queryByTestId('cal--start-input')).toBeNull();
    expect(screen.queryByTestId('cal--end-input')).toBeNull();
    expect(screen.queryByTestId('cal--input')).toBeNull();
    expect(screen.queryByTestId('cal--segment-day')).toBeNull();
    expect(screen.getByTestId('hdr')).toBeInTheDocument();
    // The header div takes only a consumer's id, never the cascade base.
    expect(screen.queryByTestId('cal')).toBeNull();
  });

  it('e2e "read-only segments not tabbable", on a read-only header with presets (OB-C12 fixed)', async () => {
    render(
      <RangeKit
        presets={<CalendarPresets />}
        header
        readOnly
        defaultValue={['2025-01-05', '2025-01-15']}
      />,
    );
    await open();
    const segments = screen.getAllByRole('spinbutton');
    expect(segments.length).toBeGreaterThan(0);
    for (const segment of segments) expect(segment).not.toHaveAttribute('tabindex', '0');
  });
});

// lookParity: the lab twin of each open DS story, built here (the lab stories hold both halves).
const icon = <CalendarIcon size='sm' />;
const labStory = (
  mode: CalendarMode,
  label: string,
  body: ReactNode,
  value?: CalendarRangeValue,
  { presets, showTime }: { presets?: ReactNode; showTime?: boolean } = {},
) => {
  const children = (
    <>
      <CalendarTrigger>
        <Button variant='outline' color='neutral'>
          {icon}
          {label}
        </Button>
      </CalendarTrigger>
      <CalendarContent>
        {presets}
        <CalendarBody>{body}</CalendarBody>
      </CalendarContent>
    </>
  );
  return mode === 'single' ? (
    <Calendar closeOnSelect={false} showTime={showTime}>
      {children}
    </Calendar>
  ) : (
    <Calendar mode='range' closeOnSelect={false} defaultValue={value}>
      {children}
    </Calendar>
  );
};
const footerStory = (
  <>
    <CalendarGrids />
    <CalendarFooter>
      <CalendarKeyboardHints />
      <CalendarFooterControls>
        <CalendarResetButton />
        <CalendarApplyButton />
      </CalendarFooterControls>
    </CalendarFooter>
  </>
);
const headerStory = (
  <>
    <CalendarInputHeader />
    <CalendarGrids />
  </>
);
// Presets, header and footer: RangeFullFeatured, and RangeControlled (the same parts).
const fullStory = labStory(
  'range',
  'Select date range',
  <>
    <CalendarInputHeader />
    {footerStory}
  </>,
  undefined,
  { presets: <CalendarPresets presets={DEFAULT_RANGE_PRESETS} /> },
);
// Open each tree by its trigger (the DS stories carry no test id: the only button with a popup).
const openStory = async () => {
  const button = document.body.querySelector('button[aria-haspopup]');
  if (!(button instanceof HTMLElement)) throw new Error('no trigger');
  await user().click(button);
  await frame();
};
// Ark parts pair by scope-part; the lab's calendar-* slots are the DS look on kernel parts. The
// header buttons (jump to today, Prev, Next) are Ark tooltip triggers on the DS side (the Tooltip
// asChild wraps them) and calendar-today / kernel previous / next parts on the lab side: all read
// as one arrow slot, paired by position.
// Ignored, as they carry no class on either side: Ark's thead / tbody / rows (the lab's weekday row
// has no part) and the lab's week rows. Ignored as lab-only: the slots the lab adds on DS's
// slot-less layout divs (body, grids, footer, footer controls, hints); their classes are compared
// against the DS parts in 'Footer: DS classes'.
// The lab ScrollArea in the presets panel reads as DS's (step 10 scrollAreaParity). Ignored as
// lab-only: the slots the lab adds on DS's slot-less presets panel, preset buttons and header divs
// (compared in 'Presets and header: DS classes'), and the DateInput segments and literals, which
// react-aria draws with no slot (DateInput.test.tsx's segment-class test compares them).
const scrollParity = scrollAreaParity();
const PARITY = {
  prepare: openStory,
  classAliases: scrollParity.classAliases,
  labOnlyClasses: scrollParity.labOnlyClasses,
  ignoreAttrs: { input: ['style', 'data-react-aria-pressable'] },
  aliases: {
    'date-picker': 'calendar',
    'date-picker-control': 'calendar-control',
    'date-picker-trigger': 'calendar-trigger',
    'date-picker-positioner': 'calendar-positioner',
    'date-picker-content': 'calendar-content',
    'date-picker-view': 'calendar-view',
    'date-picker-view-control': 'calendar-view-control',
    'date-picker-table': 'calendar-grid',
    'date-picker-table-header': 'calendar-weekday',
    'date-picker-table-cell': 'calendar-day',
    'date-picker-table-cell-trigger': 'calendar-day-trigger',
    'tooltip-trigger': 'calendar-arrow',
    'calendar-previous': 'calendar-arrow',
    'calendar-next': 'calendar-arrow',
    'calendar-today': 'calendar-arrow',
  },
  ignoreSlots: [
    'date-picker-table-head',
    'date-picker-table-body',
    'date-picker-table-row',
    'calendar-week',
    'calendar-body',
    'calendar-grids',
    'calendar-footer',
    'calendar-footer-controls',
    'calendar-keyboard-hints',
    'calendar-presets',
    'calendar-preset-item',
    'calendar-input-header',
    'date-input-segment',
    'date-input-literal',
    'date-input-description',
    'date-input-hidden-input',
  ],
};

// The footer parts sit on DS divs and Buttons with no data-slot, which lookParity cannot pair: read
// them off the open DS RangeWithFooter story (by role and name, it has no test ids) and the lab twin.
const footerLook = async () => {
  await openStory();
  const reset = screen.getByRole('button', { name: 'Reset' });
  const apply = screen.getByRole('button', { name: 'Apply' });
  const controls = ofType(reset.parentElement, HTMLElement, 'controls');
  const hints = ofType(controls.previousElementSibling, HTMLElement, 'hints');
  return {
    footer: controls.parentElement?.className,
    controls: controls.className,
    hints: hints.outerHTML.replace(/ data-slot="calendar-keyboard-hints"/, ''),
    reset: reset.className,
    apply: apply.className,
  };
};

describe('Footer: DS classes', () => {
  it('footer, controls, hints, Reset and Apply draw as in the DS RangeWithFooter story', async () => {
    const DsRangeWithFooter = storyComponent(DsStories, 'RangeWithFooter');
    const ds = render(<DsRangeWithFooter />);
    const dsLook = await footerLook();
    ds.unmount();
    render(labStory('range', 'Select date range', footerStory));
    expect(await footerLook()).toEqual(dsLook);
  });
});

// The presets panel, its buttons and the range header sit on DS divs and buttons with no data-slot:
// read them off the open DS RangeFullFeatured story (by text) and the lab twin (by test id).
const presetsLook = (item: HTMLElement) => {
  // button › item list › ScrollArea content › viewport › root › panel, on both sides.
  let panel: HTMLElement = item;
  for (let up = 0; up < 5; up++) panel = ofType(panel.parentElement, HTMLElement, 'panel');
  // The header's arrow span (the keyboard hints draw a → Kbd too).
  const arrow = defined(
    screen.getAllByText('→').find(el => el.tagName === 'SPAN'),
    'the arrow',
  );
  const inner = ofType(arrow.parentElement, HTMLElement, 'inner');
  return {
    panel: panel.className,
    list: item.parentElement?.className,
    item: item.className,
    chip: item.lastElementChild?.className,
    header: inner.parentElement?.className,
    inner: inner.className,
    arrow: arrow.className,
  };
};

describe('Presets and header: DS classes', () => {
  it('the presets panel, items, key chips and range header draw as in DS RangeFullFeatured', async () => {
    const DsRangeFullFeatured = storyComponent(DsStories, 'RangeFullFeatured');
    const ds = render(<DsRangeFullFeatured />);
    await openStory();
    const dsLook = presetsLook(
      ofType(screen.getByText('Last week').closest('button'), HTMLElement, 'preset'),
    );
    ds.unmount();
    render(
      <Calendar data-testid='cal' mode='range'>
        {kit(<CalendarPresets presets={DEFAULT_RANGE_PRESETS} />, true)}
      </Calendar>,
    );
    await open();
    const labLook = presetsLook(preset('Last week'));
    expect(screen.getByTestId('cal--presets').className).toBe(labLook.panel);
    expect(labLook).toEqual(dsLook);
  });
});

describe('Look parity (lookParity against the open DS stories)', () => {
  it.each([
    ['Single', labStory('single', 'Select date', <CalendarGrids />)],
    [
      'Range',
      labStory('range', 'Select date range', <CalendarGrids />, ['2025-01-15', '2025-02-10']),
    ],
    ['RangeWithFooter', labStory('range', 'Select date range', footerStory)],
    [
      'RangeWithPresets',
      labStory('range', 'Select date range', <CalendarGrids />, undefined, {
        presets: <CalendarPresets presets={DEFAULT_RANGE_PRESETS} />,
      }),
    ],
    ['RangeWithInput', labStory('range', 'Select date range', headerStory)],
    ['RangeFullFeatured', fullStory],
    ['RangeControlled', fullStory],
    ['SingleWithInput', labStory('single', 'Select date', headerStory)],
    [
      'SingleWithDateTime',
      labStory('single', 'Select date and time', headerStory, undefined, { showTime: true }),
    ],
    [
      'SingleWithPresets',
      labStory('single', 'Select date', <CalendarGrids />, undefined, {
        presets: <CalendarPresets />,
      }),
    ],
  ] as const)('%s', async (name, lab) => {
    const DsStory = storyComponent(DsStories, name);
    expect(await lookParity(lab, <DsStory />, PARITY)).toBe('');
  });
});

describe('Public API (calendar-api)', () => {
  it('has a lab story for every DS story, plus Inline (R182)', () => {
    const { default: _labMeta, Inline, ...lab } = LabStories;
    const { default: _dsMeta, ...ds } = DsStories;
    expect(Inline).toBeDefined();
    expect(Object.keys(lab)).toEqual(Object.keys(ds));
  });

  it('exports exactly these value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'Calendar',
      'CalendarApplyButton',
      'CalendarBody',
      'CalendarContent',
      'CalendarFooter',
      'CalendarFooterControls',
      'CalendarGrids',
      'CalendarInputHeader',
      'CalendarKeyboardHints',
      'CalendarPresetItem',
      'CalendarPresets',
      'CalendarResetButton',
      'CalendarTrigger',
      'DEFAULT_RANGE_PRESETS',
      'DEFAULT_SINGLE_PRESETS',
    ]);
  });

  it('pins the footer parts against DS (type-level)', () => {
    type Pins = [
      // changed: the native handler (MIGRATION 'Not breaking': a DS `() => void` still fits)
      Equals<CalendarResetButtonProps['onClick'], MouseEventHandler<HTMLButtonElement> | undefined>,
      Equals<CalendarApplyButtonProps['onClick'], MouseEventHandler<HTMLButtonElement> | undefined>,
      Equals<DsResetProps['onClick'], (() => void) | undefined>,
      Equals<DsApplyProps['onClick'], (() => void) | undefined>,
      // unchanged
      Equals<CalendarFooterProps['children'], DsFooterProps['children']>,
      Equals<CalendarFooterProps['className'], DsFooterProps['className']>,
      Equals<CalendarFooterProps['ref'], DsFooterProps['ref']>,
      Equals<CalendarFooterControlsProps['children'], DsFooterControlsProps['children']>,
      Equals<CalendarFooterControlsProps['className'], DsFooterControlsProps['className']>,
      Equals<CalendarFooterControlsProps['ref'], DsFooterControlsProps['ref']>,
      Equals<keyof CalendarKeyboardHintsProps, keyof DsKeyboardHintsProps>,
      Equals<CalendarKeyboardHintsProps['className'], DsKeyboardHintsProps['className']>,
      Equals<CalendarKeyboardHintsProps['ref'], DsKeyboardHintsProps['ref']>,
      Equals<CalendarResetButtonProps['variant'], DsResetProps['variant']>,
      Equals<CalendarResetButtonProps['color'], DsResetProps['color']>,
      Equals<CalendarResetButtonProps['size'], DsResetProps['size']>,
      Equals<CalendarResetButtonProps['ref'], DsResetProps['ref']>,
      Equals<CalendarApplyButtonProps['variant'], DsApplyProps['variant']>,
      Equals<CalendarApplyButtonProps['color'], DsApplyProps['color']>,
      Equals<CalendarApplyButtonProps['size'], DsApplyProps['size']>,
      Equals<CalendarApplyButtonProps['ref'], DsApplyProps['ref']>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('pins the presets and the input header against DS (type-level)', () => {
    type Pins = [
      // changed (C10): ISO / tuple / name / function of today
      Equals<
        PresetConfig['value'],
        // oxlint-disable-next-line typescript/no-redundant-type-constituents -- pins the documented union, named ranges included, as PresetConfig spells it
        string | [string, string] | DateRangePreset | ((today: string) => string | [string, string])
      >,
      Equals<CalendarPresetItemProps['value'], PresetConfig['value']>,
      Equals<CalendarPresetsProps['presets'], PresetConfig[] | undefined>,
      Equals<typeof DEFAULT_SINGLE_PRESETS, PresetConfig[]>,
      Equals<typeof DEFAULT_RANGE_PRESETS, PresetConfig[]>,
      // unchanged
      Equals<CalendarPresetItemProps['label'], DsPresetItemProps['label']>,
      Equals<CalendarPresetItemProps['shortcut'], DsPresetItemProps['shortcut']>,
      Equals<CalendarPresetItemProps['showShortcut'], DsPresetItemProps['showShortcut']>,
      Equals<CalendarPresetItemProps['onClick'], DsPresetItemProps['onClick']>,
      Equals<CalendarPresetItemProps['disabled'], DsPresetItemProps['disabled']>,
      Equals<CalendarPresetsProps['showShortcuts'], DsPresetsProps['showShortcuts']>,
      Equals<CalendarPresetsProps['className'], DsPresetsProps['className']>,
      Equals<CalendarPresetsProps['children'], DsPresetsProps['children']>,
      Equals<DateRangePreset, DsDateRangePreset>,
      Equals<CalendarInputHeaderProps['className'], string | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('pins the changed, removed and unchanged props (type-level)', () => {
    type S = CalendarSingleProps;
    type R = CalendarRangeProps;
    type Pins = [
      Equals<CalendarMode, 'single' | 'range'>,
      Equals<CalendarProps, CalendarSingleProps | CalendarRangeProps>,
      Equals<CalendarRangeValue, [start: string, end: string | null]>,
      Equals<S['value'], string | null | undefined>,
      Equals<R['value'], CalendarRangeValue | null | undefined>,
      Equals<
        Parameters<NonNullable<S['onValueChange']>>,
        [string | null, CalendarValueChangeDetails]
      >,
      Equals<
        Parameters<NonNullable<R['onValueChange']>>,
        [CalendarRangeValue | null, CalendarValueChangeDetails]
      >,
      Equals<Parameters<NonNullable<S['onMonthChange']>>, [string, CalendarMonthChangeDetails]>,
      Equals<Parameters<NonNullable<S['onOpenChange']>>, [boolean, CalendarOpenChangeDetails]>,
      Equals<
        CalendarValueChangeReason,
        | 'item-press'
        | 'preset-press'
        | 'shortcut'
        | 'input-change'
        | 'step-key'
        | 'paste'
        | 'clear-press'
        // An agent's `setValue`, `setMonth` or close: the kernel's `imperative`.
        | 'imperative'
      >,
      Equals<
        CalendarOpenChangeReason,
        | 'trigger-press'
        | 'close-press'
        | 'item-press'
        | 'action'
        | 'escape-key'
        | 'back'
        | 'outside-press'
        | 'focus-out'
        | 'parent-close'
        | 'imperative'
      >,
      Equals<
        CalendarMonthChangeReason,
        | 'previous-press'
        | 'next-press'
        | 'list-navigation'
        | 'action'
        | 'preset-press'
        | 'input-change'
        | 'imperative'
      >,
      Equals<Extract<CalendarMonthChangeReason, 'item-press'>, never>,
      Equals<CalendarValueChangeDetails, ChangeDetails<CalendarValueChangeReason>>,
      Equals<CalendarOpenChangeDetails, ChangeDetails<CalendarOpenChangeReason>>,
      Equals<CalendarMonthChangeDetails, ChangeDetails<CalendarMonthChangeReason>>,
      Equals<S['month'], string | undefined>,
      Equals<S['min'], string | undefined>,
      Equals<S['isDateUnavailable'], ((date: string) => boolean) | undefined>,
      Equals<R['allowUnavailable'], boolean | undefined>,
      Equals<Extract<keyof S, 'allowUnavailable'>, never>,
      Equals<Extract<keyof R, 'showTime'>, never>,
      Equals<S['closeOnSelect'], DsCalendarProps['closeOnSelect']>,
      Equals<S['showTime'], DsCalendarProps['showTime']>,
      Equals<S['open'], DsCalendarProps['open']>,
      Equals<S['defaultOpen'], DsCalendarProps['defaultOpen']>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
    // Renamed or removed DS props, on either mode.
    type Gone<K extends string> = HasKey<S | R, K>;
    const gone: [
      Gone<'type'>, // mode
      Gone<'minDate'>, // min
      Gone<'maxDate'>, // max
      Gone<'readonly'>, // readOnly
      Gone<'focusedValue'>, // month / defaultMonth
      Gone<'disallowDisabledDatesInRange'>, // allowUnavailable={false}
      Gone<'showKeyboardHints'>, // removed (dead in DS)
      Gone<'onChange'>, // onValueChange
      HasKey<R, 'showTime'>, // single only
      HasKey<S, 'allowUnavailable'>, // range only
      // A range value is a tuple.
      Assignable<{ mode: 'range'; value: string; children: ReactNode }, CalendarProps>,
    ] = [false, false, false, false, false, false, false, false, false, false, false];
    const tuple: Assignable<
      { mode: 'range'; value: [string, null]; children: ReactNode },
      CalendarProps
    > = true;
    expect([...gone, tuple]).toEqual([...gone.map(() => false), true]);
  });
});

describe('showTime: date-only picks and presets get a time (DS useCalendarTime.commitValue)', () => {
  it('a grid pick on an empty value emits the date at 00:00', async () => {
    const onValueChange = rs.fn();
    render(
      <Single
        showTime
        defaultOpen
        closeOnSelect={false}
        defaultMonth='2026-06'
        onValueChange={onValueChange}
      />,
    );
    await frame();
    await user().click(day('2026-06-20'));
    expect(calls(onValueChange)).toEqual([['2026-06-20T00:00', 'item-press']]);
  });

  it('a preset keeps the time of the value (2026-06-15T14:30 → 2026-06-14T14:30)', async () => {
    const onValueChange = rs.fn();
    render(
      <SingleKit
        showTime
        defaultValue='2026-06-15T14:30'
        onValueChange={onValueChange}
        presets={
          <CalendarPresets>
            <CalendarPresetItem label='Yesterday' value='2026-06-14' data-testid='preset-y' />
          </CalendarPresets>
        }
      />,
    );
    await open();
    await user().click(screen.getByTestId('preset-y'));
    expect(calls(onValueChange)).toEqual([['2026-06-14T14:30', 'preset-press']]);
  });
});
