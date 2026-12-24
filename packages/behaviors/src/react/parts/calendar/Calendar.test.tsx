// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The api cases of UI SDK `test/calendar.test.ts` (rendered with the kernel parts instead of a hand
// adapter, a `[start, null]` range, Zag's Home / End and paging), then the DS oracle's rows (recon
// calendar.md §2) and the named fixes (OB-C2, OB-C5, OB-C6, OB-C7, OB-C16, OB-C17).
import { type ComponentProps, useState } from 'react';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { setAnnouncer } from '../../../behaviors/platform/announce';
import type { ISODate } from '../../../date/plainDate';
import { prop } from '../../../kernel/narrow';
import type { CalendarApi, CalendarValue } from '../../../primitives/calendar/calendarPrimitive';
import { ofType } from '../../../tests/dom';
import {
  CalendarDay,
  CalendarDayTrigger,
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarMonth,
  CalendarNext,
  CalendarPrevious,
  CalendarRoot,
  CalendarWeek,
  CalendarWeekday,
  useCalendarState,
} from './Calendar';

type RootProps = ComponentProps<typeof CalendarRoot>;

let api: CalendarApi | undefined;
function ApiProbe() {
  // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
  api = useCalendarState((_state, instance) => instance);
  return null;
}

function Month({ offset }: { offset: number }) {
  const grid = useCalendarState((state, instance) => instance.gridState(offset, state));
  if (!grid) return null;
  return (
    <CalendarMonth offset={offset} data-testid={`cal--month-${offset}`}>
      <CalendarGrid data-testid={`cal--grid-${offset}`}>
        <thead aria-hidden='true'>
          <tr>
            {grid.weekdays.map((name, index) => (
              <CalendarWeekday key={name} index={index}>
                {name}
              </CalendarWeekday>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.weeks.map(week => (
            <CalendarWeek key={week[0]?.date} data-testid='cal--week'>
              {week.map(cell =>
                cell.hidden ? (
                  // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- an empty filler cell outside the month, not a control
                  <td key={cell.date} data-testid='cal--empty' />
                ) : (
                  <CalendarDay
                    key={cell.date}
                    value={cell.date}
                    data-testid={`cal--day-${cell.date}`}
                  >
                    {cell.outside ? (
                      Number(cell.date.slice(8))
                    ) : (
                      <CalendarDayTrigger
                        value={cell.date}
                        data-testid={`cal--trigger-${cell.date}`}
                      >
                        {Number(cell.date.slice(8))}
                      </CalendarDayTrigger>
                    )}
                  </CalendarDay>
                ),
              )}
            </CalendarWeek>
          ))}
        </tbody>
      </CalendarGrid>
    </CalendarMonth>
  );
}

const OFFSETS = [0, 1, 2];

function Grids() {
  const count = useCalendarState(state => state.months) ?? 1;
  return OFFSETS.slice(0, count).map(offset => <Month key={offset} offset={offset} />);
}

function Cal(props: RootProps) {
  return (
    <>
      <button type='button'>before</button>
      <CalendarRoot data-testid='cal' locale='en-US' {...props}>
        <CalendarHeader data-testid='cal--header'>
          <CalendarPrevious>Previous</CalendarPrevious>
          <CalendarHeading>Heading</CalendarHeading>
          <CalendarNext>Next</CalendarNext>
        </CalendarHeader>
        <Grids />
        <ApiProbe />
      </CalendarRoot>
      <button type='button'>after</button>
    </>
  );
}

const trigger = (date: string) => screen.getByTestId(`cal--trigger-${date}`);
const day = (date: string) => screen.getByTestId(`cal--day-${date}`);
const grids = () => screen.getAllByRole('grid').map(grid => grid.getAttribute('aria-label'));
const stops = () =>
  [...document.querySelectorAll('[role=button][tabindex="0"]')].map(el =>
    el.getAttribute('data-value'),
  );
const active = () => document.activeElement?.getAttribute('data-value') ?? null;
const calls = (fn: ReturnType<typeof rs.fn>) =>
  fn.mock.calls.map(([value, details]) => [value, prop(details, 'reason')]);
const tick = () => act(() => new Promise(resolve => setTimeout(resolve)));
const key = (k: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(ofType(document.activeElement, Element), { key: k, ...init });
async function focusDay(date: string) {
  act(() => trigger(date).focus());
  await tick();
}
const hover = (date: string) => fireEvent.pointerMove(trigger(date), { pointerType: 'mouse' });

beforeEach(() => {
  rs.useFakeTimers({ toFake: ['Date'] });
  rs.setSystemTime(new Date('2026-07-08T12:00:00'));
});

afterEach(() => {
  api = undefined;
  rs.useRealTimers();
  setAnnouncer(undefined);
});

describe('calendar (UI SDK api cases)', () => {
  it('renders a month with its weekdays, heading labels and day labels', () => {
    render(<Cal defaultMonth='2026-07' />);
    expect(grids()).toEqual(['July 2026']);
    const grid = screen.getByRole('grid');
    expect(grid).toHaveAttribute('aria-roledescription', 'calendar month');
    expect(grid).toHaveAttribute('tabindex', '-1');
    expect(screen.getAllByRole('columnheader', { hidden: true }).map(th => th.textContent)).toEqual(
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    );
    const heading = api?.gridState(0);
    expect([heading?.monthLabel, heading?.yearLabel, heading?.label]).toEqual([
      'July',
      '2026',
      'July 2026',
    ]);
    expect(trigger('2026-07-08')).toHaveAttribute('aria-label', 'Choose Wednesday, July 8, 2026');
    expect(trigger('2026-07-08')).toHaveAttribute('role', 'button');
    expect(day('2026-07-08')).toHaveAttribute('role', 'gridcell');
    expect(day('2026-07-08')).toHaveAttribute('data-value', '2026-07-08');
  });

  it('dayState gives the flags of a day drawn without a trigger; the root says data-empty', () => {
    render(
      <Cal
        mode='range'
        months={2}
        defaultMonth='2026-07'
        defaultValue={['2026-06-30', '2026-07-02']}
      />,
    );
    const flags = (date: ISODate) => {
      const state = api?.dayState(date);
      return [state?.selected, state?.inRange, state?.outside];
    };
    // 06-30 is a leading outside day of the July grid.
    expect(flags('2026-06-30')).toEqual([true, true, true]);
    expect(flags('2026-07-01')).toEqual([false, true, false]);
    expect(flags('2026-07-03')).toEqual([false, false, false]);
    expect(screen.getByTestId('cal')).not.toHaveAttribute('data-empty');
    act(() => {
      api?.setValue(null);
    });
    expect(screen.getByTestId('cal')).toHaveAttribute('data-empty', '');
  });

  it('the tab stop starts on the selection, else today, else the first date that can be picked', () => {
    const { unmount } = render(<Cal defaultValue='2026-07-20' />);
    expect(stops()).toEqual(['2026-07-20']);
    unmount();
    const today = render(<Cal defaultMonth='2026-07' />);
    expect(stops()).toEqual(['2026-07-08']);
    today.unmount();
    render(<Cal defaultMonth='2026-07' min='2026-07-10' unavailable={['2026-07-10']} />);
    expect(stops()).toEqual(['2026-07-11']);
  });

  it('two grids have exactly one tab stop', () => {
    render(<Cal mode='range' months={2} defaultMonth='2026-07' />);
    expect(grids()).toEqual(['July 2026', 'August 2026']);
    expect(stops()).toEqual(['2026-07-08']);
  });

  it('arrow keys move by day and week, into the next month as it renders', async () => {
    render(<Cal defaultMonth='2026-07' />);
    await focusDay('2026-07-08');
    key('ArrowRight');
    expect(active()).toBe('2026-07-09');
    key('ArrowDown');
    expect(active()).toBe('2026-07-16');
    key('ArrowLeft');
    key('ArrowUp');
    expect(active()).toBe('2026-07-08');
    await focusDay('2026-07-31');
    key('ArrowRight');
    await tick();
    expect(grids()).toEqual(['August 2026']);
    expect(active()).toBe('2026-08-01');
    expect(stops()).toEqual(['2026-08-01']);
  });

  it('Page Up and Down turn months, with Shift years; Home and End go to the visible range ends (Zag)', async () => {
    render(<Cal defaultMonth='2026-07' />);
    await focusDay('2026-07-15');
    key('PageDown');
    await tick();
    expect([grids(), active()]).toEqual([['August 2026'], '2026-08-15']);
    key('PageUp', { shiftKey: true });
    await tick();
    expect([grids(), active()]).toEqual([['August 2025'], '2025-08-15']);
    key('End');
    expect(active()).toBe('2025-08-31');
    key('Home');
    expect(active()).toBe('2025-08-01');
  });

  it('Home and End span both months of a range calendar; leaving forward aligns the first month', async () => {
    render(<Cal mode='range' months={2} defaultMonth='2026-07' />);
    await focusDay('2026-07-15');
    key('End');
    expect(active()).toBe('2026-08-31');
    key('Home');
    expect(active()).toBe('2026-07-01');
    await focusDay('2026-08-31');
    key('ArrowRight');
    await tick();
    expect([grids(), active()]).toEqual([['September 2026', 'October 2026'], '2026-09-01']);
    // Backward past the first month: the target month becomes the last one shown.
    await focusDay('2026-09-01');
    key('ArrowLeft');
    await tick();
    expect([grids(), active()]).toEqual([['July 2026', 'August 2026'], '2026-08-31']);
  });

  it('keys stop at min and max, and so does Previous, which leaves the Tab order', async () => {
    const user = userEvent.setup();
    render(<Cal defaultMonth='2026-07' min='2026-07-03' max='2026-07-29' />);
    await focusDay('2026-07-04');
    key('ArrowLeft');
    key('ArrowLeft');
    expect(active()).toBe('2026-07-03');
    await focusDay('2026-07-28');
    key('ArrowDown');
    expect(active()).toBe('2026-07-29');
    const previous = screen.getByTestId('cal--previous');
    expect(previous).toBeDisabled();
    expect(previous).toHaveAttribute('data-disabled', '');
    expect(screen.getByTestId('cal--next')).toBeDisabled();
    act(() => screen.getByRole('button', { name: 'before' }).focus());
    // Previous is skipped: Tab lands on the stop, the day focused last.
    await user.tab();
    expect(active()).toBe('2026-07-29');
  });

  it('Previous and Next turn a page and move the stop with it', async () => {
    const user = userEvent.setup();
    const onMonthChange = rs.fn();
    render(<Cal mode='range' months={2} defaultMonth='2026-07' onMonthChange={onMonthChange} />);
    await user.click(screen.getByTestId('cal--next'));
    expect(grids()).toEqual(['September 2026', 'October 2026']);
    expect(stops()).toEqual(['2026-09-08']);
    await user.click(screen.getByTestId('cal--previous'));
    expect(grids()).toEqual(['July 2026', 'August 2026']);
    expect(calls(onMonthChange)).toEqual([
      ['2026-09', 'next-press'],
      ['2026-07', 'previous-press'],
    ]);
  });

  it('a press, Enter or Space selects one date (Space: OB-C2 fix)', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    const picked = rs.fn();
    render(<Cal defaultMonth='2026-07' onValueChange={onValueChange} picked={picked} />);
    await user.click(trigger('2026-07-10'));
    expect(trigger('2026-07-10')).toHaveAttribute('data-selected', '');
    expect(trigger('2026-07-10')).toHaveAttribute(
      'aria-label',
      'Selected date. Friday, July 10, 2026',
    );
    expect(day('2026-07-10')).toHaveAttribute('aria-selected', 'true');
    key('ArrowRight');
    key('Enter');
    key('ArrowRight');
    key(' ');
    expect(calls(onValueChange)).toEqual([
      ['2026-07-10', 'item-press'],
      ['2026-07-11', 'item-press'],
      ['2026-07-12', 'item-press'],
    ]);
    expect(picked).toHaveBeenCalledTimes(3);
  });

  it('a range: start, preview, a sorted end, a restart; picked once per range', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    const picked = rs.fn();
    render(
      <Cal mode='range' defaultMonth='2026-07' onValueChange={onValueChange} picked={picked} />,
    );
    await user.click(trigger('2026-07-10'));
    expect(trigger('2026-07-10')).toHaveAttribute('data-range-start', '');
    expect(trigger('2026-07-10')).toHaveAttribute(
      'aria-label',
      'Starting range from Friday, July 10, 2026',
    );
    // A pointer press doesn't move focus on to the next day.
    expect(active()).toBe('2026-07-10');
    // OB-C7 fix: the preview and the stop follow the pointer; DOM focus stays.
    hover('2026-07-06');
    for (const date of ['2026-07-06', '2026-07-08', '2026-07-10']) {
      expect(trigger(date)).toHaveAttribute('data-in-range', '');
    }
    expect(trigger('2026-07-06')).toHaveAttribute('data-hover-range-start', '');
    expect(trigger('2026-07-11')).not.toHaveAttribute('data-in-range');
    expect(stops()).toEqual(['2026-07-06']);
    expect(active()).toBe('2026-07-10');
    fireEvent.pointerLeave(screen.getByRole('grid'));
    expect(trigger('2026-07-06')).not.toHaveAttribute('data-in-range');
    await user.click(trigger('2026-07-06'));
    expect(day('2026-07-08')).toHaveAttribute('aria-selected', 'true');
    expect(trigger('2026-07-08')).toHaveAttribute(
      'aria-label',
      'In range. Wednesday, July 8, 2026',
    );
    expect(trigger('2026-07-08')).not.toHaveAttribute('data-selected');
    expect(trigger('2026-07-10')).toHaveAttribute('data-range-end', '');
    await user.click(trigger('2026-07-20'));
    expect(calls(onValueChange)).toEqual([
      [['2026-07-10', null], 'item-press'],
      [['2026-07-06', '2026-07-10'], 'item-press'],
      [['2026-07-20', null], 'item-press'],
    ]);
    expect(picked).toHaveBeenCalledTimes(1);
    expect(picked).toHaveBeenCalledWith(['2026-07-06', '2026-07-10']);
  });

  it('allowUnavailable={false} refuses an end across an unavailable date, uncontrolled too (OB-C5 fix)', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(
      <Cal
        mode='range'
        defaultMonth='2026-07'
        unavailable={['2026-07-15']}
        allowUnavailable={false}
        onValueChange={onValueChange}
      />,
    );
    await user.click(trigger('2026-07-10'));
    hover('2026-07-20');
    // The preview stops: only the start shows.
    expect(trigger('2026-07-12')).not.toHaveAttribute('data-in-range');
    await user.click(trigger('2026-07-20'));
    expect(api?.value).toEqual(['2026-07-10', null]);
    await user.click(trigger('2026-07-14'));
    expect(calls(onValueChange)).toEqual([
      [['2026-07-10', null], 'item-press'],
      [['2026-07-10', '2026-07-14'], 'item-press'],
    ]);
  });

  it('allowUnavailable (default) accepts a range across an unavailable date', async () => {
    const user = userEvent.setup();
    render(<Cal mode='range' defaultMonth='2026-07' unavailable={['2026-07-15']} />);
    await user.click(trigger('2026-07-10'));
    await user.click(trigger('2026-07-20'));
    expect(api?.value).toEqual(['2026-07-10', '2026-07-20']);
  });

  it('unavailable dates are focusable but cannot be picked', async () => {
    const user = userEvent.setup();
    render(<Cal defaultMonth='2026-07' unavailable={{ weekday: [0, 6] }} />);
    const sunday = trigger('2026-07-12');
    expect(sunday).toHaveAttribute('data-disabled', '');
    expect(sunday).toHaveAttribute('data-unavailable', '');
    expect(sunday).toHaveAttribute('data-weekend', '');
    expect(sunday).toHaveAttribute('aria-label', 'Not available. Sunday, July 12, 2026');
    await focusDay('2026-07-13');
    key('ArrowLeft');
    expect(active()).toBe('2026-07-12');
    key('Enter');
    await user.click(sunday);
    expect(api?.value).toBe(null);
  });

  it('two months show side by side, with outside days only at the outer edges', () => {
    render(<Cal mode='range' months={2} defaultMonth='2026-07' />);
    // July starts on a Wednesday (3 leading June days, shown); its 1 trailing day is hidden, and
    // August's 6 leading days are hidden; August's 5 trailing September days show.
    expect(screen.getAllByTestId('cal--empty')).toHaveLength(1 + 6);
    expect(day('2026-06-30')).toHaveTextContent('30');
    expect(screen.queryByTestId('cal--trigger-2026-06-30')).toBe(null);
    expect(day('2026-09-05')).toBeInTheDocument();
    // Each Month's offset reaches its Grid; the Month and the Header are bare divs.
    expect(screen.getByTestId('cal--grid-1')).toHaveAttribute('aria-label', 'August 2026');
    expect(screen.getByTestId('cal--month-1')).toHaveAttribute('data-slot', 'calendar-month');
    expect(screen.getByTestId('cal--month-1')).not.toHaveAttribute('role');
    expect(screen.getByTestId('cal--header')).toHaveAttribute('data-slot', 'calendar-header');
  });

  it('a controlled month changes only when the app passes it, and focus follows', async () => {
    const onMonthChange = rs.fn();
    const { rerender } = render(<Cal month='2026-07' onMonthChange={onMonthChange} />);
    await focusDay('2026-07-31');
    key('ArrowRight');
    await tick();
    expect(calls(onMonthChange)).toEqual([['2026-08', 'list-navigation']]);
    expect(grids()).toEqual(['July 2026']);
    rerender(<Cal month='2026-08' onMonthChange={onMonthChange} />);
    await tick();
    expect(active()).toBe('2026-08-01');
  });

  it('a value of the wrong shape for its mode reads as nothing selected', () => {
    const { unmount } = render(<Cal mode='range' defaultValue='2026-07-16' />);
    expect(api?.value).toBe(null);
    unmount();
    render(<Cal defaultValue={['2026-07-16', null]} defaultMonth='2026-07' />);
    expect(api?.value).toBe('2026-07-16');
  });

  it('disabled leaves no tab stop and picks nothing; read only focuses but picks nothing', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Cal defaultMonth='2026-07' disabled />);
    expect(stops()).toEqual([]);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-disabled', 'true');
    await user.click(trigger('2026-07-20'));
    expect(api?.value).toBe(null);
    unmount();
    render(<Cal defaultMonth='2026-07' readOnly />);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-readonly', 'true');
    await user.click(trigger('2026-07-20'));
    expect(api?.value).toBe(null);
    expect(active()).toBe('2026-07-20');
  });
});

describe('calendar (DS oracle rows and named fixes)', () => {
  it('connect fires no onMonthChange when nothing gives a month', async () => {
    const onMonthChange = rs.fn();
    render(<Cal onMonthChange={onMonthChange} />);
    await tick();
    expect(grids()).toEqual(['July 2026']);
    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it('setValue: the view stays while it shows the start, the end is clamped, the stop is the start', async () => {
    const onMonthChange = rs.fn();
    render(
      <Cal
        mode='range'
        months={2}
        defaultMonth='2026-07'
        max='2026-08-20'
        onMonthChange={onMonthChange}
      />,
    );
    act(() => {
      api?.setValue(['2026-08-10', '2026-09-30'], 'preset-press');
    });
    expect(api?.value).toEqual(['2026-08-10', '2026-08-20']);
    expect(grids()).toEqual(['July 2026', 'August 2026']);
    expect(stops()).toEqual(['2026-08-10']);
    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it('onOpen shows the value with the stop on it; with no value the stop stays', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Cal defaultValue='2025-01-15' />);
    await user.click(screen.getByTestId('cal--next'));
    await user.click(screen.getByTestId('cal--next'));
    expect(grids()).toEqual(['March 2025']);
    act(() => api?.onOpen());
    expect(grids()).toEqual(['January 2025']);
    expect(stops()).toEqual(['2025-01-15']);
    unmount();
    render(<Cal defaultMonth='2026-07' />);
    await focusDay('2026-07-20');
    act(() => screen.getByRole('button', { name: 'after' }).focus());
    act(() => api?.onOpen());
    expect(stops()).toEqual(['2026-07-20']);
  });

  it('range Enter on a start moves focus and the preview on a day (Zag focusNextDay); again on a complete range', async () => {
    const onValueChange = rs.fn();
    render(<Cal mode='range' defaultMonth='2026-07' onValueChange={onValueChange} />);
    await focusDay('2026-07-10');
    key('Enter');
    await tick();
    expect(active()).toBe('2026-07-11');
    expect(trigger('2026-07-10')).toHaveAttribute('data-in-range', '');
    expect(trigger('2026-07-11')).toHaveAttribute('data-in-range', '');
    key('ArrowRight');
    key('Enter');
    await focusDay('2026-07-20');
    key('Enter');
    await tick();
    expect(active()).toBe('2026-07-21');
    expect(calls(onValueChange)).toEqual([
      [['2026-07-10', null], 'item-press'],
      [['2026-07-10', '2026-07-12'], 'item-press'],
      [['2026-07-20', null], 'item-press'],
    ]);
  });

  it('range Enter on the last visible day focuses the next month once it shows', async () => {
    render(<Cal mode='range' defaultMonth='2026-07' />);
    await focusDay('2026-07-31');
    key('Enter');
    await tick();
    expect(grids()).toEqual(['August 2026']);
    expect(active()).toBe('2026-08-01');
  });

  it('goToToday from March shows July and focuses today (OB-C17 fix)', async () => {
    const onMonthChange = rs.fn();
    render(<Cal defaultMonth='2026-03' onMonthChange={onMonthChange} />);
    act(() => api?.goToToday());
    await tick();
    expect(grids()).toEqual(['July 2026']);
    expect(document.activeElement).toBe(trigger('2026-07-08'));
    expect(calls(onMonthChange)).toEqual([['2026-07', 'action']]);
  });

  it('clear empties the value, shows today and focuses it (OB-C16 fix)', async () => {
    const onValueChange = rs.fn();
    render(<Cal defaultValue='2026-03-10' onValueChange={onValueChange} />);
    act(() => api?.clear());
    await tick();
    expect(api?.value).toBe(null);
    expect(grids()).toEqual(['July 2026']);
    expect(document.activeElement).toBe(trigger('2026-07-08'));
    expect(calls(onValueChange)).toEqual([[null, 'clear-press']]);
  });

  it('a controlled inline tuple with equal contents changes no day and emits nothing', async () => {
    const onValueChange = rs.fn();
    const onMonthChange = rs.fn();
    const props = { mode: 'range' as const, onValueChange, onMonthChange };
    const { rerender } = render(<Cal {...props} value={['2026-07-10', '2026-07-14']} />);
    await tick();
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver(records => changes.push(...records));
    observer.observe(screen.getByRole('grid'), { attributes: true, subtree: true });
    rerender(<Cal {...props} value={['2026-07-10', '2026-07-14']} />);
    await tick();
    act(() => {
      api?.setValue(['2026-07-10', '2026-07-14']);
    });
    observer.disconnect();
    expect(changes).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it('a pick on a value with a time keeps the time (showTime)', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(<Cal defaultValue='2026-06-15T14:30' onValueChange={onValueChange} />);
    await user.click(trigger('2026-06-20'));
    expect(calls(onValueChange)).toEqual([['2026-06-20T14:30', 'item-press']]);
  });

  it('timed: a date-only write gets 00:00 at first, then the last time seen (DS showTime)', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(<Cal timed defaultMonth='2026-06' onValueChange={onValueChange} />);
    await user.click(trigger('2026-06-20'));
    act(() => {
      api?.setValue('2026-06-21T14:30', 'input-change');
    });
    act(() => {
      api?.setValue(null, 'clear-press');
    });
    act(() => {
      api?.setValue('2026-06-14', 'preset-press');
    });
    expect(calls(onValueChange)).toEqual([
      ['2026-06-20T00:00', 'item-press'],
      ['2026-06-21T14:30', 'input-change'],
      [null, 'clear-press'],
      ['2026-06-14T14:30', 'preset-press'],
    ]);
  });

  it('timed: a range stays date-only (DS promotes single mode only)', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(<Cal timed mode='range' defaultMonth='2026-06' onValueChange={onValueChange} />);
    await user.click(trigger('2026-06-10'));
    expect(calls(onValueChange)).toEqual([[['2026-06-10', null], 'item-press']]);
  });

  it.each([
    ['previous-press', () => fireEvent.click(screen.getByTestId('cal--previous'))],
    ['next-press', () => fireEvent.click(screen.getByTestId('cal--next'))],
    ['list-navigation', () => key('PageDown')],
    ['action', () => api?.goToToday()],
    ['preset-press', () => api?.setValue('2026-01-10', 'preset-press')],
    ['input-change', () => api?.setValue('2026-01-10', 'input-change')],
  ] as const)('onMonthChange reports %s', async (reason, act_) => {
    const onMonthChange = rs.fn();
    render(<Cal defaultMonth='2026-03' onMonthChange={onMonthChange} />);
    await focusDay('2026-03-10');
    act(() => {
      act_();
    });
    expect(calls(onMonthChange).map(([, why]) => why)).toEqual([reason]);
  });

  it('details.cancel() keeps the value and the month, uncontrolled', async () => {
    const user = userEvent.setup();
    const cancel = (_value: unknown, details: { cancel(): void }) => details.cancel();
    render(<Cal defaultMonth='2026-07' onValueChange={cancel} onMonthChange={cancel} />);
    await user.click(trigger('2026-07-10'));
    expect(api?.value).toBe(null);
    expect(trigger('2026-07-10')).not.toHaveAttribute('data-selected');
    await user.click(screen.getByTestId('cal--next'));
    expect(grids()).toEqual(['July 2026']);
    await focusDay('2026-07-31');
    key('ArrowRight');
    await tick();
    expect(grids()).toEqual(['July 2026']);
  });

  it('fixedWeeks: false gives the month its own row count; true six', () => {
    const { unmount } = render(<Cal defaultMonth='2026-02' />);
    // February 2026 starts on a Sunday: exactly 4 weeks.
    expect(screen.getAllByTestId('cal--week')).toHaveLength(4);
    unmount();
    render(<Cal defaultMonth='2026-02' fixedWeeks />);
    expect(screen.getAllByTestId('cal--week')).toHaveLength(6);
  });

  it('announces the value assertively, a range as start – end (Zag formatSelectedDate)', async () => {
    const user = userEvent.setup();
    const announced: [string, string][] = [];
    setAnnouncer((text, priority) => announced.push([text, priority]));
    render(<Cal mode='range' defaultMonth='2026-07' />);
    await user.click(trigger('2026-07-10'));
    await user.click(trigger('2026-07-14'));
    expect(announced).toEqual([
      ['Friday, July 10, 2026', 'assertive'],
      ['Friday, July 10 – Tuesday, July 14, 2026', 'assertive'],
    ]);
  });

  it('splits a range announcement at the last shared literal before the end (Zag formatRange, ko)', async () => {
    const user = userEvent.setup();
    const announced: string[] = [];
    setAnnouncer(text => announced.push(text));
    render(<Cal mode='range' locale='ko' defaultMonth='2026-10' />);
    await user.click(trigger('2026-10-16'));
    await user.click(trigger('2026-10-20'));
    expect(announced.at(-1)).toBe('2026년 10월 16일 금요일 – 20일 화요일');
  });

  it('a controlled value: the stop follows the start', () => {
    function Controlled() {
      const [value, setValue] = useState<CalendarValue | null>('2026-07-03');
      return <Cal value={value} onValueChange={setValue} />;
    }
    render(<Controlled />);
    expect(stops()).toEqual(['2026-07-03']);
    fireEvent.click(trigger('2026-07-22'));
    expect(stops()).toEqual(['2026-07-22']);
    expect(trigger('2026-07-22')).toHaveAttribute('data-selected', '');
  });
});

describe('calendar today (OB-C6 fix)', () => {
  const zone = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = 'Asia/Tokyo';
  });
  afterAll(() => {
    process.env.TZ = zone;
  });

  it('aria-current and data-today follow the local day, read on connect, never in render', async () => {
    rs.setSystemTime(new Date('2026-07-08T00:30:00'));
    const { rerender } = render(<Cal />);
    expect(day('2026-07-08')).toHaveAttribute('aria-current', 'date');
    expect(trigger('2026-07-08')).toHaveAttribute('data-today', '');
    expect(day('2026-07-07')).not.toHaveAttribute('aria-current');
    const now = rs.spyOn(Date, 'now');
    rerender(<Cal disabled={false} />);
    expect(now).not.toHaveBeenCalled();
    now.mockRestore();
  });

  it('after midnight with no visibilitychange, onOpen, a focus in the grid and goToToday act on the new day', async () => {
    rs.setSystemTime(new Date('2026-07-08T23:59:00'));
    render(<Cal defaultMonth='2026-07' />);
    expect(trigger('2026-07-08')).toHaveAttribute('data-today', '');
    rs.setSystemTime(new Date('2026-07-09T00:01:00'));
    act(() => api?.onOpen());
    expect(trigger('2026-07-09')).toHaveAttribute('data-today', '');
    rs.setSystemTime(new Date('2026-07-10T00:01:00'));
    await focusDay('2026-07-20');
    expect(trigger('2026-07-10')).toHaveAttribute('data-today', '');
    rs.setSystemTime(new Date('2026-07-11T00:01:00'));
    act(() => api?.goToToday());
    await tick();
    expect(active()).toBe('2026-07-11');
  });

  it('the today option replaces the clock', () => {
    render(<Cal today='2026-01-05' />);
    expect(grids()).toEqual(['January 2026']);
    expect(trigger('2026-01-05')).toHaveAttribute('data-today', '');
  });
});

// B19 probes (R294): each case asserts the fix a UI SDK 64223f12 commit made, adapted to this
// calendar (no controller, no `multiple` mode, no month or year selects: the header's label is the
// grid's `yearLabel`).
describe('UI SDK 64223f12 calendar fixes', () => {
  // Chromium and Firefox focus a cell with a tabindex on mousedown, unless it's prevented; one
  // without a tabindex blurs the focused day.
  const chromiumPress = (el: HTMLElement) => {
    fireEvent.pointerDown(el);
    if (fireEvent.mouseDown(el)) {
      act(() =>
        el.hasAttribute('tabindex')
          ? el.focus()
          : ofType(document.activeElement, HTMLElement).blur(),
      );
    }
    fireEvent.pointerUp(el);
    fireEvent.click(el, { detail: 1 });
  };
  const safariPress = (el: HTMLElement) => {
    fireEvent.pointerDown(el);
    fireEvent.pointerUp(el);
    fireEvent.click(el, { detail: 1 });
  };

  // 0410825d (taken at c0159a7b; Zag 1.43.3 still focuses a DS day there).
  it('keep focus off days past min and max on press', async () => {
    for (const press of [chromiumPress, safariPress]) {
      const { unmount } = render(<Cal defaultMonth='2026-07' min='2026-07-10' max='2026-07-25' />);
      expect(trigger('2026-07-05')).not.toHaveAttribute('tabindex');
      expect(trigger('2026-07-28')).not.toHaveAttribute('tabindex');
      await focusDay('2026-07-16');
      press(trigger('2026-07-05'));
      press(trigger('2026-07-28'));
      await tick();
      expect(active()).toBe('2026-07-16');
      expect(trigger('2026-07-16')).toHaveAttribute('tabindex', '0');
      unmount();
    }
  });

  // 0410825d's roving half (ours: a `min` that moves past the focused day).
  it('a day past min or max never holds the tab stop', async () => {
    const { rerender } = render(<Cal defaultMonth='2026-07' />);
    await focusDay('2026-07-05');
    act(() => ofType(document.activeElement, HTMLElement).blur());
    rerender(<Cal defaultMonth='2026-07' min='2026-07-10' />);
    expect(trigger('2026-07-05')).not.toHaveAttribute('tabindex');
    expect(stops()).toHaveLength(1);
  });

  // 0410825d's other case, which holds today.
  it('an unavailable day still takes focus from a press', async () => {
    render(<Cal defaultMonth='2026-07' unavailable={['2026-07-05']} />);
    expect(trigger('2026-07-05')).toHaveAttribute('tabindex', '-1');
    await focusDay('2026-07-16');
    chromiumPress(trigger('2026-07-05'));
    expect(active()).toBe('2026-07-05');
  });

  // c52e8ad5. No year select here: the grid's `yearLabel` formats through `setUTCFullYear`.
  it('label years below 100 as themselves in the year select', () => {
    render(<Cal defaultMonth='0050-06' />);
    expect(api?.gridState(0)?.yearLabel).toBe('50');
  });

  // 82280139. No `multiple` mode or controller; the api's setValue carries the case.
  it("keep a calendar or date picker's value when setValue gets text that isn't a date", () => {
    const set = (value: CalendarValue | null) => {
      let accepted: boolean | undefined;
      act(() => {
        accepted = api?.setValue(value);
      });
      return accepted;
    };
    const onValueChange = rs.fn();
    const { unmount } = render(<Cal defaultValue='2026-10-20' onValueChange={onValueChange} />);
    for (const text of ['25/12/2026', '2026-02-30', 'tomorrow']) {
      expect(set(text)).toBe(false);
    }
    expect([api?.value, onValueChange.mock.calls]).toEqual(['2026-10-20', []]);
    expect(set(null)).toBe(true);
    unmount();

    render(<Cal mode='range' defaultValue={['2026-10-20', '2026-10-22']} />);
    // A range of one date, as an untyped caller may pass.
    const short: CalendarValue = ['2026-10-21', null];
    short.splice(1);
    expect(set(short)).toBe(false);
    expect(api?.value).toEqual(['2026-10-20', '2026-10-22']);
  });
});

describe('calendar (UI SDK c0159a7b re-sync)', () => {
  // 7a875ae3: an empty calendar opens on today's month within its bounds (Zag clamps it too).
  it.each([
    ['min', { min: '2027-03-15' }, 'March 2027', '2027-03-15'],
    ['max', { max: '2026-05-20' }, 'May 2026', '2026-05-01'],
  ] as const)(
    'with nothing selected, today past %s shows the month inside the bounds',
    (_, bounds, label, stop) => {
      render(<Cal {...bounds} />);
      expect(grids()).toEqual([label]);
      expect(stops()).toEqual([stop]);
    },
  );

  // 29dd15f0.
  it('weekdayFormat writes the weekday headers', () => {
    render(<Cal defaultMonth='2026-07' weekdayFormat='two-letter' />);
    expect(screen.getAllByRole('columnheader', { hidden: true }).map(th => th.textContent)).toEqual(
      ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    );
  });
});
