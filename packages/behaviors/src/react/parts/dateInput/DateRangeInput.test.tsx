// The DS oracle's DateRangeInput rows (recon date-range-input.md §2.4–§2.6, §6 item 4 golden key
// scripts) and the named fixes (OB-R1, OB-R2, OB-R4, OB-R5, OB-R11) on the kernel parts. The
// fields are en-GB (day first, as the DS story), so the scripts type in the oracle's order.
import { type ComponentProps, StrictMode, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { prop } from '../../../kernel/narrow';
import type { DateInputSegmentData } from '../../../primitives/dateInput/dateInputModel';
import type {
  DateRangeInputApi,
  DateRangeInputChangeDetails,
  DateRangeInputValue,
} from '../../../primitives/dateInput/dateRangeInputPrimitive';
import { checkPattern } from '../../../testing';
import { byTestId, ofType } from '../../../tests/dom';
import {
  DateRangeInputClear,
  DateRangeInputDescription,
  DateRangeInputField,
  DateRangeInputHiddenInput,
  DateRangeInputLiteral,
  DateRangeInputRoot,
  DateRangeInputSegment,
  DateRangeInputSeparator,
  useDateRangeInputState,
} from './DateRangeInput';

type RootProps = ComponentProps<typeof DateRangeInputRoot>;

function Field({ end }: { end?: boolean }) {
  const side = end ? 'end' : 'start';
  const segments = useDateRangeInputState(state => state.segments[side]) ?? [];
  return (
    <DateRangeInputField end={end} data-testid={`dr--${side}`}>
      {segments.map((segment: DateInputSegmentData, index: number) =>
        segment.editable && segment.type !== 'literal' && segment.type !== 'era' ? (
          <DateRangeInputSegment
            key={segment.type}
            type={segment.type}
            end={end}
            data-testid={`dr--${side}-${segment.type}`}
          >
            {segment.text}
          </DateRangeInputSegment>
        ) : (
          <DateRangeInputLiteral key={`literal-${index}`} index={index} end={end}>
            {segment.text}
          </DateRangeInputLiteral>
        ),
      )}
    </DateRangeInputField>
  );
}

function Description() {
  const text = useDateRangeInputState(state => state.description);
  return <DateRangeInputDescription>{text}</DateRangeInputDescription>;
}

let api: DateRangeInputApi | undefined;
function ApiProbe() {
  // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
  api = useDateRangeInputState((_state, instance) => instance);
  return null;
}

function Range({ children, ...props }: RootProps) {
  return (
    <DateRangeInputRoot data-testid='dr' locale='en-GB' {...props}>
      <Field />
      <DateRangeInputSeparator data-testid='dr--separator'>→</DateRangeInputSeparator>
      <Field end />
      <DateRangeInputClear data-testid='dr--clear' />
      <Description />
      <DateRangeInputHiddenInput data-testid='dr--hidden-start' />
      <DateRangeInputHiddenInput end data-testid='dr--hidden-end' />
      <ApiProbe />
      {children}
    </DateRangeInputRoot>
  );
}

const root = () => screen.getByTestId('dr');
const seg = (name: string) => screen.getByTestId(`dr--${name}`);
const fieldText = (side: 'start' | 'end') => seg(side).textContent;
const hidden = (side: 'start' | 'end') => byTestId(`dr--hidden-${side}`, HTMLInputElement).value;
const focused = () => document.activeElement?.getAttribute('data-testid')?.replace('dr--', '');
const calls = (fn: ReturnType<typeof rs.fn>) =>
  fn.mock.calls.map(([value, details]) => [value, prop(details, 'reason'), prop(details, 'field')]);
const user = () => userEvent.setup();
const filled: DateRangeInputValue = ['2026-01-01', '2026-01-16'];

beforeEach(() => {
  rs.useFakeTimers({ toFake: ['Date'] });
  rs.setSystemTime(new Date(2026, 11, 2, 10));
});

afterEach(() => {
  api = undefined;
  rs.useRealTimers();
});

describe('golden key scripts (recon date-range-input.md §6 item 4)', () => {
  it('typing the start crosses into the end; a reversed end is invalid and not emitted (OB-R1)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<Range onValueChange={onValueChange} />);
    await u.click(seg('start-day'));
    await u.keyboard('15');
    expect(focused()).toBe('start-month');
    await u.keyboard('3');
    expect(seg('start-month')).toHaveTextContent('03');
    expect(focused()).toBe('start-year');
    await u.keyboard('2026');
    expect(focused()).toBe('end-day');
    expect(fieldText('start')).toBe('15/03/2026');
    await u.keyboard('1032026');
    expect(fieldText('end')).toBe('10/03/2026');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(root()).toHaveAttribute('aria-invalid', 'true');
    expect(seg('start')).toHaveAttribute('aria-invalid', 'true');
    expect(hidden('start')).toBe('');
  });

  it('Backspace ×2 on a year, ArrowUp, ArrowLeft, Home, End, PageUp', async () => {
    const u = user();
    render(<Range defaultValue={filled} />);
    await u.click(seg('start-year'));
    await u.keyboard('{Backspace}');
    expect(seg('start-year')).toHaveTextContent('202');
    await u.keyboard('{Backspace}');
    expect(seg('start-year')).toHaveTextContent('20');
    await u.keyboard('{ArrowUp}');
    expect(seg('start-year')).toHaveTextContent('0021');
    await u.keyboard('{ArrowLeft}');
    expect(focused()).toBe('start-month');
    await u.keyboard('{Home}');
    expect(seg('start-month')).toHaveTextContent('01');
    await u.keyboard('{End}');
    expect(seg('start-month')).toHaveTextContent('12');
    await u.keyboard('{PageUp}');
    expect(seg('start-month')).toHaveTextContent('02');
  });

  it('an empty day ↑ is today; 4 moves on; 3 waits and 5 makes 5', async () => {
    const u = user();
    render(<Range />);
    await u.click(seg('start-day'));
    await u.keyboard('{ArrowUp}');
    expect(seg('start-day')).toHaveTextContent('02');
    await u.keyboard('{ArrowDown}');
    expect(seg('start-day')).toHaveTextContent('01');
    await u.keyboard('4');
    expect(seg('start-day')).toHaveTextContent('04');
    expect(focused()).toBe('start-month');
    await u.keyboard('{ArrowLeft}3');
    expect(seg('start-day')).toHaveTextContent('3');
    expect(focused()).toBe('start-day');
    await u.keyboard('5');
    expect(seg('start-day')).toHaveTextContent('05');
    expect(focused()).toBe('start-month');
  });

  it('Backspace on an empty end day goes to the start year; the ends do not wrap', async () => {
    const u = user();
    render(<Range />);
    await u.click(seg('end-day'));
    await u.keyboard('{Backspace}');
    expect(focused()).toBe('start-year');
    act(() => seg('start-day').focus());
    await u.keyboard('{ArrowLeft}');
    expect(focused()).toBe('start-day');
    act(() => seg('end-year').focus());
    await u.keyboard('{ArrowRight}');
    expect(focused()).toBe('end-year');
    await u.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(focused()).toBe('start-year');
  });

  it('minute granularity: 0101202609, 30, p → 09:30 pm, then the end day', async () => {
    const u = user();
    render(<Range granularity='minute' hourCycle={12} />);
    await u.click(seg('start-day'));
    await u.keyboard('0101202609');
    await u.keyboard('30');
    await u.keyboard('p');
    expect(seg('start-hour')).toHaveTextContent('09');
    expect(seg('start-minute')).toHaveTextContent('30');
    expect(seg('start-dayPeriod')).toHaveTextContent(/pm/i);
    expect(focused()).toBe('end-day');
  });
});

describe('emission (recon §2.6, OB-R2)', () => {
  it('empty → partial: none; partial → complete: one; a cleared segment: null', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<Range onValueChange={onValueChange} />);
    await u.click(seg('start-day'));
    await u.keyboard('01012026');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.keyboard('1601202');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.keyboard('6');
    expect(calls(onValueChange)).toEqual([[filled, 'input-change', 'end']]);
    expect([hidden('start'), hidden('end')]).toEqual(filled);
    act(() => seg('start-day').focus());
    // `01` less its last digit is 0: the day clears in one press.
    await u.keyboard('{Backspace}');
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(calls(onValueChange).at(-1)).toEqual([null, 'input-change', 'start']);
    expect(seg('end-year')).toHaveTextContent('2026');
  });

  it('a buffered year that reverses a range keeps the last value once focus moves on (B6)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<Range defaultValue={filled} onValueChange={onValueChange} />);
    await u.click(seg('end-year'));
    await u.keyboard('{Backspace}');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.keyboard('{ArrowLeft}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect([hidden('start'), hidden('end')]).toEqual(filled);
    expect(seg('end-year')).toHaveTextContent('0202');
    expect(root()).toHaveAttribute('aria-invalid', 'true');
  });

  it('retyping the start year of a range emits once (OB-R2)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<Range defaultValue={filled} onValueChange={onValueChange} />);
    await u.click(seg('start-year'));
    await u.keyboard('2025');
    expect(calls(onValueChange)).toEqual([[['2025-01-01', '2026-01-16'], 'input-change', 'start']]);
  });

  it('an impossible day is held until blur, then constrained and emitted', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <>
        <Range defaultValue={['2026-01-31', '2026-03-31']} onValueChange={onValueChange} />
        <button type='button'>after</button>
      </>,
    );
    await u.click(seg('end-month'));
    await u.keyboard('02');
    expect(seg('end-day')).toHaveTextContent('31');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.click(screen.getByRole('button', { name: 'after' }));
    expect(calls(onValueChange)).toEqual([[['2026-01-31', '2026-02-28'], 'input-change', 'end']]);
  });

  it('details.field names the end; null for clear()', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<Range defaultValue={filled} onValueChange={onValueChange} />);
    await u.click(seg('start-day'));
    await u.keyboard('{ArrowUp}');
    await u.click(seg('end-day'));
    await u.keyboard('{ArrowUp}');
    act(() => api?.clear());
    expect(calls(onValueChange)).toEqual([
      [['2026-01-02', '2026-01-16'], 'step-key', 'start'],
      [['2026-01-02', '2026-01-17'], 'step-key', 'end'],
      [null, 'clear-press', null],
    ]);
  });

  it('setEnd sets one end with its reason (the time dropdown pick)', () => {
    const onValueChange = rs.fn();
    render(
      <Range
        granularity='minute'
        defaultValue={['2026-01-01T10:00', '2026-01-16T22:00']}
        onValueChange={onValueChange}
      />,
    );
    act(() => api?.setEnd(true, '2026-01-16T12:30', 'item-press'));
    expect(calls(onValueChange)).toEqual([
      [['2026-01-01T10:00', '2026-01-16T12:30'], 'item-press', 'end'],
    ]);
  });

  it('ends: each end value once its own fields are complete, whatever the range', async () => {
    const u = user();
    let ends: unknown;
    function Ends() {
      // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
      ends = useDateRangeInputState(state => state.ends);
      return null;
    }
    render(
      <Range>
        <Ends />
      </Range>,
    );
    expect(ends).toEqual({ start: null, end: null });
    await u.click(seg('start-day'));
    await u.keyboard('01012026');
    expect(ends).toEqual({ start: '2026-01-01', end: null });
    await u.keyboard('1601');
    expect(ends).toEqual({ start: '2026-01-01', end: null });
  });

  it('details.cancel() keeps an uncontrolled range (Review Focus 7)', async () => {
    const u = user();
    const onValueChange = (_value: unknown, details: DateRangeInputChangeDetails) =>
      details.cancel();
    render(<Range defaultValue={filled} onValueChange={onValueChange} />);
    await u.click(seg('start-day'));
    await u.keyboard('{ArrowUp}');
    expect(seg('start-day')).toHaveTextContent('01');
    expect(hidden('start')).toBe('2026-01-01');
  });

  it('under StrictMode a keystroke emits once', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <StrictMode>
        <Range defaultValue={filled} onValueChange={onValueChange} />
      </StrictMode>,
    );
    await u.click(seg('end-day'));
    await u.keyboard('{ArrowUp}');
    expect(calls(onValueChange)).toEqual([[['2026-01-01', '2026-01-17'], 'step-key', 'end']]);
  });
});

describe('controlled', () => {
  function Controlled({ initial }: { initial: DateRangeInputValue | null }) {
    const [value, setValue] = useState(initial);
    const [, rerender] = useState(0);
    const reset = () => {
      setValue(null);
      rerender(count => count + 1);
    };
    return (
      <>
        <Range value={value} onValueChange={setValue} />
        <button type='button' onClick={reset}>
          reset
        </button>
      </>
    );
  }

  it('a parent null keeps a partial while typing and clears it once focus leaves (OB-R5)', async () => {
    const u = user();
    render(<Controlled initial={null} />);
    await u.click(seg('start-day'));
    await u.keyboard('15');
    act(() => {
      // The parent re-renders with its null while the user types: the partial stays.
      fireEvent.click(screen.getByRole('button', { name: 'reset' }));
    });
    expect(seg('start-day')).toHaveTextContent('15');
    await u.click(screen.getByRole('button', { name: 'reset' }));
    expect(seg('start-day')).toHaveAttribute('data-placeholder', '');
    expect(root()).toHaveAttribute('data-empty', '');
  });

  it('a complete range broken while typing emits null and keeps the partial on screen', async () => {
    const u = user();
    render(<Controlled initial={filled} />);
    await u.click(seg('end-day'));
    await u.keyboard('{Backspace}{Backspace}');
    expect(hidden('end')).toBe('');
    expect(seg('end-day')).toHaveAttribute('data-placeholder', '');
    expect(seg('end-month')).toHaveTextContent('01');
    expect(seg('start-day')).toHaveTextContent('01');
  });

  it('a reversed range survives the blur (it is not partial)', async () => {
    const u = user();
    render(<Controlled initial={null} />);
    await u.click(seg('start-day'));
    await u.keyboard('1503202610032026');
    await u.click(screen.getByRole('button', { name: 'reset' }));
    expect(fieldText('end')).toBe('10/03/2026');
    expect(root()).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('clear (OB-R11)', () => {
  it('Clear on a range emits null once and focuses the start day', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<Range defaultValue={filled} onValueChange={onValueChange} />);
    await u.click(seg('clear'));
    expect(calls(onValueChange)).toEqual([[null, 'clear-press', null]]);
    expect(focused()).toBe('start-day');
    expect(seg('end-year')).toHaveAttribute('data-placeholder', '');
    expect(seg('clear')).toBeDisabled();
  });

  it('clear() from a partial empties both fields without an emit and focuses the start day', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<Range onValueChange={onValueChange} />);
    await u.click(seg('end-day'));
    await u.keyboard('15');
    expect(seg('clear')).toBeEnabled();
    act(() => api?.clear());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(seg('end-day')).toHaveAttribute('data-placeholder', '');
    expect(focused()).toBe('start-day');
  });
});

describe('focus and markup', () => {
  it('a press on the separator or the right edge of an empty range focuses the start day', () => {
    render(<Range />);
    fireEvent.mouseDown(seg('separator'));
    expect(focused()).toBe('start-day');
    act(() => seg('end-year').focus());
    fireEvent.mouseDown(root());
    expect(focused()).toBe('start-day');
  });

  it('Tab order: start d/m/y, end d/m/y, then Clear only with something filled', async () => {
    const u = user();
    const { unmount } = render(<Range />);
    const order: (string | undefined)[] = [];
    for (let i = 0; i < 7; i++) {
      await u.tab();
      order.push(focused());
    }
    expect(order.slice(0, 6)).toEqual([
      'start-day',
      'start-month',
      'start-year',
      'end-day',
      'end-month',
      'end-year',
    ]);
    expect(order[6]).not.toBe('clear');
    unmount();
    render(<Range defaultValue={filled} />);
    for (let i = 0; i < 7; i++) await u.tab();
    expect(focused()).toBe('clear');
  });

  it('read-only segments are spin buttons with aria-readonly, no tab stop and no Clear (OB-R4)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<Range defaultValue={filled} readOnly onValueChange={onValueChange} />);
    for (const name of ['start-day', 'end-year']) {
      expect(seg(name)).toHaveAttribute('role', 'spinbutton');
      expect(seg(name)).toHaveAttribute('aria-readonly', 'true');
      expect(seg(name)).not.toHaveAttribute('tabindex');
      expect(seg(name)).not.toHaveAttribute('aria-hidden');
    }
    expect(seg('start')).toHaveAttribute('data-readonly', 'true');
    expect(screen.queryByTestId('dr--clear')).toBeNull();
    act(() => seg('start-day').focus());
    await u.keyboard('{ArrowUp}5');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('disabled: no tab stops, the group and fields aria-disabled, Clear disabled', () => {
    render(<Range defaultValue={filled} disabled />);
    expect(root()).toHaveAttribute('aria-disabled', 'true');
    expect(seg('end')).toHaveAttribute('aria-disabled', 'true');
    expect(seg('start-day')).not.toHaveAttribute('tabindex');
    expect(seg('clear')).toBeDisabled();
  });

  it('segments name their end; fields are presentation with data-field-type hooks', () => {
    render(<Range defaultValue={filled} />);
    expect(seg('start-day')).toHaveAttribute('aria-label', 'day, Start date');
    expect(seg('end-month')).toHaveAttribute('aria-label', 'month, End date');
    expect(seg('start')).toHaveAttribute('role', 'presentation');
    expect(seg('start')).toHaveAttribute('data-field-type', 'start');
    expect(seg('end')).toHaveAttribute('data-field-type', 'end');
    expect(seg('start-day')).toHaveAttribute('data-segment', 'day');
    expect(seg('separator')).toHaveAttribute('aria-hidden', 'true');
    expect(root()).toHaveAttribute('role', 'group');
    expect(screen.getByText(/^Selected Range: /)).toHaveTextContent(
      'Selected Range: 1 January 2026 to 16 January 2026',
    );
  });

  it('the invalid option marks the group', () => {
    render(<Range defaultValue={filled} invalid />);
    expect(root()).toHaveAttribute('aria-invalid', 'true');
  });

  it('passes checkPattern spinbutton on a segment of each end', async () => {
    render(<Range defaultValue={filled} />);
    await checkPattern(seg('start-day'), 'spinbutton', { act });
    await checkPattern(seg('end-month'), 'spinbutton', { act });
  });

  it('setValue refuses a reversed range', () => {
    render(<Range />);
    let accepted: boolean | undefined;
    act(() => {
      accepted = api?.setValue(['2026-02-01', '2026-01-01']);
    });
    expect(accepted).toBe(false);
    expect(hidden('start')).toBe('');
  });
});

describe('form', () => {
  it('name alone submits both ends under it', () => {
    render(
      <form data-testid='form'>
        <Range name='period' defaultValue={filled} />
      </form>,
    );
    const data = new FormData(byTestId('form', HTMLFormElement));
    expect(data.getAll('period')).toEqual(filled);
  });

  it('startName and endName submit two names', () => {
    render(
      <form data-testid='form'>
        <Range name='period' startName='from' endName='to' defaultValue={filled} />
      </form>,
    );
    const data = new FormData(byTestId('form', HTMLFormElement));
    expect(data.get('from')).toBe('2026-01-01');
    expect(data.get('to')).toBe('2026-01-16');
    expect(data.getAll('period')).toEqual([]);
  });

  it('a form reset goes back to the default range', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <form data-testid='form'>
        <Range name='period' defaultValue={filled} onValueChange={onValueChange} />
      </form>,
    );
    await u.click(seg('end-day'));
    await u.keyboard('{ArrowUp}');
    expect(hidden('end')).toBe('2026-01-17');
    act(() => byTestId('form', HTMLFormElement).reset());
    expect(hidden('end')).toBe('2026-01-16');
    expect(calls(onValueChange)).toEqual([
      [['2026-01-01', '2026-01-17'], 'step-key', 'end'],
      [filled, 'reset', null],
    ]);
  });
});

// UI SDK b42cd13a (packages/react/test/date-picker-form-events.test.tsx), on the range: a picked
// time, Clear and a typed edit fire input and change on the form; a form reset doesn't.
describe('form events', () => {
  it('a picked end, a typed edit and Clear fire input and change on the form', async () => {
    const u = user();
    render(
      <form data-testid='form'>
        <Range name='period' defaultValue={filled} granularity='minute' />
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    const heard: string[] = [];
    for (const type of ['input', 'change']) {
      form.addEventListener(type, event => {
        heard.push(`${type} ${ofType(event.target, HTMLInputElement).name}`);
      });
    }
    const settle = () => act(() => Promise.resolve());

    act(() => api?.setEnd(true, '2026-01-16T12:30', 'item-press'));
    await settle();
    expect(new FormData(form).getAll('period')).toEqual(['2026-01-01T00:00', '2026-01-16T12:30']);
    expect(heard).toEqual(['input period', 'change period']);

    heard.length = 0;
    await u.click(seg('end-day'));
    await u.keyboard('{ArrowUp}');
    await settle();
    expect(heard).toEqual(['input period', 'change period']);

    heard.length = 0;
    act(() => form.reset());
    await settle();
    expect(heard).toEqual([]);

    await u.click(seg('clear'));
    await settle();
    expect(new FormData(form).getAll('period')).toEqual(['', '']);
    expect(heard).toEqual(['input period', 'change period']);
  });
});

describe('DateRangeInputField', () => {
  it("renders its end's segments with no children, and the description its text", () => {
    render(
      <DateRangeInputRoot
        locale='en-US'
        aria-label='Period'
        defaultValue={['2026-01-01', '2026-01-16']}
      >
        <DateRangeInputField data-testid='start' />
        <DateRangeInputField end data-testid='end' />
        <DateRangeInputDescription data-testid='description' />
      </DateRangeInputRoot>,
    );
    expect(screen.getByTestId('start').textContent).toBe('01/01/2026');
    expect(screen.getByTestId('end').textContent).toBe('01/16/2026');
    expect(screen.getByTestId('description').textContent).not.toBe('');
  });
});
