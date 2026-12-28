import { type ComponentProps, StrictMode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import type { ChangeDetails } from '../../../kernel/types';
import type { SwitchReason } from '../../../primitives/switch/switchPrimitive';
import { checkPattern, patternProblems } from '../../../testing';
import { byTestId, ofType, query } from '../../../tests/dom';
import { captureNameWarnings } from '../../../tests/nameWarnings';
import { Control, Description, Input, Label, Root, Thumb, useSwitchState } from './Switch';

type RootProps = ComponentProps<typeof Root>;

function Toggle({ children = 'Wi-Fi', ...props }: RootProps) {
  return (
    <Root data-testid='switch' {...props}>
      <Control>
        <Thumb />
      </Control>
      <Label>{children}</Label>
      <Input />
    </Root>
  );
}

const control = (name: string | RegExp = 'Wi-Fi') =>
  ofType(screen.getByRole('switch', { name }), HTMLInputElement);
const formValues = (form: HTMLFormElement, name: string) => new FormData(form).getAll(name);

const listeners: ((event: Event) => void)[] = [];
function captureAnalyticsClicks() {
  const captured = rs.fn();
  const listener = (event: Event) => {
    const target =
      event.target instanceof Element ? event.target.closest('[data-analytics-id]') : null;
    if (target) captured(target.getAttribute('data-analytics-id'));
  };
  document.addEventListener('click', listener, true);
  listeners.push(listener);
  return captured;
}
afterEach(() => {
  for (const listener of listeners.splice(0)) document.removeEventListener('click', listener, true);
});

describe('Switch primitive', () => {
  it('passes checkPattern switch: off and on', async () => {
    for (const checked of [false, true]) {
      const { unmount } = render(<Toggle defaultChecked={checked} />);
      await checkPattern(screen.getByTestId('switch'), 'switch', { act });
      unmount();
    }
  });

  it('breaking the on/off state (aria-checked="mixed" over the input) is reported', async () => {
    render(
      <Root data-testid='switch'>
        <Label>Wi-Fi</Label>
        <Input aria-checked='mixed' />
      </Root>,
    );
    const problems = await patternProblems(screen.getByTestId('switch'), 'switch', { act });
    expect(problems.join('\n')).toMatch(/a switch is on, "true", or off, "false"/);
  });

  it('keeps role="switch" over a consumer role', () => {
    render(
      <Root>
        <Label>Wi-Fi</Label>
        {/* oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- the consumer role the switch overrides */}
        <Input role='checkbox' />
      </Root>,
    );
    expect(control()).toHaveAttribute('role', 'switch');
  });

  it('breaking the label (no Label, no text) is reported', async () => {
    const warnings = captureNameWarnings();
    render(
      <Root data-testid='switch'>
        <Control />
        <Input />
      </Root>,
    );
    const problems = await patternProblems(screen.getByTestId('switch'), 'switch', { act });
    expect(problems.join('\n')).toMatch(/has no accessible name/);
    expect(await warnings()).toEqual([
      '[behaviors] switch.input has no accessible name. Add text, aria-label or aria-labelledby. (WDS-B010)',
    ]);
  });

  it('is a native checkbox with role switch inside its label, labelled by Label and described by Description', () => {
    render(
      <Root data-testid='switch'>
        <Control>
          <Thumb />
        </Control>
        <Label>Wi-Fi</Label>
        <Description>Joins known networks</Description>
        <Input />
      </Root>,
    );
    const input = control();
    expect(input.tagName).toBe('INPUT');
    expect(input.type).toBe('checkbox');
    expect(input).toHaveAttribute('role', 'switch');
    expect(input.closest('label')).toBe(screen.getByTestId('switch'));
    expect(input).toHaveAttribute('aria-labelledby', screen.getByText('Wi-Fi').id);
    expect(input).toHaveAttribute('aria-describedby', screen.getByText('Joins known networks').id);
    expect(input).toHaveAccessibleName('Wi-Fi');
    expect(input).toHaveAccessibleDescription('Joins known networks');
    expect(screen.getByTestId('switch--control')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('switch--thumb')).toHaveAttribute('aria-hidden', 'true');
  });

  it('a click on the label and Space toggle it, calling onCheckedChange(checked, details)', async () => {
    const onCheckedChange = rs.fn();
    render(<Toggle onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(control()).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: 'press' }),
    );
    control().focus();
    await userEvent.keyboard(' ');
    expect(control()).not.toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it('marks root, control, thumb and label with data-state', async () => {
    render(<Toggle />);
    const parts = () =>
      ['switch', 'switch--control', 'switch--thumb', 'switch--label'].map(id =>
        screen.getByTestId(id).getAttribute('data-state'),
      );
    expect(parts()).toEqual(['unchecked', 'unchecked', 'unchecked', 'unchecked']);
    await userEvent.click(control());
    expect(parts()).toEqual(['checked', 'checked', 'checked', 'checked']);
  });

  it('controlled: an ignored change keeps checked; a new prop moves it', async () => {
    const onCheckedChange = rs.fn();
    const { rerender } = render(<Toggle checked={false} onCheckedChange={onCheckedChange} />);
    await userEvent.click(control());
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(control()).not.toBeChecked();
    rerender(<Toggle checked onCheckedChange={onCheckedChange} />);
    expect(control()).toBeChecked();
    expect(screen.getByTestId('switch')).toHaveAttribute('data-state', 'checked');
  });

  it('details.cancel() keeps the uncontrolled value', async () => {
    render(<Toggle onCheckedChange={(_checked, details) => details.cancel()} />);
    await userEvent.click(control());
    expect(control()).not.toBeChecked();
    expect(screen.getByTestId('switch')).toHaveAttribute('data-state', 'unchecked');
  });

  it('onCheckedChange takes a boolean-only handler', async () => {
    const seen: boolean[] = [];
    const handleCheckedChange = (checked: boolean, _details: ChangeDetails<SwitchReason>) => {
      seen.push(checked);
    };
    render(<Toggle onCheckedChange={handleCheckedChange} />);
    await userEvent.click(control());
    expect(seen).toEqual([true]);
  });

  it('disabled: the input is disabled, parts carry data-disabled, a click does nothing', async () => {
    const onCheckedChange = rs.fn();
    render(<Toggle disabled onCheckedChange={onCheckedChange} />);
    expect(control()).toBeDisabled();
    for (const id of ['switch', 'switch--control', 'switch--thumb', 'switch--label']) {
      expect(screen.getByTestId(id)).toHaveAttribute('data-disabled', '');
    }
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(control()).not.toBeChecked();
  });

  it('readOnly blocks press and Space and keeps focus; invalid marks the input and the parts', async () => {
    const onCheckedChange = rs.fn();
    render(<Toggle readOnly invalid onCheckedChange={onCheckedChange} />);
    for (const id of ['switch', 'switch--control', 'switch--thumb', 'switch--label']) {
      expect(screen.getByTestId(id)).toHaveAttribute('data-readonly', '');
      expect(screen.getByTestId(id)).toHaveAttribute('data-invalid', '');
    }
    expect(control()).toHaveAttribute('aria-invalid', 'true');
    expect(control()).not.toHaveAttribute('readonly');
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(control()).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(control()).not.toBeChecked();
  });

  it('the control shows hover, press and keyboard focus (data-hover, data-active, data-focus-visible)', async () => {
    render(<Toggle />);
    const track = screen.getByTestId('switch--control');
    await userEvent.hover(screen.getByTestId('switch'));
    expect(track).toHaveAttribute('data-hover', '');
    fireEvent.pointerDown(screen.getByTestId('switch'));
    expect(track).toHaveAttribute('data-active', '');
    fireEvent.pointerUp(screen.getByTestId('switch'));
    expect(track).not.toHaveAttribute('data-active');
    await userEvent.unhover(screen.getByTestId('switch'));
    expect(track).not.toHaveAttribute('data-hover');
    // jsdom 31 matches :focus-visible on every focus, a click too; a real click shows no ring
    // (src/tests/focusVisible.browser.test.tsx). Here: the ring follows keyboard focus in and out.
    expect(track).not.toHaveAttribute('data-focus-visible');
    await userEvent.tab();
    expect(control()).toHaveFocus();
    expect(track).toHaveAttribute('data-focus-visible', '');
    await userEvent.tab();
    expect(track).not.toHaveAttribute('data-focus-visible');
  });

  it('a disabled switch shows no hover or press', async () => {
    render(<Toggle disabled />);
    await userEvent.hover(screen.getByTestId('switch'));
    fireEvent.pointerDown(screen.getByTestId('switch'));
    expect(screen.getByTestId('switch--control')).not.toHaveAttribute('data-hover');
    expect(screen.getByTestId('switch--control')).not.toHaveAttribute('data-active');
  });

  it('in a form: submits name=value only while on (value "on" by default), required is native', async () => {
    render(
      <form data-testid='form'>
        <Toggle name='wifi' required />
        <Toggle name='bt' value='yes'>
          Bluetooth
        </Toggle>
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    expect(control()).toBeRequired();
    expect(form.checkValidity()).toBe(false);
    expect(formValues(form, 'wifi')).toEqual([]);
    expect(formValues(form, 'bt')).toEqual([]);
    await userEvent.click(control());
    await userEvent.click(control('Bluetooth'));
    expect(formValues(form, 'wifi')).toEqual(['on']);
    expect(formValues(form, 'bt')).toEqual(['yes']);
    expect(form.checkValidity()).toBe(true);
    await userEvent.click(control('Bluetooth'));
    expect(formValues(form, 'bt')).toEqual([]);
  });

  it('form.reset() restores the default, and tells a controlled parent with reason "reset"', async () => {
    const onCheckedChange = rs.fn();
    function Controlled() {
      const [checked, setChecked] = useState(true);
      const handleCheckedChange = (next: boolean, details: ChangeDetails<SwitchReason>) => {
        onCheckedChange(next, details.reason);
        setChecked(next);
      };
      return (
        <Toggle name='c' checked={checked} onCheckedChange={handleCheckedChange}>
          Controlled
        </Toggle>
      );
    }
    render(
      <form data-testid='form'>
        <Toggle name='u' defaultChecked>
          Uncontrolled
        </Toggle>
        <Controlled />
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    await userEvent.click(control('Uncontrolled'));
    await userEvent.click(control('Controlled'));
    expect(control('Uncontrolled')).not.toBeChecked();
    expect(control('Controlled')).not.toBeChecked();
    act(() => form.reset());
    await waitFor(() => expect(control('Uncontrolled')).toBeChecked());
    expect(control('Controlled')).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(true, 'reset');
    expect(formValues(form, 'u')).toEqual(['on']);
    expect(formValues(form, 'c')).toEqual(['on']);
  });

  it('StrictMode makes one change call per press', async () => {
    const onCheckedChange = rs.fn();
    render(
      <StrictMode>
        <Toggle onCheckedChange={onCheckedChange} />
      </StrictMode>,
    );
    await userEvent.click(control());
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(control()).toBeChecked();
  });

  it('server render has the checked state and the switch role', () => {
    const html = document.createElement('div');
    html.innerHTML = renderToString(<Toggle defaultChecked name='wifi' />);
    const input = query(html, 'input', HTMLInputElement);
    expect(input.checked).toBe(true);
    expect(input).toHaveAttribute('role', 'switch');
    expect(input).toHaveAttribute('name', 'wifi');
    expect(html.querySelector('label')).toHaveAttribute('data-state', 'checked');
  });

  it('cascades data-testid: --control, --thumb, --label, --description, --input', () => {
    render(
      <Root data-testid='switch'>
        <Control>
          <Thumb />
        </Control>
        <Label>Wi-Fi</Label>
        <Description>Known networks</Description>
        <Input />
      </Root>,
    );
    expect(screen.getByTestId('switch').tagName).toBe('LABEL');
    expect(screen.getByTestId('switch--control').tagName).toBe('SPAN');
    expect(screen.getByTestId('switch--thumb').tagName).toBe('SPAN');
    expect(screen.getByTestId('switch--label').tagName).toBe('SPAN');
    expect(screen.getByTestId('switch--description').tagName).toBe('P');
    expect(screen.getByTestId('switch--input')).toBe(control());
  });

  it('forwards data-analytics-id and consumer props to the input', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Root>
        <Label>Wi-Fi</Label>
        <Input data-analytics-id='WIFI' id='wifi' />
      </Root>,
    );
    expect(control()).toHaveAttribute('id', 'wifi');
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(captured).toHaveBeenCalledWith('WIFI');
  });

  it('keeps options off the DOM; data-slot names', () => {
    render(
      <Root data-testid='switch' name='n' value='v' required disabled={false} defaultChecked>
        <Control>
          <Thumb />
        </Control>
        <Label>Wi-Fi</Label>
        <Description>Known networks</Description>
        <Input />
      </Root>,
    );
    const root = screen.getByTestId('switch');
    for (const attr of ['name', 'value', 'required', 'disabled', 'defaultchecked', 'checked']) {
      expect(root).not.toHaveAttribute(attr);
    }
    expect(root).toHaveAttribute('data-slot', 'switch');
    expect(screen.getByTestId('switch--control')).toHaveAttribute('data-slot', 'switch-control');
    expect(screen.getByTestId('switch--thumb')).toHaveAttribute('data-slot', 'switch-thumb');
    expect(screen.getByTestId('switch--label')).toHaveAttribute('data-slot', 'switch-label');
    expect(screen.getByTestId('switch--description')).toHaveAttribute(
      'data-slot',
      'switch-description',
    );
    expect(control()).toHaveAttribute('data-slot', 'switch-input');
  });

  it('useSwitchState reads the switch state inside a Root, undefined outside', async () => {
    function State() {
      const checked = useSwitchState(state => state.checked);
      return <span data-testid='state'>{String(checked)}</span>;
    }
    render(
      <>
        <Root>
          <Label>Wi-Fi</Label>
          <Input />
          <State />
        </Root>
        <div data-testid='outside'>
          <State />
        </div>
      </>,
    );
    expect(screen.getAllByTestId('state').map(el => el.textContent)).toEqual([
      'false',
      'undefined',
    ]);
    await userEvent.click(control());
    expect(screen.getAllByTestId('state')[0]).toHaveTextContent('true');
  });
});

describe('label with a button inside', () => {
  it('a click on the label text toggles the input, not the button', async () => {
    const onClick = rs.fn();
    render(
      <Toggle>
        Wi-Fi
        <button type='button' onClick={onClick}>
          info
        </button>
      </Toggle>,
    );
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(control(/Wi-Fi/).checked).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toHaveAccessibleName('info');
  });
});
