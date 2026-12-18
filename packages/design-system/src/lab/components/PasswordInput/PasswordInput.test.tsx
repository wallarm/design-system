// The lab PasswordInput against DS PasswordInput on Ark: every
// components/PasswordInput/PasswordInput.test.tsx scenario, the toggle (Task 1 row I3), the
// tooltip text and look parity.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { PasswordInput as DsPasswordInput } from '../../../components/PasswordInput';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { Field } from '../Field';
import { PasswordInput, type PasswordInputProps } from '.';

const inputOf = (testId: string) =>
  screen.getByTestId(testId).querySelector('input') as HTMLInputElement;

describe('PasswordInput', () => {
  it('renders as password type by default', () => {
    render(<PasswordInput data-testid='pw' />);
    expect(inputOf('pw').type).toBe('password');
  });

  it('toggles to text on eye click', async () => {
    const user = userEvent.setup();
    render(<PasswordInput data-testid='pw' />);

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(inputOf('pw').type).toBe('text');
  });

  it('toggles back to password on second click', async () => {
    const user = userEvent.setup();
    render(<PasswordInput data-testid='pw' />);

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(inputOf('pw').type).toBe('text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(inputOf('pw').type).toBe('password');
  });

  it('forwards invalid prop', () => {
    render(<PasswordInput data-testid='pw' invalid />);
    expect(inputOf('pw')).toHaveAttribute('aria-invalid', 'true');
  });

  it('forwards disabled prop', () => {
    render(<PasswordInput data-testid='pw' disabled />);
    expect(inputOf('pw')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Show password' })).toBeDisabled();
  });

  it('forwards placeholder', () => {
    render(<PasswordInput data-testid='pw' placeholder='Enter password' />);
    expect(inputOf('pw')).toHaveAttribute('placeholder', 'Enter password');
  });

  it('forwards data-testid to root element', () => {
    render(<PasswordInput data-testid='my-password' />);
    expect(screen.getByTestId('my-password')).toHaveAttribute('data-slot', 'password-input');
  });

  it('forwards data-analytics-id and the ref to the <input>', () => {
    let el: HTMLInputElement | null = null;
    const setRef = (node: HTMLInputElement | null) => {
      el = node;
    };
    render(<PasswordInput data-testid='pw' data-analytics-id='PW' ref={setRef} />);
    expect(inputOf('pw')).toHaveAttribute('data-analytics-id', 'PW');
    expect(el).toBe(inputOf('pw'));
  });

  it("the toggle is not a Tab stop and a click keeps the input's value", async () => {
    const user = userEvent.setup();
    render(<PasswordInput data-testid='pw' />);
    const input = inputOf('pw');

    await user.click(input);
    await user.keyboard('secret');
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle).toHaveAttribute('tabindex', '-1');
    await user.tab();
    expect(toggle).not.toHaveFocus();
    expect(document.body).toHaveFocus();

    await user.click(toggle);
    expect(input.type).toBe('text');
    expect(input.value).toBe('secret');
  });

  // New (the passwordInput primitive): DS moves focus to the toggle; the caret stays in the field.
  it('a toggle click keeps focus in the field, and the changing label has no aria-pressed', async () => {
    const user = userEvent.setup();
    render(<PasswordInput data-testid='pw' />);
    await user.click(inputOf('pw'));
    const toggle = screen.getByRole('button', { name: 'Show password' });
    await user.click(toggle);
    expect(inputOf('pw')).toHaveFocus();
    expect(toggle).not.toHaveAttribute('aria-pressed');
    expect(inputOf('pw')).toHaveAttribute('autocomplete', 'current-password');
    expect(inputOf('pw')).toHaveAttribute('spellcheck', 'false');
  });

  // New (security): DS leaves a shown password shown, so the browser may save or cache it as text.
  it('a shown password hides again when its form submits or resets and on pagehide', async () => {
    const user = userEvent.setup();
    const onSubmit = rs.fn((event: SubmitEvent) => {
      event.preventDefault();
      return inputOf('pw').type;
    });
    render(
      <form onSubmit={e => onSubmit(e.nativeEvent as SubmitEvent)}>
        <PasswordInput data-testid='pw' />
      </form>,
    );
    const show = () => user.click(screen.getByRole('button', { name: 'Show password' }));
    const form = inputOf('pw').form as HTMLFormElement;

    await show();
    expect(inputOf('pw').type).toBe('text');
    act(() => form.requestSubmit());
    // Already a password field when the page's own submit handler runs.
    expect(onSubmit.mock.results[0]?.value).toBe('password');
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument();

    await show();
    act(() => form.reset());
    await act(() => new Promise(resolve => setTimeout(resolve)));
    expect(inputOf('pw').type).toBe('password');

    await show();
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });
    expect(inputOf('pw').type).toBe('password');
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument();
  });
});

describe('PasswordInput tooltip', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  it('the tooltip names the action', () => {
    render(<PasswordInput />);
    const toggle = screen.getByRole('button', { name: 'Show password' });

    fireEvent.pointerMove(toggle, { pointerType: 'mouse' });
    act(() => rs.advanceTimersByTime(400));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Show password');

    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide password' })).toBe(toggle);
    // Leave and hover again: the reopened tooltip names the new action.
    fireEvent.pointerLeave(toggle, { pointerType: 'mouse' });
    act(() => rs.advanceTimersByTime(1000));
    fireEvent.pointerMove(toggle, { pointerType: 'mouse' });
    act(() => rs.advanceTimersByTime(400));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Hide password');
  });
});

describe('PasswordInput in a Field', () => {
  it('inherits invalid and disabled from the Field', () => {
    render(
      <Field invalid disabled>
        <PasswordInput data-testid='pw' />
      </Field>,
    );

    expect(inputOf('pw')).toHaveAttribute('aria-invalid', 'true');
    expect(inputOf('pw')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Show password' })).toBeDisabled();
  });

  it('an explicit disabled={false} enables the toggle in a disabled Field (R56)', () => {
    render(
      <Field disabled>
        <PasswordInput data-testid='pw' disabled={false} />
      </Field>,
    );

    expect(inputOf('pw')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Show password' })).toBeEnabled();
  });
});

// The lab reveal button, a TooltipTrigger asChild child, carries no data-slot, as Ark's (R126);
// Ark's still pairs as its `tooltip-trigger` part. Naming the lab one the same keeps it compared.
const nameRevealSlot = async () => {
  document.body
    .querySelector('button[aria-label="Show password"]')
    ?.setAttribute('data-slot', 'tooltip-trigger');
};

describe('look parity with DS PasswordInput', () => {
  for (const [name, props] of [
    ['Basic', {}],
    ['Disabled', { disabled: true }],
  ] as const) {
    it(`matches in ${name}`, async () => {
      expect(
        await lookParity(
          <PasswordInput placeholder='Enter' {...props} />,
          <DsPasswordInput placeholder='Enter' {...props} />,
          {
            prepare: nameRevealSlot,
            // The passwordInput primitive marks its parts with `data-disabled`; no DS class reads it.
            labOnlyAttrs:
              name === 'Disabled'
                ? Object.fromEntries(
                    ['password-input', 'input', 'tooltip-trigger'].map(slot => [
                      slot,
                      ['data-disabled'],
                    ]),
                  )
                : {},
          },
        ),
      ).toBe('');
    });
  }
});

describe('Props', () => {
  it('takes invalid, not error (password-input-api #1)', () => {
    type Pins = [
      Equals<Extract<keyof PasswordInputProps, 'error'>, never>,
      Equals<PasswordInputProps['invalid'], boolean | undefined>,
      Equals<Extract<keyof PasswordInputProps, 'type'>, never>,
    ];
    const pins: Pins = [true, true, true];
    expect(pins).toHaveLength(3);
    // Type-only: never rendered, so no unknown `error` attribute reaches the DOM.
    // @ts-expect-error `error` is gone; it is `invalid`.
    const withError = () => <PasswordInput error />;
    expect(withError).toBeTypeOf('function');
  });
});
