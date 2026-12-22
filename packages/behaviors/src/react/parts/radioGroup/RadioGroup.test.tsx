// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The disabled (and read-only) cases marked UI SDK c0159a7b are its specs', as unit cases, and the
// toolbar cases its packages/core/test/segmented-control-toolbar.test.ts (2d80edd8); the rest are ours.
import { type ComponentProps, type KeyboardEvent, StrictMode, useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { checkPattern, patternProblems } from '../../../testing';
import { trustedEvent } from '../../../testing/input';
import { TestIdProvider } from '../../testId';
import {
  Group as ToolbarGroup,
  Item as ToolbarItem,
  Root as ToolbarRoot,
} from '../toolbar/Toolbar';
import {
  Description,
  Indicator,
  Item,
  ItemControl,
  ItemInput,
  ItemText,
  Root,
  useRadioGroupState,
} from './RadioGroup';

const KEYS = ['a', 'b', 'c'];

type FixtureProps = ComponentProps<typeof Root> & {
  keys?: string[];
  off?: string[];
  inputProps?: Omit<ComponentProps<typeof ItemInput>, 'value'>;
};

function Fixture({ keys = KEYS, off = [], inputProps, children, ...props }: FixtureProps) {
  return (
    <Root data-testid='group' aria-label='Size' {...props}>
      {keys.map(key => {
        const disabled = off.includes(key);
        return (
          <Item key={key} value={key} disabled={disabled}>
            <ItemControl value={key} disabled={disabled} />
            <ItemText value={key} disabled={disabled}>
              Radio {key}
            </ItemText>
            <ItemInput value={key} disabled={disabled} {...inputProps} />
          </Item>
        );
      })}
      {children}
    </Root>
  );
}

const radio = (key: string) =>
  screen.getByRole('radio', { name: `Radio ${key}` }) as HTMLInputElement;
const radios = () => screen.getAllByRole('radio') as HTMLInputElement[];
const stops = () => radios().filter(el => el.tabIndex === 0);
const checked = () =>
  radios()
    .filter(el => el.checked)
    .map(el => el.value);

async function press(start: string, keys: string) {
  act(() => radio(start).focus());
  await userEvent.keyboard(keys);
  return document.activeElement;
}

const listeners: ((event: Event) => void)[] = [];
function captureAnalyticsClicks() {
  const captured = rs.fn();
  const listener = (event: Event) => {
    const target = (event.target as Element).closest('[data-analytics-id]');
    if (target) captured(target.getAttribute('data-analytics-id'));
  };
  document.addEventListener('click', listener, true);
  listeners.push(listener);
  return captured;
}
afterEach(() => {
  for (const listener of listeners.splice(0)) document.removeEventListener('click', listener, true);
});

describe('RadioGroup primitive', () => {
  it('passes checkPattern radio-group: none checked, one checked, a disabled item', async () => {
    for (const props of [{}, { defaultValue: 'b' }, { defaultValue: 'a', off: ['b'] }]) {
      const { unmount } = render(<Fixture {...props} />);
      await checkPattern(screen.getByTestId('group'), 'radio-group', { act });
      unmount();
    }
  });

  it('breaking the group name (no aria-label) is reported', async () => {
    render(<Fixture defaultValue='b' aria-label={undefined} />);
    const problems = await patternProblems(screen.getByTestId('group'), 'radio-group', { act });
    expect(problems.join('\n')).toMatch(/has no accessible name/);
  });

  it('is a radiogroup of native radios inside their labels, labelled by ItemText and described by Description', () => {
    render(
      <Root data-testid='group' aria-label='Size' orientation='horizontal'>
        <Item value='s' data-testid='s'>
          <ItemControl value='s' />
          <ItemText value='s'>Small</ItemText>
          <Description value='s'>Fits one</Description>
          <ItemInput value='s' />
        </Item>
      </Root>,
    );
    const group = screen.getByRole('radiogroup', { name: 'Size' });
    expect(group).toHaveAttribute('aria-orientation', 'horizontal');
    expect(group).toHaveAttribute('data-orientation', 'horizontal');
    const input = screen.getByRole('radio');
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveAttribute('type', 'radio');
    expect(input).toHaveAttribute('value', 's');
    expect(input.closest('label')).toBe(screen.getByTestId('s'));
    expect(input).toHaveAccessibleName('Small');
    expect(input).toHaveAccessibleDescription('Fits one');
    expect(screen.getByTestId('group--item-control')).toHaveAttribute('aria-hidden', 'true');
    for (const id of ['s', 'group--item-control', 'group--item-text'])
      expect(screen.getByTestId(id)).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('keeps its references while a second ItemText and Description stay after the first unmount', () => {
    const view = (both: boolean) => (
      <Root aria-label='Size'>
        <Item value='s'>
          {both && <ItemText value='s'>Small</ItemText>}
          {both && <Description value='s'>Fits one</Description>}
          <ItemText value='s'>S</ItemText>
          <Description value='s'>Seats one</Description>
          <ItemInput value='s' />
        </Item>
      </Root>
    );
    const { rerender } = render(view(true));
    rerender(view(false));
    const input = screen.getByRole('radio', { name: 'S' });
    expect(input).toHaveAccessibleDescription('Seats one');
  });

  it('without ItemText or Description the input references neither', () => {
    render(
      <Root aria-label='Size'>
        <Item value='s'>
          Small
          <ItemInput value='s' />
        </Item>
      </Root>,
    );
    expect(screen.getByRole('radio')).not.toHaveAttribute('aria-labelledby');
    expect(screen.getByRole('radio')).not.toHaveAttribute('aria-describedby');
    expect(screen.getByRole('radio')).toHaveAccessibleName('Small');
  });

  it('orientation defaults to vertical', () => {
    render(<Fixture />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('a click on the label checks it, calling onValueChange(value, details); marks the parts with data-state', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue='a' onValueChange={onValueChange} />);
    await userEvent.click(screen.getByText('Radio b'));
    expect(checked()).toEqual(['b']);
    expect(onValueChange).toHaveBeenCalledWith(
      'b',
      expect.objectContaining({ reason: 'item-press' }),
    );
    const states = (id: string) =>
      screen.getAllByTestId(id).map(el => el.getAttribute('data-state'));
    expect(states('group--item')).toEqual(['unchecked', 'checked', 'unchecked']);
    expect(states('group--item-control')).toEqual(['unchecked', 'checked', 'unchecked']);
    expect(states('group--item-text')).toEqual(['unchecked', 'checked', 'unchecked']);
    // Pressing the checked radio again changes nothing.
    await userEvent.click(radio('b'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('arrows on both axes move focus, check the radio they reach and wrap; Space checks', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    expect(await press('a', '{ArrowDown}')).toBe(radio('b'));
    expect(checked()).toEqual(['b']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'b',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    expect(await press('b', '{ArrowRight}')).toBe(radio('c'));
    expect(await press('c', '{ArrowDown}')).toBe(radio('a'));
    expect(await press('a', '{ArrowUp}')).toBe(radio('c'));
    expect(await press('c', '{ArrowLeft}')).toBe(radio('b'));
    expect(checked()).toEqual(['b']);
    expect(stops()).toEqual([radio('b')]);
    act(() => radio('a').focus());
    await userEvent.keyboard(' ');
    expect(checked()).toEqual(['a']);
  });

  it('loop={false}: the arrows stop at the first and last radio (UI SDK)', async () => {
    render(<Fixture loop={false} defaultValue='c' />);
    expect(await press('c', '{ArrowDown}')).toBe(radio('c'));
    expect(checked()).toEqual(['c']);
    expect(await press('c', '{ArrowUp}')).toBe(radio('b'));
    expect(await press('b', '{ArrowUp}')).toBe(radio('a'));
    expect(await press('a', '{ArrowLeft}')).toBe(radio('a'));
    expect(checked()).toEqual(['a']);
  });

  it('Home and End do nothing, as on native radios (Ark RadioGroup)', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue='b' onValueChange={onValueChange} />);
    // user-event can't press Home/End in a radio (it moves a text caret): dispatch the keydown.
    act(() => radio('b').focus());
    fireEvent.keyDown(radio('b'), { key: 'Home' });
    fireEvent.keyDown(radio('b'), { key: 'End' });
    expect(radio('b')).toHaveFocus();
    expect(checked()).toEqual(['b']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('itemTabStops: every enabled item is a tab stop, its input is not (Ark SegmentGroup)', async () => {
    render(
      <>
        <Fixture itemTabStops defaultValue='b' off={['c']} keys={['a', 'b', 'c', 'd']} />
        <button type='button'>after</button>
      </>,
    );
    const items = screen.getAllByTestId('group--item');
    expect(items.map(el => el.getAttribute('tabindex'))).toEqual(['0', '0', '-1', '0']);
    expect(stops()).toEqual([]);
    await userEvent.tab();
    expect(items[0]).toHaveFocus();
    await userEvent.tab();
    expect(items[1]).toHaveFocus();
    await userEvent.tab();
    expect(items[3]).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
  });

  it('itemTabStops: arrows on an item do nothing; Space and Enter check it and focus its input, where arrows move, check and wrap', async () => {
    const onValueChange = rs.fn();
    render(<Fixture itemTabStops defaultValue='a' onValueChange={onValueChange} />);
    const [first, second, third] = screen.getAllByTestId('group--item') as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];
    act(() => second.focus());
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Home}');
    expect(second).toHaveFocus();
    expect(checked()).toEqual(['a']);
    await userEvent.keyboard(' ');
    expect(radio('b')).toHaveFocus();
    expect(checked()).toEqual(['b']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'b',
      expect.objectContaining({ reason: 'item-press' }),
    );
    act(() => third.focus());
    await userEvent.keyboard('{Enter}');
    expect(radio('c')).toHaveFocus();
    expect(checked()).toEqual(['c']);
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('a')).toHaveFocus();
    expect(checked()).toEqual(['a']);
    fireEvent.keyDown(radio('a'), { key: 'End' });
    expect(radio('a')).toHaveFocus();
    expect(checked()).toEqual(['a']);
    // Shift+Tab from the input lands on its own item (the label precedes it).
    await userEvent.tab({ shift: true });
    expect(first).toHaveFocus();
  });

  it('itemTabStops: Space on a disabled item does nothing', async () => {
    const onValueChange = rs.fn();
    render(<Fixture itemTabStops defaultValue='a' off={['b']} onValueChange={onValueChange} />);
    const item = screen.getAllByTestId('group--item')[1] as HTMLElement;
    act(() => item.focus());
    await userEvent.keyboard(' {Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(checked()).toEqual(['a']);
  });

  it('right to left swaps Left and Right', async () => {
    render(<Fixture dir='rtl' defaultValue='a' />);
    expect(await press('a', '{ArrowLeft}')).toBe(radio('b'));
    expect(await press('b', '{ArrowRight}')).toBe(radio('a'));
  });

  it('Tab enters on the checked radio and leaves the group in one step; the stop returns to the checked one', async () => {
    render(
      <>
        <Fixture defaultValue='b' />
        <button type='button'>after</button>
      </>,
    );
    expect(stops()).toEqual([radio('b')]);
    await userEvent.tab();
    expect(radio('b')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
  });

  it('nothing checked (value null): the first enabled radio is the tab stop', async () => {
    const onValueChange = rs.fn();
    render(<Fixture value={null} off={['a']} onValueChange={onValueChange} />);
    expect(checked()).toEqual([]);
    expect(stops()).toEqual([radio('b')]);
    await userEvent.tab();
    expect(radio('b')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a value that names no radio checks none, keeps the first enabled one as the stop and is not rewritten', async () => {
    const onValueChange = rs.fn();
    render(<Fixture value='missing' off={['a']} onValueChange={onValueChange} />);
    expect(checked()).toEqual([]);
    expect(stops()).toEqual([radio('b')]);
    await userEvent.click(radio('c'));
    expect(onValueChange).toHaveBeenCalledWith('c', expect.anything());
    expect(checked()).toEqual([]);
  });

  it('every radio disabled: no tab stop, keys and clicks do nothing, no error', async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <Fixture defaultValue='a' off={KEYS} onValueChange={onValueChange} />
        <button type='button'>after</button>
      </>,
    );
    expect(stops()).toEqual([]);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
    await userEvent.click(screen.getByText('Radio b'));
    fireEvent.keyDown(radio('a'), { key: 'ArrowDown' });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(checked()).toEqual(['a']);
  });

  it('disabled on the root disables every item; on an item only it, which arrows skip', async () => {
    const { rerender } = render(<Fixture disabled defaultValue='a' />);
    for (const el of radios()) expect(el).toBeDisabled();
    expect(screen.getByRole('radiogroup')).toHaveAttribute('data-disabled', '');
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-disabled', 'true');
    for (const el of screen.getAllByTestId('group--item'))
      expect(el).toHaveAttribute('data-disabled', '');
    expect(stops()).toEqual([]);
    rerender(<Fixture defaultValue='a' off={['b']} />);
    expect(screen.getByRole('radiogroup')).not.toHaveAttribute('data-disabled');
    expect(screen.getByRole('radiogroup')).not.toHaveAttribute('aria-disabled');
    expect(radio('b')).toBeDisabled();
    expect(radio('a')).toBeEnabled();
    expect(screen.getAllByTestId('group--item-control')[1]).toHaveAttribute('data-disabled', '');
    expect(await press('a', '{ArrowDown}')).toBe(radio('c'));
    expect(checked()).toEqual(['c']);
  });

  it('invalid marks the root, the items and the inputs (Zag)', () => {
    const { rerender } = render(<Fixture />);
    expect(screen.getByTestId('group')).not.toHaveAttribute('data-invalid');
    expect(radio('a')).not.toHaveAttribute('aria-invalid');
    rerender(<Fixture invalid />);
    expect(screen.getByTestId('group')).toHaveAttribute('data-invalid', '');
    expect(screen.getByText('Radio a')).toHaveAttribute('data-invalid', '');
    for (const key of KEYS) expect(radio(key)).toHaveAttribute('aria-invalid', 'true');
  });

  // UI SDK c0159a7b, tests/specs/radio.spec.ts "a read-only group moves focus with arrow keys but
  // checks nothing", as a unit case; the form part is ours.
  it('readOnly keeps the radios focusable and submitted: arrows move focus, nothing checks', async () => {
    const onValueChange = rs.fn();
    render(
      <form data-testid='form'>
        <Fixture readOnly name='size' defaultValue='a' onValueChange={onValueChange} />
      </form>,
    );
    expect(screen.getByTestId('group')).toHaveAttribute('aria-readonly', 'true');
    for (const key of KEYS) expect(radio(key)).not.toBeDisabled();
    expect(stops()).toEqual([radio('a')]);
    await userEvent.tab();
    expect(radio('a')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio('b')).toHaveFocus();
    await userEvent.keyboard(' ');
    await userEvent.click(screen.getByText('Radio c'));
    await userEvent.click(radio('c'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(checked()).toEqual(['a']);
    const data = new FormData(screen.getByTestId('form') as HTMLFormElement);
    expect([...data.entries()]).toEqual([['size', 'a']]);
  });

  it('readOnly: a radio focused another way takes the tab stop until focus leaves (UI SDK d84cef33)', async () => {
    render(
      <>
        <Fixture readOnly defaultValue='b' />
        <button type='button'>after</button>
      </>,
    );
    expect(stops()).toEqual([radio('b')]);
    act(() => radio('a').focus());
    expect(checked()).toEqual(['b']);
    expect(stops()).toEqual([radio('a')]);
    act(() => screen.getByRole('button', { name: 'after' }).focus());
    expect(stops()).toEqual([radio('b')]);
  });

  it('readOnly with focusableWhenReadOnly false (Zag): aria-readonly on the root, data-readonly on the item parts, the inputs disabled; clicks do nothing', async () => {
    const onValueChange = rs.fn();
    render(
      <Fixture
        readOnly
        focusableWhenReadOnly={false}
        defaultValue='a'
        onValueChange={onValueChange}
      />,
    );
    const group = screen.getByTestId('group');
    expect(group).toHaveAttribute('aria-readonly', 'true');
    expect(group).not.toHaveAttribute('data-readonly');
    expect(group).not.toHaveAttribute('aria-disabled');
    expect(group).not.toHaveAttribute('readonly');
    for (const testId of ['group--item', 'group--item-control', 'group--item-text']) {
      for (const el of screen.getAllByTestId(testId)) {
        expect(el).toHaveAttribute('data-readonly', '');
        expect(el).not.toHaveAttribute('data-disabled');
      }
    }
    for (const key of KEYS) expect(radio(key)).toBeDisabled();
    expect(stops()).toEqual([]);
    await userEvent.click(screen.getByText('Radio b'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(checked()).toEqual(['a']);
  });

  it('form (Zag): every radio input carries it', () => {
    render(<Fixture form='f' />);
    for (const key of KEYS) expect(radio(key)).toHaveAttribute('form', 'f');
    expect(screen.getByTestId('group')).not.toHaveAttribute('form');
  });

  it('the checked radio disabled: the first enabled radio takes the stop', () => {
    render(<Fixture value='a' off={['a']} />);
    expect(stops()).toEqual([radio('b')]);
  });

  it('without a name the radios share a generated one, so a form submits the value (Zag, F10)', () => {
    const { container, unmount } = render(
      <form>
        <Fixture defaultValue='b' />
      </form>,
    );
    const names = new Set(radios().map(el => el.name));
    expect(names.size).toBe(1);
    expect([...names][0]).not.toBe('');
    const form = container.querySelector('form') as HTMLFormElement;
    expect([...new FormData(form).values()]).toEqual(['b']);
    unmount();
    // Two unnamed groups do not share one.
    render(
      <>
        <Fixture aria-label='One' />
        <Fixture aria-label='Two' />
      </>,
    );
    expect(new Set(radios().map(el => el.name)).size).toBe(2);
  });

  it('controlled: an ignored change keeps the value, by click and by arrow', async () => {
    const onValueChange = rs.fn();
    render(<Fixture name='size' value='a' onValueChange={onValueChange} />);
    await userEvent.click(screen.getByText('Radio b'));
    expect(checked()).toEqual(['a']);
    expect(await press('a', '{ArrowDown}')).toBe(radio('b'));
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(checked()).toEqual(['a']);
  });

  it('details.cancel() keeps the uncontrolled value', async () => {
    render(
      <Fixture
        name='size'
        defaultValue='a'
        onValueChange={(_value, details) => details.cancel()}
      />,
    );
    await userEvent.click(radio('c'));
    expect(checked()).toEqual(['a']);
    expect(await press('a', '{ArrowDown}')).toBe(radio('b'));
    expect(checked()).toEqual(['a']);
  });

  it('removing the checked, focused radio keeps the value and moves focus to the first enabled radio', async () => {
    const onValueChange = rs.fn();
    const { rerender } = render(<Fixture value='b' off={['a']} onValueChange={onValueChange} />);
    act(() => radio('b').focus());
    rerender(<Fixture value='b' keys={['a', 'c']} off={['a']} onValueChange={onValueChange} />);
    await act(() => Promise.resolve());
    expect(stops()).toEqual([radio('c')]);
    expect(radio('c')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(<Fixture value='b' off={['a']} onValueChange={onValueChange} />);
    expect(checked()).toEqual(['b']);
  });

  it('consumer preventDefault on keydown cancels navigation', async () => {
    const onKeyDown = (event: KeyboardEvent) => event.preventDefault();
    render(<Fixture defaultValue='a' inputProps={{ onKeyDown }} />);
    expect(await press('a', '{ArrowDown}')).toBe(radio('a'));
    expect(checked()).toEqual(['a']);
  });

  it('the control shows hover, press and keyboard focus of its item', async () => {
    render(<Fixture />);
    const [control] = screen.getAllByTestId('group--item-control') as [HTMLElement];
    const [item] = screen.getAllByTestId('group--item') as [HTMLElement];
    await userEvent.hover(item);
    expect(control).toHaveAttribute('data-hover', '');
    fireEvent.pointerDown(item, { button: 2 });
    expect(control).not.toHaveAttribute('data-active');
    fireEvent.pointerDown(item, { button: 0 });
    expect(control).toHaveAttribute('data-active', '');
    fireEvent.pointerUp(item);
    expect(control).not.toHaveAttribute('data-active');
    await userEvent.unhover(item);
    expect(control).not.toHaveAttribute('data-hover');
    await userEvent.tab();
    expect(radio('a')).toHaveFocus();
    expect(control).toHaveAttribute('data-focus-visible', '');
    // Space shows the press until it is released, as a pointer press does.
    const user = userEvent.setup();
    await user.keyboard('[Space>]');
    expect(control).toHaveAttribute('data-active', '');
    await user.keyboard('[/Space]');
    expect(control).not.toHaveAttribute('data-active');
    await userEvent.keyboard('{ArrowDown}');
    expect(control).not.toHaveAttribute('data-focus-visible');
    expect(screen.getAllByTestId('group--item-control')[1]).toHaveAttribute(
      'data-focus-visible',
      '',
    );
  });

  it('a disabled item shows no hover or press', async () => {
    render(<Fixture off={['a']} />);
    const [item] = screen.getAllByTestId('group--item') as [HTMLElement];
    await userEvent.hover(item);
    fireEvent.pointerDown(item, { button: 0 });
    const [control] = screen.getAllByTestId('group--item-control');
    expect(control).not.toHaveAttribute('data-hover');
    expect(control).not.toHaveAttribute('data-active');
  });

  it('in a form: submits name=value of the checked radio only; required is native', async () => {
    render(
      <form data-testid='form'>
        <Fixture name='size' required />
      </form>,
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
    for (const el of radios()) {
      expect(el).toHaveAttribute('name', 'size');
      expect(el).toBeRequired();
    }
    expect(new FormData(form).getAll('size')).toEqual([]);
    expect(form.checkValidity()).toBe(false);
    await userEvent.click(radio('b'));
    expect(new FormData(form).getAll('size')).toEqual(['b']);
    expect(form.checkValidity()).toBe(true);
  });

  it('form.reset() restores the default, and tells a controlled parent with reason "reset"', async () => {
    const onValueChange = rs.fn();
    function Controlled() {
      const [value, setValue] = useState<string | null>('c');
      const handleValueChange = (next: string | null, details: { reason: string }) => {
        onValueChange(next, details.reason);
        setValue(next);
      };
      return (
        <Root aria-label='Controlled' name='c' value={value} onValueChange={handleValueChange}>
          {KEYS.map(key => (
            <Item key={key} value={key}>
              <ItemText value={key}>Controlled {key}</ItemText>
              <ItemInput value={key} />
            </Item>
          ))}
        </Root>
      );
    }
    render(
      <form data-testid='form'>
        <Fixture name='u' defaultValue='a' />
        <Controlled />
      </form>,
    );
    const form = screen.getByTestId('form') as HTMLFormElement;
    await userEvent.click(radio('b'));
    await userEvent.click(screen.getByRole('radio', { name: 'Controlled a' }));
    expect(new FormData(form).getAll('u')).toEqual(['b']);
    expect(new FormData(form).getAll('c')).toEqual(['a']);
    act(() => form.reset());
    await waitFor(() => expect(new FormData(form).getAll('u')).toEqual(['a']));
    expect(new FormData(form).getAll('c')).toEqual(['c']);
    expect(onValueChange).toHaveBeenLastCalledWith('c', 'reset');
  });

  it('StrictMode keeps one tab stop and single change calls', async () => {
    const onValueChange = rs.fn();
    render(
      <StrictMode>
        <Fixture onValueChange={onValueChange} />
      </StrictMode>,
    );
    expect(stops()).toEqual([radio('a')]);
    await userEvent.click(radio('b'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await press('b', '{ArrowDown}');
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(stops()).toEqual([radio('c')]);
  });

  it('server render has the checked radio and one tab stop on it', () => {
    const html = document.createElement('div');
    html.innerHTML = renderToString(<Fixture name='size' defaultValue='b' />);
    const inputs = [...html.querySelectorAll('input')];
    expect(inputs.filter(el => el.checked).map(el => el.value)).toEqual(['b']);
    expect(inputs.filter(el => el.getAttribute('tabindex') === '0').map(el => el.value)).toEqual([
      'b',
    ]);
  });

  it('cascades data-testid: --item, --item-control, --item-text, --description, --item-input', () => {
    render(
      <Root data-testid='group' aria-label='Size'>
        <Item value='s'>
          <ItemControl value='s' />
          <ItemText value='s'>Small</ItemText>
          <Description value='s'>Fits one</Description>
          <ItemInput value='s' />
        </Item>
      </Root>,
    );
    expect(screen.getByTestId('group')).toBe(screen.getByRole('radiogroup'));
    expect(screen.getByTestId('group--item').tagName).toBe('LABEL');
    expect(screen.getByTestId('group--item-control').tagName).toBe('DIV');
    expect(screen.getByTestId('group--item-text').tagName).toBe('SPAN');
    expect(screen.getByTestId('group--description').tagName).toBe('P');
    expect(screen.getByTestId('group--item-input')).toBe(screen.getByRole('radio'));
  });

  it('forwards data-analytics-id and consumer props to the input', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Root aria-label='Size'>
        <Item value='b'>
          <ItemText value='b'>Radio b</ItemText>
          <ItemInput value='b' data-analytics-id='PICK' id='size-b' />
        </Item>
      </Root>,
    );
    await userEvent.click(screen.getByText('Radio b'));
    expect(captured).toHaveBeenCalledWith('PICK');
    expect(radio('b')).toHaveAttribute('data-analytics-id', 'PICK');
    expect(radio('b')).toHaveAttribute('id', 'size-b');
  });

  it('keeps options off the DOM; data-slot names', () => {
    render(<Fixture name='n' defaultValue='a' required disabled={false} invalid={false} />);
    const root = screen.getByTestId('group');
    for (const attr of ['name', 'value', 'defaultvalue', 'required', 'disabled', 'invalid'])
      expect(root).not.toHaveAttribute(attr);
    expect(root).toHaveAttribute('data-slot', 'radio-group');
    expect(screen.getAllByTestId('group--item')[0]).toHaveAttribute(
      'data-slot',
      'radio-group-item',
    );
    expect(screen.getAllByTestId('group--item-control')[0]).toHaveAttribute(
      'data-slot',
      'radio-group-item-control',
    );
    expect(screen.getAllByTestId('group--item-text')[0]).toHaveAttribute(
      'data-slot',
      'radio-group-item-text',
    );
    expect(radio('a')).toHaveAttribute('data-slot', 'radio-group-item-input');
  });

  it('useRadioGroupState reads the group state inside a Root, undefined outside', async () => {
    function State() {
      const value = useRadioGroupState(state => state.value);
      return <span data-testid='state'>{String(value)}</span>;
    }
    render(
      <>
        <Fixture defaultValue='a'>
          <State />
        </Fixture>
        <State />
      </>,
    );
    expect(screen.getAllByTestId('state').map(el => el.textContent)).toEqual(['a', 'undefined']);
    await userEvent.click(radio('b'));
    expect(screen.getAllByTestId('state')[0]).toHaveTextContent('b');
  });

  it('a TestIdProvider without a base stops the cascade for a styled item', () => {
    render(
      <Root data-testid='group' aria-label='Size'>
        <TestIdProvider value={undefined}>
          <Item value='s'>
            <ItemText value='s'>Small</ItemText>
            <ItemInput value='s' />
          </Item>
        </TestIdProvider>
      </Root>,
    );
    expect(screen.getByTestId('group').querySelectorAll('[data-testid]')).toHaveLength(0);
  });
});

describe('label with a button inside', () => {
  it('a click on the item text checks its radio, not the button', async () => {
    const onClick = rs.fn();
    render(
      <Root aria-label='Size'>
        <Item value='a'>
          <ItemControl value='a' />
          <ItemText value='a'>
            Radio a
            <button type='button' onClick={onClick}>
              info
            </button>
          </ItemText>
          <ItemInput value='a' />
        </Item>
      </Root>,
    );
    await userEvent.click(screen.getByText('Radio a'));
    expect((screen.getByRole('radio') as HTMLInputElement).checked).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toHaveAccessibleName('info');
  });
});

// A person's key on the focused element (trusted, so its source is `keyboard`).
function personKey(key: string) {
  act(() => {
    (document.activeElement ?? document.body).dispatchEvent(
      trustedEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
    );
  });
}

describe('key source', () => {
  it("itemTabStops: Space on an item reports the person's keyboard, not the input click it makes", () => {
    const onValueChange = rs.fn();
    render(<Fixture itemTabStops defaultValue='a' onValueChange={onValueChange} />);
    const [, second] = screen.getAllByTestId('group--item') as HTMLElement[];
    act(() => second?.focus());
    personKey(' ');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'b',
      expect.objectContaining({ reason: 'item-press', source: 'keyboard' }),
    );
  });
});

describe('RadioGroup indicator (ours)', () => {
  function Pill(props: ComponentProps<typeof Root>) {
    return (
      <Root data-testid='group' aria-label='View' {...props}>
        <Indicator />
        {KEYS.map(key => (
          <Item key={key} value={key}>
            {key}
            <ItemInput value={key} />
          </Item>
        ))}
      </Root>
    );
  }
  const layOut = () =>
    screen.getAllByText(/^[abc]$/).forEach((label, at) => {
      Object.defineProperty(label, 'offsetLeft', { value: at * 60, configurable: true });
      Object.defineProperty(label, 'offsetWidth', { value: 50, configurable: true });
      label.getBoundingClientRect = () => DOMRect.fromRect({ x: at * 60, width: 50 });
    });

  it("covers the checked label with Ark's inline style, hidden with nothing checked", async () => {
    const user = userEvent.setup();
    render(<Pill />);
    layOut();
    const pill = screen.getByTestId('group--indicator');
    await act(() => Promise.resolve());
    expect(pill).toHaveAttribute('aria-hidden', 'true');
    expect(pill.hidden).toBe(true);
    expect(pill.style.position).toBe('absolute');
    await user.click(screen.getByText('b'));
    await act(() => Promise.resolve());
    expect(pill.hidden).toBe(false);
    expect(pill.style.getPropertyValue('--left')).toBe('60px');
    expect(pill.style.getPropertyValue('--width')).toBe('50px');
    // The first placement doesn't animate; a move does, until its transition ends.
    expect(pill).not.toHaveAttribute('data-moving');
    await user.click(screen.getByText('c'));
    expect(pill).toHaveAttribute('data-moving', '');
    expect(pill.style.getPropertyValue('--left')).toBe('120px');
    act(() => {
      pill.dispatchEvent(new Event('transitionend'));
    });
    expect(pill).not.toHaveAttribute('data-moving');
  });

  it('reads the direction along the orientation', async () => {
    const user = userEvent.setup();
    render(<Pill defaultValue='b' orientation='horizontal' />);
    layOut();
    const pill = screen.getByTestId('group--indicator');
    await act(() => Promise.resolve());
    expect(pill).toHaveAttribute('data-activation-direction', 'none');
    await user.click(screen.getByText('a'));
    expect(pill).toHaveAttribute('data-activation-direction', 'left');
  });
});

describe('UI SDK c0159a7b: a radio group in a toolbar (2d80edd8)', () => {
  const TOOLS = ['select', 'draw', 'erase'];
  const tool = (key: string) => screen.getByTestId(`tool-${key}`) as HTMLInputElement;
  const allStops = () => [...document.querySelectorAll('[tabindex="0"]')];

  function Bar({
    disabled,
    groupDisabled,
    off,
    required,
    onValue,
  }: {
    disabled?: boolean;
    groupDisabled?: boolean;
    off?: string;
    required?: boolean;
    onValue?: (value: string | null) => void;
  }) {
    const [value, setValue] = useState<string | null>(required ? null : 'draw');
    const change = (next: string | null) => {
      setValue(next);
      onValue?.(next);
    };
    const tools = (
      <Root aria-label='Tool' value={value} onValueChange={change} required={required}>
        {TOOLS.map(key => (
          <Item key={key} value={key} disabled={key === off}>
            <ItemText value={key}>{key}</ItemText>
            <ItemInput value={key} disabled={key === off} data-testid={`tool-${key}`} />
          </Item>
        ))}
      </Root>
    );
    return (
      <>
        <ToolbarRoot aria-label='Editor' disabled={disabled}>
          <ToolbarItem data-testid='undo'>Undo</ToolbarItem>
          {groupDisabled !== undefined ? (
            <ToolbarGroup aria-label='Tools' disabled={groupDisabled}>
              {tools}
            </ToolbarGroup>
          ) : (
            tools
          )}
          <ToolbarItem data-testid='redo'>Redo</ToolbarItem>
        </ToolbarRoot>
        <button type='button' data-testid='after'>
          After
        </button>
      </>
    );
  }

  it('joins its one tab stop', async () => {
    render(<Bar />);
    expect(allStops()).toEqual([screen.getByTestId('undo')]);
    act(() => screen.getByTestId('undo').focus());
    await userEvent.tab();
    expect(screen.getByTestId('after')).toHaveFocus();
    expect(tool('draw')).toHaveAttribute('tabindex', '-1');
  });

  it('arrows move through its radios without checking them, and Space and Enter check', async () => {
    const values: (string | null)[] = [];
    render(<Bar onValue={value => values.push(value)} />);
    act(() => screen.getByTestId('undo').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(tool('select')).toHaveFocus();
    expect(values).toEqual([]);
    await userEvent.keyboard(' ');
    expect(values).toEqual(['select']);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(tool('erase')).toHaveFocus();
    expect(values).toEqual(['select']);
    await userEvent.keyboard('{Enter}');
    expect(values).toEqual(['select', 'erase']);
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByTestId('redo')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(tool('erase')).toHaveFocus();
    expect(allStops()).toEqual([tool('erase')]);
  });

  it('in a disabled toolbar its radios keep one tab stop and focus, but nothing checks them', async () => {
    const values: (string | null)[] = [];
    const { rerender } = render(<Bar disabled onValue={value => values.push(value)} />);
    expect(allStops()).toEqual([screen.getByTestId('undo')]);
    expect(tool('select')).toHaveAttribute('aria-disabled', 'true');
    expect(tool('select')).not.toBeDisabled();
    act(() => screen.getByTestId('undo').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(tool('select')).toHaveFocus();
    await userEvent.keyboard(' {Enter}');
    expect(values).toEqual([]);
    expect(tool('draw').checked).toBe(true);
    rerender(<Bar disabled={false} onValue={value => values.push(value)} />);
    expect(tool('select')).not.toHaveAttribute('aria-disabled');
    await userEvent.keyboard(' ');
    expect(values).toEqual(['select']);
  });

  it('a disabled ToolbarGroup disables the radio group inside it until it is enabled', async () => {
    const values: (string | null)[] = [];
    const { rerender } = render(<Bar groupDisabled onValue={value => values.push(value)} />);
    expect(screen.getByRole('radiogroup', { name: 'Tool' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(tool('select')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('undo')).not.toHaveAttribute('aria-disabled');
    await userEvent.click(tool('select'));
    expect(values).toEqual([]);
    rerender(<Bar groupDisabled={false} onValue={value => values.push(value)} />);
    expect(tool('select')).not.toHaveAttribute('aria-disabled');
    await userEvent.click(tool('select'));
    expect(values).toEqual(['select']);
  });

  // Ours: native radios check the next one on any arrow; the toolbar's cross-axis arrows don't move.
  it("the toolbar's cross-axis arrows check nothing either", async () => {
    const values: (string | null)[] = [];
    render(<Bar onValue={value => values.push(value)} />);
    act(() => tool('draw').focus());
    await userEvent.keyboard('{ArrowDown}{ArrowUp}');
    expect(tool('draw')).toHaveFocus();
    expect(values).toEqual([]);
  });

  it("a required group doesn't block its form while a disabled toolbar keeps it from being checked", () => {
    const { unmount } = render(<Bar required />);
    expect(tool('draw')).toBeRequired();
    unmount();
    render(<Bar required disabled />);
    expect(tool('draw')).not.toBeRequired();
  });

  it('scope={null} keeps it out of the toolbar', () => {
    render(
      <ToolbarRoot aria-label='Editor'>
        <ToolbarItem data-testid='undo'>Undo</ToolbarItem>
        <Root aria-label='Tool' scope={null} defaultValue='draw'>
          {TOOLS.map(key => (
            <Item key={key} value={key}>
              <ItemText value={key}>{key}</ItemText>
              <ItemInput value={key} data-testid={`tool-${key}`} />
            </Item>
          ))}
        </Root>
      </ToolbarRoot>,
    );
    expect(allStops()).toEqual([screen.getByTestId('undo'), tool('draw')]);
  });
});
