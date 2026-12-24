// The lab DateInput against DS DateInput on react-aria: every components/DateInput/DateInput.test.tsx
// case (wrapper-level analytics, R71), the DateInput.e2e.ts scenarios by test id, the recon
// date-input.md §6 rows (P3–P17) as jsdom tests, the named fixes (spec §4 date-input-api), the
// public API, and look parity against the DS stories.
import type { ReactElement } from 'react';

import { CalendarDate, CalendarDateTime } from '@internationalized/date';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { DateFormatProvider } from '../../../components/DateFormatProvider';
import {
  DateInput as DsDateInput,
  type DateInputProps as DsDateInputProps,
} from '../../../components/DateInput';
import * as DsStories from '../../../components/DateInput/DateInput.stories';
import { HStack, VStack } from '../../../components/Stack';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { byTestId, defined, ofType } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import { Field, FieldDescription, FieldLabel } from '../Field';
import * as LabStories from './DateInput.stories';
import * as LabIndex from './index';
import {
  DateInput,
  type DateInputGranularity,
  type DateInputProps,
  type DateInputValueChangeDetails,
  type DateInputValueChangeReason,
} from './index';

const seg = (type: string, id = 'di') => screen.getByTestId(`${id}--segment-${type}`);
const group = (id = 'di') => ofType(seg('day', id).parentElement, HTMLElement, 'the group');
/** What the field shows: segments and literals in order (not the description). */
const shown = (id = 'di') =>
  [...group(id).children]
    .filter(
      el => el.getAttribute('role') === 'spinbutton' || el.getAttribute('aria-hidden') === 'true',
    )
    .map(el => el.textContent)
    .join('');
const focusedTestId = () => document.activeElement?.getAttribute('data-testid');
const calls = (fn: ReturnType<typeof rs.fn>) =>
  fn.mock.calls.map(([value, details]: unknown[]) => [
    value,
    typeof details === 'object' && details !== null && 'reason' in details
      ? details.reason
      : undefined,
  ]);
const focus = (el: HTMLElement) => act(() => el.focus());

describe('Attribute pass-through (wrapper-level)', () => {
  it('forwards data-analytics-id to the wrapper <div>', () => {
    render(<DateInput data-testid='date-input' data-analytics-id='DATE_FROM' />);

    const root = screen.getByTestId('date-input');
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveAttribute('data-analytics-id', 'DATE_FROM');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'filter', field: 'date_from' });

    render(
      <DateInput
        data-testid='date-input'
        data-analytics-id='DATE_FROM'
        data-analytics-props={payload}
      />,
    );

    const root = screen.getByTestId('date-input');
    expect(root).toHaveAttribute('data-analytics-id', 'DATE_FROM');
    expect(root).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not strand the analytics-id on inner segments or controls (wrapper-level contract)', () => {
    render(
      <DateInput
        data-testid='date-input'
        data-analytics-id='DATE_FROM'
        defaultValue='2026-01-01'
      />,
    );

    const root = screen.getByTestId('date-input');
    const segments = root.querySelectorAll('span');
    expect(segments.length).toBeGreaterThan(0);
    for (const segment of segments) {
      expect(segment).not.toHaveAttribute('data-analytics-id');
    }
    const clear = screen.getByTestId('date-input--clear');
    expect(clear).toHaveAttribute('aria-label', 'Clear');
    expect(clear).not.toHaveAttribute('data-analytics-id');
  });
});

describe('Click resolution', () => {
  it('captures clicks on the clear button under the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <DateInput
        data-testid='date-input'
        data-analytics-id='DATE_FROM'
        defaultValue='2026-01-01'
      />,
    );

    await userEvent.click(screen.getByTestId('date-input--clear'));

    expect(captured).toHaveBeenCalledWith('DATE_FROM');
  });

  it('captures clicks on the wrapper itself under the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(<DateInput data-testid='date-input' data-analytics-id='DATE_FROM' />);

    await userEvent.click(screen.getByTestId('date-input'));

    expect(captured).toHaveBeenCalledWith('DATE_FROM');
  });
});

describe('Persistence', () => {
  it('survives a controlled value change without dropping the attribute', () => {
    const { rerender } = render(
      <DateInput
        data-testid='date-input'
        data-analytics-id='DATE_FROM'
        defaultValue='2026-01-01'
      />,
    );

    expect(screen.getByTestId('date-input')).toHaveAttribute('data-analytics-id', 'DATE_FROM');

    rerender(
      <DateInput
        data-testid='date-input'
        data-analytics-id='DATE_FROM'
        defaultValue='2026-06-15'
      />,
    );

    expect(screen.getByTestId('date-input')).toHaveAttribute('data-analytics-id', 'DATE_FROM');
  });
});

describe('Size variants (confirms InputGroup scaling, no DateInput code change)', () => {
  const heights = [
    [undefined, 'h-36'],
    ['medium', 'h-32'],
    ['small', 'h-24'],
    ['inline-edit', 'h-28'],
  ] as const;
  for (const [size, height] of heights) {
    it(`renders the ${size ?? 'default'} InputGroup height (${height})`, () => {
      render(<DateInput data-testid='date-input' size={size} />);
      expect(screen.getByTestId('date-input--input-group')).toHaveClass(height);
    });
  }
});

// components/DateInput/DateInput.e2e.ts "Interactions" and "Accessibility", by test id.
describe('DS e2e scenarios', () => {
  it('a focused segment is the focused element and carries the DS focus highlight', async () => {
    render(<DateInput data-testid='di' />);
    await focus(seg('day'));
    expect(seg('day')).toHaveFocus();
    expect(seg('day')).toHaveClass('focus:bg-bg-fill-brand', 'focus:text-text-primary-alt');
  });

  it('typing 15 into the day shows 15', async () => {
    render(<DateInput data-testid='di' />);
    await focus(seg('day'));
    await userEvent.keyboard('15');
    expect(seg('day')).toHaveTextContent(/^15$/);
  });

  it('the AM/PM segment of a filled 12 hour field reads AM or PM', () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateInput data-testid='di' granularity='minute' defaultValue='2026-01-01T22:00' />
      </DateFormatProvider>,
    );
    expect(seg('day-period').textContent).toMatch(/^(AM|PM)$/);
  });

  it('a read-only field has no button', () => {
    render(<DateInput data-testid='di' readOnly defaultValue='2026-01-01' />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('a read-only day has no tabindex, takes no focus and is aria-readonly', async () => {
    render(<DateInput data-testid='di' readOnly defaultValue='2026-01-01' />);
    const day = seg('day');
    expect(day).not.toHaveAttribute('tabindex');
    await focus(day);
    expect(day).not.toHaveFocus();
    // OB-DI15: DS hides read-only segments (`aria-hidden`); the lab keeps them spinbuttons.
    expect(day).toHaveAttribute('aria-readonly', 'true');
    expect(day).toHaveAttribute('role', 'spinbutton');
  });

  it('Tab from the page focuses the first segment', async () => {
    render(<DateInput data-testid='di' />);
    await userEvent.tab();
    expect(seg('day')).toHaveFocus();
  });

  it('ArrowRight moves from the day to the month', async () => {
    render(<DateInput data-testid='di' />);
    await focus(seg('day'));
    await userEvent.keyboard('{ArrowRight}');
    expect(seg('month')).toHaveFocus();
  });
});

describe('Typing (recon date-input.md §6 P3)', () => {
  it('day 3 waits; 5 after it starts over and moves on', async () => {
    render(<DateInput data-testid='di' />);
    await focus(seg('day'));
    await userEvent.keyboard('3');
    expect(seg('day')).toHaveTextContent(/^3$/);
    expect(seg('day')).toHaveFocus();
    await userEvent.keyboard('5');
    expect(seg('day')).toHaveTextContent(/^5$/);
    expect(seg('month')).toHaveFocus();
  });

  it('day 0 shows 0 and waits; 05 shows 5', async () => {
    render(<DateInput data-testid='di' />);
    await focus(seg('day'));
    await userEvent.keyboard('0');
    expect(seg('day')).toHaveTextContent(/^0$/);
    expect(seg('day')).toHaveFocus();
    await userEvent.keyboard('5');
    expect(seg('day')).toHaveTextContent(/^5$/);
    expect(seg('month')).toHaveFocus();
  });

  it('month 1 waits as Jan; 13 is Mar and moves on', async () => {
    render(<DateInput data-testid='di' />);
    await focus(seg('month'));
    await userEvent.keyboard('1');
    expect(seg('month')).toHaveTextContent(/^Jan$/);
    expect(seg('month')).toHaveFocus();
    await userEvent.keyboard('3');
    expect(seg('month')).toHaveTextContent(/^Mar$/);
    expect(seg('year')).toHaveFocus();
  });

  it('a year takes four digits', async () => {
    render(<DateInput data-testid='di' granularity='hour' />);
    await focus(seg('year'));
    await userEvent.keyboard('202');
    expect(seg('year')).toHaveFocus();
    await userEvent.keyboard('6');
    expect(seg('year')).toHaveTextContent(/^2026$/);
    expect(seg('hour')).toHaveFocus();
  });

  it('a 12 hour clock: 1 waits, 12 moves on; a 24 hour clock: 3 moves on', async () => {
    const { unmount } = render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateInput data-testid='di' granularity='minute' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('1');
    // Shown padded while it waits, as react-aria (probe P3).
    expect(seg('hour')).toHaveTextContent(/^01$/);
    expect(seg('hour')).toHaveFocus();
    await userEvent.keyboard('2');
    expect(seg('hour')).toHaveTextContent(/^12$/);
    expect(seg('minute')).toHaveFocus();
    unmount();
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <DateInput data-testid='di' granularity='minute' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('3');
    expect(seg('hour')).toHaveTextContent(/^03$/);
    expect(seg('minute')).toHaveFocus();
  });

  it('a and p pick AM and PM; / and letters do nothing in a numeric segment', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateInput data-testid='di' granularity='minute' defaultValue='2026-01-01T10:00' />
      </DateFormatProvider>,
    );
    await focus(seg('day-period'));
    await userEvent.keyboard('p');
    expect(seg('day-period')).toHaveTextContent(/^PM$/);
    await focus(seg('day-period'));
    await userEvent.keyboard('a');
    expect(seg('day-period')).toHaveTextContent(/^AM$/);
    await focus(seg('day'));
    await userEvent.keyboard('/x');
    expect(seg('day')).toHaveTextContent(/^1$/);
    expect(seg('day')).toHaveFocus();
  });
});

describe('Emission (P4, OB-DI10, OB-DI11)', () => {
  it('typing 01012026 into an empty date emits once; retyping the year emits once more', async () => {
    const onValueChange = rs.fn();
    render(<DateInput data-testid='di' onValueChange={onValueChange} />);
    await focus(seg('day'));
    await userEvent.keyboard('01012026');
    expect(calls(onValueChange)).toEqual([['2026-01-01', 'input-change']]);
    await focus(seg('year'));
    await userEvent.keyboard('2027');
    expect(calls(onValueChange)).toEqual([
      ['2026-01-01', 'input-change'],
      ['2027-01-01', 'input-change'],
    ]);
  });

  it('emptying a segment of a value emits null', async () => {
    const onValueChange = rs.fn();
    render(<DateInput data-testid='di' defaultValue='2026-01-05' onValueChange={onValueChange} />);
    await focus(seg('day'));
    await userEvent.keyboard('{Backspace}');
    expect(calls(onValueChange)).toEqual([[null, 'input-change']]);
  });
});

describe('Arrows (P5)', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(new Date(2026, 6, 8, 12, 0));
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  it('an empty day steps from today', async () => {
    render(<DateInput data-testid='di' />);
    await focus(seg('day'));
    await userEvent.keyboard('{ArrowUp}');
    expect(seg('day')).toHaveTextContent(/^8$/);
  });

  it('an empty hour starts at 12 AM on a 12 hour clock, 00 on a 24 hour clock', async () => {
    const { unmount } = render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateInput data-testid='di' granularity='minute' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowUp}');
    expect(seg('hour')).toHaveTextContent(/^12$/);
    expect(seg('day-period')).toHaveTextContent(/^AM$/);
    unmount();
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <DateInput data-testid='di' granularity='minute' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowDown}');
    expect(seg('hour')).toHaveTextContent(/^00$/);
  });

  it('page keys: minute 07 → 15 → 00 (rounded), month +2', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <DateInput data-testid='di' granularity='minute' defaultValue='2026-01-01T10:07' />
      </DateFormatProvider>,
    );
    await focus(seg('minute'));
    await userEvent.keyboard('{PageUp}');
    expect(seg('minute')).toHaveTextContent(/^15$/);
    await userEvent.keyboard('{PageDown}');
    expect(seg('minute')).toHaveTextContent(/^00$/);
    await focus(seg('month'));
    await userEvent.keyboard('{PageUp}');
    expect(seg('month')).toHaveTextContent(/^Mar$/);
  });

  it('Home and End on a 12 hour clock: 12 and 11', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateInput data-testid='di' granularity='minute' defaultValue='2026-01-01T15:00' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{Home}');
    expect(seg('hour')).toHaveTextContent(/^12$/);
    await userEvent.keyboard('{End}');
    expect(seg('hour')).toHaveTextContent(/^11$/);
  });

  it('End on a day in February shows 31 until blur, then 28 (OB-DI1)', async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <DateInput data-testid='di' defaultValue='2026-02-10' onValueChange={onValueChange} />
        <button type='button' data-testid='after'>
          after
        </button>
      </>,
    );
    await focus(seg('day'));
    await userEvent.keyboard('{End}');
    expect(seg('day')).toHaveTextContent(/^31$/);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('after'));
    expect(seg('day')).toHaveTextContent(/^28$/);
    expect(calls(onValueChange)).toEqual([['2026-02-28', 'input-change']]);
  });
});

describe('Backspace and Delete (P6)', () => {
  const cases: [string, string, string, string[]][] = [
    ['day 05', '2026-01-05', 'day', ['']],
    ['day 15', '2026-01-15', 'day', ['1', '']],
    ['month 01', '2026-01-15', 'month', ['']],
    ['year 2026', '2026-01-15', 'year', ['202']],
  ];
  for (const [label, value, type, steps] of cases) {
    it(`${label}: ${steps.map(step => step || 'empty').join(' → ')}`, async () => {
      render(<DateInput data-testid='di' defaultValue={value} />);
      await focus(seg(type));
      for (const step of steps) {
        await userEvent.keyboard('{Backspace}');
        if (step) expect(seg(type)).toHaveTextContent(new RegExp(`^${step}$`));
        else expect(seg(type)).toHaveAttribute('data-placeholder');
      }
    });
  }

  for (const [granularity, previous] of [
    ['hour', 'hour'],
    ['minute', 'minute'],
  ] as const) {
    it(`${granularity} granularity, 12 h: one Backspace empties AM/PM and moves to the ${previous}`, async () => {
      render(
        <DateFormatProvider order='day-first' hourCycle={12}>
          <DateInput data-testid='di' granularity={granularity} defaultValue='2026-01-01T22:00' />
        </DateFormatProvider>,
      );
      await focus(seg('day-period'));
      await userEvent.keyboard('{Backspace}');
      expect(seg('day-period')).toHaveAttribute('data-placeholder');
      expect(seg(previous)).toHaveFocus();
    });
  }

  it('Delete is Backspace', async () => {
    render(<DateInput data-testid='di' defaultValue='2026-01-15' />);
    await focus(seg('day'));
    await userEvent.keyboard('{Delete}');
    expect(seg('day')).toHaveTextContent(/^1$/);
  });
});

describe('Blur, control, Clear and pointer (P7–P11)', () => {
  it('P7: 30 Feb then Tab out shows 28 Feb and emits once (OB-DI1)', async () => {
    const onValueChange = rs.fn();
    render(<DateInput data-testid='di' defaultValue='2026-01-30' onValueChange={onValueChange} />);
    await focus(seg('month'));
    await userEvent.keyboard('02');
    expect(shown()).toBe('30 Feb, 2026');
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.tab(); // the year
    await userEvent.tab(); // Clear: out of the group
    expect(shown()).toBe('28 Feb, 2026');
    expect(calls(onValueChange)).toEqual([['2026-02-28', 'input-change']]);
  });

  it('P8: a controlled field the parent does not update snaps back', async () => {
    const onValueChange = rs.fn();
    render(<DateInput data-testid='di' value='2026-01-01' onValueChange={onValueChange} />);
    await focus(seg('day'));
    await userEvent.keyboard('05');
    expect(calls(onValueChange)).toEqual([['2026-01-05', 'input-change']]);
    expect(shown()).toBe('1 Jan, 2026');
  });

  it('P9: Clear emits null and focuses the first segment (OB-DI8)', async () => {
    const onValueChange = rs.fn();
    render(<DateInput data-testid='di' defaultValue='2026-01-01' onValueChange={onValueChange} />);
    await userEvent.click(screen.getByTestId('di--clear'));
    expect(calls(onValueChange)).toEqual([[null, 'clear-press']]);
    expect(seg('day')).toHaveFocus();
    expect(screen.queryByTestId('di--clear')).toBeNull();
  });

  it('P10: a press on a literal focuses the segment before it; on an empty field, the first', async () => {
    const { unmount } = render(<DateInput data-testid='di' defaultValue='2026-01-01' />);
    // The ", " literal after the month.
    fireEvent.mouseDown(defined(seg('month').nextElementSibling, 'the literal'), { button: 0 });
    expect(seg('month')).toHaveFocus();
    unmount();
    render(<DateInput data-testid='di' />);
    fireEvent.mouseDown(defined(seg('month').nextElementSibling, 'the literal'), { button: 0 });
    expect(seg('day')).toHaveFocus();
  });

  it('P11: Tab walks the segments one by one, then Clear', async () => {
    render(<DateInput data-testid='di' defaultValue='2026-01-01' />);
    const order: (string | null | undefined)[] = [];
    for (let step = 0; step < 4; step++) {
      await userEvent.tab();
      order.push(focusedTestId());
    }
    expect(order).toEqual([
      'di--segment-day',
      'di--segment-month',
      'di--segment-year',
      'di--clear',
    ]);
  });
});

describe('Providers, disabled, read-only, autoFocus (P13, P14, P17)', () => {
  it('P13: day-first 1 Jan, 2026 10:00 PM; month-first Jan 1, 2026 10:00 PM', () => {
    render(
      <>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <DateInput data-testid='a' granularity='minute' defaultValue='2026-01-01T22:00' />
        </DateFormatProvider>
        <DateFormatProvider order='month-first' hourCycle={12}>
          <DateInput data-testid='b' granularity='minute' defaultValue='2026-01-01T22:00' />
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <DateInput data-testid='c' granularity='minute' defaultValue='2026-01-01T22:00' />
        </DateFormatProvider>
      </>,
    );
    expect(shown('a')).toBe('1 Jan, 2026 10:00 PM');
    expect(shown('b')).toBe('Jan 1, 2026 10:00 PM');
    expect(shown('c')).toBe('1 Jan, 2026 22:00');
  });

  it('P14: disabled: spinbuttons out of the Tab order, aria-disabled group, Clear disabled', () => {
    render(<DateInput data-testid='di' disabled defaultValue='2026-01-01' />);
    for (const type of ['day', 'month', 'year']) expect(seg(type)).not.toHaveAttribute('tabindex');
    expect(group()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('di--clear')).toBeDisabled();
  });

  it('P14: read-only: aria-readonly spinbuttons with no tabindex, no Clear, DS literal-variant look', () => {
    render(<DateInput data-testid='di' readOnly defaultValue='2026-01-01' />);
    for (const type of ['day', 'month', 'year']) {
      expect(seg(type)).toHaveAttribute('aria-readonly', 'true');
      expect(seg(type)).not.toHaveAttribute('tabindex');
      expect(seg(type)).toHaveClass('cursor-not-allowed', 'rounded-2', 'select-none');
      expect(seg(type)).not.toHaveClass('px-1');
    }
    expect(group()).toHaveAttribute('data-readonly', 'true');
    expect(group()).toHaveClass('cursor-not-allowed');
    expect(screen.queryByTestId('di--clear')).toBeNull();
  });

  it('P17: autoFocus focuses the first segment after mount', async () => {
    render(<DateInput data-testid='di' autoFocus />);
    await waitFor(() => expect(seg('day')).toHaveFocus());
  });
});

describe('The body (spec §3.2)', () => {
  it('a half-typed field after blur keeps its segments and Clear; Clear empties it without an emit', async () => {
    const onValueChange = rs.fn();
    render(<DateInput data-testid='di' onValueChange={onValueChange} />);
    expect(screen.getByText('Select a date')).toBeInTheDocument();
    expect(group()).toHaveClass('opacity-0');
    await focus(seg('day'));
    await userEvent.keyboard('15');
    await act(() => seg('month').blur());
    expect(screen.queryByText('Select a date')).toBeNull();
    expect(group()).not.toHaveClass('opacity-0');
    expect(seg('day')).toHaveTextContent(/^15$/);
    await userEvent.click(screen.getByTestId('di--clear'));
    expect(seg('day')).toHaveAttribute('data-placeholder');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('disabled date and time: the DS literals fade, the locale ":" does not', () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <DateInput data-testid='di' disabled granularity='minute' defaultValue='2026-01-01T10:00' />
      </DateFormatProvider>,
    );
    const literal = (text: string) =>
      [...group().children].find(
        el => el.getAttribute('aria-hidden') === 'true' && el.textContent === text,
      );
    expect(literal(', ')).toHaveClass('opacity-50', 'cursor-not-allowed');
    expect(literal(':')).toHaveClass('cursor-not-allowed');
    expect(literal(':')).not.toHaveClass('opacity-50');
    for (const el of [...group().children].filter(item => item.textContent === ' ')) {
      expect(el).toHaveClass('opacity-50');
    }
  });

  it('consumer id and aria-label land on the group, not the wrapper (OB-DI9)', () => {
    render(<DateInput data-testid='di' id='start' aria-label='Start date' />);
    expect(screen.getByTestId('di')).not.toHaveAttribute('id');
    expect(screen.getByTestId('di')).not.toHaveAttribute('aria-label');
    expect(screen.getByRole('group', { name: 'Start date' })).toBe(group());
    expect(group()).toHaveAttribute('id', 'start');
    expect(group()).toHaveAttribute('data-slot', 'input');
  });

  it('a lab Field label names the group and its description describes it', () => {
    render(
      <Field>
        <FieldLabel>Start</FieldLabel>
        <DateInput data-testid='di' defaultValue='2026-01-01' />
        <FieldDescription>When it begins</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole('group', { name: 'Start' })).toBe(group());
    const described = (group().getAttribute('aria-describedby') ?? '').split(' ');
    const texts = described.map(idRef => document.getElementById(idRef)?.textContent);
    expect(texts).toContain('When it begins');
    expect(texts).toContain('Selected Date: January 1, 2026');
  });

  it('out of range sets aria-invalid on the group (OB-DI3); invalid wins over the Field', () => {
    const { unmount } = render(
      <DateInput data-testid='di' defaultValue='2026-01-10' max='2026-01-05' />,
    );
    expect(group()).toHaveAttribute('aria-invalid', 'true');
    unmount();
    render(
      <Field invalid>
        <DateInput data-testid='di' invalid={false} defaultValue='2026-01-01' />
      </Field>,
    );
    expect(group()).not.toHaveAttribute('aria-invalid');
  });

  it('name submits the ISO value in a form (OB-DI2)', () => {
    render(
      <form data-testid='form'>
        <DateInput data-testid='di' name='start' defaultValue='2026-01-01' />
      </form>,
    );
    const data = new FormData(byTestId('form', HTMLFormElement));
    expect(data.get('start')).toBe('2026-01-01');
  });

  it('details.cancel() in uncontrolled mode keeps the value and the fields', async () => {
    const onValueChange = rs.fn((_value: string | null, details: DateInputValueChangeDetails) =>
      details.cancel(),
    );
    render(
      <form data-testid='form'>
        <DateInput
          data-testid='di'
          name='d'
          defaultValue='2026-01-01'
          onValueChange={onValueChange}
        />
      </form>,
    );
    await focus(seg('day'));
    await userEvent.keyboard('05');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(shown()).toBe('1 Jan, 2026');
    expect(new FormData(byTestId('form', HTMLFormElement)).get('d')).toBe('2026-01-01');
  });

  it('keeps the un-slotted div InlineEdit selects (structure check)', () => {
    const { container } = render(<DateInput data-testid='di' showIcon={false} />);
    expect(
      container.querySelectorAll('[data-slot=input-group] > div:not([data-slot])'),
    ).toHaveLength(1);
    expect(group().parentElement).toHaveClass('relative', 'flex-1', 'h-full', 'pl-12');
  });

  it('segments keep data-segment and data-placeholder hooks and the --segment test ids', () => {
    render(<DateInput data-testid='di' granularity='second' />);
    for (const type of ['day', 'month', 'year', 'hour', 'minute', 'second']) {
      expect(seg(type)).toHaveAttribute('data-placeholder');
      expect(seg(type).hasAttribute('data-segment')).toBe(true);
    }
  });

  it('an invalid value, bound or timeStep warns once and is dropped', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <DateInput
        data-testid='di'
        defaultValue='2026-13-45'
        min='nope'
        granularity='minute'
        timeStep={0}
        showTimeDropdown
      />,
    );
    expect(seg('day')).toHaveAttribute('data-placeholder');
    const messages = warn.mock.calls.map(([message]) => String(message));
    expect(messages.filter(message => message.includes('timeStep 0'))).toHaveLength(1);
    expect(messages.filter(message => message.includes('defaultValue "2026-13-45"'))).toHaveLength(
      1,
    );
    expect(messages.filter(message => message.includes('min "nope"'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('a bad timeStep gives the TimeDropdown the DS default of 30 minutes', async () => {
    rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<DateInput data-testid='di' granularity='minute' timeStep={0} showTimeDropdown />);
    await act(() => seg('hour').focus());
    const list = screen.getByTestId('di--time-dropdown');
    expect(list.querySelectorAll('[role=option]')).toHaveLength(48);
    rs.restoreAllMocks();
  });

  it('a date-only value in a date-time field shows 00:00 instead of throwing (OB-DI14)', () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <DateInput data-testid='di' granularity='minute' defaultValue='2026-01-01' />
      </DateFormatProvider>,
    );
    expect(shown()).toBe('1 Jan, 2026 00:00');
  });

  it('paste takes an ISO date or a date in the user language (added)', async () => {
    const onValueChange = rs.fn();
    render(<DateInput data-testid='di' onValueChange={onValueChange} />);
    await focus(seg('day'));
    await userEvent.paste('2026-03-15');
    await userEvent.paste('Mar 16, 2026');
    expect(calls(onValueChange)).toEqual([
      ['2026-03-15', 'paste'],
      ['2026-03-16', 'paste'],
    ]);
    expect(shown()).toBe('16 Mar, 2026');
  });

  it('passes checkPattern spinbutton on a segment', async () => {
    render(<DateInput data-testid='di' defaultValue='2026-01-01' />);
    await checkPattern(seg('day'), 'spinbutton', { act });
    await checkPattern(seg('month'), 'spinbutton', { act });
  });
});

describe('User language (kernel userLocale, read on connect)', () => {
  let languages: PropertyDescriptor | undefined;
  beforeEach(() => {
    languages = Object.getOwnPropertyDescriptor(window.navigator, 'languages');
  });
  afterEach(() => {
    if (languages) Object.defineProperty(window.navigator, 'languages', languages);
    else Reflect.deleteProperty(window.navigator, 'languages');
  });
  const speak = (...locales: string[]) =>
    Object.defineProperty(window.navigator, 'languages', { value: locales, configurable: true });

  it('ru-RU: дд мм гггг placeholders, Russian names, no AM/PM, English month text', () => {
    speak('ru-RU');
    render(
      <>
        <DateInput data-testid='a' granularity='minute' />
        <DateInput data-testid='b' defaultValue='2026-02-05' />
      </>,
    );
    expect(shown('a')).toBe('дд мм, гггг ––:––');
    expect(seg('day', 'a')).toHaveAttribute('aria-label', 'день');
    expect(seg('month', 'a')).toHaveAttribute('aria-label', 'месяц');
    expect(seg('year', 'a')).toHaveAttribute('aria-label', 'год');
    expect(screen.queryByTestId('a--segment-day-period')).toBeNull();
    expect(shown('b')).toBe('5 Feb, 2026');
  });

  it('en-US: dd mm yyyy and a 12 hour clock typed with a / p', async () => {
    speak('en-US');
    render(<DateInput data-testid='di' granularity='minute' defaultValue='2026-01-01T10:00' />);
    expect(seg('day-period')).toHaveTextContent(/^AM$/);
    await focus(seg('day-period'));
    await userEvent.keyboard('p');
    expect(seg('day-period')).toHaveTextContent(/^PM$/);
  });
});

// The DS stories' lab twins with the same Stack layout, for lookParity.
const LabStates = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Default</span>
      <DateInput />
      <DateInput defaultValue='2026-01-01' />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Disabled</span>
      <DateInput disabled />
      <DateInput disabled defaultValue='2026-01-01' />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Error</span>
      <DateInput invalid />
      <DateInput invalid defaultValue='2026-01-01' />
    </VStack>
  </HStack>
);

const LabSizes = () => (
  <HStack gap={24}>
    <VStack gap={16}>
      {(['default', 'medium', 'small'] as const).map(size => (
        <VStack gap={4} key={size}>
          <span className='sb-annotation'>{size}</span>
          <DateInput size={size} />
        </VStack>
      ))}
    </VStack>
    <VStack gap={16}>
      {(['default', 'medium', 'small'] as const).map(size => (
        <VStack gap={4} key={size}>
          <span className='sb-annotation'>{size}</span>
          <DateInput size={size} defaultValue='2026-01-01' />
        </VStack>
      ))}
    </VStack>
  </HStack>
);

const LabFilled = () => (
  <VStack gap={16}>
    <VStack gap={4}>
      <span className='sb-annotation'>Date</span>
      <DateInput defaultValue='2026-01-01' />
    </VStack>
    <DateFormatProvider order='day-first' hourCycle={24}>
      <VStack gap={4}>
        <span className='sb-annotation'>Date + time (24h)</span>
        <DateInput granularity='minute' defaultValue='2026-01-01T22:00' />
      </VStack>
    </DateFormatProvider>
    <DateFormatProvider order='day-first' hourCycle={12}>
      <VStack gap={4}>
        <span className='sb-annotation'>Date + time (12h)</span>
        <DateInput granularity='minute' defaultValue='2026-01-01T22:00' />
      </VStack>
    </DateFormatProvider>
    <VStack gap={4}>
      <span className='sb-annotation'>Without icon</span>
      <DateInput showIcon={false} defaultValue='2026-01-01' />
    </VStack>
  </VStack>
);

const LabReadOnly = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Date</span>
      <DateInput readOnly defaultValue='2026-01-01' data-testid='date-input-read-only' />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Date + time</span>
      <DateInput
        readOnly
        granularity='minute'
        defaultValue='2026-01-01T22:00'
        data-testid='date-input-read-only-datetime'
      />
    </VStack>
  </HStack>
);

const Ds = {
  States: storyComponent(DsStories, 'States'),
  Sizes: storyComponent(DsStories, 'Sizes'),
  Filled: storyComponent(DsStories, 'Filled'),
  ReadOnly: storyComponent(DsStories, 'ReadOnly'),
};

// react-aria segments and literals carry no data-slot, so the kernel's are never paired (the
// segment-class test below compares them); the description and hidden input are lab-only nodes.
const PARITY = {
  ignoreSlots: [
    'date-input-segment',
    'date-input-literal',
    'date-input-description',
    'date-input-hidden-input',
  ],
  labOnlyAttrs: { 'date-input': [], input: [] },
  ignoreAttrs: { input: ['style', 'data-react-aria-pressable'] },
  extraAttrs: ['aria-invalid', 'data-readonly', 'data-size'],
};

describe('Look parity (lookParity against the DS stories)', () => {
  const stories: [string, ReactElement, ReactElement][] = [
    ['States', <LabStates key='lab' />, <Ds.States key='ds' />],
    ['Sizes', <LabSizes key='lab' />, <Ds.Sizes key='ds' />],
    ['Filled', <LabFilled key='lab' />, <Ds.Filled key='ds' />],
    ['ReadOnly', <LabReadOnly key='lab' />, <Ds.ReadOnly key='ds' />],
  ];
  for (const [name, lab, ds] of stories) {
    it(name, async () => {
      expect(await lookParity(lab, ds, PARITY)).toBe('');
    });
  }
});

describe('Segment classes against DS (react-aria segments carry no data-slot)', () => {
  const LAB_ONLY = new Set(['caret-transparent', 'outline-none']);
  const tokens = (el: Element) =>
    [...el.classList]
      .filter(token => !LAB_ONLY.has(token))
      .sort()
      .join(' ');
  const cases: [string, Partial<DateInputProps>, DsDateInputProps][] = [
    ['placeholder', {}, {}],
    ['filled', { defaultValue: '2026-01-01' }, { defaultValue: new CalendarDate(2026, 1, 1) }],
    [
      'read-only',
      { readOnly: true, defaultValue: '2026-01-01' },
      { readOnly: true, defaultValue: new CalendarDate(2026, 1, 1) },
    ],
    [
      'disabled',
      { disabled: true, defaultValue: '2026-01-01' },
      { disabled: true, defaultValue: new CalendarDate(2026, 1, 1) },
    ],
    ['read-only placeholder', { readOnly: true }, { readOnly: true }],
  ];
  for (const [name, labProps, dsProps] of cases) {
    it(name, () => {
      const { unmount } = render(<DateInput data-testid='lab' {...labProps} />);
      const lab = ['day', 'month', 'year'].map(type => tokens(seg(type, 'lab')));
      unmount();
      const { container } = render(<DsDateInput data-testid='ds' {...dsProps} />);
      // Read for the comparison only: DS read-only segments are aria-hidden spans, not spinbuttons.
      const ds = [...container.querySelectorAll('[data-segment]')].map(tokens);
      expect(lab).toEqual(ds);
    });
  }

  it('a filled date and time: segments in the DS order with the DS classes', () => {
    const dateTime = new CalendarDateTime(2026, 1, 1, 22, 0);
    const { unmount } = render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateInput data-testid='lab' granularity='minute' defaultValue='2026-01-01T22:00' />
      </DateFormatProvider>,
    );
    const lab = ['day', 'month', 'year', 'hour', 'minute', 'day-period'].map(type =>
      tokens(seg(type, 'lab')),
    );
    unmount();
    const { container } = render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DsDateInput granularity='minute' defaultValue={dateTime} />
      </DateFormatProvider>,
    );
    expect(lab).toEqual([...container.querySelectorAll('[data-segment]')].map(tokens));
  });
});

// The compile-time list of every exported type is the `./index` import at the top of this file.
describe('Public API (date-input-api)', () => {
  it('has a lab story for every DS story', () => {
    expect(
      Object.keys(LabStories)
        .filter(key => key !== 'default')
        .sort(),
    ).toEqual(
      Object.keys(DsStories)
        .filter(key => key !== 'default')
        .sort(),
    );
  });

  it('exports exactly these value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(['DateInput']);
  });

  it('pins the changed, removed and unchanged props (type-level)', () => {
    type P = DateInputProps;
    type Pins = [
      Equals<P['value'], string | null | undefined>,
      Equals<P['defaultValue'], string | null | undefined>,
      Equals<
        Parameters<NonNullable<P['onValueChange']>>,
        [string | null, DateInputValueChangeDetails]
      >,
      Equals<
        DateInputValueChangeReason,
        | 'input-change'
        | 'step-key'
        | 'paste'
        | 'clear-press'
        | 'item-press'
        | 'reset'
        | 'imperative'
      >,
      Equals<DateInputValueChangeDetails, ChangeDetails<DateInputValueChangeReason>>,
      Equals<DateInputGranularity, 'day' | 'hour' | 'minute' | 'second'>,
      Equals<P['min'], string | undefined>,
      Equals<P['max'], string | undefined>,
      Equals<P['invalid'], boolean | undefined>,
      Equals<P['required'], boolean | undefined>,
      Equals<
        Extract<keyof P, 'error' | 'isRequired' | 'minValue' | 'maxValue' | 'placeholderValue'>,
        never
      >,
      Equals<P['showIcon'], DsDateInputProps['showIcon']>,
      Equals<P['size'], DsDateInputProps['size']>,
      Equals<P['placeholder'], DsDateInputProps['placeholder']>,
      Equals<P['disabled'], DsDateInputProps['disabled']>,
      Equals<P['readOnly'], DsDateInputProps['readOnly']>,
      Equals<P['autoFocus'], DsDateInputProps['autoFocus']>,
      Equals<P['timeStep'], DsDateInputProps['timeStep']>,
      Equals<P['ref'], DsDateInputProps['ref']>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
    // onChange is onValueChange, error is invalid, isRequired is required, minValue / maxValue are
    // min / max, placeholderValue is removed.
    const removed: [
      HasKey<DateInputProps, 'onChange'>,
      HasKey<DateInputProps, 'error'>,
      HasKey<DateInputProps, 'isRequired'>,
      HasKey<DateInputProps, 'minValue'>,
      HasKey<DateInputProps, 'maxValue'>,
      HasKey<DateInputProps, 'placeholderValue'>,
    ] = [false, false, false, false, false, false];
    expect(removed).toHaveLength(6);
  });
});
