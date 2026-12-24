import { type ComponentProps, type MouseEvent, type ReactNode, StrictMode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import { setAnnouncer } from '../../../behaviors/platform/announce';
import { listbox } from '../../../primitives/listbox/listboxPrimitive';
import { checkPattern, patternProblems } from '../../../testing';
import { mount as mountMarkup } from '../../../testing/mount';
import type { Assignable } from '../../../testing/typeEquals';
import { defined } from '../../../tests/dom';
import {
  Group,
  GroupLabel,
  Item,
  ItemDescription,
  ItemIndicator,
  ItemText,
  Root,
  useListboxState,
} from './Listbox';

const KEYS = ['apple', 'banana', 'cherry', 'date'];

type FixtureProps = ComponentProps<typeof Root> & {
  keys?: string[];
  off?: string[];
  itemProps?: Omit<ComponentProps<typeof Item>, 'value'>;
};

const name = (key: string) => key[0]?.toUpperCase() + key.slice(1);

function Fixture({ keys = KEYS, off = [], itemProps, ...props }: FixtureProps) {
  return (
    <Root data-testid='list' aria-label='Fruit' {...props}>
      {keys.map(key => (
        <Item key={key} value={key} disabled={off.includes(key)} {...itemProps}>
          {name(key)}
        </Item>
      ))}
    </Root>
  );
}

const option = (key: string) => screen.getByRole('option', { name: name(key) });
const options = () => screen.getAllByRole('option');
const stops = () => options().filter(el => el.tabIndex === 0);
const selected = () =>
  options()
    .filter(el => el.getAttribute('aria-selected') === 'true')
    .map(el => el.textContent);

async function keys(start: string, sequence: string) {
  act(() => option(start).focus());
  await userEvent.keyboard(sequence);
  return document.activeElement;
}

// Whether the spied add/removeEventListener ran for 'scroll' on `el`.
const scrollOn = (spy: { mock: { calls: unknown[][]; contexts: unknown[] } }, el: Element) =>
  spy.mock.calls.some((call, i) => call[0] === 'scroll' && spy.mock.contexts[i] === el);

const listeners: ((event: Event) => void)[] = [];
function captureAnalyticsClicks() {
  const captured = rs.fn();
  const listener = (event: Event) => {
    const target =
      event.target instanceof Element ? event.target.closest('[data-analytics-id]') : null;
    if (target) {
      captured(
        target.getAttribute('data-analytics-id'),
        target.getAttribute('data-analytics-props'),
      );
    }
  };
  document.addEventListener('click', listener, true);
  listeners.push(listener);
  return captured;
}
afterEach(() => {
  for (const listener of listeners.splice(0)) document.removeEventListener('click', listener, true);
  rs.restoreAllMocks();
});

describe('Listbox primitive', () => {
  it('passes checkPattern listbox: single, multiple, horizontal, a disabled option, rtl, groups', async () => {
    const cases: FixtureProps[] = [
      {},
      { defaultValue: 'banana' },
      { multiple: true, defaultValue: ['apple', 'cherry'] },
      { orientation: 'horizontal' },
      { orientation: 'horizontal', dir: 'rtl' },
      { off: ['apple'] },
      { loop: true },
      { deselectable: true, defaultValue: 'apple' },
    ];
    for (const props of cases) {
      const { unmount } = render(<Fixture {...props} />);
      await checkPattern(screen.getByTestId('list'), 'listbox', { act });
      unmount();
    }
    render(
      <Root data-testid='list' aria-label='Food' defaultValue='kale'>
        <Group>
          <GroupLabel>Fruit</GroupLabel>
          <Item value='apple'>Apple</Item>
          <Item value='banana'>Banana</Item>
        </Group>
        <hr role='none' />
        <Group>
          <GroupLabel>Vegetables</GroupLabel>
          <Item value='kale'>Kale</Item>
        </Group>
      </Root>,
    );
    await checkPattern(screen.getByTestId('list'), 'listbox', { act });
  });

  it('passes checkPattern listbox when every option, or the listbox, is disabled', async () => {
    const cases: FixtureProps[] = [{ off: KEYS }, { disabled: true }];
    for (const props of cases) {
      const { unmount } = render(<Fixture {...props} />);
      await checkPattern(screen.getByTestId('list'), 'listbox', { act });
      unmount();
    }
  });

  it('breaking aria-selected is reported: a plain option in the listbox has none', async () => {
    // The kernel's aria-selected wins over a consumer prop, so the break is an option that isn't an Item.
    render(
      <Root data-testid='list' aria-label='Fruit'>
        <Item value='apple'>Apple</Item>
        {/* oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- the broken option the case reports */}
        <div role='option' tabIndex={-1}>
          Plain
        </div>
      </Root>,
    );
    const problems = await patternProblems(screen.getByTestId('list'), 'listbox', { act });
    expect(problems.join('\n')).toMatch(/aria-selected/);
  });

  // UI SDK c1a9a865 (`page-keys.test.ts`); its scroll-picker case has no counterpart here.
  it("a listbox's page keys move a page, and stop at the ends", async () => {
    render(<Fixture aria-label='Letter' keys={'abcdefghijkl'.split('')} />);
    expect(await keys('a', '{PageDown}')).toBe(option('k'));
    await userEvent.keyboard('{PageDown}');
    expect(document.activeElement).toBe(option('l'));
    await userEvent.keyboard('{PageUp}{PageUp}');
    expect(document.activeElement).toBe(option('a'));
  });

  it("arrows and Shift+arrows don't read the options' text, only typeahead does", async () => {
    render(<Fixture multiple />);
    await act(async () => undefined);
    const walk = rs.spyOn(document, 'createTreeWalker');
    await keys('apple', '{ArrowDown}{Shift>}{ArrowDown}{/Shift}{End}');
    expect(walk).not.toHaveBeenCalled();
    await userEvent.keyboard('b');
    expect(walk).toHaveBeenCalled();
    expect(document.activeElement).toBe(option('banana'));
  });

  it('renders a named listbox of options with selection and state attributes', () => {
    render(<Fixture defaultValue='banana' />);
    const list = screen.getByRole('listbox', { name: 'Fruit' });
    expect(list).toBe(screen.getByTestId('list'));
    expect(list).toHaveAttribute('data-slot', 'listbox');
    expect(list).toHaveAttribute('aria-orientation', 'vertical');
    expect(list).toHaveAttribute('data-orientation', 'vertical');
    expect(list).not.toHaveAttribute('aria-multiselectable');
    expect(list).not.toHaveAttribute('aria-activedescendant');
    expect(option('apple')).toHaveAttribute('data-slot', 'listbox-item');
    expect(option('apple')).toHaveAttribute('aria-selected', 'false');
    expect(option('apple')).toHaveAttribute('data-state', 'unchecked');
    expect(option('banana')).toHaveAttribute('aria-selected', 'true');
    expect(option('banana')).toHaveAttribute('data-state', 'checked');
    // As Ark's select items: the orientation is on the listbox only.
    expect(option('banana')).not.toHaveAttribute('data-orientation');
    expect(option('banana')).not.toHaveAttribute('data-disabled');
    expect(option('banana')).not.toHaveAttribute('aria-disabled');
  });

  it('multiple marks the listbox aria-multiselectable', () => {
    render(<Fixture multiple />);
    expect(screen.getByTestId('list')).toHaveAttribute('aria-multiselectable', 'true');
  });

  it('single: a click selects only that option; clicking it again keeps it', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    expect(selected()).toEqual([]);
    await userEvent.click(option('apple'));
    expect(selected()).toEqual(['Apple']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'apple',
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.click(option('cherry'));
    expect(selected()).toEqual(['Cherry']);
    await userEvent.click(option('cherry'));
    expect(selected()).toEqual(['Cherry']);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('single with deselectable: clicking the selected option clears it', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue='apple' deselectable onValueChange={onValueChange} />);
    await userEvent.click(option('apple'));
    expect(selected()).toEqual([]);
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
  });

  it('multiple: each click toggles its option in the array', async () => {
    const onValueChange = rs.fn();
    render(<Fixture multiple defaultValue={['banana']} onValueChange={onValueChange} />);
    await userEvent.click(option('apple'));
    expect(selected()).toEqual(['Apple', 'Banana']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['banana', 'apple'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.click(option('banana'));
    expect(selected()).toEqual(['Apple']);
    expect(onValueChange).toHaveBeenLastCalledWith(['apple'], expect.anything());
  });

  it('multiple: Shift+click selects the range from the option chosen last, skipping disabled ones', async () => {
    const onValueChange = rs.fn();
    render(<Fixture multiple off={['cherry']} onValueChange={onValueChange} />);
    await userEvent.click(option('apple'));
    const user = userEvent.setup();
    await user.keyboard('{Shift>}');
    await user.click(option('date'));
    await user.keyboard('{/Shift}');
    expect(selected()).toEqual(['Apple', 'Banana', 'Date']);
    expect(onValueChange).toHaveBeenLastCalledWith(['apple', 'banana', 'date'], expect.anything());
  });

  it('multiple: Shift+Arrow moves focus and extends the range from where focus was', async () => {
    render(<Fixture multiple />);
    expect(await keys('banana', '{Shift>}{ArrowDown}{/Shift}')).toBe(option('cherry'));
    expect(selected()).toEqual(['Banana', 'Cherry']);
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(selected()).toEqual(['Banana', 'Cherry', 'Date']);
    await userEvent.keyboard('{Shift>}{ArrowUp}{ArrowUp}{ArrowUp}{/Shift}');
    expect(document.activeElement).toBe(option('apple'));
    expect(selected()).toEqual(['Apple', 'Banana']);
  });

  it('single: Shift+Arrow only moves focus', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    expect(await keys('apple', '{Shift>}{ArrowDown}{/Shift}')).toBe(option('banana'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('multiple: Ctrl+A and Cmd+A select every enabled option', async () => {
    const onValueChange = rs.fn();
    render(<Fixture multiple off={['banana']} onValueChange={onValueChange} />);
    await keys('apple', '{Control>}a{/Control}');
    expect(selected()).toEqual(['Apple', 'Cherry', 'Date']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['apple', 'cherry', 'date'],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.click(option('apple'));
    await keys('apple', '{Meta>}a{/Meta}');
    expect(selected()).toEqual(['Apple', 'Cherry', 'Date']);
  });

  it('single: Ctrl+A does nothing', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    await keys('apple', '{Control>}a{/Control}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('arrows move focus without selecting, Home/End jump, the ends stop', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    expect(await keys('apple', '{ArrowDown}')).toBe(option('banana'));
    expect(await keys('banana', '{ArrowUp}')).toBe(option('apple'));
    expect(await keys('apple', '{ArrowUp}')).toBe(option('apple'));
    expect(await keys('date', '{ArrowDown}')).toBe(option('date'));
    expect(await keys('banana', '{End}')).toBe(option('date'));
    expect(await keys('date', '{Home}')).toBe(option('apple'));
    expect(await keys('apple', '{ArrowRight}')).toBe(option('apple'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('loop wraps at the ends', async () => {
    render(<Fixture loop />);
    expect(await keys('apple', '{ArrowUp}')).toBe(option('date'));
    expect(await keys('date', '{ArrowDown}')).toBe(option('apple'));
  });

  it('horizontal orientation moves on Left/Right, swapped in rtl', async () => {
    const { unmount } = render(<Fixture orientation='horizontal' />);
    expect(screen.getByTestId('list')).toHaveAttribute('aria-orientation', 'horizontal');
    expect(screen.getByTestId('list')).toHaveAttribute('data-orientation', 'horizontal');
    expect(await keys('apple', '{ArrowDown}')).toBe(option('apple'));
    expect(await keys('apple', '{ArrowRight}')).toBe(option('banana'));
    unmount();
    render(<Fixture orientation='horizontal' dir='rtl' />);
    expect(await keys('apple', '{ArrowLeft}')).toBe(option('banana'));
  });

  it('Space and Enter select the focused option', async () => {
    const onValueChange = rs.fn();
    render(<Fixture multiple onValueChange={onValueChange} />);
    await keys('banana', ' ');
    expect(selected()).toEqual(['Banana']);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(selected()).toEqual(['Banana', 'Cherry']);
    await userEvent.keyboard(' ');
    expect(selected()).toEqual(['Banana']);
    expect(onValueChange).toHaveBeenCalledTimes(3);
  });

  it('typeahead moves focus to the next option starting with the typed text', async () => {
    const onValueChange = rs.fn();
    const fruit = ['apple', 'banana', 'blueberry', 'cherry'];
    // The query builds up for 500 ms, so each search starts on a fresh listbox.
    const first = render(<Fixture keys={fruit} onValueChange={onValueChange} />);
    expect(await keys('apple', 'c')).toBe(option('cherry'));
    first.unmount();
    render(<Fixture keys={fruit} onValueChange={onValueChange} />);
    expect(await keys('apple', 'b')).toBe(option('banana'));
    // The same letter again steps to the next option starting with it.
    await userEvent.keyboard('b');
    expect(document.activeElement).toBe(option('blueberry'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('typeahead skips disabled options', async () => {
    render(<Fixture keys={['apple', 'banana', 'blueberry']} off={['banana']} />);
    expect(await keys('apple', 'b')).toBe(option('blueberry'));
  });

  it('the tab stop is the first key of the value, else the first enabled option', async () => {
    const { unmount } = render(<Fixture multiple defaultValue={['cherry', 'banana']} />);
    expect(stops()).toEqual([option('cherry')]);
    await userEvent.tab();
    expect(option('cherry')).toHaveFocus();
    unmount();
    const second = render(<Fixture off={['apple']} />);
    expect(stops()).toEqual([option('banana')]);
    second.unmount();
    render(<Fixture value={null} />);
    expect(stops()).toEqual([option('apple')]);
  });

  it('Tab back into the listbox lands on the selected option', async () => {
    render(
      <>
        <Fixture defaultValue='banana' />
        <button type='button'>After</button>
      </>,
    );
    expect(await keys('banana', '{ArrowDown}{ArrowDown}')).toBe(option('date'));
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(option('banana')).toHaveFocus();
  });

  it('first render already has one tab stop on the selected option', () => {
    const html = document.createElement('div');
    html.innerHTML = renderToString(<Fixture defaultValue='banana' />);
    const serverStops = [...html.querySelectorAll('[role="option"][tabindex="0"]')];
    expect(serverStops.map(el => el.textContent)).toEqual(['Banana']);
  });

  it('a disabled option is skipped by arrows, not selectable, and marked', async () => {
    const onValueChange = rs.fn();
    render(<Fixture off={['banana']} onValueChange={onValueChange} />);
    expect(option('banana')).toHaveAttribute('aria-disabled', 'true');
    expect(option('banana')).toHaveAttribute('data-disabled', '');
    expect(await keys('apple', '{ArrowDown}')).toBe(option('cherry'));
    await userEvent.click(option('banana'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selected()).toEqual([]);
  });

  it('arrows move on from a disabled option that got focus (a click)', async () => {
    render(<Fixture off={['banana']} />);
    expect(await keys('banana', '{ArrowDown}')).toBe(option('cherry'));
    expect(await keys('banana', '{ArrowUp}')).toBe(option('apple'));
  });

  it('every option disabled: no tab stop, keys do nothing, no error', async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <Fixture off={KEYS} defaultValue='apple' onValueChange={onValueChange} />
        <button type='button'>After</button>
      </>,
    );
    expect(stops()).toEqual([]);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{End}{Enter} a');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selected()).toEqual(['Apple']);
  });

  it('a disabled Root disables every option and marks the listbox', async () => {
    const onValueChange = rs.fn();
    render(<Fixture disabled onValueChange={onValueChange} />);
    const list = screen.getByTestId('list');
    expect(list).toHaveAttribute('aria-disabled', 'true');
    expect(list).toHaveAttribute('data-disabled', '');
    for (const el of options()) {
      expect(el).toHaveAttribute('aria-disabled', 'true');
      expect(el).toHaveAttribute('data-disabled', '');
    }
    expect(stops()).toEqual([]);
    await userEvent.click(option('apple'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('controlled value stays when the consumer ignores the change; cancel() vetoes it uncontrolled', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(<Fixture value='apple' onValueChange={onValueChange} />);
    await userEvent.click(option('banana'));
    expect(onValueChange).toHaveBeenCalledWith('banana', expect.anything());
    expect(selected()).toEqual(['Apple']);
    unmount();
    const veto = rs.fn((_value: unknown, details: { cancel(): void }) => details.cancel());
    render(<Fixture defaultValue='apple' onValueChange={veto} />);
    await userEvent.click(option('banana'));
    expect(veto).toHaveBeenCalledTimes(1);
    expect(selected()).toEqual(['Apple']);
  });

  it('a value that names no option: no crash, the first enabled option is the tab stop, value kept', async () => {
    const onValueChange = rs.fn();
    render(<Fixture value='missing' off={['apple']} onValueChange={onValueChange} />);
    expect(selected()).toEqual([]);
    expect(stops()).toEqual([option('banana')]);
    await userEvent.tab();
    expect(option('banana')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('filtering out the focused, selected option keeps the value and moves focus to the new stop', async () => {
    const onValueChange = rs.fn();
    const tree = (list: string[]) => (
      <Fixture keys={list} value='banana' off={['apple']} onValueChange={onValueChange} />
    );
    const { rerender } = render(tree(KEYS));
    act(() => option('banana').focus());
    rerender(tree(['apple', 'cherry']));
    await act(() => Promise.resolve());
    expect(stops()).toEqual([option('cherry')]);
    expect(option('cherry')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(tree(KEYS));
    expect(selected()).toEqual(['Banana']);
  });

  it('options added after mount join the order: arrows, ranges and select-all reach them', async () => {
    const tree = (list: string[]) => <Fixture keys={list} multiple defaultValue={['banana']} />;
    const { rerender } = render(tree(['banana', 'date']));
    rerender(tree(KEYS));
    expect(await keys('banana', '{ArrowDown}')).toBe(option('cherry'));
    expect(await keys('banana', '{ArrowUp}')).toBe(option('apple'));
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(selected()).toEqual(['Apple', 'Banana', 'Cherry', 'Date']);
  });

  it('a group is a role="group" labelled by its label; its options belong to the listbox', async () => {
    const onValueChange = rs.fn();
    render(
      <Root data-testid='list' aria-label='Food' onValueChange={onValueChange}>
        <Group data-testid='fruit'>
          <GroupLabel>Fruit</GroupLabel>
          <Item value='apple'>Apple</Item>
        </Group>
        <Group data-testid='plain'>
          <Item value='kale'>Kale</Item>
        </Group>
      </Root>,
    );
    const group = screen.getByRole('group', { name: 'Fruit' });
    expect(group).toBe(screen.getByTestId('fruit'));
    expect(group).toHaveAttribute('data-slot', 'listbox-group');
    expect(screen.getByText('Fruit')).toHaveAttribute('data-slot', 'listbox-group-label');
    // No label rendered: no dangling aria-labelledby.
    expect(screen.getByTestId('plain')).not.toHaveAttribute('aria-labelledby');
    expect(await keys('apple', '{ArrowDown}')).toBe(option('kale'));
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenLastCalledWith('kale', expect.anything());
  });

  it('item text, description and indicator repeat their option state', () => {
    render(
      <Root aria-label='Fruit' defaultValue='apple'>
        <Item value='apple'>
          <ItemText value='apple'>Apple</ItemText>
          <ItemDescription value='apple'>Red</ItemDescription>
          <ItemIndicator value='apple' data-testid='on' />
        </Item>
        <Item value='kale' disabled>
          <ItemText value='kale' disabled>
            Kale
          </ItemText>
          <ItemIndicator value='kale' disabled data-testid='off' />
        </Item>
      </Root>,
    );
    const text = screen.getByText('Apple');
    expect(text).toHaveAttribute('data-slot', 'listbox-item-text');
    expect(text).toHaveAttribute('data-state', 'checked');
    expect(screen.getByText('Red')).toHaveAttribute('data-slot', 'listbox-item-description');
    expect(screen.getByText('Red')).toHaveAttribute('data-state', 'checked');
    expect(screen.getByText('Kale')).toHaveAttribute('data-state', 'unchecked');
    expect(screen.getByText('Kale')).toHaveAttribute('data-disabled', '');
    const on = screen.getByTestId('on');
    const off = screen.getByTestId('off');
    expect(on).toHaveAttribute('aria-hidden', 'true');
    expect(on).toHaveAttribute('data-state', 'checked');
    expect(on).not.toHaveAttribute('hidden');
    expect(off).toHaveAttribute('hidden');
    // As Ark's item indicator: its state, not the option's disabled flag.
    expect(off).not.toHaveAttribute('data-disabled');
  });

  it('multiple: every indicator shows, so an unchecked box can be drawn', () => {
    render(
      <Root aria-label='Fruit' multiple defaultValue={['apple']}>
        <Item value='apple'>
          Apple
          <ItemIndicator value='apple' data-testid='on' />
        </Item>
        <Item value='kale'>
          Kale
          <ItemIndicator value='kale' data-testid='off' />
        </Item>
      </Root>,
    );
    const on = screen.getByTestId('on');
    const off = screen.getByTestId('off');
    expect(on).toHaveAttribute('data-state', 'checked');
    expect(off).toHaveAttribute('data-state', 'unchecked');
    expect(off).not.toHaveAttribute('hidden');
  });

  it('StrictMode keeps one tab stop and single change calls', async () => {
    const onValueChange = rs.fn();
    render(
      <StrictMode>
        <Fixture onValueChange={onValueChange} />
      </StrictMode>,
    );
    expect(stops()).toEqual([option('apple')]);
    await userEvent.click(option('banana'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(await keys('banana', '{ArrowDown}')).toBe(option('cherry'));
    expect(stops()).toEqual([option('cherry')]);
  });

  it('consumer preventDefault on click cancels the press; onClick and onFocus compose', async () => {
    const onClick = rs.fn((event: MouseEvent) => event.preventDefault());
    const onFocus = rs.fn();
    render(<Fixture itemProps={{ onClick, onFocus }} />);
    await userEvent.click(option('banana'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(selected()).toEqual([]);
  });

  it('cascades data-testid: list, list--item', () => {
    render(<Fixture />);
    expect(screen.getAllByTestId('list--item')).toEqual(options());
  });

  it('forwards data-analytics-id and data-analytics-props to the option', async () => {
    const captured = captureAnalyticsClicks();
    const payload = '{"fruit":"banana"}';
    render(
      <Root data-testid='list' aria-label='Fruit'>
        <Item value='apple'>Apple</Item>
        <Item value='banana' data-analytics-id='PICK_BANANA' data-analytics-props={payload}>
          Banana
        </Item>
      </Root>,
    );
    expect(option('banana')).toHaveAttribute('data-analytics-props', payload);
    await userEvent.click(option('banana'));
    expect(captured).toHaveBeenCalledWith('PICK_BANANA', payload);
    expect(screen.getByTestId('list')).not.toHaveAttribute('data-analytics-id');
  });

  it('asChild option renders the consumer element with option semantics', async () => {
    render(
      <Root aria-label='Fruit'>
        <Item value='apple' asChild>
          <li>Apple</li>
        </Item>
      </Root>,
    );
    const el = screen.getByText('Apple');
    expect(el.tagName).toBe('LI');
    expect(el).toHaveAttribute('role', 'option');
    await userEvent.click(el);
    expect(el).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps options and zag attributes off the DOM', () => {
    render(<Fixture multiple loop defaultValue={['apple']} orientation='vertical' />);
    const root = screen.getByTestId('list');
    expect(root.querySelectorAll('[data-scope], [data-part], [data-highlighted]')).toHaveLength(0);
    for (const attr of ['multiple', 'loop', 'deselectable', 'orientation', 'value', 'disabled']) {
      expect(root).not.toHaveAttribute(attr);
    }
  });

  it('useListboxState reads the selection of the nearest Root', async () => {
    function Count() {
      const value = useListboxState(state => JSON.stringify(state.value));
      return <output>{value}</output>;
    }
    render(
      <Root aria-label='Fruit' multiple defaultValue={['apple']}>
        <Item value='apple'>Apple</Item>
        <Item value='banana'>Banana</Item>
        <Count />
      </Root>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('["apple"]');
    await userEvent.click(option('banana'));
    expect(screen.getByRole('status')).toHaveTextContent('["apple","banana"]');
  });

  it('types the value by multiple and requires an option value', () => {
    // What an untyped caller may pass anyway.
    const item: ComponentProps<typeof Item> = { value: 'a', children: 'Item a' };
    Reflect.deleteProperty(item, 'value');
    const stringValue: ComponentProps<typeof Root> = { 'aria-label': 'Multiple', multiple: true };
    Reflect.set(stringValue, 'defaultValue', 'a');
    const deselectable: ComponentProps<typeof Root> = { 'aria-label': 'Multiple', multiple: true };
    Reflect.set(deselectable, 'deselectable', true);
    render(
      <>
        <Root aria-label='Single' defaultValue='a' onValueChange={(value: string | null) => value}>
          <Item {...item} />
        </Root>
        <Root {...stringValue} />
        <Root aria-label='Multiple' multiple onValueChange={(value: string[]) => value} />
        <Root {...deselectable} />
      </>,
    );
    expect(screen.getAllByRole('listbox')).toHaveLength(4);
    const optionNeedsValue: Assignable<{ children: string }, ComponentProps<typeof Item>> = false;
    const multipleTakesArray: Assignable<
      { multiple: true; defaultValue: string },
      ComponentProps<typeof Root>
    > = false;
    const deselectableSingleOnly: Assignable<
      { multiple: true; deselectable: true },
      ComponentProps<typeof Root>
    > = false;
    expect([optionNeedsValue, multipleTakesArray, deselectableSingleOnly]).toEqual([
      false,
      false,
      false,
    ]);
  });

  describe('data mode (items)', () => {
    const ITEMS = Array.from({ length: 1000 }, (_, i) => ({
      value: `item-${i}`,
      label: `Item ${i}`,
    }));
    type WindowProps = ComponentProps<typeof Root> & { from?: number; to?: number };
    const row = (value: string) => screen.getByTestId(value);
    const flush = () => act(() => Promise.resolve());

    function Window({ from = 0, to = 10, ...props }: WindowProps) {
      return (
        <Root aria-label='Items' items={ITEMS} {...props}>
          {ITEMS.slice(from, to).map((item, index) => (
            <Item key={item.value} value={item.value} index={from + index} data-testid={item.value}>
              {item.label}
            </Item>
          ))}
        </Root>
      );
    }

    it('Ctrl+A selects all 1000 keys with 10 mounted', async () => {
      const onValueChange = rs.fn();
      render(<Window multiple onValueChange={onValueChange} />);
      act(() => row('item-0').focus());
      await userEvent.keyboard('{Control>}a{/Control}');
      expect(onValueChange.mock.lastCall?.[0]).toHaveLength(1000);
    });

    it('Shift+End selects the range to item-999', async () => {
      const onValueChange = rs.fn<(value: string[]) => void>();
      render(<Window multiple onValueChange={onValueChange} />);
      act(() => row('item-0').focus());
      await userEvent.keyboard('{Shift>}{End}{/Shift}');
      const [value] = defined(onValueChange.mock.lastCall, 'the last change');
      expect(value).toHaveLength(1000);
      expect(value.at(-1)).toBe('item-999');
    });

    it('onHighlight reports index 999 on End', async () => {
      const onHighlight = rs.fn();
      const view = render(<Window onHighlight={onHighlight} />);
      act(() => row('item-0').focus());
      await userEvent.keyboard('{End}');
      expect(onHighlight).toHaveBeenLastCalledWith(
        'item-999',
        expect.objectContaining({ index: 999 }),
      );
      view.rerender(<Window onHighlight={onHighlight} from={990} to={1000} />);
      await flush();
      expect(document.activeElement).toBe(row('item-999'));
    });

    it('typeahead reaches an unmounted option with no label by its value', async () => {
      const values = Array.from({ length: 100 }, (_, i) => ({
        value: i === 80 ? 'zebra' : `v${i}`,
      }));
      const onHighlight = rs.fn();
      render(
        <Root aria-label='Items' items={values} onHighlight={onHighlight}>
          {values.slice(0, 10).map((item, index) => (
            <Item key={item.value} value={item.value} index={index} data-testid={item.value}>
              {item.value}
            </Item>
          ))}
        </Root>,
      );
      act(() => row('v0').focus());
      await userEvent.keyboard('z');
      expect(onHighlight).toHaveBeenLastCalledWith('zebra', expect.objectContaining({ index: 80 }));
    });

    it('PageDown and PageUp step by 10', async () => {
      render(<Window to={30} />);
      act(() => row('item-2').focus());
      await userEvent.keyboard('{PageDown}');
      expect(document.activeElement).toBe(row('item-12'));
      await userEvent.keyboard('{PageUp}');
      expect(document.activeElement).toBe(row('item-2'));
    });

    it('index sets aria-posinset and aria-setsize from items', () => {
      render(<Window from={500} to={510} />);
      expect(row('item-500')).toHaveAttribute('aria-posinset', '501');
      expect(row('item-500')).toHaveAttribute('aria-setsize', '1000');
    });

    it('a selected value outside the window gets focus once its row mounts', async () => {
      const onHighlight = rs.fn();
      const view = render(<Window defaultValue='item-500' onHighlight={onHighlight} />);
      act(() => row('item-0').focus());
      expect(onHighlight).toHaveBeenLastCalledWith(
        'item-500',
        expect.objectContaining({ index: 500 }),
      );
      view.rerender(
        <Window defaultValue='item-500' onHighlight={onHighlight} from={495} to={505} />,
      );
      await flush();
      expect(document.activeElement).toBe(row('item-500'));
      expect(row('item-500')).toHaveAttribute('tabindex', '0');
    });

    it('a click on a row keeps focus there, even with the selected value outside the window', async () => {
      const onHighlight = rs.fn();
      render(<Window defaultValue='item-500' onHighlight={onHighlight} />);
      await userEvent.click(row('item-3'));
      expect(document.activeElement).toBe(row('item-3'));
      expect(onHighlight).not.toHaveBeenCalled();
    });
  });
  describe('paging (onLoadMore, status)', () => {
    // A scroller with a fixed size, as jsdom has no layout, scrolled to `top`.
    const scrollTo = (el: Element, top: number) => {
      Object.defineProperties(el, {
        clientHeight: { configurable: true, get: () => 200 },
        scrollHeight: { configurable: true, get: () => 400 },
      });
      el.scrollTop = top;
      fireEvent.scroll(el);
    };
    const list = () => screen.getByTestId('list');

    it('End onto the last option asks once; the same count asks no more', async () => {
      const onLoadMore = rs.fn();
      render(<Fixture onLoadMore={onLoadMore} />);
      await keys('apple', '{End}');
      expect(onLoadMore).toHaveBeenCalledTimes(1);
      await keys('apple', '{End}{ArrowDown}{End}');
      expect(onLoadMore).toHaveBeenCalledTimes(1);
    });

    it('with a disabled last option, the last enabled one asks', async () => {
      const onLoadMore = rs.fn();
      render(<Fixture onLoadMore={onLoadMore} off={['date']} />);
      expect(await keys('apple', '{End}')).toBe(option('cherry'));
      expect(onLoadMore).toHaveBeenCalledTimes(1);
    });

    it('a scroll of the root within 40px of its end asks once', () => {
      const onLoadMore = rs.fn();
      render(<Fixture onLoadMore={onLoadMore} />);
      scrollTo(list(), 159);
      expect(onLoadMore).not.toHaveBeenCalled();
      scrollTo(list(), 160);
      scrollTo(list(), 200);
      expect(onLoadMore).toHaveBeenCalledTimes(1);
    });

    it('while loading nothing asks; after an error End and ArrowDown at the end each retry once', async () => {
      const onLoadMore = rs.fn();
      const { rerender } = render(<Fixture onLoadMore={onLoadMore} status='loading' />);
      await keys('apple', '{End}');
      expect(onLoadMore).not.toHaveBeenCalled();
      rerender(<Fixture onLoadMore={onLoadMore} status='idle' />);
      await userEvent.keyboard('{ArrowDown}');
      expect(onLoadMore).toHaveBeenCalledTimes(1);
      rerender(<Fixture onLoadMore={onLoadMore} status='error' />);
      await userEvent.keyboard('{ArrowDown}');
      expect(onLoadMore).toHaveBeenCalledTimes(2);
      rerender(<Fixture onLoadMore={onLoadMore} status='loading' />);
      rerender(<Fixture onLoadMore={onLoadMore} status='error' />);
      await userEvent.keyboard('{End}');
      expect(onLoadMore).toHaveBeenCalledTimes(3);
    });

    it('a page appended keeps focus on the old last option and asks again only at the new end', async () => {
      const onLoadMore = rs.fn();
      const { rerender } = render(<Fixture onLoadMore={onLoadMore} />);
      await keys('apple', '{End}');
      rerender(<Fixture onLoadMore={onLoadMore} keys={[...KEYS, 'elder', 'fig']} />);
      expect(document.activeElement).toBe(option('date'));
      expect(onLoadMore).toHaveBeenCalledTimes(1);
      await userEvent.keyboard('{End}');
      expect(document.activeElement).toBe(option('fig'));
      expect(onLoadMore).toHaveBeenCalledTimes(2);
    });

    it('data mode: End onto item-999, mounted or not, asks once', async () => {
      const onLoadMore = rs.fn();
      const ITEMS = Array.from({ length: 1000 }, (_, i) => ({ value: `item-${i}` }));
      render(
        <Root aria-label='Items' items={ITEMS} onLoadMore={onLoadMore}>
          {ITEMS.slice(0, 10).map((item, index) => (
            <Item key={item.value} value={item.value} index={index} data-testid={item.value}>
              {item.value}
            </Item>
          ))}
        </Root>,
      );
      act(() => screen.getByTestId('item-0').focus());
      await userEvent.keyboard('{End}');
      expect(onLoadMore).toHaveBeenCalledTimes(1);
    });

    it('aria-busy is on the listbox only while loading', () => {
      const { rerender } = render(<Fixture onLoadMore={rs.fn()} status='loading' />);
      expect(list()).toHaveAttribute('aria-busy', 'true');
      rerender(<Fixture onLoadMore={rs.fn()} status='idle' />);
      expect(list()).not.toHaveAttribute('aria-busy');
      rerender(<Fixture onLoadMore={rs.fn()} status='error' />);
      expect(list()).not.toHaveAttribute('aria-busy');
    });

    it('without the props: no aria-busy, no scroll listener, the same DOM', () => {
      const add = rs.spyOn(HTMLElement.prototype, 'addEventListener');
      try {
        const { container, rerender } = render(<Fixture />);
        const before = container.innerHTML;
        expect(scrollOn(add, list())).toBe(false);
        expect(list()).not.toHaveAttribute('aria-busy');
        rerender(<Fixture onLoadMore={rs.fn()} />);
        expect(scrollOn(add, list())).toBe(true);
        expect(container.innerHTML).toBe(before);
      } finally {
        add.mockRestore();
      }
    });

    it('a listener added with onLoadMore goes when it does', () => {
      const remove = rs.spyOn(HTMLElement.prototype, 'removeEventListener');
      try {
        const onLoadMore = rs.fn();
        const { rerender } = render(<Fixture onLoadMore={onLoadMore} />);
        rerender(<Fixture />);
        expect(scrollOn(remove, list())).toBe(true);
        scrollTo(list(), 200);
        expect(onLoadMore).not.toHaveBeenCalled();
      } finally {
        remove.mockRestore();
      }
    });

    it('announces a page loading and failing politely', () => {
      const announced = rs.fn();
      setAnnouncer(announced);
      try {
        const { rerender } = render(<Fixture onLoadMore={rs.fn()} status='loading' />);
        expect(announced).not.toHaveBeenCalled();
        rerender(<Fixture onLoadMore={rs.fn()} status='idle' />);
        rerender(<Fixture onLoadMore={rs.fn()} status='loading' />);
        rerender(<Fixture onLoadMore={rs.fn()} status='error' />);
        expect(announced.mock.calls).toEqual([
          ['Loading', 'polite'],
          ['Couldn’t load more.', 'polite'],
        ]);
      } finally {
        setAnnouncer(undefined);
      }
    });
  });
});

// B19 probe (R294), titled by its UI SDK 64223f12 commit subject.
describe('UI SDK 64223f12 listbox fixes', () => {
  // 35162ea9, from packages/react/test/command-empty-announced-once.test.tsx. Ours announces no
  // result count, so a list a filter empties leaves the saying to the app's empty part.
  it("read a search with no match once, by the list's empty part", async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    try {
      const { rerender } = render(<Fixture />);
      rerender(<Fixture keys={[]} />);
      await act(() => new Promise(resolve => setTimeout(resolve, 1500)));
      expect(announced).not.toHaveBeenCalled();
    } finally {
      setAnnouncer(undefined);
    }
  });
});

let toggle: (shown: boolean) => void = () => undefined;
function Toggled({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(true);
  // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
  toggle = setShown;
  return shown ? children : null;
}

// L1-18, R348: roving focus takes its order, labels and disabled from the shared listbox engine.
describe('Listbox on the listbox engine', () => {
  it('the order comes from the shared engine', async () => {
    const view = mountMarkup(
      listbox,
      {},
      '<root aria-label="Fruit"><item value="apple">Apple</item><item value="banana">Banana</item><item value="cherry">Cherry</item></root>',
    );
    try {
      await act(() => Promise.resolve());
      expect(view.api.listbox.entries().map(e => e.key)).toEqual(['apple', 'banana', 'cherry']);
      act(() => defined(view.part('item', 'apple'), 'apple').focus());
      await view.keys('ArrowDown');
      expect(document.activeElement).toBe(view.part('item', 'banana'));
    } finally {
      view.unmount();
    }
  });

  // Roving reads the engine's entries as data (R348); these held on the mounted rows before.
  it('an option disabled in place gives up the tab stop, and takes it back', async () => {
    const view = render(<Fixture />);
    await act(() => Promise.resolve());
    expect(stops().map(el => el.textContent)).toEqual(['Apple']);
    view.rerender(<Fixture off={['apple']} />);
    await act(() => Promise.resolve());
    expect(stops().map(el => el.textContent)).toEqual(['Banana']);
    view.rerender(<Fixture />);
    await act(() => Promise.resolve());
    expect(stops().map(el => el.textContent)).toEqual(['Apple']);
  });

  it('typeahead matches the text an option has now', async () => {
    const view = render(<Fixture />);
    await act(() => Promise.resolve());
    view.rerender(
      <Root aria-label='Fruit'>
        <Item value='apple'>Apple</Item>
        <Item value='banana'>Zebra</Item>
      </Root>,
    );
    await act(() => Promise.resolve());
    expect(await keys('apple', 'z')).toHaveTextContent('Zebra');
  });

  it('an option a child removes without the Root rendering passes the tab stop on', async () => {
    render(
      <Root aria-label='Fruit'>
        <Toggled>
          <Item value='apple'>Apple</Item>
        </Toggled>
        <Item value='banana'>Banana</Item>
      </Root>,
    );
    await act(() => Promise.resolve());
    expect(stops().map(el => el.textContent)).toEqual(['Apple']);
    act(() => toggle(false));
    await act(() => Promise.resolve());
    expect(stops().map(el => el.textContent)).toEqual(['Banana']);
    act(() => toggle(true));
    await act(() => Promise.resolve());
    expect(stops().map(el => el.textContent)).toEqual(['Apple']);
  });

  it('an unmounting highlighted option calls no onHighlight and moves no focus', async () => {
    const onHighlight = rs.fn();
    const view = render(
      <>
        <button type='button' data-testid='outside'>
          Outside
        </button>
        <Fixture defaultValue='banana' onHighlight={onHighlight} />
      </>,
    );
    const outside = screen.getByTestId('outside');
    act(() => outside.focus());
    expect(option('banana').tabIndex).toBe(0);
    view.rerender(
      <>
        <button type='button' data-testid='outside'>
          Outside
        </button>
        <Fixture defaultValue='banana' onHighlight={onHighlight} keys={['apple', 'cherry']} />
      </>,
    );
    await act(() => Promise.resolve());
    expect(onHighlight).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(outside);
    expect(stops().map(el => el.textContent)).toEqual(['Apple']);
  });
});
