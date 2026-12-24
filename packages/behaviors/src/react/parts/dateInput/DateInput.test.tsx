// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The "date input" / "time input" api cases of UI SDK `test/date-input.test.ts` (rendered with the
// kernel parts instead of a hand adapter, keys through `userEvent.keyboard`), then the DS oracle's
// rows (recon date-input.md §2) and the named fixes (OB-DI1, OB-DI2, OB-DI3, OB-DI8, OB-DI10,
// OB-DI11, OB-DI15).
import { type ComponentProps, StrictMode, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import { setAnnouncer } from '../../../behaviors/platform/announce';
import { prop } from '../../../kernel/narrow';
import type {
  DateInputSegmentData,
  EditableType,
} from '../../../primitives/dateInput/dateInputModel';
import type { DateInputApi } from '../../../primitives/dateInput/dateInputPrimitive';
import { checkPattern } from '../../../testing';
import { byTestId, defined, ofType } from '../../../tests/dom';
import {
  DateClear,
  DateDescription,
  DateHiddenInput,
  DateLiteral,
  DateRoot,
  DateSegment,
  DateSegments as DateSegmentsPart,
  TimeDescription,
  TimeHiddenInput,
  TimeLiteral,
  TimeRoot,
  TimeSegment,
  useDateInputState,
  useTimeInputState,
} from './DateInput';

type RootProps = ComponentProps<typeof DateRoot>;

// A segment you type in: its type is one of the editable ones.
const isEditable = (
  segment: DateInputSegmentData,
): segment is DateInputSegmentData & { type: EditableType } =>
  segment.editable && segment.type !== 'literal' && segment.type !== 'era';

function DateSegments() {
  const segments = useDateInputState(state => state.segments) ?? [];
  const description = useDateInputState(state => state.description);
  return (
    <>
      {segments.map((segment: DateInputSegmentData, index: number) =>
        isEditable(segment) ? (
          <DateSegment
            key={segment.type}
            type={segment.type}
            data-testid={`di--segment-${segment.type}`}
          >
            {segment.text}
          </DateSegment>
        ) : (
          <DateLiteral key={`literal-${index}`} index={index} data-testid='di--literal'>
            {segment.text}
          </DateLiteral>
        ),
      )}
      <DateClear data-testid='di--clear' />
      <DateDescription>{description}</DateDescription>
      <DateHiddenInput data-testid='di--hidden' />
    </>
  );
}

function TimeSegments() {
  const segments = useTimeInputState(state => state.segments) ?? [];
  return (
    <>
      {segments.map((segment: DateInputSegmentData, index: number) =>
        isEditable(segment) ? (
          <TimeSegment
            key={segment.type}
            type={segment.type}
            data-testid={`di--segment-${segment.type}`}
          >
            {segment.text}
          </TimeSegment>
        ) : (
          <TimeLiteral key={`literal-${index}`} index={index}>
            {segment.text}
          </TimeLiteral>
        ),
      )}
      <TimeDescription />
      <TimeHiddenInput data-testid='di--hidden' />
    </>
  );
}

function DateField({ children, ...props }: RootProps) {
  return (
    <DateRoot data-testid='di' locale='en-US' {...props}>
      <DateSegments />
      {children}
    </DateRoot>
  );
}

function TimeField(props: RootProps) {
  return (
    <TimeRoot data-testid='di' locale='en-US' {...props}>
      <TimeSegments />
    </TimeRoot>
  );
}

let api: DateInputApi | undefined;
function ApiProbe() {
  // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
  api = useDateInputState((_state, instance) => instance);
  return null;
}

const root = () => screen.getByTestId('di');
const seg = (type: string) => screen.getByTestId(`di--segment-${type}`);
const hidden = () => byTestId('di--hidden', HTMLInputElement);
/** What the field shows: segments and literals in order. */
const text = () =>
  [...root().children]
    .filter(el => el.getAttribute('aria-hidden') === 'true' || el.getAttribute('role'))
    .map(el => el.textContent)
    .join('');
const focused = () =>
  document.activeElement?.getAttribute('data-testid')?.replace('di--segment-', '');
const calls = (fn: ReturnType<typeof rs.fn>) =>
  fn.mock.calls.map(([value, details]) => [value, prop(details, 'reason')]);

const user = () => userEvent.setup();

afterEach(() => {
  api = undefined;
  rs.useRealTimers();
});

describe('date input (UI SDK api cases)', () => {
  it('shows its value in the locale segments and submits the ISO date', () => {
    render(<DateField defaultValue='2026-11-02' name='start' />);
    expect(text()).toBe('11/02/2026');
    expect(hidden().value).toBe('2026-11-02');
    expect(hidden().name).toBe('start');
  });

  it('each segment is a spin button named by its unit', () => {
    render(<DateField defaultValue='2026-11-02' />);
    expect(seg('month')).toHaveAttribute('role', 'spinbutton');
    expect(seg('month')).toHaveAttribute('aria-label', 'month');
    expect(seg('month')).toHaveAttribute('aria-valuenow', '11');
    // Modified: the oracle bounds a day by 31 whatever the month (UI SDK: the month's 30).
    expect(seg('day')).toHaveAttribute('aria-valuemax', '31');
    expect(seg('year')).toHaveAttribute('inputmode', 'numeric');
  });

  it('typing fills a segment and moves on once it is done', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField onValueChange={onValueChange} />);
    await u.click(seg('month'));
    await u.keyboard('1');
    expect(focused()).toBe('month');
    await u.keyboard('1');
    expect(focused()).toBe('day');
    await u.keyboard('4');
    expect(focused()).toBe('year');
    await u.keyboard('2026');
    expect(text()).toBe('11/04/2026');
    expect(calls(onValueChange)).toEqual([['2026-11-04', 'input-change']]);
  });

  // Modified: a separator does not move on (react-aria ignores separators, recon §2.3).
  it('a separator does not move on; it closes the segment', async () => {
    const u = user();
    render(<DateField />);
    await u.click(seg('month'));
    await u.keyboard('1/');
    expect(focused()).toBe('month');
    expect(seg('month')).toHaveTextContent('01');
  });

  it('arrow keys step the segment, and left and right move between segments', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField defaultValue='2026-11-02' onValueChange={onValueChange} />);
    await u.click(seg('day'));
    await u.keyboard('{ArrowUp}');
    expect(hidden().value).toBe('2026-11-03');
    // Modified: the day wraps within 1–31 (oracle), so 3 − 7 is 27.
    await u.keyboard('{PageDown}');
    expect(hidden().value).toBe('2026-11-27');
    await u.keyboard('{Home}');
    expect(hidden().value).toBe('2026-11-01');
    await u.keyboard('{ArrowRight}');
    expect(focused()).toBe('year');
    await u.keyboard('{ArrowRight}');
    expect(focused()).toBe('year');
    await u.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(focused()).toBe('month');
    await u.keyboard('{ArrowLeft}');
    expect(focused()).toBe('month');
    expect(calls(onValueChange).map(([, reason]) => reason)).toEqual([
      'step-key',
      'step-key',
      'step-key',
    ]);
  });

  it('Backspace empties a segment, then moves back, and the value goes', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField defaultValue='2026-11-02' onValueChange={onValueChange} />);
    await u.click(seg('day'));
    await u.keyboard('{Backspace}');
    expect(hidden().value).toBe('');
    expect(seg('day')).toHaveAttribute('data-placeholder', '');
    await u.keyboard('{Backspace}');
    expect(focused()).toBe('month');
    expect(calls(onValueChange)).toEqual([[null, 'input-change']]);
  });

  it('a value outside the bounds or on an unavailable date is invalid', () => {
    const unavailable = (date: string) => date === '2026-11-10';
    render(
      <DateField defaultValue='2026-11-02' min='2026-11-05' unavailable={unavailable}>
        <ApiProbe />
      </DateField>,
    );
    expect(root()).toHaveAttribute('data-invalid', '');
    expect(seg('month')).toHaveAttribute('aria-invalid', 'true');
    act(() => {
      api?.setValue('2026-11-06');
    });
    expect(root()).not.toHaveAttribute('data-invalid');
    act(() => {
      api?.setValue('2026-11-10');
    });
    expect(root()).toHaveAttribute('aria-invalid', 'true');
  });

  it('a controlled value that is turned down puts the segments back', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField value='2026-11-02' onValueChange={onValueChange} />);
    await u.click(seg('day'));
    await u.keyboard('05');
    expect(calls(onValueChange)).toEqual([['2026-11-05', 'input-change']]);
    expect(text()).toBe('11/02/2026');
  });

  it('a canceled change keeps the value and the fields (Review Focus 7)', async () => {
    const cancel = (_value: string | null, details: { cancel(): void }) => details.cancel();
    const u = user();
    render(<DateField defaultValue='2026-11-02' onValueChange={cancel} />);
    await u.click(seg('day'));
    await u.keyboard('{ArrowUp}');
    expect(hidden().value).toBe('2026-11-02');
    expect(seg('day')).toHaveTextContent('02');
    await u.keyboard('{Backspace}{Backspace}');
    expect(hidden().value).toBe('2026-11-02');
    expect(seg('day')).toHaveTextContent('02');
  });

  it('a date and time adds hour, minute and AM/PM', async () => {
    const u = user();
    render(<DateField defaultValue='2026-11-02T14:05' granularity='minute' hourCycle={12} />);
    expect(text()).toBe('11/02/2026, 02:05 PM');
    await u.click(seg('dayPeriod'));
    await u.keyboard('a');
    expect(hidden().value).toBe('2026-11-02T02:05');
  });

  it('Backspace on a filled AM/PM empties it and moves back in one press', async () => {
    const u = user();
    render(<DateField defaultValue='2026-11-02T14:05' granularity='minute' hourCycle={12} />);
    await u.click(seg('dayPeriod'));
    await u.keyboard('{Backspace}');
    expect(seg('dayPeriod')).toHaveAttribute('data-placeholder');
    expect(seg('minute')).toHaveFocus();
  });

  it('pasting a whole date sets it, ISO or in the locale order', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField onValueChange={onValueChange} />);
    await u.click(seg('day'));
    await u.paste('12/25/2026');
    await u.paste('2026-03-15');
    await u.paste('Mar 16, 2026');
    await u.paste('nonsense');
    expect(calls(onValueChange)).toEqual([
      ['2026-12-25', 'paste'],
      ['2026-03-15', 'paste'],
      ['2026-03-16', 'paste'],
    ]);
  });

  it('pasting a date in the en-GB order sets it', async () => {
    const u = user();
    render(<DateField locale='en-GB' />);
    await u.click(seg('day'));
    await u.paste('25/12/2026');
    expect(hidden().value).toBe('2026-12-25');
  });

  it('February 29 stays while its leap year is typed', async () => {
    for (const [locale, first, digits, value] of [
      ['en-US', 'month', '02292028', '2028-02-29'],
      ['en-GB', 'day', '29022028', '2028-02-29'],
    ] as const) {
      const u = user();
      const { unmount } = render(<DateField locale={locale} />);
      await u.click(seg(first));
      await u.keyboard(digits);
      expect(hidden().value).toBe(value);
      unmount();
    }
    // Modified: February 29 of a common year waits for blur, which constrains it (OB-DI1).
    const u = user();
    render(<DateField defaultValue='2028-02-29' />);
    await u.click(seg('year'));
    await u.keyboard('2032');
    expect(hidden().value).toBe('2032-02-29');
  });

  it('a form reset goes back to the default value (OB-DI2)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <form data-testid='form'>
        <DateField defaultValue='2026-11-02' name='start' onValueChange={onValueChange} />
      </form>,
    );
    await u.click(seg('day'));
    await u.keyboard('{ArrowUp}');
    expect(hidden().value).toBe('2026-11-03');
    expect(new FormData(byTestId('form', HTMLFormElement)).get('start')).toBe('2026-11-03');
    act(() => byTestId('form', HTMLFormElement).reset());
    expect(hidden().value).toBe('2026-11-02');
    expect(calls(onValueChange).at(-1)).toEqual(['2026-11-02', 'reset']);
  });
});

describe('time input (UI SDK api cases)', () => {
  it('shows hours and minutes on the clock asked for', () => {
    const { unmount } = render(<TimeField defaultValue='14:30' />);
    expect(text()).toBe('02:30 PM');
    unmount();
    const { unmount: unmount24 } = render(<TimeField defaultValue='14:30' hourCycle={24} />);
    expect(text()).toBe('14:30');
    unmount24();
    render(<TimeField defaultValue='14:30:15' granularity='second' hourCycle={24} />);
    expect(text()).toBe('14:30:15');
  });

  it('typing a time on a 24 hour clock', async () => {
    const u = user();
    render(<TimeField hourCycle={24} />);
    await u.click(seg('hour'));
    await u.keyboard('930');
    expect(hidden().value).toBe('09:30');
  });

  it('arrow keys wrap minutes without moving the hour', async () => {
    const u = user();
    render(<TimeField defaultValue='09:59' hourCycle={24} />);
    await u.click(seg('minute'));
    await u.keyboard('{ArrowUp}');
    expect(hidden().value).toBe('09:00');
  });

  // Modified: an empty segment starts at the placeholder (00) in either direction (oracle).
  it('an empty minute starts at 00 on ArrowDown too', async () => {
    const u = user();
    render(<TimeField hourCycle={24} />);
    await u.click(seg('minute'));
    await u.keyboard('{ArrowDown}');
    expect(seg('minute')).toHaveTextContent('00');
  });

  it('a time after max is invalid', () => {
    render(<TimeField defaultValue='18:00' max='17:30' />);
    expect(root()).toHaveAttribute('data-invalid', '');
    expect(root()).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('date input (oracle rows and named fixes)', () => {
  it('typing 01012026 into an empty en-US date emits once', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField onValueChange={onValueChange} />);
    await u.click(seg('month'));
    await u.keyboard('01012026');
    expect(calls(onValueChange)).toEqual([['2026-01-01', 'input-change']]);
  });

  it('retyping the year of a full date emits once (OB-DI11)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField defaultValue='2025-01-01' onValueChange={onValueChange} />);
    await u.click(seg('year'));
    await u.keyboard('2026');
    expect(calls(onValueChange)).toEqual([['2026-01-01', 'input-change']]);
  });

  it('emptying the day of a full value emits null (OB-DI10)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField defaultValue='2026-01-15' onValueChange={onValueChange} />);
    await u.click(seg('day'));
    await u.keyboard('{Backspace}');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.keyboard('{Backspace}');
    expect(calls(onValueChange)).toEqual([[null, 'input-change']]);
  });

  it('30 Feb then Tab out emits the constrained 28 Feb (OB-DI1)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <>
        <DateField onValueChange={onValueChange} />
        <button type='button'>after</button>
      </>,
    );
    await u.click(seg('month'));
    await u.keyboard('02302026');
    expect(seg('day')).toHaveTextContent('30');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.tab();
    expect(calls(onValueChange)).toEqual([['2026-02-28', 'input-change']]);
    expect(seg('day')).toHaveTextContent('28');
  });

  it('typing month 02 over 31 Jan holds 02/31 until blur, then emits 28 Feb once', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <>
        <DateField defaultValue='2026-01-31' onValueChange={onValueChange} />
        <button type='button'>after</button>
      </>,
    );
    await u.click(seg('month'));
    await u.keyboard('02');
    expect(seg('month')).toHaveTextContent('02');
    expect(seg('day')).toHaveTextContent('31');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.click(screen.getByRole('button', { name: 'after' }));
    expect(calls(onValueChange)).toEqual([['2026-02-28', 'input-change']]);
  });

  it('ArrowUp on the month of 31 Jan holds 02/31 until blur, then emits 28 Feb once', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <>
        <DateField defaultValue='2026-01-31' onValueChange={onValueChange} />
        <button type='button'>after</button>
      </>,
    );
    await u.click(seg('month'));
    await u.keyboard('{ArrowUp}');
    expect(seg('month')).toHaveTextContent('02');
    expect(seg('day')).toHaveTextContent('31');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.click(screen.getByRole('button', { name: 'after' }));
    expect(calls(onValueChange)).toEqual([['2026-02-28', 'input-change']]);
  });

  it('a value outside max sets aria-invalid on the group (OB-DI3)', () => {
    render(<DateField defaultValue='2026-12-01' max='2026-11-30' />);
    expect(root()).toHaveAttribute('aria-invalid', 'true');
  });

  it('clear() emits null with clear-press and focuses the first segment (OB-DI8)', () => {
    const onValueChange = rs.fn();
    render(
      <DateField defaultValue='2026-11-02' onValueChange={onValueChange}>
        <ApiProbe />
      </DateField>,
    );
    act(() => api?.clear());
    expect(calls(onValueChange)).toEqual([[null, 'clear-press']]);
    expect(focused()).toBe('month');
    expect(seg('day')).toHaveAttribute('data-placeholder', '');
  });

  it('Clear is disabled while empty, clears on press and is absent when read-only', async () => {
    const onValueChange = rs.fn();
    const u = user();
    const { unmount } = render(<DateField onValueChange={onValueChange} />);
    const clear = screen.getByTestId('di--clear');
    expect(clear).toHaveAttribute('type', 'button');
    expect(clear).toHaveAttribute('aria-label', 'Clear');
    expect(clear).toBeDisabled();
    await u.click(seg('day'));
    await u.keyboard('15');
    expect(clear).toBeEnabled();
    await u.click(clear);
    expect(seg('day')).toHaveAttribute('data-placeholder', '');
    expect(clear).toBeDisabled();
    unmount();
    render(<DateField defaultValue='2026-11-02' readOnly />);
    expect(screen.queryByTestId('di--clear')).toBeNull();
  });

  it('clear() on a half-typed field empties it and emits nothing', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <DateField onValueChange={onValueChange}>
        <ApiProbe />
      </DateField>,
    );
    await u.click(seg('day'));
    await u.keyboard('15');
    expect(seg('day')).toHaveTextContent('15');
    act(() => api?.clear());
    expect(seg('day')).toHaveAttribute('data-placeholder', '');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('read-only segments are spin buttons with aria-readonly and no tab stop (OB-DI15)', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField defaultValue='2026-11-02' readOnly onValueChange={onValueChange} />);
    for (const type of ['month', 'day', 'year']) {
      expect(seg(type)).toHaveAttribute('role', 'spinbutton');
      expect(seg(type)).toHaveAttribute('aria-readonly', 'true');
      expect(seg(type)).not.toHaveAttribute('tabindex');
      expect(seg(type)).not.toHaveAttribute('contenteditable');
    }
    act(() => seg('day').focus());
    await u.keyboard('{ArrowUp}5');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('disabled segments have no tab stop and the group is aria-disabled', () => {
    render(<DateField defaultValue='2026-11-02' disabled />);
    expect(root()).toHaveAttribute('aria-disabled', 'true');
    expect(root()).toHaveAttribute('data-disabled', '');
    for (const type of ['month', 'day', 'year']) {
      expect(seg(type)).not.toHaveAttribute('tabindex');
    }
    expect(hidden()).toBeDisabled();
  });

  it('every editable segment is a Tab stop, in order', async () => {
    const u = user();
    render(<DateField granularity='minute' hourCycle={12} />);
    const order: (string | undefined)[] = [];
    for (let i = 0; i < 6; i++) {
      await u.tab();
      order.push(focused());
    }
    expect(order).toEqual(['month', 'day', 'year', 'hour', 'minute', 'dayPeriod']);
  });

  it('aria-valuetext: Empty, 01 – January, 10 PM', () => {
    const { unmount } = render(<DateField />);
    expect(seg('month')).toHaveAttribute('aria-valuetext', 'Empty');
    unmount();
    render(<DateField defaultValue='2026-01-05T22:00' granularity='minute' hourCycle={12} />);
    expect(seg('month')).toHaveAttribute('aria-valuetext', '01 – January');
    expect(seg('hour')).toHaveAttribute('aria-valuetext', '10 PM');
    expect(seg('day')).toHaveAttribute('aria-valuetext', '05');
    expect(seg('dayPeriod')).toHaveAttribute('aria-valuetext', 'PM');
  });

  it('aria-describedby on the first segment only, on all when invalid', () => {
    const { unmount } = render(<DateField defaultValue='2026-11-02' />);
    const id = defined(seg('month').getAttribute('aria-describedby'), 'aria-describedby');
    expect(id).toBeTruthy();
    expect(document.getElementById(id)).toHaveTextContent('Selected Date: November 2, 2026');
    // Out of the reading order, where the segments already say the date.
    expect(document.getElementById(id)).not.toBeVisible();
    expect(root()).toHaveAttribute('aria-describedby', id);
    expect(seg('day')).not.toHaveAttribute('aria-describedby');
    unmount();
    render(<DateField defaultValue='2026-11-02' invalid />);
    for (const type of ['month', 'day', 'year']) {
      expect(seg(type)).toHaveAttribute('aria-describedby');
    }
  });

  it('no description without a value', () => {
    render(<DateField />);
    expect(root()).not.toHaveAttribute('aria-describedby');
    expect(seg('month')).not.toHaveAttribute('aria-describedby');
  });

  it('layout and segmentText replace the order and the shown text', () => {
    const layout = [
      { type: 'day' as const, text: '' },
      { type: 'literal' as const, text: ' ' },
      { type: 'month' as const, text: '' },
      { type: 'literal' as const, text: ', ' },
      { type: 'year' as const, text: '' },
    ];
    const segmentText = (segment: DateInputSegmentData) =>
      segment.type === 'month' && segment.value !== null
        ? (['Jan', 'Feb', 'Mar'][segment.value - 1] ?? segment.text)
        : segment.type === 'day' && segment.value !== null
          ? String(segment.value)
          : segment.text;
    render(<DateField defaultValue='2026-02-05' layout={layout} segmentText={segmentText} />);
    expect(text()).toBe('5 Feb, 2026');
    // The value text stays the number a screen reader reads.
    expect(seg('day')).toHaveAttribute('aria-valuetext', '05');
  });

  it('a layout function gets the types and the format', () => {
    const layout = rs.fn(() => [
      { type: 'year' as const, text: '' },
      { type: 'literal' as const, text: '-' },
      { type: 'month' as const, text: '' },
      { type: 'literal' as const, text: '-' },
      { type: 'day' as const, text: '' },
    ]);
    render(<DateField defaultValue='2026-02-05' layout={layout} />);
    expect(text()).toBe('2026-02-05');
    expect(layout).toHaveBeenCalledWith(['year', 'month', 'day'], {
      kind: 'date',
      granularity: 'day',
      hourCycle: 12,
      locale: 'en-US',
    });
  });

  it('the today option drives an empty segment ArrowUp', async () => {
    const u = user();
    render(<DateField today='2030-04-17' />);
    await u.click(seg('day'));
    await u.keyboard('{ArrowUp}');
    expect(seg('day')).toHaveTextContent('17');
    await u.click(seg('year'));
    await u.keyboard('{ArrowDown}');
    expect(seg('year')).toHaveTextContent('2030');
  });

  it('an empty segment ArrowUp after the clock crosses midnight starts from the new day', async () => {
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(new Date(2026, 6, 8, 23, 59, 30));
    const u = user();
    render(<DateField />);
    rs.setSystemTime(new Date(2026, 6, 9, 0, 0, 30));
    await u.click(seg('day'));
    await u.keyboard('{ArrowUp}');
    expect(seg('day')).toHaveTextContent('09');
  });

  it('announces the focused segment value text assertively, only while focused', async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    try {
      const u = user();
      render(
        <DateField defaultValue='2026-11-02'>
          <ApiProbe />
        </DateField>,
      );
      await u.click(seg('day'));
      expect(announced).not.toHaveBeenCalled();
      await u.keyboard('{ArrowUp}');
      expect(announced).toHaveBeenLastCalledWith('03', 'assertive');
      await u.keyboard('{ArrowRight}');
      expect(announced).toHaveBeenCalledTimes(1);
      act(() => ofType(document.activeElement, HTMLElement).blur());
      act(() => api?.setValue('2027-01-01'));
      expect(announced).toHaveBeenCalledTimes(1);
    } finally {
      setAnnouncer(undefined);
    }
  });

  it('a parent capture handler that prevents ArrowUp leaves the value', async () => {
    const onValueChange = rs.fn();
    const u = user();
    const capture = (event: React.KeyboardEvent) => {
      if (event.key === 'ArrowUp') event.preventDefault();
    };
    render(
      <div onKeyDownCapture={capture}>
        <DateField defaultValue='2026-11-02' onValueChange={onValueChange} />
      </div>,
    );
    await u.click(seg('day'));
    await u.keyboard('{ArrowUp}{ArrowDown}');
    expect(calls(onValueChange)).toEqual([['2026-11-01', 'step-key']]);
  });

  it('a press on a literal focuses the segment before it, past the edge the last', async () => {
    const u = user();
    render(<DateField defaultValue='2026-11-02' />);
    const literals = screen.getAllByTestId('di--literal');
    await u.click(defined(literals[1]));
    expect(focused()).toBe('day');
    fireEvent.mouseDown(root());
    expect(focused()).toBe('year');
  });

  it('a press on an empty field focuses its first segment', () => {
    render(<DateField />);
    fireEvent.mouseDown(root());
    expect(focused()).toBe('month');
  });

  it('autoFocus focuses the first segment', async () => {
    // oxlint-disable-next-line jsx-a11y/no-autofocus -- the case tests the autoFocus prop
    render(<DateField autoFocus />);
    await act(async () => await Promise.resolve());
    expect(focused()).toBe('month');
  });

  it('passes checkPattern spinbutton on a segment', async () => {
    render(<DateField defaultValue='2026-11-02' />);
    await checkPattern(seg('day'), 'spinbutton', { act });
    await checkPattern(seg('month'), 'spinbutton', { act });
  });

  it('logs no console error on mount', () => {
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      render(<DateField defaultValue='2026-11-02T10:00' granularity='minute' />);
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it('under StrictMode a keystroke emits once', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(
      <StrictMode>
        <DateField defaultValue='2026-11-02' onValueChange={onValueChange} />
      </StrictMode>,
    );
    await u.click(seg('day'));
    await u.keyboard('{ArrowUp}');
    await u.keyboard('{ArrowLeft}12');
    expect(calls(onValueChange)).toEqual([
      ['2026-11-03', 'step-key'],
      ['2026-12-03', 'input-change'],
    ]);
  });

  it('a controlled field follows its parent', async () => {
    function Controlled() {
      const [value, setValue] = useState<string | null>('2026-11-02');
      return <DateField value={value} onValueChange={setValue} />;
    }
    const u = user();
    render(<Controlled />);
    await u.click(seg('day'));
    await u.keyboard('{ArrowUp}');
    expect(hidden().value).toBe('2026-11-03');
    await u.keyboard('{Backspace}{Backspace}');
    expect(hidden().value).toBe('');
    expect(seg('day')).toHaveAttribute('data-placeholder', '');
    expect(seg('month')).toHaveTextContent('11');
  });

  it('a time input announces Selected Time and steps hours on a 12 hour clock', async () => {
    const u = user();
    render(<TimeField defaultValue='22:00' />);
    expect(seg('hour')).toHaveAttribute('aria-valuetext', '10 PM');
    await u.click(seg('hour'));
    await u.keyboard('{Home}');
    expect(seg('hour')).toHaveTextContent('12');
    await u.keyboard('{End}');
    expect(seg('hour')).toHaveTextContent('11');
  });
});

describe('locale', () => {
  let languages: PropertyDescriptor | undefined;
  beforeEach(() => {
    languages = Object.getOwnPropertyDescriptor(window.navigator, 'languages');
  });
  afterEach(() => {
    if (languages) Object.defineProperty(window.navigator, 'languages', languages);
    else Reflect.deleteProperty(window.navigator, 'languages');
  });

  it('is en-US before connect and the user language after', () => {
    Object.defineProperty(window.navigator, 'languages', {
      value: ['ru-RU'],
      configurable: true,
    });
    const field = (
      <DateRoot data-testid='di' granularity='minute'>
        <DateSegments />
      </DateRoot>
    );
    const html = renderToString(field);
    expect(html).toContain('mm');
    expect(html).toContain('AM');
    render(field);
    expect(seg('day')).toHaveTextContent('дд');
    expect(seg('month')).toHaveTextContent('мм');
    expect(seg('year')).toHaveTextContent('гггг');
    expect(screen.queryByTestId('di--segment-dayPeriod')).toBeNull();
    expect(seg('day')).toHaveAttribute('aria-label', 'день');
  });
});

describe('emission edges', () => {
  // Task 4 minor: a typed '0' over a filled day waits; the second digit emits once.
  it('typing 0 then 5 over a filled day emits once', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField defaultValue='2026-11-15' onValueChange={onValueChange} />);
    await u.click(seg('day'));
    await u.keyboard('0');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.keyboard('5');
    expect(calls(onValueChange)).toEqual([['2026-11-05', 'input-change']]);
    expect(focused()).toBe('year');
  });

  it('a buffered digit is committed when focus moves to another segment', async () => {
    const onValueChange = rs.fn();
    const u = user();
    render(<DateField defaultValue='2026-11-15' onValueChange={onValueChange} />);
    await u.click(seg('day'));
    await u.keyboard('2');
    expect(onValueChange).not.toHaveBeenCalled();
    await u.keyboard('{ArrowLeft}');
    expect(calls(onValueChange)).toEqual([['2026-11-02', 'input-change']]);
  });
});

// B19 probes (R294): each case asserts the fix a UI SDK 64223f12 commit made. 01e2e3dc (a native
// label focuses the first segment) has no probe: only a form-associated element has a native
// label, and here the root is a `div` and the form control a hidden input, neither labelable.
describe('UI SDK 64223f12 date input fixes', () => {
  /** A form that records the `input` and `change` events it hears, by the target's name. */
  const heardOn = () => {
    const form = byTestId('form', HTMLFormElement);
    const heard: string[] = [];
    for (const type of ['input', 'change']) {
      form.addEventListener(type, event => {
        heard.push(`${type} ${ofType(event.target, HTMLInputElement).name}`);
      });
    }
    return { form, heard };
  };
  const settle = () => act(() => Promise.resolve());

  // 13a20b7f.
  it('fire input and change on the form when a user changes a date or time input', async () => {
    const u = user();
    const { unmount } = render(
      <form data-testid='form'>
        <DateField name='date' defaultValue='2026-11-12' />
      </form>,
    );
    let { form, heard } = heardOn();
    await u.click(seg('month'));
    await u.keyboard('{ArrowUp}');
    await settle();
    expect(new FormData(form).get('date')).toBe('2026-12-12');
    expect(heard).toEqual(['input date', 'change date']);
    heard.length = 0;
    await u.click(seg('day'));
    await u.keyboard('15');
    await settle();
    expect(new FormData(form).get('date')).toBe('2026-12-15');
    expect(heard).toEqual(['input date', 'change date']);
    unmount();

    render(
      <form data-testid='form'>
        <TimeField name='time' defaultValue='09:30' />
      </form>,
    );
    ({ form, heard } = heardOn());
    await u.click(seg('hour'));
    await u.keyboard('{ArrowUp}');
    await settle();
    expect(new FormData(form).get('time')).toBe('10:30');
    expect(heard).toEqual(['input time', 'change time']);
  });

  // 13a20b7f's setValue half: an agent's or the app's set reaches the form too.
  it('fire input and change on the form when setValue changes the date', async () => {
    render(
      <form data-testid='form'>
        <DateField name='date' defaultValue='2026-11-12'>
          <ApiProbe />
        </DateField>
      </form>,
    );
    const { heard } = heardOn();
    act(() => {
      api?.setValue('2026-12-20');
    });
    await settle();
    expect(heard).toEqual(['input date', 'change date']);
  });

  // 13a20b7f's other case.
  it('a form reset fires no change events', async () => {
    const u = user();
    render(
      <form data-testid='form'>
        <DateField name='date' defaultValue='2026-11-12' />
      </form>,
    );
    const { form, heard } = heardOn();
    await u.click(seg('month'));
    await u.keyboard('{ArrowUp}');
    await settle();
    heard.length = 0;
    act(() => form.reset());
    await settle();
    expect(new FormData(form).get('date')).toBe('2026-11-12');
    expect(heard).toEqual([]);
  });
});

// UI SDK c0159a7b's 4c25b938: Enter in a segment submits the form, like Enter in a native date
// input. Our segments are spans, never text fields, so the form's one text field beside them
// submits natively, which upstream's `bindSegmentSubmit` adds for its input segments.
describe('UI SDK c0159a7b date input fixes', () => {
  /** A form that records what each submit sends, without navigating. */
  function submits() {
    const form = byTestId('form', HTMLFormElement);
    const sent: string[][] = [];
    form.addEventListener('submit', event => {
      event.preventDefault();
      sent.push(
        [...new FormData(form).entries()].map(
          ([key, value]) => `${key}=${typeof value === 'string' ? value : value.name}`,
        ),
      );
    });
    return sent;
  }

  it('Enter in a segment submits a form with no submit button, with what was typed', async () => {
    const u = user();
    render(
      <form data-testid='form'>
        <DateField name='start' defaultValue='2026-11-02' />
      </form>,
    );
    const sent = submits();
    await u.click(seg('day'));
    await u.keyboard('1');
    await u.keyboard('{Enter}');
    await act(() => Promise.resolve());
    expect(sent).toEqual([['start=2026-11-01']]);
  });

  it('Enter in a time segment submits too, beside one text field', async () => {
    const u = user();
    render(
      <form data-testid='form'>
        <TimeField name='at' defaultValue='09:30' />
        <input aria-label='Note' name='note' defaultValue='Soon' />
      </form>,
    );
    const sent = submits();
    await u.click(seg('hour'));
    await u.keyboard('{Enter}');
    await act(() => Promise.resolve());
    expect(sent).toEqual([['at=09:30', 'note=Soon']]);
  });

  it('Enter clicks the default button, and a disabled one submits nothing', async () => {
    const u = user();
    const onClick = rs.fn();
    const { rerender } = render(
      <form data-testid='form'>
        <DateField name='start' defaultValue='2026-11-02' />
        <button type='submit' onClick={onClick}>
          Save
        </button>
      </form>,
    );
    const sent = submits();
    await u.click(seg('month'));
    await u.keyboard('{Enter}');
    await act(() => Promise.resolve());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(sent).toEqual([['start=2026-11-02']]);
    rerender(
      <form data-testid='form'>
        <DateField name='start' defaultValue='2026-11-02' />
        <button type='submit' onClick={onClick} disabled>
          Save
        </button>
      </form>,
    );
    await u.click(seg('month'));
    await u.keyboard('{Enter}');
    await act(() => Promise.resolve());
    expect(sent).toHaveLength(1);
  });

  it('Enter leaves a form with two other text fields alone, as the browser does', async () => {
    const u = user();
    render(
      <form data-testid='form'>
        <DateField name='start' defaultValue='2026-11-02' />
        <input aria-label='First' />
        <input aria-label='Second' />
      </form>,
    );
    const sent = submits();
    await u.click(seg('month'));
    await u.keyboard('{Enter}');
    await act(() => Promise.resolve());
    expect(sent).toEqual([]);
  });
});

describe('DateInputSegments', () => {
  it('renders each segment with its text, and the description its text, with no children', () => {
    render(
      <DateRoot locale='en-US' aria-label='Date' defaultValue='2026-07-08'>
        <DateSegmentsPart />
        <DateDescription />
      </DateRoot>,
    );
    expect(screen.getAllByRole('spinbutton').map(el => el.textContent)).toEqual([
      '07',
      '08',
      '2026',
    ]);
    expect(screen.getByRole('group').textContent).toBe('07/08/2026Selected Date: July 8, 2026');
  });

  it('renders function children once per segment, with its index', () => {
    render(
      <DateRoot locale='en-US' aria-label='Date' defaultValue='2026-07-08'>
        <DateSegmentsPart>
          {(segment, index) =>
            segment.editable ? (
              <DateSegment type={segment.type}>{`${index}:${segment.text}`}</DateSegment>
            ) : (
              <DateLiteral index={index}>-</DateLiteral>
            )
          }
        </DateSegmentsPart>
      </DateRoot>,
    );
    expect(screen.getByRole('group').textContent).toBe('0:07-2:08-4:2026');
  });
});
