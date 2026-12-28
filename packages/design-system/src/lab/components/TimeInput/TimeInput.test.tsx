// The lab TimeInput against DS TimeInput on react-aria: every components/TimeInput/TimeInput.test.tsx
// case (wrapper-level analytics, R71), the TimeInput.e2e.ts scenarios by test id, the TimeInput rows
// of recon date-input.md §6 as jsdom tests, the public API (time-input-api) and look parity against
// the DS stories. The shared body is covered in depth by lab/components/DateInput/DateInput.test.tsx.
import type { ReactElement } from 'react';

import { Time } from '@internationalized/date';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { DateFormatProvider } from '../../../components/DateFormatProvider';
import { HStack, VStack } from '../../../components/Stack';
import {
  TimeInput as DsTimeInput,
  type TimeInputProps as DsTimeInputProps,
} from '../../../components/TimeInput';
import * as DsStories from '../../../components/TimeInput/TimeInput.stories';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { ofType } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Assignable, Equals } from '../../testing/typeEquals';
import type { DateInputProps } from '../DateInput';
import * as LabIndex from './index';
import {
  TimeInput,
  type TimeInputProps,
  type TimeInputValueChangeDetails,
  type TimeInputValueChangeReason,
} from './index';
import * as LabStories from './TimeInput.stories';

const seg = (type: string, id = 'ti') => screen.getByTestId(`${id}--segment-${type}`);
const group = (id = 'ti') => ofType(seg('hour', id).parentElement, HTMLElement, 'the group');
/** What the field shows: segments and literals in order (not the description). */
const shown = (id = 'ti') =>
  [...group(id).children]
    .filter(
      el => el.getAttribute('role') === 'spinbutton' || el.getAttribute('aria-hidden') === 'true',
    )
    .map(el => el.textContent)
    .join('');
const focusedTestId = () => document.activeElement?.getAttribute('data-testid');
const reasonOf = (details: unknown) =>
  typeof details === 'object' && details !== null && 'reason' in details
    ? details.reason
    : undefined;
const calls = (fn: ReturnType<typeof rs.fn>) =>
  fn.mock.calls.map((call: unknown[]) => [call[0], reasonOf(call[1])]);
const focus = async (el: HTMLElement) => {
  await act(async () => {
    el.focus();
  });
};

describe('Attribute pass-through (wrapper-level)', () => {
  it('forwards data-analytics-id to the wrapper <div>', () => {
    render(<TimeInput data-testid='time-input' data-analytics-id='SCHEDULE_TIME' />);

    const root = screen.getByTestId('time-input');
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveAttribute('data-analytics-id', 'SCHEDULE_TIME');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'schedule', field: 'start_time' });

    render(
      <TimeInput
        data-testid='time-input'
        data-analytics-id='SCHEDULE_TIME'
        data-analytics-props={payload}
      />,
    );

    const root = screen.getByTestId('time-input');
    expect(root).toHaveAttribute('data-analytics-id', 'SCHEDULE_TIME');
    expect(root).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not strand the analytics-id on inner segments or controls (wrapper-level contract)', () => {
    render(
      <TimeInput data-testid='time-input' data-analytics-id='SCHEDULE_TIME' defaultValue='09:00' />,
    );

    const root = screen.getByTestId('time-input');
    const segments = root.querySelectorAll('span');
    expect(segments.length).toBeGreaterThan(0);
    for (const segment of segments) {
      expect(segment).not.toHaveAttribute('data-analytics-id');
    }
    const clear = screen.getByTestId('time-input--clear');
    expect(clear).toHaveAttribute('aria-label', 'Clear');
    expect(clear).not.toHaveAttribute('data-analytics-id');
  });
});

describe('Click resolution', () => {
  it('captures clicks on the clear button under the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <TimeInput data-testid='time-input' data-analytics-id='SCHEDULE_TIME' defaultValue='09:00' />,
    );

    await userEvent.click(screen.getByTestId('time-input--clear'));

    expect(captured).toHaveBeenCalledWith('SCHEDULE_TIME');
  });

  it('captures clicks on the wrapper itself under the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(<TimeInput data-testid='time-input' data-analytics-id='SCHEDULE_TIME' />);

    await userEvent.click(screen.getByTestId('time-input'));

    expect(captured).toHaveBeenCalledWith('SCHEDULE_TIME');
  });
});

describe('Persistence', () => {
  it('survives a controlled value change without dropping the attribute', () => {
    const { rerender } = render(
      <TimeInput data-testid='time-input' data-analytics-id='SCHEDULE_TIME' defaultValue='09:00' />,
    );

    expect(screen.getByTestId('time-input')).toHaveAttribute('data-analytics-id', 'SCHEDULE_TIME');

    rerender(
      <TimeInput data-testid='time-input' data-analytics-id='SCHEDULE_TIME' defaultValue='17:30' />,
    );

    expect(screen.getByTestId('time-input')).toHaveAttribute('data-analytics-id', 'SCHEDULE_TIME');
  });
});

describe('Size variants (confirms InputGroup scaling, no TimeInput code change)', () => {
  const heights = [
    [undefined, 'h-36'],
    ['medium', 'h-32'],
    ['small', 'h-24'],
    ['inline-edit', 'h-28'],
  ] as const;
  for (const [size, height] of heights) {
    it(`renders the ${size ?? 'default'} InputGroup height (${height})`, () => {
      render(<TimeInput data-testid='time-input' size={size} />);
      expect(screen.getByTestId('time-input--input-group')).toHaveClass(height);
    });
  }
});

// components/TimeInput/TimeInput.e2e.ts "Interactions" and "Accessibility", by test id.
describe('DS e2e scenarios', () => {
  it('a focused hour is the focused element and carries the DS focus highlight', async () => {
    render(<TimeInput data-testid='ti' />);
    await focus(seg('hour'));
    expect(seg('hour')).toHaveFocus();
    expect(seg('hour')).toHaveClass('focus:bg-bg-fill-brand', 'focus:text-text-primary-alt');
  });

  it('typing 09 into the hour shows 09', async () => {
    render(<TimeInput data-testid='ti' />);
    await focus(seg('hour'));
    await userEvent.keyboard('09');
    expect(seg('hour')).toHaveTextContent(/^09$/);
  });

  it('the AM/PM segment of a filled 12 hour field reads AM or PM', () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <TimeInput data-testid='ti' defaultValue='22:00' />
      </DateFormatProvider>,
    );
    expect(seg('day-period').textContent).toMatch(/^(AM|PM)$/);
  });

  it('read-only fields have no button', () => {
    render(
      <>
        <TimeInput readOnly defaultValue='22:00' data-testid='time-input-read-only' />
        <DateFormatProvider order='day-first' hourCycle={12}>
          <TimeInput readOnly defaultValue='22:00' data-testid='time-input-read-only-12h' />
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <TimeInput readOnly defaultValue='22:00' data-testid='time-input-read-only-24h' />
        </DateFormatProvider>
      </>,
    );
    for (const testId of [
      'time-input-read-only',
      'time-input-read-only-12h',
      'time-input-read-only-24h',
    ]) {
      expect(screen.getByTestId(testId).querySelectorAll('button[type="button"]')).toHaveLength(0);
    }
  });

  it('a read-only hour has no tabindex, takes no focus and is aria-readonly', async () => {
    render(<TimeInput data-testid='ti' readOnly defaultValue='22:00' />);
    const hour = seg('hour');
    expect(hour).not.toHaveAttribute('tabindex');
    await focus(hour);
    expect(hour).not.toHaveFocus();
    // OB-DI15: DS hides read-only segments (`aria-hidden`); the lab keeps them spinbuttons.
    expect(hour).toHaveAttribute('aria-readonly', 'true');
    expect(hour).toHaveAttribute('role', 'spinbutton');
  });

  it('ArrowRight moves from the hour to the minute', async () => {
    render(<TimeInput data-testid='ti' />);
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowRight}');
    expect(seg('minute')).toHaveFocus();
  });
});

describe('Typing (recon date-input.md §6 P3)', () => {
  it('a 12 hour clock: 1 waits (shown 01), 12 moves on; a 24 hour clock: 3 moves on', async () => {
    const { unmount } = render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <TimeInput data-testid='ti' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('1');
    expect(seg('hour')).toHaveTextContent(/^01$/);
    expect(seg('hour')).toHaveFocus();
    await userEvent.keyboard('2');
    expect(seg('hour')).toHaveTextContent(/^12$/);
    expect(seg('minute')).toHaveFocus();
    unmount();
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <TimeInput data-testid='ti' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('3');
    expect(seg('hour')).toHaveTextContent(/^03$/);
    expect(seg('minute')).toHaveFocus();
  });

  it('a and p pick AM and PM; letters do nothing in the minute', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <TimeInput data-testid='ti' defaultValue='10:05' />
      </DateFormatProvider>,
    );
    await focus(seg('day-period'));
    await userEvent.keyboard('p');
    expect(seg('day-period')).toHaveTextContent(/^PM$/);
    await userEvent.keyboard('a');
    expect(seg('day-period')).toHaveTextContent(/^AM$/);
    await focus(seg('minute'));
    await userEvent.keyboard('/x');
    expect(seg('minute')).toHaveTextContent(/^05$/);
    expect(seg('minute')).toHaveFocus();
  });

  it('typing 1030 on a 24 hour clock emits once', async () => {
    const onValueChange = rs.fn();
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <TimeInput data-testid='ti' onValueChange={onValueChange} />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('1030');
    expect(calls(onValueChange)).toEqual([['10:30', 'input-change']]);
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

  it('an empty hour starts at 12 AM on a 12 hour clock, 00 on a 24 hour clock', async () => {
    const { unmount } = render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <TimeInput data-testid='ti' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowUp}');
    expect(seg('hour')).toHaveTextContent(/^12$/);
    expect(seg('day-period')).toHaveTextContent(/^AM$/);
    unmount();
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <TimeInput data-testid='ti' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowDown}');
    expect(seg('hour')).toHaveTextContent(/^00$/);
  });

  it('hour and minute steps: ↑ +1, PageUp hour +2, minute 07 PageUp 15 then PageDown 00', async () => {
    const onValueChange = rs.fn();
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <TimeInput data-testid='ti' defaultValue='10:07' onValueChange={onValueChange} />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowUp}');
    expect(seg('hour')).toHaveTextContent(/^11$/);
    await userEvent.keyboard('{PageUp}');
    expect(seg('hour')).toHaveTextContent(/^13$/);
    await focus(seg('minute'));
    await userEvent.keyboard('{PageUp}');
    expect(seg('minute')).toHaveTextContent(/^15$/);
    await userEvent.keyboard('{PageDown}');
    expect(seg('minute')).toHaveTextContent(/^00$/);
    await userEvent.keyboard('{ArrowDown}');
    expect(seg('minute')).toHaveTextContent(/^59$/);
    expect(calls(onValueChange).at(-1)).toEqual(['13:59', 'step-key']);
  });

  it('Home and End on a 12 hour clock: 12 and 11', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <TimeInput data-testid='ti' defaultValue='15:00' />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{Home}');
    expect(seg('hour')).toHaveTextContent(/^12$/);
    await userEvent.keyboard('{End}');
    expect(seg('hour')).toHaveTextContent(/^11$/);
  });
});

describe('Backspace and Delete (P6)', () => {
  it('hour 01 empties in one press; minute 05 empties in one press; the value becomes null', async () => {
    const onValueChange = rs.fn();
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <TimeInput data-testid='ti' defaultValue='01:05' onValueChange={onValueChange} />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{Backspace}');
    expect(seg('hour')).toHaveAttribute('data-placeholder');
    expect(calls(onValueChange)).toEqual([[null, 'input-change']]);
    await focus(seg('minute'));
    await userEvent.keyboard('{Delete}');
    expect(seg('minute')).toHaveAttribute('data-placeholder');
  });

  it('minute 45 → 4 → empty; AM/PM empties and moves to the minute', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <TimeInput data-testid='ti' defaultValue='10:45' />
      </DateFormatProvider>,
    );
    await focus(seg('minute'));
    await userEvent.keyboard('{Backspace}');
    expect(seg('minute')).toHaveTextContent(/^04$/);
    await userEvent.keyboard('{Backspace}');
    expect(seg('minute')).toHaveAttribute('data-placeholder');
    await focus(seg('day-period'));
    await userEvent.keyboard('{Backspace}');
    expect(seg('day-period')).toHaveAttribute('data-placeholder');
    // One press, as DS (react-aria): empty and back to the minute.
    expect(seg('minute')).toHaveFocus();
  });
});

describe('Clear, Tab, providers, disabled, read-only, autoFocus (P9–P17)', () => {
  it('P9: Clear emits null and focuses the hour (OB-DI8)', async () => {
    const onValueChange = rs.fn();
    render(<TimeInput data-testid='ti' defaultValue='09:00' onValueChange={onValueChange} />);
    await userEvent.click(screen.getByTestId('ti--clear'));
    expect(calls(onValueChange)).toEqual([[null, 'clear-press']]);
    expect(seg('hour')).toHaveFocus();
    expect(screen.queryByTestId('ti--clear')).toBeNull();
  });

  it('P11: Tab walks the segments one by one, then Clear', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <TimeInput data-testid='ti' defaultValue='09:00' />
      </DateFormatProvider>,
    );
    const order: (string | null | undefined)[] = [];
    for (let step = 0; step < 4; step++) {
      await userEvent.tab();
      order.push(focusedTestId());
    }
    expect(order).toEqual([
      'ti--segment-hour',
      'ti--segment-minute',
      'ti--segment-day-period',
      'ti--clear',
    ]);
  });

  it('P13: 12 h 10:00 PM, 24 h 22:00, seconds 22:00:00', () => {
    render(
      <>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <TimeInput data-testid='a' defaultValue='22:00' />
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <TimeInput data-testid='b' defaultValue='22:00' />
          <TimeInput data-testid='c' granularity='second' defaultValue='22:00' />
          <TimeInput data-testid='d' granularity='hour' defaultValue='22:00' />
        </DateFormatProvider>
      </>,
    );
    expect(shown('a').replace(/\s/g, ' ')).toBe('10:00 PM');
    expect(shown('b')).toBe('22:00');
    expect(shown('c')).toBe('22:00:00');
    expect(shown('d')).toBe('22');
  });

  it('P14: disabled: no tab stops, aria-disabled group, Clear disabled, no literal fades', () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={12}>
        <TimeInput data-testid='ti' disabled granularity='second' defaultValue='14:30:00' />
      </DateFormatProvider>,
    );
    for (const type of ['hour', 'minute', 'second', 'day-period']) {
      expect(seg(type)).not.toHaveAttribute('tabindex');
    }
    expect(group()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('ti--clear')).toBeDisabled();
    // Every TimeInput literal is react-aria's in DS (the TemporalSegment literal variant): none fades.
    const literals = [...group().children].filter(el => el.getAttribute('aria-hidden') === 'true');
    expect(literals.length).toBeGreaterThan(0);
    for (const literal of literals) {
      expect(literal).toHaveClass('cursor-not-allowed');
      expect(literal).not.toHaveClass('opacity-50');
    }
  });

  it('P14: read-only: aria-readonly spinbuttons, no tabindex, no Clear, DS literal-variant look', () => {
    render(<TimeInput data-testid='ti' readOnly defaultValue='22:00' />);
    for (const type of ['hour', 'minute']) {
      expect(seg(type)).toHaveAttribute('aria-readonly', 'true');
      expect(seg(type)).not.toHaveAttribute('tabindex');
      expect(seg(type)).toHaveClass('cursor-not-allowed', 'rounded-2', 'select-none');
      expect(seg(type)).not.toHaveClass('px-1');
    }
    expect(group()).toHaveAttribute('data-readonly', 'true');
    expect(screen.queryByTestId('ti--clear')).toBeNull();
  });

  it('P17: autoFocus focuses the hour after mount', async () => {
    // oxlint-disable-next-line jsx-a11y/no-autofocus -- the test pins the autoFocus prop itself
    render(<TimeInput data-testid='ti' autoFocus />);
    await waitFor(() => expect(seg('hour')).toHaveFocus());
  });
});

describe('The body (spec §3.2 TimeInput)', () => {
  it('wrapper: data-slot time-input, min-w-156; placeholder "Select time"', () => {
    render(<TimeInput data-testid='ti' className='extra' />);
    const wrapper = screen.getByTestId('ti');
    expect(wrapper).toHaveAttribute('data-slot', 'time-input');
    expect(wrapper).toHaveClass('min-w-156', 'extra');
    expect(wrapper).not.toHaveClass('min-w-256');
    expect(screen.getByText('Select time')).toBeInTheDocument();
    expect(group()).toHaveAttribute('data-slot', 'input');
    expect(group()).toHaveAttribute('role', 'group');
  });

  it('the default granularity is minute: hour and minute, no second', () => {
    render(<TimeInput data-testid='ti' />);
    expect(seg('hour')).toBeInTheDocument();
    expect(seg('minute')).toBeInTheDocument();
    expect(screen.queryByTestId('ti--segment-second')).toBeNull();
  });

  it('value description reads "Selected Time"', () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <TimeInput data-testid='ti' defaultValue='22:00' />
      </DateFormatProvider>,
    );
    const ids = (group().getAttribute('aria-describedby') ?? '').split(' ');
    const texts = ids.map(idRef => document.getElementById(idRef)?.textContent ?? '');
    expect(texts.some(text => text.startsWith('Selected Time'))).toBe(true);
  });

  it('id and aria-label land on the group (OB-DI9); name submits the ISO time (OB-DI2)', () => {
    render(
      <form data-testid='form'>
        <TimeInput data-testid='ti' id='at' aria-label='At' name='at' defaultValue='09:30' />
      </form>,
    );
    expect(screen.getByTestId('ti')).not.toHaveAttribute('id');
    expect(screen.getByRole('group', { name: 'At' })).toBe(group());
    expect(group()).toHaveAttribute('id', 'at');
    expect(new FormData(ofType(screen.getByTestId('form'), HTMLFormElement)).get('at')).toBe(
      '09:30',
    );
  });

  it('out of range is aria-invalid (OB-DI3)', () => {
    render(<TimeInput data-testid='ti' defaultValue='22:00' max='18:00' />);
    expect(group()).toHaveAttribute('aria-invalid', 'true');
  });

  it('details.cancel() in uncontrolled mode keeps the value', async () => {
    const onValueChange = rs.fn((_value: string | null, details: TimeInputValueChangeDetails) =>
      details.cancel(),
    );
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <TimeInput data-testid='ti' defaultValue='09:00' onValueChange={onValueChange} />
      </DateFormatProvider>,
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(shown()).toBe('09:00');
  });

  it('an invalid value warns once and is dropped', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<TimeInput data-testid='ti' defaultValue='25:99' />);
    expect(seg('hour')).toHaveAttribute('data-placeholder');
    const messages = warn.mock.calls.map(([message]) => String(message));
    expect(messages.filter(message => message.includes('defaultValue "25:99"'))).toHaveLength(1);
    warn.mockRestore();
  });

  it('segments keep the data-segment and data-placeholder hooks', () => {
    render(<TimeInput data-testid='ti' granularity='second' />);
    for (const type of ['hour', 'minute', 'second']) {
      expect(seg(type)).toHaveAttribute('data-placeholder');
      expect(seg(type).hasAttribute('data-segment')).toBe(true);
    }
  });

  // A 12 hour hour is checked on its minute only: Home / End give 12 / 11 against aria-valuemin 1 /
  // max 12, as react-aria (P5, copied; the APG reads Home as the minimum), pinned in Arrows above.
  it('passes checkPattern spinbutton on a segment', async () => {
    render(
      <DateFormatProvider order='day-first' hourCycle={24}>
        <TimeInput data-testid='ti' defaultValue='09:00' />
      </DateFormatProvider>,
    );
    await checkPattern(seg('hour'), 'spinbutton', { act });
    await checkPattern(seg('minute'), 'spinbutton', { act });
  });
});

// The DS stories' lab twins with the same Stack layout, for lookParity.
const LabStates = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Default</span>
      <TimeInput />
      <TimeInput defaultValue='22:00' />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Disabled</span>
      <TimeInput disabled />
      <TimeInput disabled defaultValue='14:30' />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Error</span>
      <TimeInput invalid />
      <TimeInput invalid defaultValue='14:30' />
    </VStack>
  </HStack>
);

const LabSizes = () => (
  <HStack gap={24}>
    <VStack gap={16}>
      {(['default', 'medium', 'small'] as const).map(size => (
        <VStack gap={4} key={size}>
          <span className='sb-annotation'>{size}</span>
          <TimeInput size={size} />
        </VStack>
      ))}
    </VStack>
    <VStack gap={16}>
      {(['default', 'medium', 'small'] as const).map(size => (
        <VStack gap={4} key={size}>
          <span className='sb-annotation'>{size}</span>
          <TimeInput size={size} defaultValue='22:00' />
        </VStack>
      ))}
    </VStack>
  </HStack>
);

const LabFilled = () => (
  <VStack gap={16}>
    <DateFormatProvider order='day-first' hourCycle={24}>
      <VStack gap={4}>
        <span className='sb-annotation'>24-hour</span>
        <TimeInput defaultValue='22:00' />
      </VStack>
    </DateFormatProvider>
    <DateFormatProvider order='day-first' hourCycle={12}>
      <VStack gap={4}>
        <span className='sb-annotation'>12-hour</span>
        <TimeInput defaultValue='22:00' />
      </VStack>
    </DateFormatProvider>
  </VStack>
);

const LabReadOnly = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Locale</span>
      <TimeInput readOnly defaultValue='22:00' data-testid='time-input-read-only' />
    </VStack>
    <DateFormatProvider order='day-first' hourCycle={12}>
      <VStack gap={12}>
        <span className='sb-annotation'>12-hour</span>
        <TimeInput readOnly defaultValue='22:00' data-testid='time-input-read-only-12h' />
      </VStack>
    </DateFormatProvider>
    <DateFormatProvider order='day-first' hourCycle={24}>
      <VStack gap={12}>
        <span className='sb-annotation'>24-hour</span>
        <TimeInput readOnly defaultValue='22:00' data-testid='time-input-read-only-24h' />
      </VStack>
    </DateFormatProvider>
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
    'time-input-segment',
    'time-input-literal',
    'time-input-description',
    'time-input-hidden-input',
  ],
  labOnlyAttrs: { 'time-input': [], input: [] },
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

describe('Segment and literal classes against DS (react-aria nodes carry no data-slot)', () => {
  const LAB_ONLY = new Set(['caret-transparent', 'outline-none']);
  const tokens = (el: Element) =>
    [...el.classList]
      .filter(token => !LAB_ONLY.has(token))
      .sort()
      .join(' ');
  // Segments and literals in DOM order, read for the comparison only; react-aria's bidi-isolate
  // literals (U+2066 / U+2069) are dropped in the lab (OB-R10).
  const nodes = (root: Element) =>
    [...(root.querySelector('[data-segment]')?.parentElement?.children ?? [])]
      .filter(el => el.tagName === 'SPAN')
      .filter(el => el.hasAttribute('data-segment') || el.getAttribute('aria-hidden') === 'true')
      .filter(el => !/^[\u2066-\u2069\u200e\u200f]+$/.test(el.textContent ?? ''))
      .map(tokens);
  const cases: [string, Partial<TimeInputProps>, Partial<DsTimeInputProps>][] = [
    ['placeholder', {}, {}],
    ['filled', { defaultValue: '22:00' }, { defaultValue: new Time(22, 0) }],
    [
      'read-only',
      { readOnly: true, defaultValue: '22:00' },
      { readOnly: true, defaultValue: new Time(22, 0) },
    ],
    [
      'disabled',
      { disabled: true, defaultValue: '14:30' },
      { disabled: true, defaultValue: new Time(14, 30) },
    ],
    ['read-only placeholder', { readOnly: true }, { readOnly: true }],
    [
      'seconds',
      { granularity: 'second', defaultValue: '14:30:05' },
      { granularity: 'second', defaultValue: new Time(14, 30, 5) },
    ],
  ];
  for (const hourCycle of [12, 24] as const) {
    for (const [name, labProps, dsProps] of cases) {
      it(`${name}, ${hourCycle} h`, () => {
        const { unmount } = render(
          <DateFormatProvider order='day-first' hourCycle={hourCycle}>
            <TimeInput data-testid='lab' {...labProps} />
          </DateFormatProvider>,
        );
        const lab = nodes(screen.getByTestId('lab'));
        unmount();
        const { container } = render(
          <DateFormatProvider order='day-first' hourCycle={hourCycle}>
            <DsTimeInput data-testid='ds' {...dsProps} />
          </DateFormatProvider>,
        );
        expect(lab).toEqual(nodes(container));
      });
    }
  }
});

// The compile-time list of every exported type is the `./index` import at the top of this file.
describe('Public API (time-input-api)', () => {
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
    expect(Object.keys(LabIndex).sort()).toEqual(['TimeInput']);
  });

  it('pins the changed, removed and unchanged props (type-level)', () => {
    type P = TimeInputProps;
    type Pins = [
      Equals<P['value'], string | null | undefined>,
      Equals<P['defaultValue'], string | null | undefined>,
      Equals<
        Parameters<NonNullable<P['onValueChange']>>,
        [string | null, TimeInputValueChangeDetails]
      >,
      Equals<
        TimeInputValueChangeReason,
        | 'input-change'
        | 'step-key'
        | 'paste'
        | 'clear-press'
        | 'item-press'
        | 'reset'
        | 'imperative'
      >,
      Equals<TimeInputValueChangeDetails, ChangeDetails<TimeInputValueChangeReason>>,
      Equals<P['granularity'], 'hour' | 'minute' | 'second' | undefined>,
      Equals<P['granularity'], DsTimeInputProps['granularity']>,
      Equals<P['min'], string | undefined>,
      Equals<P['max'], string | undefined>,
      Equals<P['invalid'], boolean | undefined>,
      Equals<P['required'], boolean | undefined>,
      Equals<
        Extract<
          keyof P,
          'onChange' | 'error' | 'isRequired' | 'minValue' | 'maxValue' | 'placeholderValue'
        >,
        never
      >,
      Equals<
        Omit<P, 'granularity' | 'onValueChange'>,
        Omit<DateInputProps, 'granularity' | 'onValueChange'>
      >,
      Equals<P['showIcon'], DsTimeInputProps['showIcon']>,
      Equals<P['size'], DsTimeInputProps['size']>,
      Equals<P['placeholder'], DsTimeInputProps['placeholder']>,
      Equals<P['disabled'], DsTimeInputProps['disabled']>,
      Equals<P['readOnly'], DsTimeInputProps['readOnly']>,
      Equals<P['autoFocus'], DsTimeInputProps['autoFocus']>,
      Equals<P['name'], DsTimeInputProps['name']>,
      Equals<P['showTimeDropdown'], DsTimeInputProps['showTimeDropdown']>,
      Equals<P['timeStep'], DsTimeInputProps['timeStep']>,
      Equals<P['ref'], DsTimeInputProps['ref']>,
      Equals<P['data-testid'], DsTimeInputProps['data-testid']>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
    // onChange is onValueChange, error is invalid, isRequired is required, placeholderValue is
    // removed, minValue is min: the `Extract<keyof P, …>` pin above. Granularity day is DateInput's:
    const day: Assignable<{ granularity: 'day' }, TimeInputProps> = false;
    expect(day).toBe(false);
  });
});
