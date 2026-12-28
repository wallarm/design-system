// The lab NumberInput against DS NumberInput on Ark: every components/NumberInput/NumberInput.test.tsx
// scenario (wrapper-level analytics, R71), the Field wiring (R70), look parity and the spinbutton
// pattern (R72).

import type { ReactElement } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type {
  ChangeSource,
  NumberInputFocusDetails,
  NumberInputReason,
} from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import {
  NumberInput,
  type NumberInputFocusChangeDetails,
  type NumberInputProps,
  type NumberInputValueChangeDetails,
  type NumberInputValueChangeReason,
  type NumberInputValueCommitDetails,
  type NumberInputValueCommitReason,
  type NumberInputValueInvalidDetails,
  type NumberInputValueInvalidReason,
} from '.';
import { NumberInput as DsNumberInput } from '../../../components/NumberInput';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined, query, queryAll } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Assignable, Equals, HasKey } from '../../testing/typeEquals';
import { Field, FieldDescription, FieldError, FieldLabel } from '../Field';

const currency = { style: 'currency', currency: 'USD' } as const;

describe('Attribute pass-through (wrapper-level)', () => {
  it('forwards data-analytics-id to the root <div>', () => {
    render(<NumberInput data-testid='number-input' data-analytics-id='ITEMS_PER_PAGE' />);

    const root = screen.getByTestId('number-input');
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveAttribute('data-analytics-id', 'ITEMS_PER_PAGE');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'pagination', field: 'page_size' });

    render(
      <NumberInput
        data-testid='number-input'
        data-analytics-id='ITEMS_PER_PAGE'
        data-analytics-props={payload}
      />,
    );

    const root = screen.getByTestId('number-input');
    expect(root).toHaveAttribute('data-analytics-id', 'ITEMS_PER_PAGE');
    expect(root).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not strand the analytics-id or a test id on inner controls (wrapper-level contract)', () => {
    render(<NumberInput data-testid='number-input' data-analytics-id='ITEMS_PER_PAGE' />);

    const root = screen.getByTestId('number-input');
    const input = root.querySelector('input');
    expect(input).not.toBeNull();
    expect(input).not.toHaveAttribute('data-analytics-id');
    expect(input).not.toHaveAttribute('data-testid');

    const buttons = root.querySelectorAll('button');
    expect(buttons).toHaveLength(2);
    for (const btn of buttons) {
      expect(btn).not.toHaveAttribute('data-analytics-id');
      expect(btn).not.toHaveAttribute('data-testid');
    }
  });
});

describe('Click resolution', () => {
  it('captures clicks on the increment button under the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <NumberInput
        data-testid='number-input'
        data-analytics-id='ITEMS_PER_PAGE'
        defaultValue={5}
      />,
    );

    const root = screen.getByTestId('number-input');
    const [increment] = queryAll(root, 'button', HTMLButtonElement);
    await userEvent.click(defined(increment, 'increment'));

    expect(captured).toHaveBeenCalledWith('ITEMS_PER_PAGE');
    expect(screen.getByRole('spinbutton')).toHaveValue('6');
  });

  it('captures clicks on the decrement button under the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <NumberInput
        data-testid='number-input'
        data-analytics-id='ITEMS_PER_PAGE'
        defaultValue={5}
      />,
    );

    const root = screen.getByTestId('number-input');
    const decrement = queryAll(root, 'button', HTMLButtonElement)[1];
    await userEvent.click(defined(decrement, 'decrement'));

    expect(captured).toHaveBeenCalledWith('ITEMS_PER_PAGE');
    expect(screen.getByRole('spinbutton')).toHaveValue('4');
  });

  it('captures clicks on the inner <input> under the wrapper analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(<NumberInput data-testid='number-input' data-analytics-id='ITEMS_PER_PAGE' />);

    const input = query(screen.getByTestId('number-input'), 'input', HTMLInputElement);
    await userEvent.click(input);

    expect(captured).toHaveBeenCalledWith('ITEMS_PER_PAGE');
  });
});

describe('Persistence', () => {
  it('keeps the analytics-id on the wrapper after interacting with the input', async () => {
    render(
      <NumberInput
        data-testid='number-input'
        data-analytics-id='ITEMS_PER_PAGE'
        defaultValue={0}
      />,
    );

    const root = screen.getByTestId('number-input');
    const input = query(root, 'input', HTMLInputElement);
    await userEvent.type(input, '{ArrowUp}');

    // The DS test leaves the value unasserted (Ark's steps don't always tick in jsdom); the lab's do.
    expect(input).toHaveValue('1');
    expect(screen.getByTestId('number-input')).toHaveAttribute(
      'data-analytics-id',
      'ITEMS_PER_PAGE',
    );
  });
});

describe('Size variants', () => {
  it('defaults to the default (36px) height with no size prop', () => {
    render(<NumberInput data-testid='number-input' />);
    expect(screen.getByTestId('number-input')).toHaveClass('h-36');
  });

  it('renders the medium (32px) height', () => {
    render(<NumberInput data-testid='number-input' size='medium' />);
    expect(screen.getByTestId('number-input')).toHaveClass('h-32');
  });

  it('renders the small (24px) height', () => {
    render(<NumberInput data-testid='number-input' size='small' />);
    expect(screen.getByTestId('number-input')).toHaveClass('h-24');
  });

  it('renders the inline-edit (28px) height', () => {
    render(<NumberInput data-testid='number-input' size='inline-edit' />);
    expect(screen.getByTestId('number-input')).toHaveClass('h-28');
  });
});

describe('NumberInput in a Field', () => {
  it('inherits invalid from the Field', () => {
    render(
      <Field invalid>
        <NumberInput />
      </Field>,
    );

    expect(screen.getByRole('spinbutton')).toHaveAttribute('aria-invalid', 'true');
  });

  it('lets an explicit invalid={false} win over the Field', () => {
    render(
      <Field invalid>
        <NumberInput invalid={false} />
      </Field>,
    );

    expect(screen.getByRole('spinbutton')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('a NumberInput in a Field is labelled, described and invalid', async () => {
    render(
      <Field id='qty' invalid required readOnly>
        <FieldLabel>Quantity</FieldLabel>
        <NumberInput data-testid='number-input' />
        <FieldDescription>How many</FieldDescription>
        <FieldError>Required</FieldError>
      </Field>,
    );

    const input = screen.getByRole('spinbutton', { name: 'Quantity' });
    expect(input).toHaveAttribute('id', 'qty');
    expect(input).toHaveAttribute('aria-describedby', 'field::qty::helper-text');
    // Ark leaves aria-errormessage off while the Field is invalid (R70, N14); the lab sets it.
    await waitFor(() =>
      expect(input).toHaveAttribute('aria-errormessage', 'field::qty::error-text'),
    );
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('readonly');
    expect(screen.getByTestId('number-input')).toHaveAttribute('data-invalid', '');
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-controls', 'qty');
    }
    // Read-only: both steppers off (N14).
    expect(screen.getByRole('button', { name: 'increment value' })).toBeDisabled();
  });

  it('an own invalid={false} drops the Field error message', async () => {
    render(
      <Field id='qty' invalid>
        <FieldLabel>Quantity</FieldLabel>
        <NumberInput invalid={false} />
        <FieldError>Required</FieldError>
      </Field>,
    );
    await act(async () => undefined);
    expect(screen.getByRole('spinbutton')).not.toHaveAttribute('aria-errormessage');
  });

  it('a valid Field shows no out-of-range invalid, as Ark (N4, R70)', async () => {
    render(
      <Field>
        <NumberInput max={10} defaultValue={20} data-testid='number-input' />
      </Field>,
    );
    expect(screen.getByRole('spinbutton')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByTestId('number-input')).not.toHaveAttribute('data-invalid');
  });

  it('inherits disabled from the Field', () => {
    render(
      <Field disabled>
        <NumberInput />
      </Field>,
    );
    expect(screen.getByRole('spinbutton')).toBeDisabled();
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
  });

  it('clicking the FieldLabel focuses the input', async () => {
    render(
      <Field>
        <FieldLabel>Quantity</FieldLabel>
        <NumberInput />
      </Field>,
    );

    await userEvent.setup().click(screen.getByText('Quantity'));
    expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toHaveFocus();
  });
});

describe('Value', () => {
  it('controlled value with formatOptions shows the formatted text', () => {
    render(<NumberInput value={1000.5} formatOptions={currency} />);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveValue('$1,000.50');
    expect(input).toHaveAttribute('aria-valuenow', '1000.5');
    expect(input).not.toHaveAttribute('pattern');
  });

  it('calls onValueChange in the lab shape (R67)', async () => {
    const calls: unknown[] = [];
    render(
      <NumberInput
        defaultValue={5}
        onValueChange={(value, { valueAsString, reason }) =>
          calls.push([value, valueAsString, reason])
        }
      />,
    );
    await userEvent.type(screen.getByRole('spinbutton'), '{ArrowUp}');
    expect(calls).toEqual([[6, '6', 'step-key']]);
  });

  it('defaults to 0, as DS', () => {
    render(<NumberInput />);
    expect(screen.getByRole('spinbutton')).toHaveValue('0');
    expect(screen.getByRole('spinbutton')).toHaveAttribute('aria-valuenow', '0');
  });
});

describe('look parity with DS NumberInput', () => {
  // [name, lab props, DS props]: DS takes the value as text and `error` for `invalid`.
  const states: [string, Record<string, unknown>, Record<string, unknown>?][] = [
    ['Basic', {}],
    ['Size medium', { size: 'medium' }],
    ['Size small', { size: 'small' }],
    ['Disabled', { disabled: true }],
    ['WithValue', { value: 999 }, { value: '999' }],
    ['WithError', { invalid: true }, { error: true }],
    [
      'currency-formatted value',
      { defaultValue: 99.99, formatOptions: currency },
      { defaultValue: '99.99', formatOptions: currency },
    ],
  ];
  for (const [name, props, dsProps = props] of states) {
    it(`matches in ${name}`, async () => {
      const lab: ReactElement = <NumberInput {...props} />;
      const ark: ReactElement = <DsNumberInput {...dsProps} />;
      expect(await lookParity(lab, ark)).toBe('');
    });
  }
});

describe('pattern', () => {
  it('passes checkPattern spinbutton', async () => {
    const { container } = render(
      <Field>
        <FieldLabel>Quantity</FieldLabel>
        <NumberInput min={0} max={10} defaultValue={5} />
      </Field>,
    );
    await checkPattern(container, 'spinbutton', { act });
  });
});

describe('number-input-api (R216)', () => {
  it('pins the public props and details', () => {
    type Pins = [
      Equals<NumberInputProps['value'], number | null | undefined>,
      Equals<NumberInputProps['defaultValue'], number | null | undefined>,
      Equals<
        NumberInputProps['onValueChange'],
        ((value: number | null, details: NumberInputValueChangeDetails) => void) | undefined
      >,
      Equals<
        NumberInputProps['onValueCommit'],
        ((value: number | null, details: NumberInputValueCommitDetails) => void) | undefined
      >,
      Equals<
        NumberInputProps['onValueInvalid'],
        ((value: number | null, details: NumberInputValueInvalidDetails) => void) | undefined
      >,
      Equals<
        NumberInputProps['onFocusChange'],
        ((focused: boolean, details: NumberInputFocusChangeDetails) => void) | undefined
      >,
      Equals<
        NumberInputValueChangeReason,
        | 'input-change'
        | 'input-commit'
        | 'step-key'
        | 'increment-press'
        | 'decrement-press'
        | 'wheel'
        | 'reset'
        | 'imperative'
      >,
      Equals<NumberInputValueChangeReason, NumberInputReason>,
      Equals<NumberInputValueChangeDetails['reason'], NumberInputValueChangeReason>,
      Equals<NumberInputValueChangeDetails['valueAsString'], string>,
      Equals<NumberInputValueCommitReason, 'input-commit'>,
      Equals<
        NumberInputValueCommitDetails,
        {
          reason: NumberInputValueCommitReason;
          event?: Event;
          source: ChangeSource;
          valueAsString: string;
        }
      >,
      Equals<NumberInputValueInvalidReason, 'range-overflow' | 'range-underflow'>,
      Equals<
        NumberInputValueInvalidDetails,
        {
          reason: NumberInputValueInvalidReason;
          event?: Event;
          source: ChangeSource;
          valueAsString: string;
        }
      >,
      Equals<'cancel' extends keyof NumberInputValueCommitDetails ? true : false, false>,
      Equals<'cancel' extends keyof NumberInputValueInvalidDetails ? true : false, false>,
      Equals<NumberInputFocusChangeDetails, NumberInputFocusDetails>,
      Equals<NumberInputFocusChangeDetails, { event: FocusEvent; source: ChangeSource }>,
      Equals<NumberInputProps['invalid'], boolean | undefined>,
      Equals<Extract<keyof NumberInputProps, 'error'>, never>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('a string value and error are gone', () => {
    // value is a number, not text
    const text: Assignable<{ value: string }, NumberInputProps> = false;
    // error → invalid
    const error: HasKey<NumberInputProps, 'error'> = false;
    expect([text, error]).toEqual([false, false]);
  });

  it("an agent's setValue reaches onValueChange as imperative", async () => {
    const onValueChange =
      rs.fn<(value: number | null, details: NumberInputValueChangeDetails) => void>();
    render(<NumberInput aria-label='Items' defaultValue={1} onValueChange={onValueChange} />);
    const agent = createAgent();
    const entry = defined(
      agent.snapshot().find(item => item.component === 'number-input'),
      'the number input',
    );
    await act(() => agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: [5] }] }));
    const [value, details] = defined(onValueChange.mock.lastCall, 'the change');
    expect([value, details.reason]).toEqual([5, 'imperative']);
  });

  it('onValueChange gets the number and the typed text, on every text change', async () => {
    const calls: unknown[] = [];
    render(
      <NumberInput
        value={null}
        onValueChange={(value, { valueAsString }) => calls.push([value, valueAsString])}
      />,
    );
    await userEvent.type(screen.getByRole('spinbutton'), '1.');
    expect(screen.getByRole('spinbutton')).toHaveValue('1.');
    expect(calls).toEqual([
      [1, '1'],
      [1, '1.'],
    ]);
  });

  it('onValueCommit runs on Enter with the formatted value and its details', async () => {
    const onValueCommit = rs.fn();
    render(
      <NumberInput defaultValue={null} formatOptions={currency} onValueCommit={onValueCommit} />,
    );
    await userEvent.type(screen.getByRole('spinbutton'), '5{Enter}');
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith(5, {
      reason: 'input-commit',
      event: expect.any(KeyboardEvent),
      source: 'programmatic',
      valueAsString: '$5.00',
    });
  });

  it('onValueInvalid runs when a step leaves the range', async () => {
    const onValueInvalid = rs.fn();
    render(
      <NumberInput defaultValue={10} max={10} allowOverflow onValueInvalid={onValueInvalid} />,
    );
    await userEvent.type(screen.getByRole('spinbutton'), '{ArrowUp}');
    expect(onValueInvalid).toHaveBeenCalledTimes(1);
    expect(onValueInvalid).toHaveBeenCalledWith(11, {
      reason: 'range-overflow',
      event: expect.any(KeyboardEvent),
      source: 'programmatic',
      valueAsString: '11',
    });
  });

  it('onFocusChange runs on focus and on blur', async () => {
    const onFocusChange = rs.fn();
    render(<NumberInput onFocusChange={onFocusChange} />);
    await userEvent.click(screen.getByRole('spinbutton'));
    await userEvent.tab();
    expect(onFocusChange.mock.calls).toEqual([
      [true, { event: expect.any(FocusEvent), source: 'mouse' }],
      [false, { event: expect.any(FocusEvent), source: 'keyboard' }],
    ]);
  });

  it('the first blur of a formatted value reports a change, as DS does', async () => {
    const onValueChange = rs.fn();
    render(
      <NumberInput defaultValue={99.99} formatOptions={currency} onValueChange={onValueChange} />,
    );
    await userEvent.click(screen.getByRole('spinbutton'));
    await userEvent.tab();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(
      99.99,
      expect.objectContaining({ reason: 'input-commit', valueAsString: '$99.99' }),
    );
  });
});
