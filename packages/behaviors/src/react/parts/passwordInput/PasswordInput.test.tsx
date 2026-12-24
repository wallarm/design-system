// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/password-input.test.ts, through the React parts in jsdom. Ours:
// `pressedState`, the form and page hides, and focus staying in the field on a pointer press.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { createAgent } from '../../../agent/agent';
import {
  createPasswordInputController,
  type PasswordInputOptions,
} from '../../../primitives/passwordInput/passwordInputPrimitive';
import { byTestId } from '../../../tests/dom';
import { PasswordInputControl, PasswordInputRoot, PasswordInputToggle } from './PasswordInput';

const settle = () => act(() => new Promise(resolve => setTimeout(resolve)));
afterEach(cleanup);

function Password(props: PasswordInputOptions) {
  return (
    <PasswordInputRoot data-testid='root' {...props}>
      <PasswordInputControl aria-label='Password' data-testid='control' />
      <PasswordInputToggle aria-label='Show password' />
    </PasswordInputRoot>
  );
}
const control = () => byTestId('control', HTMLInputElement);
const toggle = () => screen.getByRole('button', { name: 'Show password' });

describe('password input', () => {
  it('starts hidden, as a password field that password managers fill', () => {
    render(<Password />);
    expect(control()).toHaveAttribute('type', 'password');
    expect(control()).toHaveAttribute('autocomplete', 'current-password');
    expect(control()).toHaveAttribute('spellcheck', 'false');
    expect(control()).toHaveAttribute('autocapitalize', 'off');
    expect(control()).toHaveAttribute('autocorrect', 'off');
    expect(toggle()).toHaveAttribute('type', 'button');
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');
    expect(toggle()).toHaveAttribute('aria-controls', control().id);
  });

  it('defaultVisible starts shown, as a text field', () => {
    render(<Password defaultVisible />);
    expect(control()).toHaveAttribute('type', 'text');
    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('root')).toHaveAttribute('data-visible', '');
  });

  it('the controller shows and hides it, with the reason', () => {
    const controller = createPasswordInputController();
    const onVisibleChange = rs.fn();
    render(<Password controller={controller} onVisibleChange={onVisibleChange} />);
    act(() => {
      expect(controller.toggleVisible()).toBe(true);
    });
    expect(controller.isVisible()).toBe(true);
    expect(control()).toHaveAttribute('type', 'text');
    act(() => {
      expect(controller.setVisible(false, { reason: 'toggle-press' })).toBe(true);
    });
    expect(
      onVisibleChange.mock.calls.map(([visible, details]) => [visible, details.reason]),
    ).toEqual([
      [true, 'imperative'],
      [false, 'toggle-press'],
    ]);
  });

  it('a canceled change keeps it as it was', () => {
    const controller = createPasswordInputController();
    render(<Password controller={controller} onVisibleChange={(_, details) => details.cancel()} />);
    act(() => {
      expect(controller.toggleVisible()).toBe(false);
    });
    expect(controller.isVisible()).toBe(false);
  });

  it('a controlled visible waits for the owner', () => {
    const controller = createPasswordInputController();
    const { rerender } = render(
      <Password controller={controller} visible={false} onVisibleChange={() => undefined} />,
    );
    act(() => {
      controller.toggleVisible();
    });
    expect(controller.isVisible()).toBe(false);
    rerender(<Password controller={controller} visible onVisibleChange={() => undefined} />);
    expect(controller.isVisible()).toBe(true);
  });

  it('form attributes reach the field, and disabled reaches the toggle', () => {
    render(<Password name='password' required disabled autoComplete='new-password' />);
    expect(control()).toHaveAttribute('name', 'password');
    expect(control()).toBeRequired();
    expect(control()).toBeDisabled();
    expect(control()).toHaveAttribute('autocomplete', 'new-password');
    expect(toggle()).toBeDisabled();
    expect(toggle()).toHaveAttribute('data-disabled', '');
  });

  it('read-only still lets the toggle show the password', () => {
    render(<Password readOnly />);
    expect(control()).toHaveAttribute('readonly');
    expect(toggle()).not.toBeDisabled();
  });

  it('the value is a text field’s, controlled or not', () => {
    const controller = createPasswordInputController();
    const onValueChange = rs.fn();
    render(
      <Password defaultValue='hunter2' controller={controller} onValueChange={onValueChange} />,
    );
    expect(controller.getValue()).toBe('hunter2');
    expect(screen.getByTestId('root')).toHaveAttribute('data-filled', '');
    act(() => {
      controller.clear();
    });
    expect(onValueChange).toHaveBeenCalledWith(
      '',
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(control().value).toBe('');
  });

  it('a toggle press shows the password, and a pointer press keeps focus in the field', () => {
    const onVisibleChange = rs.fn();
    render(<Password onVisibleChange={onVisibleChange} />);
    act(() => control().focus());
    // The toggle's mousedown is prevented, so focus doesn't move.
    expect(fireEvent.mouseDown(toggle())).toBe(false);
    fireEvent.click(toggle(), { detail: 1 });
    expect(control()).toHaveAttribute('type', 'text');
    expect(control()).toHaveFocus();
    expect(onVisibleChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'toggle-press' }),
    );
  });

  it('a field removed while it has focus blurs without throwing', () => {
    render(<Password />);
    expect(() => fireEvent.blur(control())).not.toThrow();
  });

  // Ours.
  it('pressedState={false} leaves aria-pressed off for a toggle whose label changes', () => {
    render(<Password pressedState={false} />);
    expect(toggle()).not.toHaveAttribute('aria-pressed');
  });

  it('hides again when its form submits or resets, with the reason', async () => {
    const reasons: string[] = [];
    render(
      <form onSubmit={event => event.preventDefault()}>
        <Password defaultVisible onVisibleChange={(_, details) => reasons.push(details.reason)} />
      </form>,
    );
    act(() => control().form?.requestSubmit());
    expect(control()).toHaveAttribute('type', 'password');
    fireEvent.click(toggle());
    expect(control()).toHaveAttribute('type', 'text');
    act(() => control().form?.reset());
    await settle();
    expect(control()).toHaveAttribute('type', 'password');
    expect(reasons).toEqual(['form-submit', 'toggle-press', 'reset']);
  });

  it('an agent never reads its value', async () => {
    render(<Password defaultValue='hunter2' />);
    await settle();
    const entry = createAgent()
      .snapshot()
      .find(item => item.component === 'password-input');
    expect(JSON.stringify(entry)).not.toContain('hunter2');
  });
});
