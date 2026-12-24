// The DS OTPInput has no unit test, so this suite ports its e2e scenarios (OTPInput.e2e.ts:47-127)
// to the lab twin, then pins the story DOM (recon §5 check 1), the lab Field wiring (R129), the
// grouping, the step 9b API (R142: a joined string value, `(value, details)` callbacks, `invalid`),
// the exports and types, and look parity with the DS.
// The keys, paste and focus model are pinned on the primitive (behaviors otpInput, R128).
import { createRef, useState } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { trustedEvent } from '@wallarm-org/behaviors/testing';

import * as DsIndex from '../../../components/InputOTP';
import * as DsStories from '../../../components/InputOTP/OTPInput.stories';
import { defined, ofType, query, queryAll } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Assignable, Equals, HasKey } from '../../testing/typeEquals';
import { Field, FieldDescription, FieldLabel } from '../Field';
import type {
  OTPInputProps,
  OTPInputTranslations,
  OTPInputValueChangeDetails,
  OTPInputValueChangeReason,
  OTPInputValueCommitDetails,
  OTPInputValueCommitReason,
  OTPInputValueInvalidDetails,
} from './index';
import * as LabIndex from './index';
import { OTPInput } from './index';
import * as LabStories from './OTPInput.stories';

type DsProps = DsIndex.OTPInputProps;
type StoryArgs = Partial<OTPInputProps>;

// DS story args in the lab API (otp-input-api B1, B3, B5): `error` → `invalid`, the array
// `value` and `defaultValue` joined; the DS callbacks (other shapes) are dropped.
const toLab = ({
  error,
  value,
  defaultValue,
  onValueChange: _change,
  onValueComplete: _complete,
  onValueInvalid: _invalid,
  ...rest
}: Partial<DsProps>): StoryArgs => ({
  ...rest,
  ...(error === undefined ? {} : { invalid: error }),
  ...(value === undefined ? {} : { value: value.join('') }),
  ...(defaultValue === undefined ? {} : { defaultValue: defaultValue.join('') }),
});

// The DS meta args (alphanumeric, 6 cells in groups of 2), as every DS story starts from.
const DS_META: Partial<DsProps> = DsStories.default.args;
const dsArgs = (story: { args?: Partial<DsProps> }): Partial<DsProps> => ({
  ...DS_META,
  ...story.args,
});
const DS_FIXTURES = {
  Basic: DS_META,
  Disabled: dsArgs(DsStories.Disabled),
  WithError: dsArgs(DsStories.WithError),
  Numeric: dsArgs(DsStories.Numeric),
  Masked: dsArgs(DsStories.Masked),
  Display: dsArgs(DsStories.Display),
  DisplayGrouped: dsArgs(DsStories.DisplayGrouped),
  DisplayWithError: dsArgs(DsStories.DisplayWithError),
  DisplayDisabled: dsArgs(DsStories.DisplayDisabled),
  DisplayMasked: dsArgs(DsStories.DisplayMasked),
};
const META = toLab(DS_META);
const FIXTURES = {
  Basic: META,
  Disabled: toLab(DS_FIXTURES.Disabled),
  WithError: toLab(DS_FIXTURES.WithError),
  Numeric: toLab(DS_FIXTURES.Numeric),
  Masked: toLab(DS_FIXTURES.Masked),
  Display: toLab(DS_FIXTURES.Display),
  DisplayGrouped: toLab(DS_FIXTURES.DisplayGrouped),
  DisplayWithError: toLab(DS_FIXTURES.DisplayWithError),
  DisplayDisabled: toLab(DS_FIXTURES.DisplayDisabled),
  DisplayMasked: toLab(DS_FIXTURES.DisplayMasked),
};

const root = () => screen.getByTestId('otp');
const cells = () => queryAll(root(), 'input:not([aria-hidden])', HTMLInputElement);
const cell = (i: number) => defined(cells()[i], `cell ${i}`);
const hidden = () => query(root(), 'input[aria-hidden]', HTMLInputElement);
const shown = () =>
  cells()
    .map(el => el.value || '_')
    .join('');
const focused = () => cells().findIndex(el => el === document.activeElement);
const flush = () => act(async () => await Promise.resolve());
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const paste = (i: number, text: string) =>
  fireEvent.paste(cell(i), { clipboardData: { getData: () => text } });

const renderOtp = (props: StoryArgs = META) => render(<OTPInput {...props} data-testid='otp' />);

describe('DS e2e scenarios (OTPInput.e2e.ts:47-127)', () => {
  it('accepts input and advances to the next cell', async () => {
    const user = userEvent.setup();
    renderOtp();
    await user.click(cell(0));
    await user.keyboard('A');
    await flush();
    expect(cell(0).value).toBe('A');
    expect(focused()).toBe(1);
  });

  it('fills every cell when typing in sequence', async () => {
    const user = userEvent.setup();
    renderOtp();
    await user.click(cell(0));
    await user.keyboard('5A1W0B');
    expect(cells().map(el => el.value)).toEqual(['5', 'A', '1', 'W', '0', 'B']);
  });

  it('moves focus back on Backspace (and clears that cell, Zag)', async () => {
    const user = userEvent.setup();
    renderOtp();
    await user.click(cell(0));
    await user.keyboard('AB');
    await flush();
    expect(focused()).toBe(2);
    await user.keyboard('{Backspace}');
    await flush();
    expect(focused()).toBe(1);
    expect(shown()).toBe('A_____');
  });

  it('focuses a clicked cell', async () => {
    const user = userEvent.setup();
    renderOtp();
    await user.click(cell(0));
    await flush();
    expect(focused()).toBe(0);
  });

  it('disables every cell when disabled', () => {
    renderOtp(FIXTURES.Disabled);
    for (const el of cells()) expect(el).toBeDisabled();
  });

  it('rejects a letter in numeric mode', async () => {
    const user = userEvent.setup();
    renderOtp(FIXTURES.Numeric);
    await user.click(cell(0));
    await user.keyboard('A');
    expect(cell(0).value).toBe('');
  });

  it('moves with ArrowLeft and ArrowRight', async () => {
    const user = userEvent.setup();
    renderOtp();
    await user.click(cell(0));
    await user.keyboard('A');
    await flush();
    expect(focused()).toBe(1);
    await user.keyboard('{ArrowLeft}');
    await flush();
    expect(focused()).toBe(0);
    await user.keyboard('{ArrowRight}');
    await flush();
    expect(focused()).toBe(1);
  });
});

// Recon §2 DOM [probe, Basic], minus Zag ids, `dir` and data-scope/part.
describe('DOM per story fixture (recon §5 check 1)', () => {
  it('Basic: root, control, three groups of two, two separators, the hidden input', () => {
    renderOtp();
    const el = root();
    expect(el.tagName).toBe('DIV');
    expect(el.getAttribute('data-slot')).toBe('pin-input');
    expect(el.getAttribute('class')).toBe('flex flex-col gap-4');
    const control = ofType(el.firstElementChild, HTMLElement, 'control');
    expect(control.getAttribute('class')).toBe('flex items-center gap-8');
    expect([...control.children].map(child => child.tagName)).toEqual([
      'DIV',
      'SPAN',
      'DIV',
      'SPAN',
      'DIV',
    ]);
    const separators = control.querySelectorAll('span');
    for (const span of separators) {
      expect(span.getAttribute('aria-hidden')).toBe('true');
      expect(span.textContent).toBe('—');
      expect(span.getAttribute('class')).toBe('shrink-0 text-text-secondary select-none text-sm');
    }
    for (const group of control.querySelectorAll('div')) {
      expect(group.querySelectorAll('input')).toHaveLength(2);
    }
    expect(el.lastElementChild).toBe(hidden());

    expect(cells()).toHaveLength(6);
    expect(cells().map(c => c.tabIndex)).toEqual([0, -1, -1, -1, -1, -1]);
    cells().forEach((c, i) => {
      expect(c.getAttribute('type')).toBe('text');
      expect(c.getAttribute('inputmode')).toBe('text');
      expect(c.getAttribute('autocomplete')).toBe('off');
      expect(c.getAttribute('autocapitalize')).toBe('none');
      expect(c.getAttribute('enterkeyhint')).toBe(i === 5 ? 'done' : 'next');
      expect(c.getAttribute('placeholder')).toBe('');
      expect(c.getAttribute('aria-label')).toBe(`pin code ${i + 1} of 6`);
      expect(c.getAttribute('data-index')).toBe(String(i));
      for (const name of [
        'disabled',
        'readonly',
        'aria-invalid',
        'data-invalid',
        'data-disabled',
        'data-filled',
        'data-complete',
      ]) {
        expect(c.hasAttribute(name)).toBe(false);
      }
    });
    expect(screen.getAllByRole('textbox')).toEqual(cells());

    const input = hidden();
    expect(input.getAttribute('type')).toBe('text');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.getAttribute('maxlength')).toBe('6');
    expect(input).toHaveClass('sr-only');
    expect(input.hasAttribute('style')).toBe(false);
    expect(input.hasAttribute('required')).toBe(false);
    expect(input.hasAttribute('name')).toBe(false);
    expect(input.value).toBe('');
  });

  it('Disabled: cells and hidden input disabled, data-disabled on root and cells', () => {
    renderOtp(FIXTURES.Disabled);
    expect(root()).toHaveAttribute('data-disabled');
    for (const c of cells()) {
      expect(c).toBeDisabled();
      expect(c).toHaveAttribute('data-disabled');
    }
    expect(hidden()).toBeDisabled();
  });

  it('WithError: aria-invalid and data-invalid on every cell, data-invalid on the root', () => {
    renderOtp(FIXTURES.WithError);
    expect(root()).toHaveAttribute('data-invalid');
    for (const c of cells()) {
      expect(c).toHaveAttribute('aria-invalid', 'true');
      expect(c).toHaveAttribute('data-invalid');
    }
  });

  it('Numeric: type=tel, inputmode=numeric, autocomplete=one-time-code', () => {
    renderOtp(FIXTURES.Numeric);
    for (const c of cells()) {
      expect(c).toHaveAttribute('type', 'tel');
      expect(c).toHaveAttribute('inputmode', 'numeric');
      expect(c).toHaveAttribute('autocomplete', 'one-time-code');
    }
  });

  it('Masked: password cells holding the default value, complete, tab stop on cell 5', () => {
    renderOtp(FIXTURES.Masked);
    expect(root()).toHaveAttribute('data-complete');
    expect(cells().map(c => c.value)).toEqual(['1', '2', '3', '4', '5', '6']);
    for (const c of cells()) {
      expect(c).toHaveAttribute('type', 'password');
      expect(c).toHaveAttribute('data-filled');
      expect(c).toHaveAttribute('data-complete');
    }
    expect(cells().map(c => c.tabIndex)).toEqual([-1, -1, -1, -1, -1, 0]);
    expect(hidden().value).toBe('123456');
  });

  it('adds no Zag markup (ids, dir, data-scope/part)', () => {
    renderOtp();
    for (const el of [root(), ...root().querySelectorAll('*')]) {
      for (const name of ['dir', 'data-scope', 'data-part', 'data-ownedby']) {
        expect(el.hasAttribute(name)).toBe(false);
      }
      expect(el.id.startsWith('pin-input:')).toBe(false);
    }
  });
});

describe('grouping', () => {
  const groups = () =>
    [
      ...ofType(root().firstElementChild, HTMLElement, 'control').querySelectorAll(':scope > div'),
    ].map(group => group.querySelectorAll('input').length);
  const separators = () => root().querySelectorAll('span[aria-hidden]').length;

  it('groupSize 0: one group, no separator', () => {
    renderOtp({ ...META, groupSize: 0 });
    expect([groups(), separators()]).toEqual([[6], 0]);
  });

  it('groupSize 3: two groups of three', () => {
    renderOtp({ ...META, groupSize: 3 });
    expect([groups(), separators()]).toEqual([[3, 3], 1]);
  });

  it('count 5 in groups of 2: the last group is short', () => {
    renderOtp({ ...META, count: 5 });
    expect([groups(), separators()]).toEqual([[2, 2, 1], 2]);
    expect(cell(4)).toHaveAttribute('aria-label', 'pin code 5 of 5');
    expect(hidden()).toHaveAttribute('maxlength', '5');
  });

  it('renders a custom separator node', () => {
    renderOtp({ ...META, separator: <i data-testid='dot'>·</i> });
    const dots = screen.getAllByTestId('dot');
    expect(dots).toHaveLength(2);
    expect(dots[0]?.parentElement?.getAttribute('aria-hidden')).toBe('true');
  });

  it('defaults to 6 cells in groups of 2 with an em dash', () => {
    render(<OTPInput data-testid='otp' />);
    expect([groups(), separators()]).toEqual([[2, 2, 2], 2]);
    expect(root().querySelector('span')?.textContent).toBe('—');
    // Zag's default type is numeric (the DS doesn't override it); the DS placeholder is ''.
    expect(cell(0)).toHaveAttribute('type', 'tel');
    expect(cell(0)).toHaveAttribute('placeholder', '');
  });
});

describe('props', () => {
  it('translations.inputLabel names the cells', () => {
    render(
      <OTPInput data-testid='otp' translations={{ inputLabel: (i, n) => `digit ${i + 1}/${n}` }} />,
    );
    expect(cell(2)).toHaveAttribute('aria-label', 'digit 3/6');
  });

  it('id lands verbatim on the root; the cells keep kernel ids', () => {
    render(<OTPInput data-testid='otp' id='code' />);
    expect(root().id).toBe('code');
    expect(cell(0).id).not.toBe('pin-input:code:0');
  });

  it('className, ref, data-testid and the rest props go on the root only (R71)', () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = rs.fn();
    render(
      <OTPInput
        data-testid='otp'
        ref={ref}
        className='w-320'
        data-analytics-id='login-code'
        aria-describedby='hint'
        title='Code'
        onClick={onClick}
      />,
    );
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass('flex', 'flex-col', 'gap-4', 'w-320');
    expect(root()).toHaveAttribute('data-analytics-id', 'login-code');
    expect(root()).toHaveAttribute('aria-describedby', 'hint');
    expect(root()).toHaveAttribute('title', 'Code');
    for (const el of root().querySelectorAll('*')) {
      expect(el.hasAttribute('data-testid')).toBe(false);
    }
    act(() => cell(0).click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('a root onChange hears the cells, as on the Ark root div', async () => {
    const user = userEvent.setup();
    const onChange = rs.fn();
    renderOtp({ ...META, onChange });
    await user.click(cell(0));
    await user.keyboard('A');
    expect(onChange).toHaveBeenCalled();
  });

  it('readOnly blocks Backspace and Delete (O4 not copied)', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    renderOtp({ ...META, readOnly: true, defaultValue: 'AB', onValueChange });
    for (const c of cells()) expect(c).toHaveAttribute('readonly');
    await user.click(cell(1));
    await flush();
    await user.keyboard('{Backspace}{Delete}C');
    await flush();
    expect(shown()).toBe('AB____');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('callbacks (R142)', () => {
  it('onValueChange(value, details) and onValueCommit(value, { reason, event })', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    const onValueCommit = rs.fn();
    renderOtp({ ...META, count: 2, groupSize: 0, onValueChange, onValueCommit });
    await user.click(cell(0));
    await user.keyboard('AB');
    expect(onValueChange.mock.calls).toEqual([
      ['A', expect.objectContaining({ reason: 'input-change', event: expect.any(Event) })],
      ['AB', expect.objectContaining({ reason: 'input-change', event: expect.any(Event) })],
    ]);
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith(
      'AB',
      expect.objectContaining({ reason: 'input-change', event: expect.any(Event) }),
    );
  });

  it('Review Focus 4: the commit details are a notification (no cancel / canceled)', async () => {
    const user = userEvent.setup();
    const onValueCommit = rs.fn<(value: string, details: OTPInputValueCommitDetails) => void>();
    renderOtp({ ...META, count: 2, groupSize: 0, onValueCommit });
    await user.click(cell(0));
    await user.keyboard('AB');
    const [, details] = defined(onValueCommit.mock.calls[0], 'the commit');
    expect(Object.keys(details).sort()).toEqual(['event', 'reason', 'source']);
  });

  it('onValueCommit details carry the source', async () => {
    const user = userEvent.setup();
    const onValueCommit = rs.fn();
    renderOtp({ ...META, count: 2, groupSize: 0, onValueCommit });
    await user.click(cell(0));
    await user.keyboard('A');
    await flush();
    // The last cell filled by a person's key: trusted, unlike user-event's.
    const last = cell(1);
    act(() => {
      last.dispatchEvent(trustedEvent(new KeyboardEvent('keydown', { key: 'B', bubbles: true })));
      last.value = 'B';
      last.dispatchEvent(
        trustedEvent(
          new InputEvent('input', { data: 'B', inputType: 'insertText', bubbles: true }),
        ),
      );
    });
    expect(onValueCommit).toHaveBeenCalledWith('AB', {
      reason: 'input-change',
      event: expect.any(Event),
      source: 'keyboard',
    });
  });

  it('a paste that fills the code commits as paste', async () => {
    const onValueChange = rs.fn();
    const onValueCommit = rs.fn();
    renderOtp({ ...META, onValueChange, onValueCommit });
    act(() => cell(0).focus());
    await flush();
    paste(0, '123456');
    await frame();
    expect(shown()).toBe('123456');
    expect(onValueChange).toHaveBeenCalledWith(
      '123456',
      expect.objectContaining({ reason: 'paste' }),
    );
    expect(onValueCommit).toHaveBeenCalledWith(
      '123456',
      expect.objectContaining({
        reason: 'paste',
        event: expect.objectContaining({ type: 'paste' }),
      }),
    );
  });

  it('Review Focus 1: details.cancel() keeps the code (uncontrolled), and canceled turns true', async () => {
    const user = userEvent.setup();
    let seen: OTPInputValueChangeDetails | undefined;
    const onValueChange = (_value: string, details: OTPInputValueChangeDetails) => {
      details.cancel();
      seen = details;
    };
    renderOtp({ ...META, defaultValue: '12', onValueChange });
    await user.click(cell(2));
    await user.keyboard('3');
    await flush();
    expect(shown()).toBe('12____');
    expect(hidden().value).toBe('12');
    // The kernel object itself: a copy would leave `canceled` false.
    expect(seen?.canceled).toBe(true);
  });

  it('Review Focus 1: details.cancel() keeps the code (controlled, the parent accepts)', async () => {
    const user = userEvent.setup();
    const Controlled = () => {
      const [value, setValue] = useState('12');
      const handleValueChange = (next: string, details: OTPInputValueChangeDetails) => {
        details.cancel();
        if (!details.canceled) setValue(next);
      };
      return (
        <OTPInput {...META} value={value} onValueChange={handleValueChange} data-testid='otp' />
      );
    };
    render(<Controlled />);
    await user.click(cell(2));
    await user.keyboard('3');
    await flush();
    expect(shown()).toBe('12____');
  });

  it('onValueInvalid(value, { index, event })', async () => {
    const user = userEvent.setup();
    const onValueInvalid = rs.fn();
    renderOtp({ ...FIXTURES.Numeric, onValueInvalid });
    await user.click(cell(0));
    await user.keyboard('A');
    expect(onValueInvalid).toHaveBeenCalledWith(
      'A',
      expect.objectContaining({ index: 0, event: expect.any(Event) }),
    );
  });

  it('Review Focus 3: a refused controlled change leaves every cell equal to the parent value', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    const { rerender } = render(
      <OTPInput {...META} value='12' onValueChange={onValueChange} data-testid='otp' />,
    );
    expect(shown()).toBe('12____');
    await user.click(cell(2));
    await user.keyboard('3');
    await flush();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('123', expect.objectContaining({}));
    expect(cells().map(el => el.value)).toEqual(['1', '2', '', '', '', '']);
    expect(hidden().value).toBe('12');
    rerender(<OTPInput {...META} value='123' onValueChange={onValueChange} data-testid='otp' />);
    expect(cells().map(el => el.value)).toEqual(['1', '2', '3', '', '', '']);
  });

  it('Review Focus 3: a parent value that fills the code commits as imperative, with no event', async () => {
    const onValueCommit = rs.fn<(value: string, details: OTPInputValueCommitDetails) => void>();
    const { rerender } = render(
      <OTPInput {...META} value='12' onValueCommit={onValueCommit} data-testid='otp' />,
    );
    await flush();
    expect(onValueCommit).not.toHaveBeenCalled();
    rerender(<OTPInput {...META} value='123456' onValueCommit={onValueCommit} data-testid='otp' />);
    await flush();
    expect(shown()).toBe('123456');
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith('123456', {
      reason: 'imperative',
      source: 'programmatic',
    });
    expect(defined(onValueCommit.mock.calls[0], 'the commit')[1].event).toBeUndefined();
  });

  it("an agent's setValue reaches onValueChange as imperative, with no event", async () => {
    const onValueChange = rs.fn<(value: string, details: OTPInputValueChangeDetails) => void>();
    renderOtp({ ...META, onValueChange });
    const agent = createAgent();
    const otp = defined(
      agent.snapshot().find(entry => entry.component === 'pin-input'),
      'the pin input',
    );
    await act(() => agent.act({ steps: [{ ref: otp.ref, action: 'setValue', args: ['123456'] }] }));
    const [value, details] = defined(onValueChange.mock.lastCall, 'the change');
    expect([value, details.reason, details.event]).toEqual(['123456', 'imperative', undefined]);
  });

  it('a value longer than count is cut; a full default value never commits on mount', () => {
    const onValueCommit = rs.fn();
    renderOtp({ ...META, defaultValue: '1234567', onValueCommit });
    expect(shown()).toBe('123456');
    expect(onValueCommit).not.toHaveBeenCalled();
  });
});

describe('OTPInput in a lab Field (R129)', () => {
  // The meta args set `invalid` and `disabled` to false, which would win over the Field (R56).
  const { invalid: _invalid, disabled: _disabled, ...FIELD } = META;
  it('the hidden input is the control: id, required, the description (O3 copied)', () => {
    render(
      <Field id='code' required>
        <FieldLabel data-testid='label'>Code</FieldLabel>
        <OTPInput {...FIELD} data-testid='otp' />
        <FieldDescription>From the app</FieldDescription>
      </Field>,
    );
    const label = query(defined(root().parentElement, 'the field'), 'label', HTMLLabelElement);
    expect(hidden().id).not.toBe('');
    expect(label.htmlFor).toBe(hidden().id);
    expect(hidden()).toBeRequired();
    const description = screen.getByText('From the app');
    expect(hidden().getAttribute('aria-describedby')).toBe(description.id);
    for (const c of cells()) {
      expect(c.hasAttribute('aria-describedby')).toBe(false);
      expect(c.hasAttribute('aria-labelledby')).toBe(false);
    }
  });

  it('a label click focuses cell 0, and typing fills the cells (O2 fixed)', async () => {
    const user = userEvent.setup();
    render(
      <Field required>
        <FieldLabel>Code</FieldLabel>
        <OTPInput {...FIELD} data-testid='otp' />
      </Field>,
    );
    await user.click(screen.getByText('Code'));
    await flush();
    expect(focused()).toBe(0);
    await user.keyboard('5A');
    await flush();
    expect(shown()).toBe('5A____');
    expect(hidden().value).toBe('5A');
    expect(focused()).toBe(2);
  });

  it('a Field invalid reaches the cells (O1 not copied); an own invalid={false} wins', () => {
    const { unmount } = render(
      <Field invalid>
        <OTPInput {...FIELD} data-testid='otp' />
      </Field>,
    );
    expect(root()).toHaveAttribute('data-invalid');
    for (const c of cells()) expect(c).toHaveAttribute('aria-invalid', 'true');
    unmount();
    render(
      <Field invalid>
        <OTPInput {...FIELD} invalid={false} data-testid='otp' />
      </Field>,
    );
    for (const c of cells()) expect(c.hasAttribute('aria-invalid')).toBe(false);
  });

  it('disabled and readOnly come from the Field unless the prop is defined (R56)', () => {
    const { unmount } = render(
      <Field disabled readOnly>
        <OTPInput {...FIELD} data-testid='otp' />
      </Field>,
    );
    expect(cell(0)).toBeDisabled();
    expect(cell(0)).toHaveAttribute('readonly');
    unmount();
    render(
      <Field disabled readOnly required>
        <OTPInput {...FIELD} disabled={false} readOnly={false} required={false} data-testid='otp' />
      </Field>,
    );
    expect(cell(0)).not.toBeDisabled();
    expect(cell(0).hasAttribute('readonly')).toBe(false);
    expect(hidden()).not.toBeRequired();
  });
});

describe('look parity with components/InputOTP', () => {
  // The DS group and separator carry no data-slot, so the lab's slotted parts have no pair.
  const opts = {
    extraAttrs: ['data-invalid'],
    ignoreSlots: ['pin-input-hidden-input', 'pin-input-group', 'pin-input-separator'],
  };
  for (const name of [
    'Basic',
    'Disabled',
    'WithError',
    'Masked',
    'Display',
    'DisplayGrouped',
    'DisplayWithError',
    'DisplayDisabled',
    'DisplayMasked',
  ] as const) {
    it(name, async () => {
      const lab = <OTPInput {...FIXTURES[name]} />;
      expect(await lookParity(lab, <DsIndex.OTPInput {...DS_FIXTURES[name]} />, opts)).toBe('');
    });
  }
});

describe('Public API (otp-input-api)', () => {
  it('has a lab story for every DS story, plus the probe-only Controlled', () => {
    const { Controlled, ...stories } = LabStories;
    expect(Controlled).toBeDefined();
    expect(Object.keys(stories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports exactly these value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(['OTPInput']);
  });

  it('pins the breaking changes, the callbacks and the reason unions', () => {
    // B1-B6 against DS; `invalid` and `onValueCommit` are the added keys.
    type Changed =
      | 'value'
      | 'defaultValue'
      | 'onValueChange'
      | 'onValueComplete'
      | 'onValueInvalid'
      | 'error'
      | 'asChild'
      | 'ids'
      | 'dir';
    type Unchanged = Exclude<keyof DsProps, Changed>;
    type P = OTPInputProps;
    type Pins = [
      // Unchanged keys keep the DS types.
      Equals<Pick<P, Unchanged>, Pick<DsProps, Unchanged>>,
      Equals<Exclude<keyof P, keyof DsProps>, 'invalid' | 'onValueCommit'>,
      // B3, B5, B6: removed.
      Equals<Extract<keyof P, 'error' | 'onValueComplete' | 'asChild' | 'ids' | 'dir'>, never>,
      // B1: a joined string.
      Equals<P['value'], string | undefined>,
      Equals<P['defaultValue'], string | undefined>,
      Equals<P['invalid'], boolean | undefined>,
      // B2-B4: (value, details).
      Equals<Parameters<NonNullable<P['onValueChange']>>[0], string>,
      Equals<Parameters<NonNullable<P['onValueChange']>>, [string, OTPInputValueChangeDetails]>,
      Equals<Parameters<NonNullable<P['onValueCommit']>>, [string, OTPInputValueCommitDetails]>,
      Equals<Parameters<NonNullable<P['onValueInvalid']>>, [string, OTPInputValueInvalidDetails]>,
      Equals<OTPInputValueChangeReason, 'input-change' | 'paste' | 'imperative'>,
      Equals<OTPInputValueCommitReason, 'input-change' | 'paste' | 'imperative'>,
      Equals<OTPInputValueChangeDetails['reason'], OTPInputValueChangeReason>,
      Equals<
        keyof OTPInputValueChangeDetails,
        'reason' | 'event' | 'source' | 'cancel' | 'canceled'
      >,
      Equals<keyof OTPInputValueCommitDetails, 'reason' | 'event' | 'source'>,
      Equals<keyof OTPInputValueInvalidDetails, 'index' | 'event' | 'source'>,
      Equals<P['translations'], OTPInputTranslations | undefined>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
    // B5: `error` is gone; use `invalid`.
    const errorGone: HasKey<OTPInputProps, 'error'> = false;
    // B1: an array value no longer compiles.
    const arrayValue: Assignable<{ value: string[] }, OTPInputProps> = false;
    expect([errorGone, arrayValue]).toEqual([false, false]);
  });
});
