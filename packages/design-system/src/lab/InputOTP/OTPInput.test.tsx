// The DS OTPInput has no unit test, so this suite ports its e2e scenarios (OTPInput.e2e.ts:47-127)
// to the lab twin, then pins the story DOM (recon §5 check 1), the lab Field wiring (R129), the
// grouping, the callback shapes (R115), type and export parity, and look parity with the DS.
// The keys, paste and focus model are pinned on the primitive (behaviors otpInput, R128).
import { createRef, isValidElement } from 'react';
import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsIndex from '../../components/InputOTP';
import * as DsStories from '../../components/InputOTP/OTPInput.stories';
import { Field, FieldDescription, FieldLabel } from '../Field';
import { lookParity } from '../testing/lookParity';
import type { Equals } from '../testing/typeEquals';
import type { OTPInputProps } from './index';
import * as LabIndex from './index';
import { OTPInput } from './index';
import * as LabStories from './OTPInput.stories';

type DsProps = DsIndex.OTPInputProps;
type StoryArgs = Partial<OTPInputProps>;

// The DS meta args (alphanumeric, 6 cells in groups of 2), as every DS story starts from.
const META = DsStories.default.args as StoryArgs;
const storyArgs = (story: { args?: object }): StoryArgs => ({ ...META, ...story.args });
const FIXTURES = {
  Basic: META,
  Disabled: storyArgs(DsStories.Disabled),
  WithError: storyArgs(DsStories.WithError),
  Numeric: storyArgs(DsStories.Numeric),
  Masked: storyArgs(DsStories.Masked),
};

const root = () => screen.getByTestId('otp');
const cells = () => [...root().querySelectorAll('input:not([aria-hidden])')] as HTMLInputElement[];
const cell = (i: number) => cells()[i] as HTMLInputElement;
const hidden = () => root().querySelector('input[aria-hidden]') as HTMLInputElement;
const shown = () =>
  cells()
    .map(el => el.value || '_')
    .join('');
const focused = () => cells().indexOf(document.activeElement as HTMLInputElement);
const flush = () => act(async () => await Promise.resolve());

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
    const control = el.firstElementChild as HTMLElement;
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
      expect(span.getAttribute('class')).toBe('text-text-secondary text-sm select-none shrink-0');
    }
    for (const group of control.querySelectorAll('div'))
      expect(group.querySelectorAll('input')).toHaveLength(2);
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
      ])
        expect(c.hasAttribute(name)).toBe(false);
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
      for (const name of ['dir', 'data-scope', 'data-part', 'data-ownedby'])
        expect(el.hasAttribute(name)).toBe(false);
      expect(el.id.startsWith('pin-input:')).toBe(false);
    }
  });
});

describe('grouping', () => {
  const groups = () =>
    [...(root().firstElementChild as HTMLElement).querySelectorAll(':scope > div')].map(
      group => group.querySelectorAll('input').length,
    );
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
    for (const el of root().querySelectorAll('*'))
      expect(el.hasAttribute('data-testid')).toBe(false);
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
    renderOtp({ ...META, readOnly: true, defaultValue: ['A', 'B'], onValueChange });
    for (const c of cells()) expect(c).toHaveAttribute('readonly');
    await user.click(cell(1));
    await flush();
    await user.keyboard('{Backspace}{Delete}C');
    await flush();
    expect(shown()).toBe('AB____');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('callbacks (R115)', () => {
  it('onValueChange({ value, valueAsString, reason }) and onValueComplete({ value, valueAsString })', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    const onValueComplete = rs.fn();
    renderOtp({ ...META, count: 2, groupSize: 0, onValueChange, onValueComplete });
    await user.click(cell(0));
    await user.keyboard('AB');
    expect(onValueChange.mock.calls.map(([details]) => details)).toEqual([
      { value: ['A', ''], valueAsString: 'A', reason: 'input' },
      { value: ['A', 'B'], valueAsString: 'AB', reason: 'input' },
    ]);
    expect(onValueChange.mock.calls[0]).toHaveLength(1);
    expect(onValueComplete.mock.calls).toEqual([[{ value: ['A', 'B'], valueAsString: 'AB' }]]);
  });

  it('onValueInvalid({ value, index })', async () => {
    const user = userEvent.setup();
    const onValueInvalid = rs.fn();
    renderOtp({ ...FIXTURES.Numeric, onValueInvalid });
    await user.click(cell(0));
    await user.keyboard('A');
    expect(onValueInvalid).toHaveBeenCalledWith({ value: 'A', index: 0 });
  });

  it('controlled: the cells show the parent value; a parent that ignores a change keeps it', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    const { rerender } = render(
      <OTPInput {...META} value={['1', '2']} onValueChange={onValueChange} data-testid='otp' />,
    );
    expect(shown()).toBe('12____');
    await user.click(cell(2));
    await user.keyboard('3');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(shown()).toBe('12____');
    rerender(
      <OTPInput
        {...META}
        value={['1', '2', '3']}
        onValueChange={onValueChange}
        data-testid='otp'
      />,
    );
    expect(shown()).toBe('123___');
  });
});

describe('OTPInput in a lab Field (R129)', () => {
  // The meta args set `error` and `disabled` to false, which would win over the Field (R56).
  const { error: _error, disabled: _disabled, ...FIELD } = META;
  it('the hidden input is the control: id, required, the description (O3 copied)', () => {
    render(
      <Field id='code' required>
        <FieldLabel data-testid='label'>Code</FieldLabel>
        <OTPInput {...FIELD} data-testid='otp' />
        <FieldDescription>From the app</FieldDescription>
      </Field>,
    );
    const label = root().parentElement?.querySelector('label') as HTMLLabelElement;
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

  it('a Field invalid reaches the cells (O1 not copied); an own error={false} wins', () => {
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
        <OTPInput {...FIELD} error={false} data-testid='otp' />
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
  const opts = { extraAttrs: ['data-invalid'], ignoreSlots: ['pin-input-hidden-input'] };
  for (const name of ['Basic', 'Disabled', 'WithError', 'Masked'] as const)
    it(name, async () => {
      const args = FIXTURES[name] as DsProps;
      expect(await lookParity(<OTPInput {...args} />, <DsIndex.OTPInput {...args} />, opts)).toBe(
        '',
      );
    });
});

describe('Public API parity with components/InputOTP', () => {
  it('has a lab story for every DS story, plus the probe-only Controlled', () => {
    const { Controlled, ...stories } = LabStories;
    expect(Controlled).toBeDefined();
    expect(Object.keys(stories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('keeps the DS props, minus the named drops, with the DS callback shapes', () => {
    // asChild and ids (Ark), dir (R5): dropped by name. onValueChange gains `reason`.
    type Drops = 'asChild' | 'ids' | 'dir' | 'onValueChange';
    type DsValueChange = NonNullable<DsProps['onValueChange']>;
    type DsDetails = Parameters<DsValueChange>[0];
    type LabDetails = Parameters<NonNullable<OTPInputProps['onValueChange']>>[0];
    type Pins = [
      Equals<Pick<OTPInputProps, Exclude<keyof DsProps, Drops>>, Omit<DsProps, Drops>>,
      // No added key.
      Equals<Exclude<keyof OTPInputProps, keyof DsProps>, never>,
      Equals<Extract<keyof OTPInputProps, Drops>, 'onValueChange'>,
      // The DS details plus `reason`.
      Equals<keyof LabDetails, keyof DsDetails | 'reason'>,
      Equals<Pick<LabDetails, keyof DsDetails>, Pick<DsDetails, keyof DsDetails>>,
      Equals<LabDetails['reason'], 'input' | 'paste' | 'backspace' | 'delete' | 'imperative'>,
    ];
    const pins: Pins = [true, true, true, true, true, true];
    expect(pins.every(Boolean)).toBe(true);
    // Every DS prop set is a lab prop set, and a handler typed with the DS details compiles.
    const ds: Omit<DsProps, Drops> = { count: 4, groupSize: 0, error: true, otp: true };
    const onValueChange: DsValueChange = details => details.valueAsString;
    const lab: OTPInputProps = { ...ds, onValueChange };
    expect(lab.count).toBe(4);
    expect(isValidElement(<OTPInput {...lab} />)).toBe(true);
  });
});
