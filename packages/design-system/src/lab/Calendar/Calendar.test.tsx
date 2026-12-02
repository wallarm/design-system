// The lab Calendar (root, trigger, content, grids) against DS Calendar on Ark: the DS unit tests of
// these parts by test id, the Calendar.e2e.ts scenarios, the recon calendar.md §6 rows P2–P8, P11
// and P13 as jsdom tests, the named fixes (spec §4 calendar-api) and the public API. Footer,
// presets and the input header are Tasks 13 and 14.
import type { ReactNode, RefObject } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { type ChangeDetails, weekday } from '@wallarm-org/behaviors';
import { Button } from '../../components/Button';
import type { CalendarProps as DsCalendarProps } from '../../components/Calendar/Calendar';
import { TestIdProvider, useTestId } from '../../utils/testId';
import { DateInput } from '../DateInput';
import type { Equals } from '../testing/typeEquals';
import { useCalendarContext } from './CalendarContext';
import * as LabIndex from './index';
import {
  Calendar,
  CalendarBody,
  CalendarContent,
  CalendarGrids,
  type CalendarMode,
  type CalendarMonthChangeDetails,
  type CalendarMonthChangeReason,
  type CalendarOpenChangeDetails,
  type CalendarOpenChangeReason,
  type CalendarProps,
  type CalendarRangeProps,
  type CalendarRangeValue,
  type CalendarSingleProps,
  CalendarTrigger,
  type CalendarValueChangeDetails,
  type CalendarValueChangeReason,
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
const cell = (date: string) => day(date).parentElement as HTMLElement;
const grids = () => screen.getAllByTestId('cal--grid').map(grid => grid.getAttribute('aria-label'));
const active = () => document.activeElement?.getAttribute('data-value') ?? null;
const stops = () =>
  screen.queryAllByTestId('cal--day').filter(el => el.getAttribute('tabindex') === '0');
const calls = (fn: ReturnType<typeof rs.fn>) =>
  fn.mock.calls.map(([value, details]) => [value, (details as { reason: string }).reason]);
// rAF is not faked: one frame for the open focus, then a task for a focus a mount schedules.
const frame = () =>
  act(() => new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve))));
const user = () => userEvent.setup();
async function open() {
  await user().click(trigger());
  await frame();
}
const hover = (date: string) =>
  fireEvent.pointerMove(day(date), { pointerType: 'mouse' } as PointerEventInit);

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
    const roots = container.querySelectorAll('[data-slot="calendar"]');
    expect(roots).toHaveLength(1);
    const root = roots[0] as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveAttribute('data-state', 'closed');
    expect(root).toHaveAttribute('data-empty', '');
    expect(root).not.toHaveAttribute('data-readonly');
    const control = trigger().parentElement as HTMLElement;
    expect(control.tagName).toBe('DIV');
    expect(control).toHaveAttribute('data-slot', 'calendar-control');
    expect(control.parentElement).toBe(root);
    await open();
    expect(root).toHaveAttribute('data-state', 'open');
    rerender(<Single closeOnSelect={false} readOnly defaultValue='2026-07-01' />);
    expect(root).toHaveAttribute('data-readonly', '');
  });

  it('the content is placed against the control, not the trigger (Zag getControlEl)', async () => {
    render(<Single closeOnSelect={false} />);
    const control = trigger().parentElement as HTMLElement;
    const measured = rs.spyOn(control, 'getBoundingClientRect');
    const button = rs.spyOn(trigger(), 'getBoundingClientRect');
    await open();
    expect(measured).toHaveBeenCalled();
    expect(button).not.toHaveBeenCalled();
  });

  it('containerRef (lab-internal) is the content while open, else the root div', async () => {
    let container: RefObject<HTMLElement | null> | undefined;
    const Probe = () => {
      container = useCalendarContext().containerRef;
      return null;
    };
    const { container: page } = render(<Single closeOnSelect={false} extra={<Probe />} />);
    // The probe sits in the content; read the ref once it has rendered there.
    await open();
    expect(container?.current).toBe(content());
    await user().keyboard('{Escape}');
    await frame();
    expect(container?.current).toBe(page.querySelector('[data-slot="calendar"]'));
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
    const [left, right] = screen.getAllByTestId('cal--grid') as [HTMLElement, HTMLElement];
    // July 2026 ends on a Friday: the left grid's Saturday (1 August) is an empty cell.
    const leftLast = left.querySelector('tbody tr:last-child td:last-child') as HTMLElement;
    expect(leftLast.textContent).toBe('');
    // August 2026 starts on a Saturday: the right grid's leading days are empty.
    const rightFirst = right.querySelector('tbody tr td') as HTMLElement;
    expect(rightFirst.textContent).toBe('');
    // The left grid's leading days (June 28–30) show, without a trigger.
    const leftFirst = left.querySelector('tbody tr td') as HTMLElement;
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
    expect(calls(onOpenChange).at(-1)).toEqual([false, 'escape']);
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
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('value "2026-13-45" is not an ISO date');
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
    globalThis.Date = class extends Real {
      constructor(...args: ConstructorParameters<typeof Date>) {
        super(...args);
        if ((args as unknown[]).length === 0) reads += 1;
      }
    } as DateConstructor;
    try {
      // Re-renders every day (a new selection, min) with no DOM event (jsdom stamps events).
      rerender(<Single closeOnSelect={false} value='2026-07-20' min='2026-01-01' />);
    } finally {
      globalThis.Date = Real;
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
describe('Public API (calendar-api)', () => {
  it('exports exactly these value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'Calendar',
      'CalendarBody',
      'CalendarContent',
      'CalendarGrids',
      'CalendarTrigger',
    ]);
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
      >,
      Equals<
        CalendarOpenChangeReason,
        | 'trigger-press'
        | 'item-press'
        | 'action-press'
        | 'escape'
        | 'outside-press'
        | 'focus-outside'
        | 'parent-close'
      >,
      Equals<
        CalendarMonthChangeReason,
        | 'previous-press'
        | 'next-press'
        | 'keyboard'
        | 'action-press'
        | 'preset-press'
        | 'input-change'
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
    const child = <CalendarGrids />;
    const removed = [
      // @ts-expect-error type is mode
      <Calendar key='1' type='range'>
        {child}
      </Calendar>,
      // @ts-expect-error minDate is min
      <Calendar key='2' minDate='2026-01-01'>
        {child}
      </Calendar>,
      // @ts-expect-error maxDate is max
      <Calendar key='3' maxDate='2026-01-01'>
        {child}
      </Calendar>,
      // @ts-expect-error readonly is readOnly
      <Calendar key='4' readonly>
        {child}
      </Calendar>,
      // @ts-expect-error focusedValue is month / defaultMonth
      <Calendar key='5' focusedValue='2026-01-01'>
        {child}
      </Calendar>,
      // @ts-expect-error disallowDisabledDatesInRange is allowUnavailable={false}
      <Calendar key='6' mode='range' disallowDisabledDatesInRange>
        {child}
      </Calendar>,
      // @ts-expect-error showKeyboardHints is removed (dead in DS)
      <Calendar key='7' showKeyboardHints>
        {child}
      </Calendar>,
      // @ts-expect-error onChange is onValueChange
      <Calendar key='8' onChange={() => undefined}>
        {child}
      </Calendar>,
      // @ts-expect-error showTime is single only
      <Calendar key='9' mode='range' showTime>
        {child}
      </Calendar>,
      // @ts-expect-error a range value is a tuple
      <Calendar key='10' mode='range' value='2026-01-01'>
        {child}
      </Calendar>,
      // @ts-expect-error allowUnavailable is range only
      <Calendar key='11' mode='single' allowUnavailable={false}>
        {child}
      </Calendar>,
    ];
    expect(removed).toHaveLength(11);
  });
});
