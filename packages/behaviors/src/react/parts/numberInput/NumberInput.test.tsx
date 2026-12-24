import { type ComponentProps, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { checkPattern } from '../../../testing';
import { byTestId, defined, ofType } from '../../../tests/dom';
import {
  Control,
  DecrementTrigger,
  IncrementTrigger,
  Input,
  Root,
  useNumberInputState,
} from './NumberInput';

type RootProps = ComponentProps<typeof Root>;

function Field(props: RootProps) {
  return (
    <Root data-testid='number-input' {...props}>
      <Input aria-label='Quantity' />
      <Control>
        <IncrementTrigger />
        <DecrementTrigger />
      </Control>
    </Root>
  );
}

/** A controlled field whose parent can set the value from outside, as a reset button does. */
function Controlled({ initial, onValueChange, ...props }: RootProps & { initial: number | null }) {
  const [value, setValue] = useState(initial);
  const change: RootProps['onValueChange'] = (next, details) => {
    setValue(next);
    onValueChange?.(next, details);
  };
  return (
    <>
      <Field {...props} value={value} onValueChange={change} />
      <input
        data-testid='outside'
        onChange={event => setValue(event.target.value === '' ? null : Number(event.target.value))}
      />
      <output data-testid='parent'>{String(value)}</output>
    </>
  );
}
const setFromOutside = (value: string) =>
  fireEvent.change(screen.getByTestId('outside'), { target: { value } });

const input = () => ofType(screen.getByRole('spinbutton'), HTMLInputElement);
const increment = () => screen.getByRole('button', { name: 'increment value' });
const decrement = () => screen.getByRole('button', { name: 'decrease value' });
const key = (name: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(input(), { key: name, ...init });
const usd = { style: 'currency', currency: 'USD' } as const;
/** Puts the caret at `start` (to `end`), as a click there would. */
const caret = (start: number, end = start) => input().setSelectionRange(start, end);
const at = () => [input().selectionStart, input().selectionEnd];
const cancel = (event: Event) => event.preventDefault();

afterEach(() => {
  rs.useRealTimers();
});

describe('NumberInput primitive', () => {
  it('every N1 key, with its value (from 5, no bounds)', () => {
    const cases: [string, KeyboardEventInit, string][] = [
      ['ArrowUp', {}, '6'],
      ['ArrowDown', {}, '4'],
      ['ArrowUp', { shiftKey: true }, '15'],
      ['ArrowDown', { shiftKey: true }, '-5'],
      ['ArrowUp', { ctrlKey: true }, '6'],
      ['ArrowDown', { ctrlKey: true }, '4'],
      ['ArrowUp', { metaKey: true }, '6'],
      ['ArrowDown', { metaKey: true }, '4'],
      ['ArrowUp', { altKey: true }, '5.1'],
      ['ArrowDown', { altKey: true }, '4.9'],
      ['PageUp', {}, '5'],
      ['PageDown', {}, '5'],
      ['Home', {}, '-9007199254740991'],
      ['End', {}, '9007199254740991'],
      ['Home', { shiftKey: true }, '-9007199254740991'],
      ['Home', { ctrlKey: true }, '5'],
      ['End', { metaKey: true }, '5'],
      ['End', { altKey: true }, '5'],
    ];
    for (const [name, init, expected] of cases) {
      const { unmount } = render(<Field defaultValue={5} />);
      act(() => input().focus());
      key(name, init);
      expect([name, init, input().value]).toEqual([name, init, expected]);
      unmount();
    }
  });

  it('N1 bounds, float steps and read-only', async () => {
    const { unmount } = render(<Field defaultValue={9} min={0} max={10} />);
    act(() => input().focus());
    key('ArrowUp', { shiftKey: true });
    expect(input().value).toBe('10');
    key('Home');
    expect(input().value).toBe('0');
    key('End');
    expect(input().value).toBe('10');
    unmount();

    for (const [name, expected] of [
      ['ArrowUp', '1'],
      ['ArrowDown', '0'],
    ] as const) {
      const empty = render(<Field defaultValue={null} min={0} max={10} />);
      key(name);
      expect(input().value).toBe(expected);
      empty.unmount();
    }

    const float = render(<Field defaultValue={0.2} step={0.1} />);
    key('ArrowUp');
    expect(input().value).toBe('0.3');
    float.unmount();

    render(<Field defaultValue={5} readOnly />);
    key('ArrowUp');
    expect(input().value).toBe('5');
    expect(increment()).toBeDisabled();
    expect(increment()).toHaveAttribute('data-disabled', '');
    expect(decrement()).toBeDisabled();
  });

  it('hold repeats after 300 ms every 50 ms and stops at the bound', () => {
    rs.useFakeTimers();
    const onValueChange = rs.fn();
    render(<Field defaultValue={0} max={3} onValueChange={onValueChange} />);
    fireEvent.pointerDown(increment(), { button: 0, pointerType: 'mouse' });
    expect(input().value).toBe('1');
    expect(input()).toHaveFocus();
    act(() => rs.advanceTimersByTime(349));
    expect(input().value).toBe('1');
    act(() => rs.advanceTimersByTime(1));
    expect(input().value).toBe('2');
    act(() => rs.advanceTimersByTime(50));
    expect(input().value).toBe('3');
    expect(increment()).toBeDisabled();
    expect(decrement()).toBeEnabled();
    act(() => rs.advanceTimersByTime(500));
    expect(onValueChange.mock.calls.map(call => [call[0], call[1].reason])).toEqual([
      [1, 'increment-press'],
      [2, 'increment-press'],
      [3, 'increment-press'],
    ]);
  });

  it('a hold stops on release and on leaving the trigger; a press without spinOnPress steps once', () => {
    rs.useFakeTimers();
    const { unmount } = render(<Field defaultValue={0} />);
    fireEvent.pointerDown(increment(), { button: 0, pointerType: 'mouse' });
    act(() => rs.advanceTimersByTime(400));
    fireEvent.pointerUp(document);
    act(() => rs.advanceTimersByTime(500));
    expect(input().value).toBe('3');
    fireEvent.pointerDown(decrement(), { button: 0, pointerType: 'mouse' });
    act(() => rs.advanceTimersByTime(400));
    fireEvent.pointerLeave(decrement());
    act(() => rs.advanceTimersByTime(500));
    expect(input().value).toBe('0');
    unmount();

    render(<Field defaultValue={0} spinOnPress={false} />);
    fireEvent.pointerDown(increment(), { button: 0, pointerType: 'mouse' });
    act(() => rs.advanceTimersByTime(1000));
    expect(input().value).toBe('1');
  });

  it('unmount clears the hold timer', () => {
    rs.useFakeTimers();
    const onValueChange = rs.fn();
    const { unmount } = render(<Field defaultValue={0} onValueChange={onValueChange} />);
    // jsdom queues a `select` event for the mount caret (setSelectionRange): let it fire first.
    act(() => rs.runOnlyPendingTimers());
    const before = rs.getTimerCount();
    fireEvent.pointerDown(increment(), { button: 0, pointerType: 'mouse' });
    act(() => rs.advanceTimersByTime(360));
    expect(onValueChange).toHaveBeenCalledTimes(2);
    unmount();
    expect(rs.getTimerCount()).toBe(before);
    act(() => rs.advanceTimersByTime(1000));
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('a click with no pointer press (a key or a screen reader) steps once; a mouse press keeps focus', () => {
    render(<Field defaultValue={0} />);
    fireEvent.click(increment(), { detail: 0 });
    expect(input().value).toBe('1');
    fireEvent.click(increment(), { detail: 1 });
    expect(input().value).toBe('1');
    const down = new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      button: 0,
      pointerType: 'mouse',
    });
    act(() => {
      increment().dispatchEvent(down);
    });
    fireEvent.pointerUp(document);
    expect(down.defaultPrevented).toBe(true);
    expect(input().value).toBe('2');
  });

  it('a touch press neither focuses the input nor prevents the press (no soft keyboard)', () => {
    render(<Field defaultValue={0} />);
    const down = new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      button: 0,
      pointerType: 'touch',
    });
    act(() => {
      increment().dispatchEvent(down);
    });
    fireEvent.pointerUp(document);
    expect(down.defaultPrevented).toBe(false);
    expect(document.body).toHaveFocus();
    expect(input().value).toBe('1');
  });

  it('focusInputOnChange={false} steps without moving focus', () => {
    render(<Field defaultValue={0} focusInputOnChange={false} />);
    fireEvent.pointerDown(increment(), { button: 0, pointerType: 'mouse' });
    fireEvent.pointerUp(document);
    expect(input().value).toBe('1');
    expect(document.body).toHaveFocus();
    expect(screen.getByTestId('number-input')).not.toHaveAttribute('data-focus');
  });

  it('beforeinput refuses what cannot become a number (N5)', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={null} />);
    await user.type(input(), 'a');
    expect(input().value).toBe('');
    await user.type(input(), 'e');
    expect(input().value).toBe('');
    await user.type(input(), '-.');
    expect(input().value).toBe('-.');
    await user.clear(input());
    await user.type(input(), '1.5.');
    expect(input().value).toBe('1.5');
    await user.type(input(), '-+');
    expect(input().value).toBe('1.5');
    await user.type(input(), ', ');
    expect(input().value).toBe('1.5, ');
    // A paste is checked as a whole: '12abc' could never become a number.
    await user.clear(input());
    await user.paste('12abc');
    expect(input().value).toBe('');
    await user.paste('12');
    expect(input().value).toBe('12');
  });

  it('blur clamps unless allowOverflow (N4), and onValueInvalid reports the overflow', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Field defaultValue={null} min={0} max={10} />);
    for (const [typed, shown] of [
      ['15', '10'],
      ['-3', '0'],
      ['7.', '7'],
    ] as const) {
      await user.clear(input());
      await user.type(input(), typed);
      await user.tab();
      expect(input().value).toBe(shown);
    }
    await user.clear(input());
    await user.tab();
    expect(input().value).toBe('');
    unmount();

    const onValueInvalid = rs.fn();
    const overflow = render(
      <Field defaultValue={null} min={0} max={10} allowOverflow onValueInvalid={onValueInvalid} />,
    );
    await user.type(input(), '15');
    expect(screen.getByTestId('number-input')).toHaveAttribute('data-invalid', '');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(onValueInvalid).not.toHaveBeenCalled();
    await user.tab();
    expect(input().value).toBe('15');
    expect(onValueInvalid).toHaveBeenCalledWith(15, {
      reason: 'range-overflow',
      source: 'keyboard',
      event: expect.any(FocusEvent),
      valueAsString: '15',
    });
    // A step out of the range reports it too; the trigger stays enabled.
    onValueInvalid.mockClear();
    overflow.unmount();
    render(
      <Field defaultValue={10} min={0} max={10} allowOverflow onValueInvalid={onValueInvalid} />,
    );
    key('ArrowUp');
    expect(input().value).toBe('11');
    expect(increment()).toBeEnabled();
    expect(onValueInvalid).toHaveBeenCalledTimes(1);
  });

  it('clampValueOnBlur={false} keeps an out-of-range value', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={null} min={0} max={10} clampValueOnBlur={false} />);
    await user.type(input(), '15');
    await user.tab();
    expect(input().value).toBe('15');
  });

  it('a blur that clamps reports the clamped value, in order', async () => {
    const user = userEvent.setup();
    const log: string[] = [];
    render(
      <Field
        defaultValue={5}
        min={0}
        max={10}
        onFocusChange={focused => log.push(`focus:${focused}`)}
        onValueChange={(value, details) => log.push(`change:${value}:${details.reason}`)}
        onValueCommit={value => log.push(`commit:${value}`)}
        onValueInvalid={(_value, details) => log.push(`invalid:${details.reason}`)}
      />,
    );
    await user.click(input());
    await user.clear(input());
    await user.type(input(), '42');
    log.length = 0;
    await user.tab();
    expect(log).toEqual(['change:10:input-commit', 'focus:false', 'commit:10']);
  });

  it('onValueInvalid fires only on leaving the range, not on coming back (N11 oracle bug)', async () => {
    const user = userEvent.setup();
    const log: string[] = [];
    const onValueInvalid = (
      _value: number | null,
      details: { reason: string; valueAsString: string },
    ) => log.push(`invalid:${details.reason}:${details.valueAsString}`);
    const first = render(
      <Field defaultValue={5} min={0} max={10} onValueInvalid={onValueInvalid} />,
    );
    await user.click(input());
    await user.type(input(), '7');
    // 57 + ArrowUp clamps back to 10. Zag reports `invalid:range-underflow:10` here.
    key('ArrowUp');
    expect(input().value).toBe('10');
    expect(log).toEqual([]);
    first.unmount();

    // Same log as the Zag probe (10 → 11 → 12 → 13 → 12 → Home), minus Zag's
    // `invalid:range-underflow:0` on the way back in: a step that stays out reports nothing.
    render(
      <Field defaultValue={10} min={0} max={10} allowOverflow onValueInvalid={onValueInvalid} />,
    );
    for (const k of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'Home']) key(k);
    expect(input().value).toBe('0');
    expect(log).toEqual(['invalid:range-overflow:11']);
  });

  it('the wheel steps only while focused and allowed (N3)', () => {
    const { unmount } = render(<Field defaultValue={0} />);
    act(() => input().focus());
    expect(fireEvent.wheel(input(), { deltaY: -100 })).toBe(true);
    expect(input().value).toBe('0');
    unmount();

    render(<Field defaultValue={0} allowMouseWheel />);
    expect(fireEvent.wheel(input(), { deltaY: -100 })).toBe(true);
    expect(input().value).toBe('0');
    act(() => input().focus());
    expect(fireEvent.wheel(input(), { deltaY: -100 })).toBe(false);
    expect(input().value).toBe('1');
    fireEvent.wheel(input(), { deltaY: 100 });
    fireEvent.wheel(input(), { deltaY: 100 });
    expect(input().value).toBe('-1');
    // Shift takes no large step on the wheel.
    fireEvent.wheel(input(), { deltaY: -100, shiftKey: true });
    expect(input().value).toBe('0');
  });

  // UI SDK c705ecf3, not ported (R288): Zag 1.43.3 `attachWheelListener` steps on a wheel the page
  // already canceled, so DS NumberInput does too.
  it.skip('the wheel steps a focused number input, unless the page canceled the event', () => {
    render(<Field defaultValue={5} allowMouseWheel />);
    act(() => input().focus());
    fireEvent.wheel(input(), { deltaY: -100 });
    expect(input().value).toBe('6');
    screen.getByTestId('number-input').addEventListener('wheel', cancel, true);
    fireEvent.wheel(input(), { deltaY: -100 });
    expect(input().value).toBe('6');
  });

  it('the caret starts at the end, so a label click focuses there (N14)', () => {
    render(<Field defaultValue={99.99} formatOptions={usd} />);
    expect(input().value).toBe('$99.99');
    expect([input().selectionStart, input().selectionEnd]).toEqual([6, 6]);
  });

  it('the caret stays put across a reformat (N7)', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={1000} formatOptions={usd} step={0.01} />);
    expect(input().value).toBe('$1,000.00');
    act(() => input().focus());
    const typeAt = async (position: number, text: string) => {
      caret(position);
      await user.keyboard(text);
    };
    const reset = async () => {
      input().select();
      await user.keyboard('1000{Enter}');
      expect(input().value).toBe('$1,000.00');
    };

    await typeAt(2, '5');
    expect([input().value, ...at()]).toEqual(['$15,000.00', 3, 3]);
    await user.keyboard('{Enter}');
    expect([input().value, ...at()]).toEqual(['$15,000.00', 3, 3]);
    await reset();

    await typeAt(3, '5');
    expect([input().value, ...at()]).toEqual(['$1,5000.00', 4, 4]);
    await user.keyboard('{Enter}');
    expect([input().value, ...at()]).toEqual(['$15,000.00', 4, 4]);
    await reset();

    await typeAt(1, '9');
    expect([input().value, ...at()]).toEqual(['$91,000.00', 2, 2]);
    await reset();

    await typeAt(9, '1');
    expect([input().value, ...at()]).toEqual(['$1,000.001', 10, 10]);
    await user.keyboard('{Enter}');
    expect([input().value, ...at()]).toEqual(['$1,000.00', 9, 9]);

    await typeAt(5, '7');
    expect([input().value, ...at()]).toEqual(['$1,0070.00', 6, 6]);
    await user.keyboard('{Enter}');
    expect([input().value, ...at()]).toEqual(['$10,070.00', 6, 6]);
    await reset();

    caret(3);
    await user.keyboard('{Backspace}');
    expect([input().value, ...at()]).toEqual(['$1000.00', 2, 2]);
    await user.keyboard('{Enter}');
    expect([input().value, ...at()]).toEqual(['$1,000.00', 2, 2]);

    caret(2);
    key('ArrowUp');
    expect([input().value, ...at()]).toEqual(['$1,000.01', 2, 2]);
    caret(0, 3);
    key('ArrowUp');
    expect([input().value, ...at()]).toEqual(['$1,000.02', 9, 9]);
  });

  it('Enter commits the formatted text; unparsable text reverts', async () => {
    const user = userEvent.setup();
    const onValueCommit = rs.fn();
    const { unmount } = render(<Field defaultValue={null} onValueCommit={onValueCommit} />);
    await user.type(input(), '05.50{Enter}');
    expect(input().value).toBe('5.5');
    expect(onValueCommit).toHaveBeenLastCalledWith(5.5, {
      reason: 'input-commit',
      source: 'programmatic',
      event: expect.any(KeyboardEvent),
      valueAsString: '5.5',
    });
    unmount();

    render(<Field defaultValue={5} formatOptions={usd} min={0} max={10} />);
    act(() => input().focus());
    input().select();
    await user.keyboard('-');
    expect(input().value).toBe('-');
    expect(input()).not.toHaveAttribute('aria-valuenow');
    await user.keyboard('{Enter}');
    expect(input().value).toBe('$5.00');
    expect(input()).toHaveAttribute('aria-valuenow', '5');
    // Enter formats without clamping (Zag).
    input().select();
    await user.keyboard('15{Enter}');
    expect(input().value).toBe('$15.00');
  });

  it('a controlled value with no handler stays; typed text goes back on blur (N11)', async () => {
    const user = userEvent.setup();
    render(<Field value={999} />);
    key('ArrowUp');
    expect(input().value).toBe('999');
    await user.type(input(), '1');
    expect(input().value).toBe('9991');
    await user.tab();
    expect(input().value).toBe('999');
  });

  it('unparsable text reverts to a controlled value set from outside, not an older one', async () => {
    const user = userEvent.setup();
    render(<Controlled initial={42} />);
    setFromOutside('7');
    expect(input().value).toBe('7');
    act(() => input().focus());
    input().select();
    await user.keyboard('-');
    await user.tab();
    expect(input().value).toBe('7');
  });

  it('after a commit that keeps the text, a controlled value shows formatted (Zag)', async () => {
    const user = userEvent.setup();
    render(<Controlled initial={null} />);
    await user.type(input(), '12');
    await user.tab();
    expect(input().value).toBe('12');
    setFromOutside('3.10');
    expect(input().value).toBe('3.1');
  });

  it('an empty value drops aria-valuenow (N13)', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={null} />);
    expect(input()).not.toHaveAttribute('aria-valuenow');
    expect(increment()).toBeEnabled();
    fireEvent.click(increment(), { detail: 0 });
    expect(input()).toHaveAttribute('aria-valuenow', '1');
    await user.clear(input());
    await user.tab();
    expect(input().value).toBe('');
    expect(input()).not.toHaveAttribute('aria-valuenow');
  });

  it('form reset restores the first value', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(
      <form data-testid='form'>
        <Field defaultValue={5} name='qty' onValueChange={onValueChange} />
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    act(() => input().focus());
    input().select();
    await user.keyboard('3');
    await user.tab();
    expect(input().value).toBe('3');
    onValueChange.mockClear();
    act(() => form.reset());
    expect(input().value).toBe('5');
    expect(onValueChange).toHaveBeenCalledWith(5, expect.objectContaining({ reason: 'reset' }));
    expect(new FormData(form).get('qty')).toBe('5');
  });

  it('the first commit of a formatted value reports a change, as Zag formats its raw value', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(
      <form data-testid='form'>
        <Field defaultValue={99.99} formatOptions={usd} onValueChange={onValueChange} />
      </form>,
    );
    act(() => input().focus());
    await user.tab();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(
      99.99,
      expect.objectContaining({ reason: 'input-commit', valueAsString: '$99.99' }),
    );
    act(() => input().focus());
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    // A reset goes back to the raw value: a change, then the next commit formats it again.
    act(() => byTestId('form', HTMLFormElement).reset());
    expect(onValueChange).toHaveBeenLastCalledWith(
      99.99,
      expect.objectContaining({ reason: 'reset' }),
    );
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledTimes(3);
  });

  it('a controlled value set from outside is raw again: its first commit reports a change', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(<Controlled initial={10} formatOptions={usd} onValueChange={onValueChange} />);
    act(() => input().focus());
    await user.tab();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    // Zag holds the parent's `50` as given until a commit formats it to `$50.00`, a change.
    setFromOutside('50');
    act(() => input().focus());
    await user.tab();
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(onValueChange).toHaveBeenLastCalledWith(
      50,
      expect.objectContaining({ reason: 'input-commit', valueAsString: '$50.00' }),
    );
    // The parent echoes the committed value: the text is formatted now, so nothing more to report.
    act(() => input().focus());
    await user.tab();
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('a first commit without a format reports nothing, as the text is already the value', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(<Field defaultValue={5} onValueChange={onValueChange} />);
    act(() => input().focus());
    await user.tab();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a disabled fieldset disables it', async () => {
    render(
      <fieldset data-testid='fieldset'>
        <Field defaultValue={5} />
      </fieldset>,
    );
    const fieldset = byTestId('fieldset', HTMLFieldSetElement);
    // The MutationObserver reports after a microtask.
    await act(async () => {
      fieldset.disabled = true;
    });
    expect(input()).toBeDisabled();
    expect(increment()).toBeDisabled();
    expect(screen.getByTestId('number-input')).toHaveAttribute('data-disabled', '');
  });

  it('renders Zag’s attributes (N6)', () => {
    render(<Field defaultValue={0} name='qty' required min={0} max={10} />);
    const el = input();
    for (const [name, value] of [
      ['type', 'text'],
      ['inputmode', 'decimal'],
      ['pattern', '-?[0-9]*(.[0-9]+)?'],
      ['aria-roledescription', 'numberfield'],
      ['aria-valuemin', '0'],
      ['aria-valuemax', '10'],
      ['aria-valuenow', '0'],
      ['autocomplete', 'off'],
      ['autocorrect', 'off'],
      ['spellcheck', 'false'],
      ['name', 'qty'],
      ['value', '0'],
    ] as const) {
      expect([name, el.getAttribute(name)]).toEqual([name, value]);
    }
    expect(el).toBeRequired();
    expect(el).not.toHaveAttribute('aria-invalid');
    expect(increment()).toHaveAttribute('tabindex', '-1');
    expect(increment()).toHaveAttribute('type', 'button');
    expect(increment()).toHaveAttribute('aria-controls', el.id);
    // At min the decrement stepper is off.
    expect(decrement()).toBeDisabled();
    expect(screen.getByRole('group')).toHaveAttribute('aria-disabled', 'false');
  });

  it('a format drops the pattern; translations rename the steppers', () => {
    render(
      <Field
        defaultValue={0.1}
        formatOptions={{ style: 'percent' }}
        translations={{ increment: 'more', decrement: 'less' }}
      />,
    );
    expect(input()).not.toHaveAttribute('pattern');
    expect(input().value).toBe('10%');
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(input().value).toBe('11%');
    expect(screen.getByRole('button', { name: 'more' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'less' })).toBeInTheDocument();
  });

  it('root data-focus follows DOM focus; out of range is data-invalid unless invalid is set (N12)', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Field defaultValue={null} min={0} max={10} />);
    const root = screen.getByTestId('number-input');
    await user.click(input());
    expect(root).toHaveAttribute('data-focus', '');
    await user.type(input(), '20');
    expect(root).toHaveAttribute('data-invalid', '');
    await user.tab();
    expect(root).not.toHaveAttribute('data-focus');
    expect(root).not.toHaveAttribute('data-invalid');
    unmount();

    const valid = render(<Field defaultValue={50} min={0} max={10} invalid={false} />);
    expect(screen.getByTestId('number-input')).not.toHaveAttribute('data-invalid');
    expect(screen.getByRole('group')).not.toHaveAttribute('aria-invalid');
    valid.unmount();

    // Zag's control group takes aria-invalid too (DS WithError).
    render(<Field defaultValue={5} invalid />);
    expect(screen.getByRole('group')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('group')).toHaveAttribute('data-invalid', '');
  });

  it('checkPattern spinbutton gives 0 problems', async () => {
    for (const props of [{ defaultValue: 5 }, { defaultValue: 3, min: 0, max: 10 }]) {
      const { unmount } = render(<Field {...props} />);
      await checkPattern(screen.getByTestId('number-input'), 'spinbutton', { act });
      unmount();
    }
  });
  describe('the value is a number; the text is internal (R216)', () => {
    const parent = () => screen.getByTestId('parent').textContent;

    it('a controlled number keeps the typed partial text', async () => {
      const user = userEvent.setup();
      render(<Controlled initial={null} />);
      await user.type(input(), '1.');
      expect([input().value, parent()]).toEqual(['1.', '1']);
      await user.clear(input());
      await user.type(input(), '-');
      expect([input().value, parent()]).toEqual(['-', 'null']);
      await user.clear(input());
      await user.type(input(), '0.0');
      expect([input().value, parent()]).toEqual(['0.0', '0']);
      await user.clear(input());
      await user.paste('12.');
      expect([input().value, parent()]).toEqual(['12.', '12']);
    });

    it('typing 1 then . calls onValueChange twice, with the text', async () => {
      const user = userEvent.setup();
      const onValueChange = rs.fn();
      render(<Field defaultValue={null} onValueChange={onValueChange} />);
      await user.type(input(), '1.');
      expect(
        onValueChange.mock.calls.map(([value, details]) => [value, details.valueAsString]),
      ).toEqual([
        [1, '1'],
        [1, '1.'],
      ]);
    });

    it('a value set from outside reformats; a typed value the parent ignores goes back', async () => {
      const user = userEvent.setup();
      const { unmount } = render(<Controlled initial={3} />);
      setFromOutside('5');
      expect(input().value).toBe('5');
      unmount();

      const ignore = rs.fn();
      render(<Field value={5} onValueChange={ignore} />);
      act(() => input().focus());
      input().select();
      await user.keyboard('7');
      expect(ignore).toHaveBeenLastCalledWith(7, expect.objectContaining({ valueAsString: '7' }));
      await user.tab();
      expect(input().value).toBe('5');
    });

    it('onValueInvalid is a notification: the number and a fresh details object', () => {
      let api: { setValue(value: number): void } | undefined;
      function Api() {
        // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
        api = useNumberInputState((_state, current) => current);
        return null;
      }
      const onValueInvalid = rs.fn();
      render(
        <Root defaultValue={10} min={0} max={10} allowOverflow onValueInvalid={onValueInvalid}>
          <Input aria-label='Quantity' />
          <Api />
        </Root>,
      );
      act(() => api?.setValue(11));
      expect(onValueInvalid).toHaveBeenCalledWith(11, {
        reason: 'range-overflow',
        source: 'programmatic',
        event: undefined,
        valueAsString: '11',
      });
      const [, invalid] = defined(onValueInvalid.mock.calls[0], 'the call');
      expect('cancel' in invalid).toBe(false);
    });

    it('onFocusChange gets the focus and blur events', () => {
      const onFocusChange = rs.fn();
      render(<Field defaultValue={1} onFocusChange={onFocusChange} />);
      act(() => input().focus());
      act(() => input().blur());
      expect(
        onFocusChange.mock.calls.map(([focused, details]) => [
          focused,
          details.event instanceof FocusEvent ? details.event.type : 'not a FocusEvent',
        ]),
      ).toEqual([
        [true, 'focusin'],
        [false, 'focusout'],
      ]);
      const [, focus] = defined(onFocusChange.mock.calls[0], 'the call');
      expect(focus.event).toBeInstanceOf(FocusEvent);
    });
  });
});

// B19 probes (R294): each case asserts the fix a UI SDK 64223f12 commit made, adapted to this
// input's Zag results (R68): steps add without snapping, Enter formats and only blur clamps, and
// partial text (`-`) reads as no value.
// UI SDK 8c2b4eb5 (packages/react/test/carousel-ssr.test.tsx, on our number input).
describe('UI SDK 8c2b4eb5 author role description', () => {
  it("an author's role description replaces the input's, for another language", () => {
    render(
      <Root>
        <Input aria-label='Quantité' aria-roledescription='champ numérique' />
      </Root>,
    );
    expect(screen.getByRole('spinbutton')).toHaveAttribute(
      'aria-roledescription',
      'champ numérique',
    );
  });
});

describe('UI SDK 64223f12 number input fixes', () => {
  /** Presses Alt+ArrowUp `times` times on the field rendered with `props`, and returns its text. */
  const altUp = (props: RootProps, times: number) => {
    const { unmount } = render(<Field {...props} />);
    for (let i = 0; i < times; i++) key('ArrowUp', { altKey: true });
    const text = input().value;
    unmount();
    return text;
  };

  // 88e304fe. Zag 1.43.3 formats each step with the field's formatter (`formatValue`) and reads
  // the value back from that text, so a DS percent or yen field drops a small step the same way.
  it.skip('keep adding and showing small steps in a percent or yen number input', () => {
    expect(altUp({ defaultValue: 0.12, formatOptions: { style: 'percent' } }, 2)).toBe('12.2%');
    expect(
      altUp({ defaultValue: 100, formatOptions: { style: 'currency', currency: 'JPY' } }, 2),
    ).toBe('¥100.2');
  });

  // b8b25ff9. Page Up/Down stay with the input (N1), and the api has no large step, so the
  // modifier keys carry the case.
  it('take a large or small step from an empty number input', () => {
    const from = (init: KeyboardEventInit) => {
      const { unmount } = render(<Field defaultValue={null} />);
      key(init.key ?? 'ArrowUp', init);
      const text = input().value;
      unmount();
      return text;
    };
    expect(from({ shiftKey: true })).toBe('10');
    expect(from({ altKey: true })).toBe('0.1');
    expect(from({ key: 'ArrowDown' })).toBe('-1');
  });

  // 5a356dc9. Upstream's 1.05 is its snap to the small step's grid; Zag adds without snapping, so
  // the probe asks for the sum without float noise (Zag's `decimalOp`).
  it("drop floating point noise from number input's default small step", () => {
    expect(altUp({ defaultValue: 1, step: 0.7 }, 1)).toBe('1.07');
    expect(altUp({ defaultValue: 1, step: 1.1 }, 1)).toBe('1.11');
    expect(altUp({ defaultValue: 1, step: 0.3 }, 3)).toBe('1.09');
  });

  // 33ce1e0a. Partial text (`-`) reads as no value here (R216), so the probe keeps the cases whose
  // text reads as a value; the partial one is below.
  /** Types `text` over 4, then steps up from it while `onValueChange` blurs the field; the text. */
  const stepBlurring = async (text: string) => {
    const user = userEvent.setup();
    const blurOnStep: RootProps['onValueChange'] = (_value, details) => {
      if (details.reason === 'step-key') input().blur();
    };
    const { unmount } = render(<Field defaultValue={4} min={-10} onValueChange={blurOnStep} />);
    act(() => input().focus());
    await user.clear(input());
    if (text) await user.keyboard(text);
    key('ArrowUp');
    const shown = input().value;
    unmount();
    return shown;
  };

  it("keep a number input's step when onValueChange blurs the field", async () => {
    expect(await stepBlurring('')).toBe('1');
    expect(await stepBlurring('4')).toBe('5');
  });

  // Fails here: the blur's commit empties `-` and, asked from inside the step's callback, that
  // inner change wins (createChange). Not ported (R288): Zag 1.43.3's blur writes back its
  // `formattedValue`, read from the value React rendered before the step, so a DS field loses
  // the step in all three cases.
  it.skip("keep a number input's step when onValueChange blurs the field (partial text)", async () => {
    expect(await stepBlurring('-')).toBe('1');
  });

  // 0e710429. Enter formats without clamping here (Zag), so blur carries the clamp.
  it('commit the clamped value from a number input with a controlled value', async () => {
    const user = userEvent.setup();
    const onValueCommit = rs.fn();
    render(<Controlled initial={4} min={1} max={12} onValueCommit={onValueCommit} />);
    act(() => input().focus());
    input().select();
    await user.keyboard('20');
    await user.tab();
    expect(screen.getByTestId('parent').textContent).toBe('12');
    act(() => input().focus());
    input().select();
    await user.keyboard('0');
    await user.tab();
    expect(input().value).toBe('1');
    expect(onValueCommit.mock.calls.map(([value, details]) => [value, details.reason])).toEqual([
      [12, 'input-commit'],
      [1, 'input-commit'],
    ]);
  });

  it('commit the value an onValueChange handler replaced on a number input', async () => {
    const user = userEvent.setup();
    let api: { setValue(value: number): void } | undefined;
    function Api() {
      // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
      api = useNumberInputState((_state, current) => current);
      return null;
    }
    const replace: RootProps['onValueChange'] = value => {
      if (value === 12) api?.setValue(10);
    };
    const onValueCommit = rs.fn();
    render(
      <Root defaultValue={4} min={1} max={12} onValueChange={replace} onValueCommit={onValueCommit}>
        <Input aria-label='Quantity' />
        <Api />
      </Root>,
    );
    act(() => input().focus());
    input().select();
    await user.keyboard('20');
    await user.tab();
    expect(input().value).toBe('10');
    expect(onValueCommit.mock.calls.map(([value]) => value)).toEqual([10]);
  });

  // bceabfe9 (its React half and its core half, one case each, from packages/react/test/number-input.test.tsx).
  it('report null when a number input stepped from empty is cleared', () => {
    const onValueChange = rs.fn();
    render(<Controlled initial={null} onValueChange={onValueChange} />);
    act(() => input().focus());
    key('ArrowUp');
    expect(input().value).toBe('1');
    fireEvent.input(input(), { target: { value: '' } });
    act(() => input().blur());
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([1, null]);
  });

  it("write a number input's text after a form reset", async () => {
    const onValueChange = rs.fn();
    render(
      <form data-testid='form'>
        <Controlled initial={5} onValueChange={onValueChange} />
      </form>,
    );
    act(() => input().focus());
    key('ArrowUp');
    expect(input().value).toBe('6');
    act(() => byTestId('form', HTMLFormElement).reset());
    // The text follows the value the reset leaves, whichever it is.
    expect(input().value).toBe(screen.getByTestId('parent').textContent);
  });

  it('typing the text a form reset replaced reports it again', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(
      <form data-testid='form'>
        <Field defaultValue={5} onValueChange={onValueChange} />
      </form>,
    );
    const type = async (text: string) => {
      act(() => input().focus());
      input().select();
      await user.keyboard(text);
      await user.tab();
    };
    await type('7');
    act(() => byTestId('form', HTMLFormElement).reset());
    expect(input().value).toBe('5');
    await type('7');
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([7, 5, 7]);
  });
});

describe('UI SDK c0159a7b number input fixes', () => {
  // cd5be03b. Not ported (R288): a stepper press commits nothing here, as Zag 1.43.3's
  // (`onValueCommit` comes from Enter and blur only), so there is no press commit to report the
  // controlled value a press asked for.
  it.skip('commit a controlled step button press from a key or tap', () => {
    const onValueCommit = rs.fn();
    render(<Controlled initial={4} max={5} onValueCommit={onValueCommit} />);
    fireEvent.click(increment(), { detail: 0 });
    fireEvent.click(decrement(), { detail: 0 });
    expect(onValueCommit.mock.calls.map(([value, details]) => [value, details.reason])).toEqual([
      [5, 'increment-press'],
      [4, 'decrement-press'],
    ]);
  });

  it('a press whose step is refused, at a bound or canceled, commits nothing', () => {
    const onValueCommit = rs.fn();
    render(
      <Field
        value={5}
        max={5}
        onValueChange={(_value, details) => details.cancel()}
        onValueCommit={onValueCommit}
      />,
    );
    fireEvent.click(increment(), { detail: 0 });
    fireEvent.click(decrement(), { detail: 0 });
    expect(onValueCommit).not.toHaveBeenCalled();
    expect(input().value).toBe('5');
  });
});
