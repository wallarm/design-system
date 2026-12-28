import { type ChangeEvent, type ComponentProps, useState } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { OtpInputApi } from '../../../primitives/otpInput/otpInputPrimitive';
import { byTestId, defined, ofType } from '../../../tests/dom';
import { Control, HiddenInput, Input, Root, useOtpInputState } from './OTPInput';

type RootProps = ComponentProps<typeof Root>;

// The DS OTPInput's shape: N cells in a control, then the hidden input.
function Otp(props: RootProps) {
  return (
    <Root data-testid='otp' {...props}>
      <Control>
        {Array.from({ length: props.count ?? 6 }, (_, i) => i).map(index => (
          <Input key={index} index={index} />
        ))}
      </Control>
      <HiddenInput />
    </Root>
  );
}

const cells = () => screen.getAllByTestId('otp--input').map(el => ofType(el, HTMLInputElement));
const cell = (i: number) => defined(cells()[i], `cell ${i}`);
const hidden = () => byTestId('otp--hidden-input', HTMLInputElement);
/** The cells' DOM values, `_` for an empty one: `AC____`. */
const shown = () =>
  cells()
    .map(el => el.value || '_')
    .join('');
const focused = () => cells().findIndex(el => el === document.activeElement);
const useOtpApi = () => useOtpInputState((_state, api) => api);
const flush = () => act(async () => await Promise.resolve());
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const focus = async (i: number) => {
  act(() => cell(i).focus());
  await flush();
};
const paste = (i: number, text: string) =>
  fireEvent.paste(cell(i), { clipboardData: { getData: () => text } });

describe('otpInput primitive', () => {
  it('moves focus a microtask after typing, not synchronously', async () => {
    render(<Otp type='alphanumeric' />);
    await focus(0);
    fireEvent.input(cell(0), { target: { value: 'A' } });
    expect(shown()).toBe('A_____');
    expect(focused()).toBe(0);
    await flush();
    expect(focused()).toBe(1);
  });

  it('fills every cell as typed', async () => {
    const user = userEvent.setup();
    render(<Otp type='alphanumeric' />);
    await focus(0);
    await user.keyboard('5A1W0B');
    expect(shown()).toBe('5A1W0B');
    expect(hidden().value).toBe('5A1W0B');
  });

  it('Backspace splices a filled cell and steps back; on an empty cell it steps back first', async () => {
    const user = userEvent.setup();
    const first = render(<Otp type='alphanumeric' defaultValue={['A', 'B', 'C']} />);
    await focus(1);
    await user.keyboard('{Backspace}');
    await flush();
    expect([shown(), focused()]).toEqual(['AC____', 0]);
    first.unmount();

    render(<Otp type='alphanumeric' defaultValue={['C']} />);
    await focus(1);
    expect(focused()).toBe(1);
    await user.keyboard('{Backspace}');
    await flush();
    expect([shown(), focused()]).toEqual(['______', 0]);
  });

  it('Delete splices the cell and stays', async () => {
    const user = userEvent.setup();
    render(<Otp type='alphanumeric' defaultValue={['A', 'C']} />);
    await focus(0);
    await user.keyboard('{Delete}');
    await flush();
    expect([shown(), focused()]).toEqual(['C_____', 0]);
  });

  it('a click on a cell past the first empty one focuses the first empty one', async () => {
    const user = userEvent.setup();
    render(<Otp type='alphanumeric' defaultValue={['A', 'B', 'C']} />);
    await user.click(cell(5));
    await flush();
    expect(focused()).toBe(3);
  });

  it('ArrowRight stops at the first empty cell; End goes to the last filled; Home to 0', async () => {
    const user = userEvent.setup();
    render(<Otp type='alphanumeric' defaultValue={['A', 'C']} />);
    await focus(0);
    const steps: number[] = [];
    for (const key of ['{ArrowRight}', '{ArrowRight}', '{ArrowRight}', '{Home}', '{End}']) {
      await user.keyboard(key);
      await flush();
      steps.push(focused());
    }
    expect(steps).toEqual([1, 2, 2, 0, 1]);
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    await flush();
    expect(focused()).toBe(0);
  });

  it('a key equal to the cell’s char advances without a change', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(<Otp type='alphanumeric' defaultValue={['C']} onValueChange={onValueChange} />);
    await focus(0);
    await user.keyboard('C');
    await flush();
    expect([shown(), focused()]).toEqual(['C_____', 1]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('numeric rejects a letter with onValueInvalid', async () => {
    const user = userEvent.setup();
    const onValueInvalid = rs.fn();
    const onValueChange = rs.fn();
    render(<Otp onValueInvalid={onValueInvalid} onValueChange={onValueChange} />);
    await focus(0);
    await user.keyboard('A');
    await flush();
    expect([shown(), focused()]).toEqual(['______', 0]);
    expect(onValueInvalid).toHaveBeenCalledWith(
      'A',
      expect.objectContaining({ index: 0, event: expect.any(InputEvent) }),
    );
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('tests `pattern` unanchored over the whole cell string', async () => {
    const user = userEvent.setup();
    const onValueInvalid = rs.fn();
    render(<Otp pattern='[0-9]' defaultValue={['1']} onValueInvalid={onValueInvalid} />);
    await focus(1);
    await user.keyboard('A');
    expect(onValueInvalid).toHaveBeenCalledWith('A', expect.objectContaining({ index: 1 }));
    expect(shown()).toBe('1_____');
    await focus(0);
    // `1A` matches /[0-9]/ somewhere: accepted, and the cell keeps the typed char.
    await user.keyboard('A');
    await flush();
    expect(shown()).toBe('A_____');
    expect(onValueInvalid).toHaveBeenCalledTimes(1);
  });

  it('applies a paste one frame later, then focuses min(filled, count-1)', async () => {
    const onValueChange = rs.fn();
    render(<Otp onValueChange={onValueChange} />);
    await focus(0);
    paste(0, '1234');
    expect(shown()).toBe('______');
    await frame();
    await flush();
    expect([shown(), focused()]).toEqual(['1234__', 4]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(['1', '2', '3', '4', '', '']);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'paste',
      source: 'programmatic',
      valueAsString: '1234',
    });
  });

  it('Review Focus 4: a long paste into cell 1 of 1234 keeps the left part and truncates', async () => {
    render(<Otp defaultValue={['1', '2', '3', '4']} />);
    await focus(1);
    expect(focused()).toBe(1);
    paste(1, '99999999');
    await frame();
    await flush();
    expect([shown(), focused()]).toEqual(['199999', 5]);
  });

  it('rejects an invalid paste whole', async () => {
    const onValueInvalid = rs.fn();
    render(<Otp onValueInvalid={onValueInvalid} />);
    await focus(0);
    const kept = paste(0, '12 34');
    await frame();
    expect(kept).toBe(false);
    expect(shown()).toBe('______');
    expect(onValueInvalid).toHaveBeenCalledWith(
      '12 34',
      expect.objectContaining({ index: 0, event: expect.objectContaining({ type: 'paste' }) }),
    );
  });

  // UI SDK a2dfb9e4, not ported (R288): Zag 1.43.3 `isValidValue` tests `numeric` as /^[0-9]+$/,
  // so DS OTPInput refuses "٤٨٢" pasted. Upstream's spaced case is left out: our paste keeps
  // Zag's whole-or-nothing rule ('12 34' is refused above).
  it.skip("reads another script's digits as plain ones", async () => {
    const pasted = async (text: string, props: RootProps = {}) => {
      const view = render(<Otp {...props} />);
      await focus(0);
      paste(0, text);
      await frame();
      await flush();
      const value = hidden().value;
      view.unmount();
      return value;
    };
    expect(await pasted('٤٨٢٩١٣')).toBe('482913');
    expect(await pasted('४८२')).toBe('482');
    expect(await pasted('A٤', { type: 'alphanumeric' })).toBe('A4');
    expect(await pasted('٤٨٢', { pattern: '[٠-٩]' })).toBe('٤٨٢');
    expect(await pasted('Your code is ٤٨٢٩١٣')).toBe('');
  });

  it('runs sanitizeValue on a paste before validating it', async () => {
    render(<Otp sanitizeValue={value => value.replace(/\s/g, '')} />);
    await focus(0);
    paste(0, '12 34');
    await frame();
    expect(shown()).toBe('1234__');
  });

  it('onValueCommit fires only on the transition into complete, again after re-completing', async () => {
    const user = userEvent.setup();
    const onValueCommit = rs.fn();
    render(<Otp defaultValue={['1', '2', '3', '4', '5', '6']} onValueCommit={onValueCommit} />);
    await flush();
    expect(onValueCommit).not.toHaveBeenCalled();
    await focus(5);
    await user.keyboard('{Backspace}');
    await flush();
    expect(shown()).toBe('12345_');
    await user.keyboard('{ArrowRight}');
    await flush();
    expect(focused()).toBe(5);
    await user.keyboard('7');
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith(['1', '2', '3', '4', '5', '7'], {
      valueAsString: '123457',
      reason: 'input-change',
      source: 'programmatic',
      event: expect.any(InputEvent),
    });
    await user.keyboard('{Backspace}');
    await flush();
    await user.keyboard('{ArrowRight}');
    await flush();
    await user.keyboard('8');
    expect(onValueCommit).toHaveBeenCalledTimes(2);
    expect(onValueCommit.mock.calls[1]?.[1]).toMatchObject({
      valueAsString: '123458',
      reason: 'input-change',
      source: 'programmatic',
    });
  });

  it('onValueCommit reports a paste that completes as paste', async () => {
    const onValueCommit = rs.fn();
    render(<Otp onValueCommit={onValueCommit} />);
    await focus(0);
    paste(0, '123456');
    await frame();
    await flush();
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit.mock.calls[0]?.[1]).toEqual({
      valueAsString: '123456',
      reason: 'paste',
      source: 'programmatic',
      event: expect.objectContaining({ type: 'paste' }),
    });
  });

  it('onValueCommit reports a controlled value the parent filled as imperative, with no event', async () => {
    const onValueCommit = rs.fn();
    const { rerender } = render(<Otp value={['1', '2']} onValueCommit={onValueCommit} />);
    await flush();
    rerender(<Otp value={['1', '2', '3', '4', '5', '6']} onValueCommit={onValueCommit} />);
    await flush();
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith(['1', '2', '3', '4', '5', '6'], {
      valueAsString: '123456',
      reason: 'imperative',
      source: 'programmatic',
    });
  });

  it('Backspace and Delete report input-change with the keyboard event', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(
      <Otp type='alphanumeric' defaultValue={['A', 'B', 'C']} onValueChange={onValueChange} />,
    );
    await focus(2);
    await user.keyboard('{Backspace}');
    await flush();
    await focus(0);
    await user.keyboard('{Delete}');
    await flush();
    expect(onValueChange).toHaveBeenCalledTimes(2);
    for (const [, details] of onValueChange.mock.calls) {
      expect(details).toMatchObject({ reason: 'input-change', event: expect.any(KeyboardEvent) });
    }
  });

  it('the hidden input carries the joined value and fires a bubbling input event per change', async () => {
    const user = userEvent.setup();
    render(<Otp type='alphanumeric' name='code' />);
    const events: string[] = [];
    hidden().parentElement?.addEventListener('input', event => {
      if (event.target === hidden()) events.push(hidden().value);
    });
    await focus(0);
    await user.keyboard('AB');
    await flush();
    expect(events).toEqual(['A', 'AB']);
    expect(hidden()).toHaveAttribute('value', 'AB');
  });

  it('a React onChange on the hidden input fires once per change (Zag writes around the value tracker)', async () => {
    const user = userEvent.setup();
    const values: string[] = [];
    const onChange = rs.fn((event: ChangeEvent<HTMLInputElement>) =>
      values.push(event.target.value),
    );
    render(
      <Root data-testid='otp' type='alphanumeric' count={3}>
        <Control>
          {[0, 1, 2].map(index => (
            <Input key={index} index={index} />
          ))}
        </Control>
        <HiddenInput onChange={onChange} />
      </Root>,
    );
    await focus(0);
    await user.keyboard('AB');
    await flush();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(values).toEqual(['A', 'AB']);
  });

  it('readOnly blocks typing, Backspace, Delete and paste', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(<Otp readOnly defaultValue={['1', '2']} onValueChange={onValueChange} />);
    await focus(1);
    await user.keyboard('{Backspace}');
    await user.keyboard('{Delete}');
    fireEvent.input(cell(1), { target: { value: '29' } });
    paste(1, '99');
    await frame();
    await flush();
    expect(shown()).toBe('12____');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(cell(0)).toHaveAttribute('readonly');
    expect(hidden()).toHaveAttribute('readonly');
  });

  it('Review Focus 4 (controlled): a rejected change leaves the cells equal to the parent value', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    function Rejecting() {
      const [value] = useState(['1', '2', '', '', '', '']);
      return <Otp value={value} onValueChange={onValueChange} />;
    }
    render(<Rejecting />);
    await focus(2);
    await user.keyboard('3');
    await flush();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(shown()).toBe('12____');
    await focus(0);
    await user.keyboard('9');
    await flush();
    expect(shown()).toBe('12____');
    paste(0, '5555');
    await frame();
    await flush();
    expect(shown()).toBe('12____');
    expect(hidden().value).toBe('12');
  });

  it('controlled: an accepted change shows the parent value', async () => {
    const user = userEvent.setup();
    function Following() {
      const [value, setValue] = useState<string[]>([]);
      return <Otp value={value} onValueChange={next => setValue(next)} />;
    }
    render(<Following />);
    await focus(0);
    await user.keyboard('12');
    await flush();
    expect([shown(), focused()]).toEqual(['12____', 2]);
  });

  it('skips keys with Ctrl/Alt/Meta held and during IME composition', async () => {
    render(<Otp defaultValue={['1', '2']} />);
    await focus(1);
    for (const init of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { keyCode: 229 }]) {
      const kept = fireEvent.keyDown(cell(1), { key: 'Backspace', ...init });
      expect([init, kept]).toEqual([init, true]);
    }
    await flush();
    expect([shown(), focused()]).toEqual(['12____', 1]);
  });

  it('Enter submits the form when complete and named', async () => {
    const user = userEvent.setup();
    const onSubmit = rs.fn((event: SubmitEvent) => event.preventDefault());
    function Form(props: RootProps) {
      return (
        <form
          data-testid='form'
          ref={el => {
            el?.addEventListener('submit', onSubmit);
          }}
        >
          <Otp {...props} />
        </form>
      );
    }
    const full = ['1', '2', '3', '4', '5', '6'];
    const named = render(<Form name='code' defaultValue={['1', '2']} />);
    await focus(1);
    await user.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    named.unmount();

    const unnamed = render(<Form defaultValue={full} />);
    await focus(5);
    await user.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    unnamed.unmount();

    render(<Form name='code' defaultValue={full} />);
    await focus(5);
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('a label for the hidden input, or focusing it, moves focus to the tab-stop cell', async () => {
    const user = userEvent.setup();
    render(
      <>
        <label htmlFor='otp-hidden' data-testid='label'>
          Code
        </label>
        <Otp defaultValue={['1', '2']} ids={{ 'hidden-input': () => 'otp-hidden' }} />
      </>,
    );
    expect(hidden().id).toBe('otp-hidden');
    await user.click(screen.getByTestId('label'));
    await flush();
    expect(focused()).toBe(2);

    act(() => cell(0).blur());
    act(() => hidden().focus());
    expect(document.activeElement).toBe(hidden());
    await flush();
    expect(focused()).toBe(2);
  });

  it('cell attributes: roving tab stop, labels, input types, flags', async () => {
    const { rerender } = render(<Otp defaultValue={['1', '2']} />);
    expect(cells().map(el => el.tabIndex)).toEqual([-1, -1, 0, -1, -1, -1]);
    expect(cell(0)).toHaveAttribute('aria-label', 'pin code 1 of 6');
    expect(cell(0)).toHaveAttribute('type', 'tel');
    expect(cell(0)).toHaveAttribute('inputmode', 'numeric');
    expect(cell(0)).toHaveAttribute('autocomplete', 'off');
    expect(cell(0)).toHaveAttribute('autocapitalize', 'none');
    expect(cell(0)).toHaveAttribute('enterkeyhint', 'next');
    expect(cell(5)).toHaveAttribute('enterkeyhint', 'done');
    expect(cell(0)).toHaveAttribute('placeholder', '○');
    expect(cell(0)).toHaveAttribute('data-filled');
    expect(cell(2)).not.toHaveAttribute('data-filled');
    expect(cell(1)).toHaveAttribute('data-index', '1');
    expect(cell(0)).toHaveAttribute('value', '1');
    expect(hidden()).toHaveAttribute('aria-hidden', 'true');
    expect(hidden()).toHaveAttribute('tabindex', '-1');
    expect(hidden()).toHaveAttribute('maxlength', '6');
    expect(hidden()).toHaveAttribute('type', 'text');
    expect(hidden().getAttribute('style')).toBe(null);

    rerender(
      <Otp
        defaultValue={['1', '2']}
        type='alphanumeric'
        mask
        otp
        invalid
        disabled
        required
        name='code'
        form='f'
        placeholder=''
        translations={{ inputLabel: (i, n) => `digit ${i + 1}/${n}` }}
      />,
    );
    expect(cell(0)).toHaveAttribute('type', 'password');
    expect(cell(0)).toHaveAttribute('inputmode', 'numeric');
    expect(cell(0)).toHaveAttribute('autocomplete', 'one-time-code');
    expect(cell(0)).toHaveAttribute('aria-label', 'digit 1/6');
    expect(cell(0)).toHaveAttribute('aria-invalid', 'true');
    expect(cell(0)).toHaveAttribute('data-invalid');
    expect(cell(0)).toBeDisabled();
    expect(cell(0)).toHaveAttribute('data-disabled');
    expect(screen.getByTestId('otp')).toHaveAttribute('data-invalid');
    expect(screen.getByTestId('otp')).toHaveAttribute('data-disabled');
    expect(hidden()).toBeDisabled();
    expect(hidden()).toBeRequired();
    expect(hidden()).toHaveAttribute('name', 'code');
    expect(hidden()).toHaveAttribute('form', 'f');
  });

  it('marks complete on the root and every cell, and the focused cell drops its placeholder', async () => {
    render(<Otp defaultValue={['1', '2', '3', '4', '5', '6']} />);
    expect(screen.getByTestId('otp')).toHaveAttribute('data-complete');
    expect(cells().every(el => el.hasAttribute('data-complete'))).toBe(true);
    expect(cells().map(el => el.tabIndex)).toEqual([-1, -1, -1, -1, -1, 0]);
    render(<Otp data-testid='other' readOnly />);
    expect(screen.getByTestId('other')).toHaveAttribute('data-readonly');
  });

  it('the focused cell shows no placeholder', async () => {
    render(<Otp />);
    await focus(0);
    expect(cell(0)).toHaveAttribute('placeholder', '');
    expect(cell(1)).toHaveAttribute('placeholder', '○');
  });

  it('blurOnComplete blurs a frame after completing; autoFocus focuses cell 0', async () => {
    const user = userEvent.setup();
    // oxlint-disable-next-line jsx-a11y/no-autofocus -- the case tests the autoFocus prop
    render(<Otp autoFocus blurOnComplete defaultValue={['1', '2', '3', '4', '5']} />);
    await flush();
    expect(focused()).toBe(0);
    await user.keyboard('{End}{ArrowRight}');
    await flush();
    expect(focused()).toBe(5);
    await user.keyboard('6');
    await frame();
    expect(focused()).toBe(-1);
  });

  it('api: setValue, setValueAtIndex and clearValue (a microtask later, focusing cell 0)', async () => {
    const onValueChange = rs.fn();
    let api: OtpInputApi | undefined;
    function Probe() {
      // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
      api = useOtpApi();
      return null;
    }
    render(
      <Root data-testid='otp' onValueChange={onValueChange}>
        <Control>
          {[0, 1, 2, 3, 4, 5].map(i => (
            <Input key={i} index={i} />
          ))}
        </Control>
        <HiddenInput />
        <Probe />
      </Root>,
    );
    act(() => api?.setValue(['1', '2']));
    expect(shown()).toBe('12____');
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'imperative' });
    act(() => api?.setValueAtIndex(3, '7'));
    expect(shown()).toBe('12_7__');
    act(() => api?.clearValue());
    expect(shown()).toBe('12_7__');
    await flush();
    await flush();
    expect([shown(), focused()]).toEqual(['______', 0]);
  });

  it('data-slots come from the pin-input name', () => {
    render(<Otp />);
    expect(screen.getByTestId('otp')).toHaveAttribute('data-slot', 'pin-input');
    expect(screen.getByTestId('otp--control')).toHaveAttribute('data-slot', 'pin-input-control');
    expect(cell(0)).toHaveAttribute('data-slot', 'pin-input-input');
    expect(hidden()).toHaveAttribute('data-slot', 'pin-input-hidden-input');
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 OTP fix, titled by its commit subject. UI SDK's
// OTP input is one text field with a caret; ours is Zag's, one cell per character.
describe('UI SDK 64223f12 OTP fixes', () => {
  // 616434e5, from tests/specs/otp-input.kitchen-sink.spec.ts. The caret is the focused cell: a
  // controlled input edited mid-code keeps focus where an uncontrolled one does.
  it("keep a controlled OTP input's caret after an edit mid-code", async () => {
    const user = userEvent.setup();
    function Following() {
      const [value, setValue] = useState<string[]>([]);
      return <Otp count={4} value={value} onValueChange={next => setValue(next)} />;
    }
    const steps = async () => {
      await focus(0);
      await user.keyboard('4829');
      await flush();
      await user.keyboard('{ArrowLeft}{ArrowLeft}{Backspace}');
      await flush();
      const deleted = [shown(), focused()];
      await user.keyboard('7');
      await flush();
      return [deleted, [shown(), focused()]];
    };
    const own = render(<Otp count={4} />);
    const uncontrolled = await steps();
    own.unmount();
    render(<Following />);
    expect(await steps()).toEqual(uncontrolled);
    expect(uncontrolled).toEqual([
      ['429_', 0],
      ['729_', 1],
    ]);
  });

  // c4f14ac8, from tests/specs/otp-input.kitchen-sink.spec.ts. Skipped (R288): Zag's hidden input
  // (`getHiddenInputProps`, pin-input 1.43.3) has `maxLength` and no `minLength` or `pattern`, so
  // a DS OTPInput holding a partial code is valid whether or not the app rewrote it.
  it.skip('read the otp length flag again when the input already holds the value', async () => {
    const user = userEvent.setup();
    function Capitals() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <Otp
          count={4}
          type='alphanumeric'
          value={value}
          onValueChange={next => setValue(next.map(char => char.toUpperCase()))}
        />
      );
    }
    render(<Capitals />);
    await focus(0);
    await user.keyboard('a7c');
    await flush();
    expect(hidden().value).toBe('A7C');
    expect(hidden().validity.valid).toBe(false);
  });
});
