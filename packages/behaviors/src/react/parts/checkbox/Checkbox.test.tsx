import { type ComponentProps, StrictMode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { createAgent } from '../../../agent';
import { groupChecked, toggleAll } from '../../../behaviors/selection/checked';
import {
  createCheckboxController,
  createCheckboxGroupController,
} from '../../../primitives/checkbox/checkboxPrimitive';
import { checkPattern, patternProblems } from '../../../testing';
import { byTestId, defined, ofType, query } from '../../../tests/dom';
import { captureNameWarnings } from '../../../tests/nameWarnings';
import {
  Control,
  Description,
  GroupInput,
  GroupRoot,
  Indicator,
  Input,
  Label,
  Root,
  useCheckboxState,
} from './Checkbox';

type RootProps = ComponentProps<typeof Root>;

function Box({ children = 'Accept', ...props }: RootProps) {
  return (
    <Root data-testid='box' {...props}>
      <Control />
      <Label>{children}</Label>
      <Input />
    </Root>
  );
}

const ITEMS = ['react', 'solid', 'vue'];

function Group({ off = [], ...props }: ComponentProps<typeof GroupRoot> & { off?: string[] }) {
  return (
    <GroupRoot data-testid='group' aria-label='Frameworks' {...props}>
      {ITEMS.map(item => (
        <Root key={item} value={item} disabled={off.includes(item)}>
          <Control />
          <Label>{item}</Label>
          <Input />
        </Root>
      ))}
    </GroupRoot>
  );
}

const box = (name: string | RegExp = 'Accept') =>
  ofType(screen.getByRole('checkbox', { name }), HTMLInputElement);
// The checked inputs' values; inside the group when there is one.
const checkedItems = () =>
  [...(screen.queryByRole('group') ?? document.body).querySelectorAll('input')]
    .filter(el => el.checked)
    .map(el => el.value);
const formValues = (form: HTMLFormElement, name: string) => new FormData(form).getAll(name);

const listeners: ((event: Event) => void)[] = [];
function captureAnalyticsClicks() {
  const captured = rs.fn();
  const listener = (event: Event) => {
    const target = ofType(event.target, Element).closest('[data-analytics-id]');
    if (target) captured(target.getAttribute('data-analytics-id'));
  };
  document.addEventListener('click', listener, true);
  listeners.push(listener);
  return captured;
}
afterEach(() => {
  for (const listener of listeners.splice(0)) document.removeEventListener('click', listener, true);
});

describe('Checkbox primitive', () => {
  it('passes checkPattern checkbox: unchecked, checked and indeterminate', async () => {
    for (const checked of [false, true, 'indeterminate'] as const) {
      const { unmount } = render(<Box defaultChecked={checked} />);
      await checkPattern(screen.getByTestId('box'), 'checkbox', { act });
      unmount();
    }
  });

  it('breaking the label (no Label, no text) is reported', async () => {
    const warnings = captureNameWarnings();
    render(
      <Root data-testid='box'>
        <Control />
        <Input />
      </Root>,
    );
    const problems = await patternProblems(screen.getByTestId('box'), 'checkbox', { act });
    expect(problems.join('\n')).toMatch(/has no accessible name/);
    expect(await warnings()).toEqual([
      '[behaviors] checkbox.input has no accessible name. Add text, aria-label or aria-labelledby. (WDS-B010)',
    ]);
  });

  // Ark's Checkbox.Indicator: shown while its state matches, `hidden` otherwise.
  it('shows the indicator matching the state: checked by default, indeterminate with the prop', async () => {
    render(
      <Root defaultChecked='indeterminate'>
        <Control>
          <Indicator data-testid='check'>✓</Indicator>
          <Indicator data-testid='mixed' indeterminate>
            –
          </Indicator>
        </Control>
        <Label>Accept</Label>
        <Input />
      </Root>,
    );
    const check = screen.getByTestId('check');
    const mixed = screen.getByTestId('mixed');
    expect(check).toHaveAttribute('aria-hidden', 'true');
    expect(check).toHaveAttribute('data-state', 'indeterminate');
    expect([check.hidden, mixed.hidden]).toEqual([true, false]);
    await userEvent.click(box());
    expect([check.hidden, mixed.hidden]).toEqual([false, true]);
    await userEvent.click(box());
    expect([check.hidden, mixed.hidden]).toEqual([true, true]);
  });

  it('is a native checkbox inside its label, labelled by Label and described by Description', () => {
    render(
      <Root data-testid='box'>
        <Control />
        <Label>Accept</Label>
        <Description>Terms apply</Description>
        <Input />
      </Root>,
    );
    const input = box();
    expect(input.tagName).toBe('INPUT');
    expect(input.type).toBe('checkbox');
    expect(input.closest('label')).toBe(screen.getByTestId('box'));
    expect(input).toHaveAttribute('aria-labelledby', screen.getByText('Accept').id);
    expect(input).toHaveAttribute('aria-describedby', screen.getByText('Terms apply').id);
    expect(input).toHaveAccessibleName('Accept');
    expect(input).toHaveAccessibleDescription('Terms apply');
    expect(screen.getByTestId('box--control')).toHaveAttribute('aria-hidden', 'true');
  });

  // Ours (R288a): Ark keeps the reference while any part of the kind is mounted.
  it('keeps aria-describedby while a second Description stays after the first unmounts', () => {
    const tree = (both: boolean) => (
      <Root>
        <Control />
        <Label>Accept</Label>
        {both && <Description>Terms apply</Description>}
        <Description>See the policy</Description>
        <Input />
      </Root>
    );
    const { rerender } = render(tree(true));
    rerender(tree(false));
    expect(box()).toHaveAttribute('aria-describedby', screen.getByText('See the policy').id);
  });

  it('without Label or Description the input references neither, and is named by its label element', () => {
    render(
      <Root>
        <Control />
        Accept
        <Input />
      </Root>,
    );
    expect(box()).not.toHaveAttribute('aria-labelledby');
    expect(box()).not.toHaveAttribute('aria-describedby');
  });

  it('a click on the label and Space toggle it, calling onCheckedChange(checked, details)', async () => {
    const onCheckedChange = rs.fn();
    render(<Box onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByText('Accept'));
    expect(box()).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: 'press' }),
    );
    box().focus();
    await userEvent.keyboard(' ');
    expect(box()).not.toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it('marks root, control and label with data-state', async () => {
    render(<Box />);
    const parts = () =>
      ['box', 'box--control', 'box--label'].map(id =>
        screen.getByTestId(id).getAttribute('data-state'),
      );
    expect(parts()).toEqual(['unchecked', 'unchecked', 'unchecked']);
    await userEvent.click(box());
    expect(parts()).toEqual(['checked', 'checked', 'checked']);
  });

  it('indeterminate: the input is indeterminate and a press checks it', async () => {
    const onCheckedChange = rs.fn();
    render(<Box defaultChecked='indeterminate' onCheckedChange={onCheckedChange} />);
    expect(box().indeterminate).toBe(true);
    expect(box()).not.toBeChecked();
    expect(screen.getByTestId('box')).toHaveAttribute('data-state', 'indeterminate');
    await userEvent.click(box());
    expect(onCheckedChange).toHaveBeenLastCalledWith(true, expect.anything());
    expect(box().indeterminate).toBe(false);
    expect(box()).toBeChecked();
  });

  it('controlled: an ignored change keeps checked, indeterminate included', async () => {
    const onCheckedChange = rs.fn();
    const { rerender } = render(<Box checked={false} onCheckedChange={onCheckedChange} />);
    await userEvent.click(box());
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(box()).not.toBeChecked();
    rerender(<Box checked='indeterminate' onCheckedChange={onCheckedChange} />);
    expect(box().indeterminate).toBe(true);
    await userEvent.click(box());
    expect(box().indeterminate).toBe(true);
    expect(box()).not.toBeChecked();
    rerender(<Box checked onCheckedChange={onCheckedChange} />);
    expect(box().indeterminate).toBe(false);
    expect(box()).toBeChecked();
  });

  it('details.cancel() keeps the uncontrolled value', async () => {
    render(<Box onCheckedChange={(_checked, details) => details.cancel()} />);
    await userEvent.click(box());
    expect(box()).not.toBeChecked();
    expect(screen.getByTestId('box')).toHaveAttribute('data-state', 'unchecked');
  });

  it('disabled: the input is disabled, parts carry data-disabled, a click does nothing', async () => {
    const onCheckedChange = rs.fn();
    render(<Box disabled onCheckedChange={onCheckedChange} />);
    expect(box()).toBeDisabled();
    for (const id of ['box', 'box--control', 'box--label']) {
      expect(screen.getByTestId(id)).toHaveAttribute('data-disabled', '');
    }
    await userEvent.click(screen.getByText('Accept'));
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(box()).not.toBeChecked();
  });

  it('readOnly blocks press and Space, and keeps focus', async () => {
    const onCheckedChange = rs.fn();
    render(<Box readOnly onCheckedChange={onCheckedChange} />);
    for (const id of ['box', 'box--control', 'box--label']) {
      expect(screen.getByTestId(id)).toHaveAttribute('data-readonly', '');
    }
    // UI SDK: `aria-readonly` on the input, which stays focusable (no native `readonly`).
    expect(box()).not.toHaveAttribute('readonly');
    expect(box()).toHaveAttribute('aria-readonly', 'true');
    expect(box()).not.toBeDisabled();
    await userEvent.click(screen.getByText('Accept'));
    expect(box()).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(box()).not.toBeChecked();
    expect(screen.getByTestId('box')).toHaveAttribute('data-state', 'unchecked');
  });

  it('invalid marks the input and the parts', () => {
    const { rerender } = render(<Box />);
    expect(box()).not.toHaveAttribute('aria-invalid');
    expect(screen.getByTestId('box')).not.toHaveAttribute('data-invalid');
    rerender(<Box invalid />);
    expect(box()).toHaveAttribute('aria-invalid', 'true');
    for (const id of ['box', 'box--control', 'box--label']) {
      expect(screen.getByTestId(id)).toHaveAttribute('data-invalid', '');
    }
  });

  it('the control shows hover, press and keyboard focus (data-hover, data-active, data-focus-visible)', async () => {
    render(<Box />);
    const control = screen.getByTestId('box--control');
    await userEvent.hover(screen.getByTestId('box'));
    expect(control).toHaveAttribute('data-hover', '');
    fireEvent.pointerDown(screen.getByTestId('box'));
    expect(control).toHaveAttribute('data-active', '');
    fireEvent.pointerUp(screen.getByTestId('box'));
    expect(control).not.toHaveAttribute('data-active');
    await userEvent.unhover(screen.getByTestId('box'));
    expect(control).not.toHaveAttribute('data-hover');
    // jsdom 31 matches :focus-visible on every focus, a click too; a real click shows no ring
    // (src/tests/focusVisible.browser.test.tsx). Here: the ring follows keyboard focus in and out.
    expect(control).not.toHaveAttribute('data-focus-visible');
    await userEvent.tab();
    expect(box()).toHaveFocus();
    expect(control).toHaveAttribute('data-focus-visible', '');
    await userEvent.tab();
    expect(control).not.toHaveAttribute('data-focus-visible');
  });

  it('a disabled checkbox shows no hover or press', async () => {
    render(<Box disabled />);
    await userEvent.hover(screen.getByTestId('box'));
    fireEvent.pointerDown(screen.getByTestId('box'));
    expect(screen.getByTestId('box--control')).not.toHaveAttribute('data-hover');
    expect(screen.getByTestId('box--control')).not.toHaveAttribute('data-active');
  });

  it('in a form: submits name=value only while checked (value "on" by default), required is native', async () => {
    render(
      <form data-testid='form'>
        <Box name='tos' required />
        <Box name='news' value='yes'>
          News
        </Box>
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    expect(box()).toBeRequired();
    expect(form.checkValidity()).toBe(false);
    expect(formValues(form, 'tos')).toEqual([]);
    await userEvent.click(box());
    await userEvent.click(box('News'));
    expect(formValues(form, 'tos')).toEqual(['on']);
    expect(formValues(form, 'news')).toEqual(['yes']);
    expect(form.checkValidity()).toBe(true);
  });

  it('form.reset() restores the default, and tells a controlled parent with reason "reset"', async () => {
    const onCheckedChange = rs.fn();
    function Controlled() {
      const [checked, setChecked] = useState<boolean | 'indeterminate'>('indeterminate');
      const handleCheckedChange = (
        next: boolean | 'indeterminate',
        details: { reason: string },
      ) => {
        onCheckedChange(next, details.reason);
        setChecked(next);
      };
      return (
        <Box name='c' checked={checked} onCheckedChange={handleCheckedChange}>
          Controlled
        </Box>
      );
    }
    render(
      <form data-testid='form'>
        <Box name='u' defaultChecked>
          Uncontrolled
        </Box>
        <Controlled />
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    await userEvent.click(box('Uncontrolled'));
    await userEvent.click(box('Controlled'));
    expect(box('Uncontrolled')).not.toBeChecked();
    expect(box('Controlled')).toBeChecked();
    act(() => form.reset());
    await waitFor(() => expect(box('Uncontrolled')).toBeChecked());
    expect(box('Controlled').indeterminate).toBe(true);
    expect(box('Controlled')).not.toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith('indeterminate', 'reset');
    expect(formValues(form, 'u')).toEqual(['on']);
  });

  it('StrictMode makes one change call per press', async () => {
    const onCheckedChange = rs.fn();
    render(
      <StrictMode>
        <Box onCheckedChange={onCheckedChange} />
      </StrictMode>,
    );
    await userEvent.click(box());
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(box()).toBeChecked();
  });

  it('server render has the checked state and no references to unmounted parts', () => {
    const html = document.createElement('div');
    html.innerHTML = renderToString(<Box defaultChecked name='tos' />);
    const input = query(html, 'input', HTMLInputElement);
    expect(input.checked).toBe(true);
    expect(input).toHaveAttribute('name', 'tos');
    expect(html.querySelector('label')).toHaveAttribute('data-state', 'checked');
  });

  it('cascades data-testid: --control, --label, --description, --input', () => {
    render(
      <Root data-testid='box'>
        <Control />
        <Label>Accept</Label>
        <Description>Terms</Description>
        <Input />
      </Root>,
    );
    expect(screen.getByTestId('box').tagName).toBe('LABEL');
    expect(screen.getByTestId('box--control').tagName).toBe('DIV');
    expect(screen.getByTestId('box--label').tagName).toBe('SPAN');
    expect(screen.getByTestId('box--description').tagName).toBe('P');
    expect(screen.getByTestId('box--input')).toBe(box());
  });

  it('forwards data-analytics-id and consumer props to the input', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Root>
        <Control />
        <Label>Accept</Label>
        <Input data-analytics-id='ACCEPT' id='tos' />
      </Root>,
    );
    expect(box()).toHaveAttribute('id', 'tos');
    await userEvent.click(screen.getByText('Accept'));
    expect(captured).toHaveBeenCalledWith('ACCEPT');
  });

  it('keeps options off the DOM; data-slot names', () => {
    render(
      <Root
        data-testid='box'
        name='n'
        value='v'
        required
        disabled={false}
        invalid={false}
        readOnly={false}
        defaultChecked
      >
        <Control />
        <Label>Accept</Label>
        <Description>Terms</Description>
        <Input />
      </Root>,
    );
    const root = screen.getByTestId('box');
    for (const attr of [
      'name',
      'value',
      'required',
      'disabled',
      'invalid',
      'readonly',
      'defaultchecked',
      'checked',
    ]) {
      expect(root).not.toHaveAttribute(attr);
    }
    expect(root).toHaveAttribute('data-slot', 'checkbox');
    expect(screen.getByTestId('box--control')).toHaveAttribute('data-slot', 'checkbox-control');
    expect(screen.getByTestId('box--label')).toHaveAttribute('data-slot', 'checkbox-label');
    expect(screen.getByTestId('box--description')).toHaveAttribute(
      'data-slot',
      'checkbox-description',
    );
    expect(box()).toHaveAttribute('data-slot', 'checkbox-input');
  });

  it('Root ids override the label and description ids', () => {
    render(
      <Root ids={{ label: () => 'tos-label', description: () => 'tos-help' }}>
        <Label>Accept</Label>
        <Description>Terms</Description>
        <Input />
      </Root>,
    );
    expect(box()).toHaveAttribute('aria-labelledby', 'tos-label');
    expect(box()).toHaveAttribute('aria-describedby', 'tos-help');
  });

  it('useCheckboxState reads the checkbox state inside a Root, undefined outside', async () => {
    function State() {
      const checked = useCheckboxState(state => state.checked);
      return <span data-testid='state'>{String(checked)}</span>;
    }
    render(
      <>
        <Root>
          <Label>Accept</Label>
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
    await userEvent.click(box());
    expect(screen.getAllByTestId('state')[0]).toHaveTextContent('true');
  });
});

describe('CheckboxGroup primitive', () => {
  it('passes checkPattern checkbox, with a disabled item', async () => {
    render(<Group defaultValue={['vue']} off={['solid']} />);
    await checkPattern(screen.getByTestId('group'), 'checkbox', { act });
  });

  it('is a role="group" whose items toggle keys in its value array', async () => {
    const onValueChange = rs.fn();
    render(<Group defaultValue={['vue']} onValueChange={onValueChange} />);
    expect(screen.getByRole('group')).toHaveAttribute('data-slot', 'checkbox-group');
    expect(checkedItems()).toEqual(['vue']);
    await userEvent.click(box('react'));
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['vue', 'react'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.click(box('vue'));
    expect(onValueChange).toHaveBeenLastCalledWith(['react'], expect.anything());
    expect(checkedItems()).toEqual(['react']);
    expect(screen.getAllByRole('checkbox').map(el => ofType(el, HTMLInputElement).value)).toEqual(
      ITEMS,
    );
  });

  it('readOnly reaches every item (Ark getItemProps): press and Space do nothing, focus stays', async () => {
    const onValueChange = rs.fn();
    render(<Group readOnly defaultValue={['vue']} onValueChange={onValueChange} />);
    expect(screen.getByTestId('group')).not.toHaveAttribute('data-readonly');
    for (const item of ITEMS) {
      expect(box(item).closest('label')).toHaveAttribute('data-readonly', '');
      expect(box(item)).toHaveAttribute('aria-readonly', 'true');
    }
    await userEvent.click(box('react'));
    expect(box('react')).toHaveFocus();
    await userEvent.keyboard(' ');
    await userEvent.click(box('vue'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(checkedItems()).toEqual(['vue']);
  });

  it('an item onCheckedChange runs too, and can cancel the group change', async () => {
    const onValueChange = rs.fn();
    render(
      <GroupRoot onValueChange={onValueChange}>
        <Root value='a' onCheckedChange={(_checked, details) => details.cancel()}>
          <Label>a</Label>
          <Input />
        </Root>
      </GroupRoot>,
    );
    await userEvent.click(box('a'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box('a')).not.toBeChecked();
  });

  it('controlled: an ignored change keeps the value; details.cancel() keeps the uncontrolled one', async () => {
    const { rerender } = render(<Group value={['react']} />);
    await userEvent.click(box('solid'));
    expect(checkedItems()).toEqual(['react']);
    rerender(<Group key='u' onValueChange={(_value, details) => details.cancel()} />);
    await userEvent.click(box('solid'));
    expect(checkedItems()).toEqual([]);
  });

  it('invalid on the group marks every item (Ark getItemProps)', () => {
    render(<Group invalid />);
    for (const item of ITEMS) expect(box(item)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('group')).not.toHaveAttribute('invalid');
  });

  it('a value naming no item checks nothing and does not crash; it is not rewritten', async () => {
    const onValueChange = rs.fn();
    render(<Group value={['gone']} onValueChange={onValueChange} />);
    expect(checkedItems()).toEqual([]);
    await userEvent.click(box('vue'));
    expect(onValueChange).toHaveBeenCalledWith(['gone', 'vue'], expect.anything());
  });

  it('disabled on the group disables every item; disabled on an item disables it only', async () => {
    const { rerender } = render(<Group disabled />);
    expect(screen.getByRole('group')).not.toHaveAttribute('data-disabled');
    for (const el of screen.getAllByRole('checkbox')) expect(el).toBeDisabled();
    rerender(<Group off={['solid']} />);
    expect(box('solid')).toBeDisabled();
    expect(box('react')).toBeEnabled();
    await userEvent.click(screen.getByText('solid'));
    expect(checkedItems()).toEqual([]);
  });

  it('in a form: every item gets the group name; submit carries the checked values; reset restores', async () => {
    const onValueChange = rs.fn();
    render(
      <form data-testid='form'>
        <Group name='fw' defaultValue={['vue']} onValueChange={onValueChange} />
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    for (const el of screen.getAllByRole('checkbox')) expect(el).toHaveAttribute('name', 'fw');
    expect(formValues(form, 'fw')).toEqual(['vue']);
    await userEvent.click(box('react'));
    await userEvent.click(box('vue'));
    expect(formValues(form, 'fw')).toEqual(['react']);
    act(() => form.reset());
    await waitFor(() => expect(checkedItems()).toEqual(['vue']));
    expect(formValues(form, 'fw')).toEqual(['vue']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['vue'],
      expect.objectContaining({ reason: 'reset' }),
    );
    expect(onValueChange).toHaveBeenCalledTimes(3);
  });

  it('a parent "select all" outside the group: groupChecked and toggleAll', async () => {
    function SelectAll() {
      const [value, setValue] = useState<string[]>(['vue']);
      const handleAllChange = () => setValue(toggleAll(ITEMS, value));
      const handleValueChange = (next: string[]) => setValue(next);
      return (
        <>
          <Box checked={groupChecked(ITEMS, value)} onCheckedChange={handleAllChange}>
            All
          </Box>
          <Group value={value} onValueChange={handleValueChange} />
        </>
      );
    }
    render(<SelectAll />);
    expect(box('All').indeterminate).toBe(true);
    await userEvent.click(box('All'));
    expect(box('All')).toBeChecked();
    expect(checkedItems()).toEqual(ITEMS);
    await userEvent.click(box('All'));
    expect(box('All')).not.toBeChecked();
    expect(box('All').indeterminate).toBe(false);
    expect(checkedItems()).toEqual([]);
    await userEvent.click(box('solid'));
    expect(box('All').indeterminate).toBe(true);
  });

  it('keeps options off the group DOM and cascades its own test id', () => {
    render(<Group name='fw' defaultValue={['vue']} disabled={false} />);
    const group = screen.getByTestId('group');
    for (const attr of ['name', 'value', 'defaultvalue', 'disabled']) {
      expect(group).not.toHaveAttribute(attr);
    }
  });
});

describe('label with a button inside', () => {
  it('a click on the label text toggles the input, not the button', async () => {
    const onClick = rs.fn();
    render(
      <Box>
        Accept
        <button type='button' onClick={onClick}>
          info
        </button>
      </Box>,
    );
    await userEvent.click(screen.getByText('Accept'));
    expect(box(/Accept/).checked).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toHaveAccessibleName('info');
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 checkbox fix, titled by its commit subject.
describe('UI SDK 64223f12 checkbox fixes', () => {
  // c81d2023, from packages/react/test/checkbox-group-value-order.test.tsx. Skipped (R288): Ark's
  // `useCheckboxGroup` keeps press order (`addValue` is `value.concat(val)`) and reads a given
  // value as is, so a DS group's value doesn't follow its checkboxes' order either.
  it.skip("keep a checkbox group's value in its checkboxes' order", () => {
    render(
      <GroupRoot aria-label='Letters' value={['b', 'a']} onValueChange={() => undefined}>
        <Root value='a'>
          <Label>A</Label>
          <Input />
        </Root>
        <Root value='b'>
          <Label>B</Label>
          <Input />
        </Root>
      </GroupRoot>,
    );
    const group = createAgent()
      .snapshot()
      .find(entry => entry.label === 'Letters');
    expect(group?.value).toEqual(['a', 'b']);
  });

  // 091efbe7, from packages/web/test/checkbox-group.test.ts: a checkbox that leaves its group in
  // the render that changes the group's value throws nothing, and the rest follow the value.
  it('ignore a group change on a checkbox taken out of it', async () => {
    function Toppings({ cheese, value }: { cheese: boolean; value: string[] }) {
      return (
        <GroupRoot aria-label='Toppings' value={value}>
          {cheese && (
            <Root value='cheese'>
              <Label>Cheese</Label>
              <Input />
            </Root>
          )}
          <Root value='olives'>
            <Label>Olives</Label>
            <Input />
          </Root>
        </GroupRoot>
      );
    }
    const { rerender } = render(<Toppings cheese value={['cheese']} />);
    expect(() => rerender(<Toppings cheese={false} value={['olives']} />)).not.toThrow();
    await act(async () => undefined);
    expect(box('Olives').checked).toBe(true);
    const group = createAgent()
      .snapshot()
      .find(entry => entry.label === 'Toppings');
    expect(group?.value).toEqual(['olives']);
  });
});

// Ported from UI SDK c0159a7b: packages/core/test/checkbox.test.ts (the group cases, on React parts
// and the page instead of stand-in elements) and the controller and restore halves of
// packages/core/test/switch.test.ts and toggle-control.ts.
describe('UI SDK c0159a7b checkbox parent, controller and restore', () => {
  function Parent({
    off = [],
    items = ITEMS,
    children,
    ...props
  }: ComponentProps<typeof GroupRoot> & {
    off?: string[];
    items?: string[];
  }) {
    return (
      <GroupRoot aria-label='Frameworks' {...props}>
        <Root parent data-testid='all'>
          <Label>All</Label>
          <Input />
        </Root>
        {items.map(item => (
          <Root key={item} value={item} disabled={off.includes(item)}>
            <Label>{item}</Label>
            <Input />
          </Root>
        ))}
        {children}
      </GroupRoot>
    );
  }
  const items = () => checkedItems().filter(value => value !== 'on');

  it('a parent shows the group, names its checkboxes in aria-controls and submits nothing', async () => {
    render(
      <form data-testid='form'>
        <Parent name='fw' defaultValue={['vue']} />
      </form>,
    );
    await act(async () => undefined);
    const all = box('All');
    expect(all.indeterminate).toBe(true);
    expect(all).not.toHaveAttribute('name');
    const controlled = (all.getAttribute('aria-controls') ?? '').split(' ');
    expect(controlled.map(id => document.getElementById(id))).toEqual(ITEMS.map(item => box(item)));
    expect(formValues(byTestId('form', HTMLFormElement), 'fw')).toEqual(['vue']);
  });

  it('a parent checks every enabled checkbox, then unchecks them, keeping disabled ones', async () => {
    const onValueChange = rs.fn();
    render(
      <Parent defaultValue={['solid']} off={['solid', 'vue']} onValueChange={onValueChange} />,
    );
    await act(async () => undefined);
    await userEvent.click(box('All'));
    expect(items()).toEqual(['react', 'solid']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['solid', 'react'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    // `vue` is disabled and unchecked: every enabled one is checked, so the next press unchecks.
    expect(box('All').indeterminate).toBe(true);
    await userEvent.click(box('All'));
    expect(items()).toEqual(['solid']);
  });

  it("a parent's own controller toggles like its press: a mixed parent with only disabled ones left unchecks", async () => {
    const parent = createCheckboxController();
    render(
      <GroupRoot aria-label='Frameworks' defaultValue={['react']}>
        <Root parent controller={parent}>
          <Label>All</Label>
          <Input />
        </Root>
        {['react', 'vue'].map(item => (
          <Root key={item} value={item} disabled={item === 'vue'}>
            <Label>{item}</Label>
            <Input />
          </Root>
        ))}
      </GroupRoot>,
    );
    await act(async () => undefined);
    expect(parent.getChecked()).toBe('indeterminate');
    act(() => {
      parent.toggle();
    });
    expect(items()).toEqual([]);
    act(() => {
      parent.setChecked(true);
    });
    expect(items()).toEqual(['react']);
  });

  it("a parent's check-all drops values outside allValues, as uncheck-all does, but keeps disabled ones", async () => {
    const controller = createCheckboxGroupController();
    render(
      <Parent
        items={['b', 'c', 'locked']}
        off={['locked']}
        allValues={['b', 'c']}
        defaultValue={['a', 'locked']}
        controller={controller}
      />,
    );
    await act(async () => undefined);
    await userEvent.click(box('All'));
    expect(controller.getValue()).toEqual(['locked', 'b', 'c']);
    expect(box('All')).toBeChecked();
    await userEvent.click(box('All'));
    expect(controller.getValue()).toEqual(['locked']);
    expect(box('All')).not.toBeChecked();
  });

  it("parentCounts 'enabled' counts only enabled checkboxes, and disables the parent without one (DS Selection)", async () => {
    const { rerender } = render(
      <Parent parentCounts='enabled' defaultValue={['react', 'solid']} off={['vue']} />,
    );
    await act(async () => undefined);
    expect(box('All')).toBeChecked();
    rerender(<Parent parentCounts='enabled' defaultValue={['react', 'solid']} off={ITEMS} />);
    await act(async () => undefined);
    expect(box('All')).toBeDisabled();
  });

  it('allValues renders the parent right on the server', () => {
    const html = renderToString(<Parent allValues={ITEMS} defaultValue={ITEMS} />);
    const host = document.createElement('div');
    host.innerHTML = html;
    expect(host.querySelector<HTMLInputElement>('input')?.hasAttribute('checked')).toBe(true);
  });

  it('a required group blocks a submit until an enabled checkbox is checked; disabled ones do not count', async () => {
    const { rerender } = render(
      <form data-testid='form'>
        <Parent required defaultValue={['vue']} off={['vue']}>
          <GroupInput data-testid='required' />
        </Parent>
      </form>,
    );
    await act(async () => undefined);
    const form = byTestId('form', HTMLFormElement);
    const input = byTestId('required', HTMLInputElement);
    expect(input).not.toHaveAttribute('name');
    expect(form.checkValidity()).toBe(false);
    rerender(
      <form data-testid='form'>
        <Parent required defaultValue={['vue']}>
          <GroupInput data-testid='required' />
        </Parent>
      </form>,
    );
    await act(async () => undefined);
    expect(form.checkValidity()).toBe(true);
    await userEvent.click(box('vue'));
    expect(form.checkValidity()).toBe(false);
    act(() => input.focus());
    expect(document.activeElement).toBe(box('react'));
  });

  it("form puts the group's checkboxes in a form outside it", () => {
    render(
      <>
        <form id='outer' data-testid='form' />
        <Group form='outer' name='fw' defaultValue={['vue']} />
      </>,
    );
    expect(formValues(byTestId('form', HTMLFormElement), 'fw')).toEqual(['vue']);
  });

  it("a parent's restore leaves the group's value alone; an item's restore goes through the group", async () => {
    const html = renderToString(<Parent defaultValue={['vue']} />);
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = html;
    const [all, react] = host.querySelectorAll('input');
    // The browser restores what the page had before a reload, before hydration.
    defined(all, 'the parent input').checked = true;
    defined(react, 'the react input').checked = true;
    const onValueChange = rs.fn();
    const root = await act(async () =>
      hydrateRoot(host, <Parent defaultValue={['vue']} onValueChange={onValueChange} />),
    );
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith(
      ['vue', 'react'],
      expect.objectContaining({ reason: 'restore' }),
    );
    act(() => root.unmount());
    host.remove();
  });

  it('an uncontrolled checkbox takes the state the browser restored, with reason "restore"', async () => {
    const html = renderToString(<Box />);
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = html;
    query(host, 'input', HTMLInputElement).checked = true;
    const onCheckedChange = rs.fn();
    const root = await act(async () =>
      hydrateRoot(host, <Box onCheckedChange={onCheckedChange} />),
    );
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'restore' }),
    );
    expect(query(host, 'input', HTMLInputElement).checked).toBe(true);
    act(() => root.unmount());
    host.remove();
  });

  it('a controller reads and sets it; read-only and disabled checkboxes ignore it (switch.test.ts)', async () => {
    const reasons: string[] = [];
    const controller = createCheckboxController();
    const onCheckedChange = (_checked: unknown, details: { reason: string; cancel(): void }) => {
      reasons.push(details.reason);
      if (details.reason !== 'imperative') details.cancel();
    };
    const { rerender } = render(<Box controller={controller} onCheckedChange={onCheckedChange} />);
    await userEvent.click(box());
    expect(controller.getChecked()).toBe(false);
    act(() => expect(controller.setChecked(true)).toBe(true));
    expect(controller.getChecked()).toBe(true);
    expect(box()).toBeChecked();
    expect(reasons).toEqual(['press', 'imperative']);
    act(() => controller.focus());
    expect(document.activeElement).toBe(box());

    rerender(<Box controller={controller} readOnly />);
    act(() => expect(controller.toggle()).toBe(false));
    rerender(<Box controller={controller} disabled />);
    act(() => expect(controller.setChecked(false)).toBe(false));
    expect(controller.getChecked()).toBe(true);
  });

  it("an item's controller writes through the group, with reason imperative", async () => {
    const controller = createCheckboxController();
    const onValueChange = rs.fn();
    render(
      <GroupRoot aria-label='Toppings' onValueChange={onValueChange}>
        <Root value='cheese' controller={controller}>
          <Label>Cheese</Label>
          <Input />
        </Root>
      </GroupRoot>,
    );
    act(() => controller.toggle());
    expect(box('Cheese')).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith(
      ['cheese'],
      expect.objectContaining({ reason: 'imperative' }),
    );
  });

  it('a group controller focuses the first enabled checkbox in the page', async () => {
    const controller = createCheckboxGroupController();
    render(<Group off={['react']} controller={controller} />);
    act(() => controller.focus());
    expect(document.activeElement).toBe(box('solid'));
    act(() => expect(controller.setAll(true)).toBe(true));
    expect(checkedItems()).toEqual(['solid', 'vue']);
  });
});
