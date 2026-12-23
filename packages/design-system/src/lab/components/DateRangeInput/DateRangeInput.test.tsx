// The lab DateRangeInput against DS DateRangeInput on react-aria: every
// components/DateRangeInput/DateRangeInput.test.tsx case (wrapper-level analytics; the compound
// per-field cases become `details.field` tests), the DateRangeInput.e2e.ts scenarios by test id, the
// recon date-range-input.md §6 rows (items 2–10) as jsdom tests, the named fixes (spec §4
// date-range-input-api), the public API, and look parity against the DS stories.
import type { ReactElement } from 'react';
import { CalendarDate, CalendarDateTime } from '@internationalized/date';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import {
  DateRangeInput as DsDateRangeInput,
  type DateRangeInputProps as DsDateRangeInputProps,
} from '../../../components/DateRangeInput';
import * as DsStories from '../../../components/DateRangeInput/DateRangeInput.stories';
import { HStack, VStack } from '../../../components/Stack';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined, ofType, query } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import { Field, FieldDescription, FieldLabel } from '../Field';
import * as LabStories from './DateRangeInput.stories';
import * as LabIndex from './index';
import {
  DateRangeInput,
  type DateRangeInputProps,
  type DateRangeInputValue,
  type DateRangeInputValueChangeDetails,
  type DateRangeInputValueChangeReason,
} from './index';

const byId = (id: string) => screen.getByTestId(id);
const seg = (side: 'start' | 'end', type: string, id = 'r') =>
  byId(`${id}--${side}--segment-${type}`);
const field = (side: 'start' | 'end', id = 'r') => byId(`${id}--${side}`);
const group = (id = 'r') =>
  ofType(field('start', id).closest('[role="group"]'), HTMLElement, 'the group');
const clearButton = (id = 'r') => byId(`${id}--clear`);
/** What a field shows: its segments and literals in order. */
const shown = (side: 'start' | 'end', id = 'r') => field(side, id).textContent;
const focusedTestId = () => document.activeElement?.getAttribute('data-testid');
/** `[value, reason, field]` of each call. */
const calls = (fn: ReturnType<typeof rs.fn>) =>
  fn.mock.calls.map(([value, details]: unknown[]) => {
    if (typeof details !== 'object' || details === null) throw new Error('No change details');
    return [
      value,
      'reason' in details ? details.reason : undefined,
      'field' in details ? details.field : undefined,
    ];
  });
const focus = (el: HTMLElement) => act(() => el.focus());
const blur = () =>
  act(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  });
const filled: DateRangeInputValue = ['2026-01-01', '2026-01-16'];

beforeEach(() => {
  rs.useFakeTimers({ toFake: ['Date'] });
  rs.setSystemTime(new Date(2026, 6, 8, 12));
});

afterEach(() => {
  rs.useRealTimers();
});

// DS cases: components/DateRangeInput/DateRangeInput.test.tsx:17-91 (wrapper-level default).
describe('Attribute pass-through (wrapper-level default)', () => {
  it('forwards data-analytics-id to the wrapper <div>', () => {
    render(<DateRangeInput data-testid='date-range' data-analytics-id='RANGE_FILTER' />);
    const root = byId('date-range');
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveAttribute('data-analytics-id', 'RANGE_FILTER');
    expect(root).toHaveAttribute('data-slot', 'date-range-input');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'filter', field: 'created_at' });
    render(
      <DateRangeInput
        data-testid='date-range'
        data-analytics-id='RANGE_FILTER'
        data-analytics-props={payload}
      />,
    );
    const root = byId('date-range');
    expect(root).toHaveAttribute('data-analytics-id', 'RANGE_FILTER');
    expect(root).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not strand the analytics-id on inner field wrappers (default usage)', () => {
    render(
      <DateRangeInput
        data-testid='date-range'
        data-analytics-id='RANGE_FILTER'
        defaultValue={['2026-01-01', '2026-01-07']}
      />,
    );
    const root = byId('date-range');
    for (const el of root.querySelectorAll('*')) {
      expect(el).not.toHaveAttribute('data-analytics-id');
    }
    expect(root).toHaveAttribute('data-analytics-id', 'RANGE_FILTER');
  });

  it('preserves the attr across a controlled value change', () => {
    const { rerender } = render(
      <DateRangeInput
        data-testid='date-range'
        data-analytics-id='RANGE_FILTER'
        value={['2026-01-01', '2026-01-07']}
      />,
    );
    expect(byId('date-range')).toHaveAttribute('data-analytics-id', 'RANGE_FILTER');
    rerender(
      <DateRangeInput
        data-testid='date-range'
        data-analytics-id='RANGE_FILTER'
        value={['2026-06-01', '2026-06-30']}
      />,
    );
    expect(byId('date-range')).toHaveAttribute('data-analytics-id', 'RANGE_FILTER');
    expect(shown('start', 'date-range')).toBe('1 Jun, 2026');
  });
});

// DS compound cases (DateRangeInput.test.tsx:93-160) put RANGE_START / RANGE_END on the
// `DateRangeStartValue` / `DateRangeEndValue` field wrappers. Those parts are removed
// (date-range-input-api row 4, ANALYTICS_GAPS.md): the lab tells the ends apart by `details.field`.
describe('Per-field analytics: details.field (replaces the removed compound targets)', () => {
  it('a start edit reports field "start" (was RANGE_START on DateRangeStartValue)', async () => {
    const onValueChange = rs.fn();
    render(<DateRangeInput data-testid='r' defaultValue={filled} onValueChange={onValueChange} />);
    await focus(seg('start', 'day'));
    await userEvent.keyboard('{ArrowUp}');
    expect(calls(onValueChange)).toEqual([[['2026-01-02', '2026-01-16'], 'step-key', 'start']]);
  });

  it('an end edit reports field "end" (was RANGE_END on DateRangeEndValue)', async () => {
    const onValueChange = rs.fn();
    render(<DateRangeInput data-testid='r' defaultValue={filled} onValueChange={onValueChange} />);
    await focus(seg('end', 'day'));
    await userEvent.keyboard('{ArrowDown}');
    expect(calls(onValueChange)).toEqual([[['2026-01-01', '2026-01-15'], 'step-key', 'end']]);
  });

  it('a clear reports field null, and no end carries a consumer analytics id', async () => {
    const onValueChange = rs.fn();
    render(
      <DateRangeInput
        data-testid='r'
        data-analytics-id='RANGE'
        defaultValue={filled}
        onValueChange={onValueChange}
      />,
    );
    expect(field('start')).not.toHaveAttribute('data-analytics-id');
    expect(field('end')).not.toHaveAttribute('data-analytics-id');
    await userEvent.click(clearButton());
    expect(calls(onValueChange)).toEqual([[null, 'clear-press', null]]);
  });
});

// DS click resolution (DateRangeInput.test.tsx:162-181) resolved a press on each field to its own
// id; with the compound parts gone both resolve to the wrapper.
describe('Click resolution', () => {
  it('a click on the start field resolves to the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(<DateRangeInput data-testid='r' data-analytics-id='RANGE_FILTER' />);
    await userEvent.click(field('start'));
    expect(captured).toHaveBeenCalledWith('RANGE_FILTER');
  });

  it('a click on the end field resolves to the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(<DateRangeInput data-testid='r' data-analytics-id='RANGE_FILTER' />);
    await userEvent.click(field('end'));
    expect(captured).toHaveBeenCalledWith('RANGE_FILTER');
  });
});

describe('DS e2e scenarios (DateRangeInput.e2e.ts, by test id)', () => {
  it('a clicked start day is focused and carries the DS focus highlight (:66-74)', async () => {
    render(<DateRangeInput data-testid='r' />);
    await userEvent.click(seg('start', 'day'));
    expect(seg('start', 'day')).toHaveFocus();
    expect(seg('start', 'day')).toHaveClass('focus:bg-bg-fill-brand');
  });

  it('the separator reads → (:76-81)', () => {
    render(<DateRangeInput data-testid='date-range-input-filled' defaultValue={filled} />);
    expect(byId('date-range-input-filled--input-group--separator')).toHaveTextContent('→');
  });

  it('typing 10 into the start day shows 10 (:83-92)', async () => {
    render(<DateRangeInput data-testid='r' />);
    await focus(seg('start', 'day'));
    await userEvent.keyboard('10');
    expect(seg('start', 'day')).toHaveTextContent(/^10$/);
  });

  it('Read Only renders no button (:94-102)', () => {
    render(
      <>
        <DateRangeInput readOnly defaultValue={filled} data-testid='ro' />
        <DateRangeInput
          readOnly
          granularity='minute'
          defaultValue={['2026-01-01T22:00', '2026-01-16T22:00']}
          data-testid='rodt'
        />
      </>,
    );
    expect(byId('ro').querySelectorAll('button')).toHaveLength(0);
    expect(byId('rodt').querySelectorAll('button')).toHaveLength(0);
  });

  // The e2e asserts aria-hidden="true" (:104-115); the lab keeps the segment for AT (OB-R4).
  it('a read-only start day has no tabindex, takes no focus and is aria-readonly (OB-R4)', async () => {
    render(<DateRangeInput readOnly defaultValue={filled} data-testid='r' />);
    const day = seg('start', 'day');
    expect(day).not.toHaveAttribute('aria-hidden');
    expect(day).toHaveAttribute('role', 'spinbutton');
    expect(day).toHaveAttribute('aria-readonly', 'true');
    expect(day).not.toHaveAttribute('tabindex');
    await focus(day);
    expect(day).not.toHaveFocus();
  });

  it('ArrowRight from the start year focuses the end day (:119-131)', async () => {
    render(<DateRangeInput data-testid='r' />);
    await focus(seg('start', 'year'));
    await userEvent.keyboard('{ArrowRight}');
    expect(seg('end', 'day')).toHaveFocus();
  });
});

describe('Text, Tab order and pointer (recon §6 items 2, 3, 5)', () => {
  it('item 2: text per field, no U+2069', () => {
    render(
      <>
        <DateRangeInput data-testid='a' defaultValue={filled} />
        <DateFormatProvider order='day-first' hourCycle={24}>
          <DateRangeInput
            data-testid='b'
            granularity='minute'
            defaultValue={['2026-01-01T22:00', '2026-01-16T22:00']}
          />
        </DateFormatProvider>
        <DateFormatProvider order='month-first'>
          <DateRangeInput data-testid='c' defaultValue={filled} />
        </DateFormatProvider>
      </>,
    );
    expect([shown('start', 'a'), shown('end', 'a')]).toEqual(['1 Jan, 2026', '16 Jan, 2026']);
    expect([shown('start', 'b'), shown('end', 'b')]).toEqual([
      '1 Jan, 2026 22:00',
      '16 Jan, 2026 22:00',
    ]);
    expect(shown('start', 'c')).toBe('Jan 1, 2026');
    expect(document.body.textContent).not.toMatch(/[⁦-⁩]/);
  });

  it('item 3: Tab walks start d/m/y, end d/m/y, then leaves; a filled range adds Clear', async () => {
    const { unmount } = render(<DateRangeInput data-testid='r' />);
    const order: (string | null | undefined)[] = [];
    for (let i = 0; i < 7; i++) {
      await userEvent.tab();
      order.push(focusedTestId());
    }
    expect(order).toEqual([
      'r--start--segment-day',
      'r--start--segment-month',
      'r--start--segment-year',
      'r--end--segment-day',
      'r--end--segment-month',
      'r--end--segment-year',
      null,
    ]);
    unmount();
    render(<DateRangeInput data-testid='r' defaultValue={filled} />);
    await focus(seg('end', 'year'));
    await userEvent.tab();
    expect(focusedTestId()).toBe('r--clear');
  });

  it('item 5: a press on the separator or the group focuses the start day (empty)', () => {
    render(<DateRangeInput data-testid='r' />);
    fireEvent.mouseDown(byId('r--input-group--separator'), { button: 0 });
    expect(seg('start', 'day')).toHaveFocus();
    act(() => seg('end', 'year').focus());
    fireEvent.mouseDown(group(), { button: 0 });
    expect(seg('start', 'day')).toHaveFocus();
  });
});

describe('Golden key scripts (recon §6 item 4)', () => {
  it('15 → month, 3 → year, 2026 → end day (crosses fields)', async () => {
    render(<DateRangeInput data-testid='r' />);
    await focus(seg('start', 'day'));
    await userEvent.keyboard('15');
    expect(seg('start', 'month')).toHaveFocus();
    await userEvent.keyboard('3');
    expect(seg('start', 'year')).toHaveFocus();
    expect(shown('start')).toBe('15 Mar, yyyy');
    await userEvent.keyboard('2026');
    expect(seg('end', 'day')).toHaveFocus();
    expect(shown('start')).toBe('15 Mar, 2026');
  });

  it('a reversed range: group aria-invalid and the InputGroup error hook, no emit (OB-R1)', async () => {
    const onValueChange = rs.fn();
    render(<DateRangeInput data-testid='r' onValueChange={onValueChange} />);
    await focus(seg('start', 'day'));
    await userEvent.keyboard('1532026');
    await userEvent.keyboard('1032026');
    expect(shown('end')).toBe('10 Mar, 2026');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(group()).toHaveAttribute('aria-invalid', 'true');
    expect(group()).toHaveAttribute('data-slot');
    expect(byId('r--input-group')).toHaveClass(
      'has-[[data-slot][aria-invalid=true]]:border-border-strong-danger',
    );
    // Correcting the end back in order emits the range.
    await focus(seg('end', 'month'));
    await userEvent.keyboard('4');
    expect(calls(onValueChange)).toEqual([[['2026-03-15', '2026-04-10'], 'input-change', 'end']]);
    expect(group()).not.toHaveAttribute('aria-invalid');
  });

  it('Backspace ×2, ArrowUp, ArrowLeft, Home, End, PageUp', async () => {
    render(<DateRangeInput data-testid='r' defaultValue={filled} />);
    await focus(seg('end', 'year'));
    await userEvent.keyboard('{Backspace}');
    expect(seg('end', 'year')).toHaveTextContent(/^202$/);
    await userEvent.keyboard('{Backspace}');
    expect(seg('end', 'year')).toHaveTextContent(/^20$/);
    await userEvent.keyboard('{ArrowUp}');
    expect(seg('end', 'year')).toHaveTextContent(/^21$/);
    await userEvent.keyboard('{ArrowLeft}');
    expect(seg('end', 'month')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(seg('end', 'month')).toHaveTextContent('Jan');
    await userEvent.keyboard('{End}');
    expect(seg('end', 'month')).toHaveTextContent('Dec');
    await userEvent.keyboard('{PageUp}');
    expect(seg('end', 'month')).toHaveTextContent('Feb');
  });

  it('an empty day ArrowUp is today; ArrowDown; 4 advances; 3 waits, 5 → 5 and advances', async () => {
    render(<DateRangeInput data-testid='r' />);
    await focus(seg('start', 'day'));
    await userEvent.keyboard('{ArrowUp}');
    expect(seg('start', 'day')).toHaveTextContent(/^8$/);
    await userEvent.keyboard('{ArrowDown}');
    expect(seg('start', 'day')).toHaveTextContent(/^7$/);
    await focus(seg('end', 'day'));
    await userEvent.keyboard('4');
    expect(seg('end', 'month')).toHaveFocus();
    await focus(seg('end', 'day'));
    await userEvent.keyboard('3');
    expect(seg('end', 'day')).toHaveFocus();
    await userEvent.keyboard('5');
    expect(seg('end', 'day')).toHaveTextContent(/^5$/);
    expect(seg('end', 'month')).toHaveFocus();
  });

  it('Backspace on an empty end day → start year; ArrowLeft / ArrowRight stop at the ends', async () => {
    render(<DateRangeInput data-testid='r' />);
    await focus(seg('end', 'day'));
    await userEvent.keyboard('{Backspace}');
    expect(seg('start', 'year')).toHaveFocus();
    await focus(seg('start', 'day'));
    await userEvent.keyboard('{ArrowLeft}');
    expect(seg('start', 'day')).toHaveFocus();
    await focus(seg('end', 'year'));
    await userEvent.keyboard('{ArrowRight}');
    expect(seg('end', 'year')).toHaveFocus();
  });

  it('minute: 0101202609, 30, p → 09:30 PM, focus to the end day', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateRangeInput data-testid='r' granularity='minute' />
      </DateFormatProvider>,
    );
    await focus(seg('start', 'day'));
    await userEvent.keyboard('0101202609');
    await userEvent.keyboard('30');
    expect(seg('start', 'day-period')).toHaveFocus();
    await userEvent.keyboard('p');
    expect(shown('start')).toBe('1 Jan, 2026 09:30 PM');
    expect(seg('end', 'day')).toHaveFocus();
  });
});

describe('Placeholder and Clear (recon §6 items 6, 7; spec States)', () => {
  const overlay = () => screen.queryByText('Select a date range');

  it('empty: the Clear addon exists, invisible, its button disabled', () => {
    render(<DateRangeInput data-testid='r' />);
    expect(clearButton()).toBeDisabled();
    expect(clearButton().parentElement).toHaveClass('invisible');
    expect(overlay()).not.toBeNull();
  });

  it('overlay: shown, hidden on focus, hidden after blur with a partial, back after Clear and blur', async () => {
    render(<DateRangeInput data-testid='r' />);
    await focus(seg('start', 'day'));
    expect(overlay()).toBeNull();
    await userEvent.keyboard('1');
    await blur();
    expect(overlay()).toBeNull();
    expect(clearButton()).toBeEnabled();
    expect(clearButton().parentElement).not.toHaveClass('invisible');
    await userEvent.click(clearButton());
    await blur();
    expect(overlay()).not.toBeNull();
  });

  it('Clear on a partial: fields empty, no emit, focus on the start day (OB-R11)', async () => {
    const onValueChange = rs.fn();
    render(<DateRangeInput data-testid='r' onValueChange={onValueChange} />);
    await focus(seg('start', 'day'));
    await userEvent.keyboard('1');
    await blur();
    await userEvent.click(clearButton());
    expect(shown('start')).toBe('dd mm, yyyy');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(seg('start', 'day')).toHaveFocus();
    expect(clearButton()).toBeDisabled();
  });

  it('Clear on a complete range emits null once', async () => {
    const onValueChange = rs.fn();
    render(<DateRangeInput data-testid='r' defaultValue={filled} onValueChange={onValueChange} />);
    await userEvent.click(clearButton());
    expect(calls(onValueChange)).toEqual([[null, 'clear-press', null]]);
    expect([shown('start'), shown('end')]).toEqual(['dd mm, yyyy', 'dd mm, yyyy']);
  });
});

describe('Read-only, disabled, invalid, ARIA (recon §6 items 8, 10)', () => {
  it('disabled: aria-disabled spinbuttons out of the Tab order, group data-disabled, Clear disabled', () => {
    render(<DateRangeInput data-testid='r' disabled defaultValue={filled} />);
    expect(seg('start', 'day')).toHaveAttribute('aria-disabled', 'true');
    expect(seg('start', 'day')).not.toHaveAttribute('tabindex');
    expect(group()).toHaveAttribute('data-disabled', 'true');
    expect(group()).toHaveAttribute('aria-disabled', 'true');
    expect(field('start')).toHaveAttribute('aria-disabled', 'true');
    expect(clearButton()).toBeDisabled();
  });

  it('read-only: no Clear, fields data-readonly="true", segments in the literal look', () => {
    render(<DateRangeInput data-testid='r' readOnly defaultValue={filled} />);
    expect(screen.queryByTestId('r--clear')).toBeNull();
    expect(field('start')).toHaveAttribute('data-readonly', 'true');
    expect(field('start')).toHaveClass('cursor-not-allowed');
    expect(seg('end', 'day')).toHaveClass('cursor-not-allowed', 'select-none');
    expect(group()).not.toHaveAttribute('data-readonly');
  });

  it('invalid: aria-invalid on the group and both fields', () => {
    render(<DateRangeInput data-testid='r' invalid />);
    expect(group()).toHaveAttribute('aria-invalid', 'true');
    expect(field('start')).toHaveAttribute('aria-invalid', 'true');
    expect(field('end')).toHaveAttribute('aria-invalid', 'true');
  });

  it('item 10: role=group, fields role=presentation, segment labels name the end', () => {
    render(<DateRangeInput data-testid='r' />);
    expect(group()).toHaveAttribute('role', 'group');
    expect(field('start')).toHaveAttribute('role', 'presentation');
    expect(seg('start', 'day')).toHaveAttribute('aria-label', 'day, Start date');
    expect(seg('end', 'year')).toHaveAttribute('aria-label', 'year, End date');
    expect(seg('start', 'month')).toHaveAttribute('aria-valuemin', '1');
    expect(seg('start', 'month')).toHaveAttribute('aria-valuemax', '12');
  });

  it('a lab Field label names the group and its description describes it', () => {
    render(
      <Field>
        <FieldLabel>Period</FieldLabel>
        <DateRangeInput data-testid='r' defaultValue={filled} />
        <FieldDescription>When it runs</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole('group', { name: 'Period' })).toBe(group());
    const described = (group().getAttribute('aria-describedby') ?? '').split(' ');
    const texts = described.map(idRef => document.getElementById(idRef)?.textContent);
    expect(texts).toContain('When it runs');
    expect(texts).toContain('Selected Range: January 1, 2026 to January 16, 2026');
  });

  it('ref and id land on the group', () => {
    let el: HTMLDivElement | null = null;
    const ref = (node: HTMLDivElement | null) => {
      el = node;
    };
    render(<DateRangeInput data-testid='r' id='period' aria-label='Period' ref={ref} />);
    expect(el).toBe(group());
    expect(group()).toHaveAttribute('id', 'period');
    expect(group()).toHaveAttribute('aria-label', 'Period');
    expect(byId('r')).not.toHaveAttribute('id');
  });

  it('passes checkPattern spinbutton on a segment', async () => {
    render(<DateRangeInput data-testid='r' defaultValue={filled} />);
    await checkPattern(seg('start', 'day'), 'spinbutton', { act });
  });
});

describe('Value, form and cancel', () => {
  it('details.cancel() in uncontrolled mode keeps the value and the fields', async () => {
    const onValueChange = (_value: unknown, details: DateRangeInputValueChangeDetails) =>
      details.cancel();
    render(<DateRangeInput data-testid='r' defaultValue={filled} onValueChange={onValueChange} />);
    await focus(seg('start', 'day'));
    await userEvent.keyboard('{ArrowUp}');
    expect(shown('start')).toBe('1 Jan, 2026');
  });

  it('name submits both ends; startName / endName split them', () => {
    const { container } = render(
      <form>
        <DateRangeInput name='period' defaultValue={filled} />
        <DateRangeInput startName='from' endName='to' defaultValue={filled} />
      </form>,
    );
    const data = new FormData(query(container, 'form', HTMLFormElement));
    expect(data.getAll('period')).toEqual(['2026-01-01', '2026-01-16']);
    expect([data.get('from'), data.get('to')]).toEqual(['2026-01-01', '2026-01-16']);
  });

  it('a controlled null clears a partial once focus has left (OB-R5)', async () => {
    render(<DateRangeInput data-testid='r' value={null} />);
    await focus(seg('start', 'day'));
    await userEvent.keyboard('1');
    expect(seg('start', 'day')).toHaveTextContent(/^1$/);
    await blur();
    expect(shown('start')).toBe('dd mm, yyyy');
  });

  it('an invalid value or timeStep warns once and is dropped', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<DateRangeInput data-testid='r' defaultValue={['2026-13-01', 'x']} timeStep={0} />);
    expect(shown('start')).toBe('dd mm, yyyy');
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});

describe('TimeDropdown per field (recon §6 item 9)', () => {
  const list = (side: 'start' | 'end') => screen.queryByTestId(`r--${side}--time-dropdown`);
  const options = (side: 'start' | 'end') =>
    screen.getAllByTestId(`r--${side}--time-dropdown--option`);
  const renderMinute = () =>
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateRangeInput data-testid='r' granularity='minute' showTimeDropdown />
      </DateFormatProvider>,
    );

  it('a day click opens the field list; Enter, ↓↓, Enter → 12:30 AM today, focus kept; Esc closes', async () => {
    renderMinute();
    await userEvent.click(seg('start', 'day'));
    expect(list('start')).toHaveAttribute('role', 'listbox');
    expect(list('end')).toBeNull();
    await userEvent.keyboard('{Enter}{ArrowDown}{ArrowDown}{Enter}');
    expect(shown('start')).toBe('8 Jul, 2026 12:30 AM');
    expect(seg('start', 'day')).toHaveFocus();
    expect(list('start')).toBeNull();
    await userEvent.keyboard('{Enter}');
    expect(list('start')).not.toBeNull();
    await userEvent.keyboard('{Escape}');
    expect(list('start')).toBeNull();
  });

  it('closed, digits on a time segment are swallowed (OB-DI5 copied)', async () => {
    renderMinute();
    await focus(seg('end', 'hour'));
    expect(list('end')).not.toBeNull();
    await userEvent.keyboard('{Escape}5');
    expect(seg('end', 'hour')).toHaveTextContent('––');
  });

  it('a mouse pick on the end list sets the end and keeps focus on the segment (OB-R8)', async () => {
    renderMinute();
    await userEvent.click(seg('end', 'hour'));
    await userEvent.click(defined(options('end')[3], 'the 4th end option'));
    expect(shown('end')).toBe('8 Jul, 2026 01:30 AM');
    expect(seg('end', 'hour')).toHaveFocus();
  });

  it('a pick keeps the date of a complete end in a partial range', async () => {
    renderMinute();
    await focus(seg('start', 'day'));
    await userEvent.keyboard('0101202609');
    await userEvent.keyboard('30p');
    await userEvent.click(seg('start', 'minute'));
    await userEvent.click(defined(options('start')[2], 'the 3rd start option'));
    expect(shown('start')).toBe('1 Jan, 2026 01:00 AM');
  });

  it('no test id appears in both fields with each list open', async () => {
    renderMinute();
    const ids = () =>
      [...document.querySelectorAll('[data-testid]')].map(el => el.getAttribute('data-testid'));
    // The options repeat within their list by design; the addon id is DS's duplicate (OB-R6 copied).
    const repeatable = (id: string | null) =>
      id === 'r--input-group--addon' || (id ?? '').endsWith('--time-dropdown--option');
    const seen = new Set<string | null>();
    for (const side of ['start', 'end'] as const) {
      await userEvent.click(seg(side, 'day'));
      expect(list(side)).not.toBeNull();
      const now = ids();
      const unique = now.filter(id => !repeatable(id));
      expect(new Set(unique).size).toBe(unique.length);
      for (const id of now) seen.add(id);
    }
    expect(seen).toContain('r--start--time-dropdown--option');
    expect(seen).toContain('r--end--time-dropdown--option');
    expect(seen).toContain('r--start--time-dropdown');
    expect(seen).toContain('r--end--time-dropdown');
  });
});

// The DS stories' lab twins with the same Stack layout, for lookParity.
const RANGE_DT: DateRangeInputValue = ['2026-01-01T22:00', '2026-01-16T22:00'];

const LabStates = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Default</span>
      <DateRangeInput />
      <DateRangeInput defaultValue={filled} />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Disabled</span>
      <DateRangeInput disabled />
      <DateRangeInput disabled defaultValue={filled} />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Error</span>
      <DateRangeInput invalid />
      <DateRangeInput invalid defaultValue={filled} />
    </VStack>
  </HStack>
);

const LabSizes = () => (
  <HStack gap={24}>
    <VStack gap={16}>
      {(['default', 'medium', 'small'] as const).map(size => (
        <VStack gap={4} key={size}>
          <span className='sb-annotation'>{size}</span>
          <DateRangeInput size={size} />
        </VStack>
      ))}
    </VStack>
    <VStack gap={16}>
      {(['default', 'medium', 'small'] as const).map(size => (
        <VStack gap={4} key={size}>
          <span className='sb-annotation'>{size}</span>
          <DateRangeInput size={size} defaultValue={filled} />
        </VStack>
      ))}
    </VStack>
  </HStack>
);

const LabFilled = () => (
  <VStack gap={16}>
    <VStack gap={4}>
      <span className='sb-annotation'>Date range</span>
      <DateRangeInput defaultValue={filled} data-testid='date-range-input-filled' />
    </VStack>
    <DateFormatProvider order='day-first' hourCycle={24}>
      <VStack gap={4}>
        <span className='sb-annotation'>Date + time range (24h)</span>
        <DateRangeInput granularity='minute' defaultValue={RANGE_DT} />
      </VStack>
    </DateFormatProvider>
    <VStack gap={4}>
      <span className='sb-annotation'>Without icon</span>
      <DateRangeInput showIcon={false} defaultValue={filled} />
    </VStack>
  </VStack>
);

const LabReadOnly = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Date range</span>
      <DateRangeInput readOnly defaultValue={filled} data-testid='date-range-input-read-only' />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Date + time range</span>
      <DateRangeInput
        readOnly
        granularity='minute'
        defaultValue={RANGE_DT}
        data-testid='date-range-input-read-only-datetime'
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
// segment-class test below compares them); the description and hidden inputs are lab-only nodes.
// The lab fields carry test ids (`--start`, `--end`) that DS fields lack.
const PARITY = {
  ignoreSlots: [
    'date-range-input-segment',
    'date-range-input-literal',
    'date-range-input-description',
    'date-range-input-hidden-input',
  ],
  labOnlyAttrs: { 'date-range-input': [], input: [] },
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
  const range = { start: new CalendarDate(2026, 1, 1), end: new CalendarDate(2026, 1, 16) };
  const cases: [string, Partial<DateRangeInputProps>, DsDateRangeInputProps][] = [
    ['placeholder', {}, {}],
    ['filled', { defaultValue: filled }, { defaultValue: range }],
    [
      'read-only',
      { readOnly: true, defaultValue: filled },
      { readOnly: true, defaultValue: range },
    ],
    ['disabled', { disabled: true, defaultValue: filled }, { disabled: true, defaultValue: range }],
  ];
  const labSegments = () =>
    (['start', 'end'] as const).flatMap(side =>
      ['day', 'month', 'year'].map(type => tokens(seg(side, type, 'lab'))),
    );
  for (const [name, labProps, dsProps] of cases) {
    it(name, () => {
      const { unmount } = render(<DateRangeInput data-testid='lab' {...labProps} />);
      const lab = labSegments();
      unmount();
      const { container } = render(<DsDateRangeInput {...dsProps} />);
      // Read for the comparison only: DS read-only segments are aria-hidden spans.
      expect(lab).toEqual([...container.querySelectorAll('[data-segment]')].map(tokens));
    });
  }

  it('a filled date and time range: segments in the DS order with the DS classes', () => {
    const { unmount } = render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DateRangeInput data-testid='lab' granularity='minute' defaultValue={RANGE_DT} />
      </DateFormatProvider>,
    );
    const lab = (['start', 'end'] as const).flatMap(side =>
      ['day', 'month', 'year', 'hour', 'minute', 'day-period'].map(type =>
        tokens(seg(side, type, 'lab')),
      ),
    );
    unmount();
    const { container } = render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <DsDateRangeInput
          granularity='minute'
          defaultValue={{
            start: new CalendarDateTime(2026, 1, 1, 22, 0),
            end: new CalendarDateTime(2026, 1, 16, 22, 0),
          }}
        />
      </DateFormatProvider>,
    );
    expect(lab).toEqual([...container.querySelectorAll('[data-segment]')].map(tokens));
  });
});

// The compile-time list of every exported type is the `./index` import at the top of this file.
describe('Public API (date-range-input-api)', () => {
  it('has a lab story for every DS story', () => {
    const names = (stories: object) =>
      Object.keys(stories)
        .filter(key => key !== 'default')
        .sort();
    expect(names(LabStories)).toEqual(names(DsStories));
  });

  it('exports exactly these value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(['DateRangeInput']);
  });

  it('pins the changed, removed and unchanged props (type-level)', () => {
    type P = DateRangeInputProps;
    type D = DsDateRangeInputProps;
    type Pins = [
      Equals<DateRangeInputValue, [start: string, end: string]>,
      Equals<P['value'], DateRangeInputValue | null | undefined>,
      Equals<P['defaultValue'], DateRangeInputValue | null | undefined>,
      Equals<
        Parameters<NonNullable<P['onValueChange']>>,
        [DateRangeInputValue | null, DateRangeInputValueChangeDetails]
      >,
      Equals<
        DateRangeInputValueChangeReason,
        | 'input-change'
        | 'step-key'
        | 'paste'
        | 'item-press'
        | 'clear-press'
        | 'reset'
        | 'imperative'
      >,
      Equals<
        DateRangeInputValueChangeDetails,
        ChangeDetails<DateRangeInputValueChangeReason> & { field: 'start' | 'end' | null }
      >,
      Equals<P['invalid'], boolean | undefined>,
      Equals<P['required'], boolean | undefined>,
      Equals<P['name'] | P['startName'] | P['endName'] | P['form'], string | undefined>,
      Equals<Extract<keyof P, 'error' | 'onChange'>, never>,
      Equals<
        Extract<
          keyof typeof LabIndex,
          | 'DateRangeProvider'
          | 'useDateRangeContext'
          | 'DateRangeStartValue'
          | 'DateRangeEndValue'
          | 'DateRangeSeparator'
        >,
        never
      >,
      Equals<P['showIcon'], D['showIcon']>,
      Equals<P['size'], D['size']>,
      Equals<P['placeholder'], D['placeholder']>,
      Equals<P['disabled'], D['disabled']>,
      Equals<P['readOnly'], D['readOnly']>,
      // Widened: DS ties `showTimeDropdown` / `timeStep` to a time granularity in a union.
      Equals<P['granularity'], 'day' | 'hour' | 'minute' | 'second' | undefined>,
      Equals<P['ref'], D['ref']>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
    // onChange is onValueChange; error is invalid.
    const removed: [HasKey<DateRangeInputProps, 'onChange'>, HasKey<DateRangeInputProps, 'error'>] =
      [false, false];
    expect(removed).toEqual([false, false]);
  });
});
