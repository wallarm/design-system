// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The disabled (and read-only) cases marked UI SDK c0159a7b are its specs', as unit cases; the rest are ours.
import { type ComponentProps, type MouseEvent, StrictMode } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import { createToggleGroupController } from '../../../primitives/toggleGroup/toggleGroupPrimitive';
import { checkPattern, patternProblems } from '../../../testing';
import type { Assignable } from '../../../testing/typeEquals';
import { Item, ItemIcon, Root, useToggleGroupState } from './ToggleGroup';

const KEYS = ['a', 'b', 'c'];

type FixtureProps = ComponentProps<typeof Root> & {
  keys?: string[];
  off?: string[];
  itemProps?: Omit<ComponentProps<typeof Item>, 'value'>;
};

function Fixture({ keys = KEYS, off = [], itemProps, ...props }: FixtureProps) {
  return (
    <Root data-testid='group' aria-label='Format' {...props}>
      {keys.map(key => (
        <Item key={key} value={key} disabled={off.includes(key)} {...itemProps}>
          Item {key}
        </Item>
      ))}
    </Root>
  );
}

const item = (key: string) => screen.getByRole('button', { name: `Item ${key}` });
const items = () => screen.getAllByTestId('group--item');
const stops = () => items().filter(el => el.tabIndex === 0);
const pressed = () =>
  items()
    .filter(el => el.getAttribute('aria-pressed') === 'true')
    .map(el => el.textContent);

async function keys(start: string, sequence: string) {
  act(() => item(start).focus());
  await userEvent.keyboard(sequence);
  return document.activeElement;
}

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
});

describe('ToggleGroup primitive', () => {
  it('passes checkPattern toggle-group: single, not deselectable, multiple, vertical, a disabled item, rtl', async () => {
    const cases: FixtureProps[] = [
      {},
      { defaultValue: 'b' },
      // The stop is pressed and can't unpress: Space/Enter on it rightly do nothing.
      { defaultValue: 'a', deselectable: false },
      { multiple: true, defaultValue: ['a', 'c'] },
      { orientation: 'vertical' },
      { off: ['a'] },
      { dir: 'rtl' },
    ];
    for (const props of cases) {
      const { unmount } = render(<Fixture {...props} />);
      await checkPattern(screen.getByTestId('group'), 'toggle-group', { act });
      unmount();
    }
  });

  it('breaking aria-pressed is reported: a plain button in the group has none', async () => {
    // The kernel's aria-pressed wins over a consumer prop, so the break is a button that isn't an Item.
    render(
      <Root data-testid='group' aria-label='Format'>
        <Item value='a'>Item a</Item>
        <button type='button' tabIndex={-1}>
          Plain
        </button>
      </Root>,
    );
    const problems = await patternProblems(screen.getByTestId('group'), 'toggle-group', { act });
    expect(problems.join('\n')).toMatch(/aria-pressed/);
  });

  it('renders a named role="group" of buttons with aria-pressed and state attributes', () => {
    render(<Fixture defaultValue='b' />);
    const group = screen.getByRole('group', { name: 'Format' });
    expect(group).toBe(screen.getByTestId('group'));
    expect(group).toHaveAttribute('data-slot', 'toggle-group');
    expect(group).toHaveAttribute('data-orientation', 'horizontal');
    // role="group" takes no aria-orientation.
    expect(group).not.toHaveAttribute('aria-orientation');
    expect(item('a').tagName).toBe('BUTTON');
    expect(item('a')).toHaveAttribute('type', 'button');
    expect(item('a')).toHaveAttribute('data-slot', 'toggle-group-item');
    expect(item('a')).toHaveAttribute('aria-pressed', 'false');
    expect(item('a')).not.toHaveAttribute('data-pressed');
    expect(item('a')).not.toHaveAttribute('data-state');
    expect(item('b')).toHaveAttribute('aria-pressed', 'true');
    expect(item('b')).toHaveAttribute('data-pressed', '');
    expect(item('b')).toHaveAttribute('data-orientation', 'horizontal');
    expect(item('b')).not.toHaveAttribute('data-disabled');
  });

  it('single: a press presses only that item, pressing it again clears it', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    expect(pressed()).toEqual([]);
    await userEvent.click(item('a'));
    expect(pressed()).toEqual(['Item a']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'a',
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.click(item('b'));
    expect(pressed()).toEqual(['Item b']);
    await userEvent.click(item('b'));
    expect(pressed()).toEqual([]);
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
    expect(onValueChange).toHaveBeenCalledTimes(3);
  });

  it('single with deselectable false: the pressed item stays pressed', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue='a' deselectable={false} onValueChange={onValueChange} />);
    await userEvent.click(item('a'));
    expect(pressed()).toEqual(['Item a']);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(item('c'));
    expect(pressed()).toEqual(['Item c']);
  });

  it('multiple: each press toggles its item in the array', async () => {
    const onValueChange = rs.fn();
    render(<Fixture multiple defaultValue={['b']} onValueChange={onValueChange} />);
    await userEvent.click(item('a'));
    expect(pressed()).toEqual(['Item a', 'Item b']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['b', 'a'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.click(item('b'));
    expect(pressed()).toEqual(['Item a']);
    expect(onValueChange).toHaveBeenLastCalledWith(['a'], expect.anything());
  });

  it('arrows move focus without pressing, Home/End jump, the ends wrap', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    expect(await keys('a', '{ArrowRight}')).toBe(item('b'));
    expect(await keys('b', '{ArrowLeft}')).toBe(item('a'));
    expect(await keys('a', '{ArrowLeft}')).toBe(item('c'));
    expect(await keys('c', '{ArrowRight}')).toBe(item('a'));
    expect(await keys('b', '{Home}')).toBe(item('a'));
    expect(await keys('a', '{End}')).toBe(item('c'));
    expect(await keys('a', '{ArrowDown}')).toBe(item('a'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(stops()).toEqual([item('a')]);
  });

  it('loop false clamps at the ends', async () => {
    render(<Fixture loop={false} />);
    expect(await keys('a', '{ArrowLeft}')).toBe(item('a'));
    expect(await keys('c', '{ArrowRight}')).toBe(item('c'));
  });

  it('vertical orientation uses Up/Down and marks every part', async () => {
    render(<Fixture orientation='vertical' />);
    expect(screen.getByTestId('group')).toHaveAttribute('data-orientation', 'vertical');
    for (const el of items()) expect(el).toHaveAttribute('data-orientation', 'vertical');
    expect(await keys('a', '{ArrowRight}')).toBe(item('a'));
    expect(await keys('a', '{ArrowDown}')).toBe(item('b'));
    expect(await keys('b', '{ArrowUp}')).toBe(item('a'));
  });

  it('rtl swaps the horizontal arrows', async () => {
    render(<Fixture dir='rtl' />);
    expect(await keys('a', '{ArrowLeft}')).toBe(item('b'));
    expect(await keys('b', '{ArrowRight}')).toBe(item('a'));
  });

  it('Enter and Space toggle the focused item', async () => {
    const onValueChange = rs.fn();
    render(<Fixture multiple onValueChange={onValueChange} />);
    await keys('b', '{Enter}');
    expect(pressed()).toEqual(['Item b']);
    await userEvent.keyboard(' ');
    expect(pressed()).toEqual([]);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('the tab stop is the first key of the value, else the first enabled item', async () => {
    // The value's order, not the items' (Radix takes the first pressed item in the DOM).
    const { unmount } = render(<Fixture multiple defaultValue={['c', 'b']} />);
    expect(stops()).toEqual([item('c')]);
    await userEvent.tab();
    expect(item('c')).toHaveFocus();
    unmount();
    render(<Fixture off={['a']} />);
    expect(stops()).toEqual([item('b')]);
  });

  it('Tab back into the group lands on the item focused last', async () => {
    render(
      <>
        <Fixture defaultValue='a' />
        <button type='button'>After</button>
      </>,
    );
    expect(await keys('a', '{ArrowRight}')).toBe(item('b'));
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(item('b')).toHaveFocus();
  });

  it('pressing the focused item keeps the tab stop on it, and Shift+Tab back returns to it', async () => {
    const cases: FixtureProps[] = [
      { defaultValue: 'c' },
      { multiple: true, defaultValue: ['b', 'c'] },
    ];
    for (const props of cases) {
      const start = props.multiple ? 'b' : 'c';
      const { unmount } = render(
        <>
          <Fixture {...props} />
          <button type='button'>After</button>
        </>,
      );
      expect(await keys(start, ' ')).toBe(item(start));
      expect(stops()).toEqual([item(start)]);
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      await userEvent.tab({ shift: true });
      expect(item(start)).toHaveFocus();
      unmount();
    }
  });

  it('first render already has one tab stop on the pressed item', () => {
    const html = document.createElement('div');
    html.innerHTML = renderToString(<Fixture defaultValue='b' />);
    const serverStops = [...html.querySelectorAll('button[tabindex="0"]')];
    expect(serverStops.map(el => el.textContent)).toEqual(['Item b']);
  });

  it('a natively disabled item (focusableWhenDisabled false) is skipped by arrows, not pressable, and marked', async () => {
    const onValueChange = rs.fn();
    render(<Fixture off={['b']} focusableWhenDisabled={false} onValueChange={onValueChange} />);
    expect(item('b')).toBeDisabled();
    expect(item('b')).toHaveAttribute('data-disabled', '');
    expect(await keys('a', '{ArrowRight}')).toBe(item('c'));
    await userEvent.click(item('b'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(pressed()).toEqual([]);
  });

  it('every item natively disabled: no tab stop, keys do nothing, no error', async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <Fixture
          off={KEYS}
          focusableWhenDisabled={false}
          defaultValue='a'
          onValueChange={onValueChange}
        />
        <button type='button'>After</button>
      </>,
    );
    expect(stops()).toEqual([]);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{End}{Enter} ');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(pressed()).toEqual(['Item a']);
  });

  it('a disabled Root disables every item natively (focusableWhenDisabled false) and marks the group', async () => {
    const onValueChange = rs.fn();
    render(<Fixture disabled focusableWhenDisabled={false} onValueChange={onValueChange} />);
    expect(screen.getByTestId('group')).toHaveAttribute('data-disabled', '');
    for (const el of items()) {
      expect(el).toBeDisabled();
      expect(el).toHaveAttribute('data-disabled', '');
    }
    expect(stops()).toEqual([]);
    await userEvent.click(item('a'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // UI SDK c0159a7b, tests/specs/toggle.group.spec.ts "a disabled toggle can't be pressed" and "a
  // disabled group presses nothing", with the group's `focusableWhenDisabled: true` (toggle-group.ts).
  it("a disabled toggle stays focusable with aria-disabled and can't be pressed", async () => {
    const onValueChange = rs.fn();
    render(<Fixture off={['b']} onValueChange={onValueChange} />);
    expect(item('b')).not.toBeDisabled();
    expect(item('b')).toHaveAttribute('aria-disabled', 'true');
    expect(item('b')).toHaveAttribute('data-disabled', '');
    expect(await keys('a', '{ArrowRight}')).toBe(item('b'));
    await userEvent.keyboard('{Enter} ');
    await userEvent.click(item('b'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(pressed()).toEqual([]);
  });

  it('a disabled group keeps its tab stop and presses nothing', async () => {
    const onValueChange = rs.fn();
    render(<Fixture disabled defaultValue='b' onValueChange={onValueChange} />);
    for (const el of items()) expect(el).toHaveAttribute('aria-disabled', 'true');
    // As UI SDK: in a disabled group every toggle stays focusable, so the first one takes Tab.
    expect(stops()).toEqual([item('a')]);
    await userEvent.tab();
    expect(item('a')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight} ');
    await userEvent.click(item('a'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(pressed()).toEqual(['Item b']);
  });

  it('controlled value stays when the consumer ignores the change; cancel() vetoes it uncontrolled', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(<Fixture value='a' onValueChange={onValueChange} />);
    await userEvent.click(item('b'));
    expect(onValueChange).toHaveBeenCalledWith('b', expect.anything());
    expect(pressed()).toEqual(['Item a']);
    unmount();
    const veto = rs.fn((_value: unknown, details: { cancel(): void }) => details.cancel());
    render(<Fixture defaultValue='a' onValueChange={veto} />);
    await userEvent.click(item('b'));
    expect(veto).toHaveBeenCalledTimes(1);
    expect(pressed()).toEqual(['Item a']);
  });

  it('a value that names no item: no crash, the first enabled item is the tab stop, value kept', async () => {
    const onValueChange = rs.fn();
    render(<Fixture value='missing' off={['a']} onValueChange={onValueChange} />);
    expect(pressed()).toEqual([]);
    expect(stops()).toEqual([item('b')]);
    await userEvent.tab();
    expect(item('b')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('removing the focused, pressed item keeps the value and moves focus to the new stop', async () => {
    const onValueChange = rs.fn();
    const tree = (list: string[]) => (
      <Fixture keys={list} value='b' off={['a']} onValueChange={onValueChange} />
    );
    const { rerender } = render(tree(KEYS));
    act(() => item('b').focus());
    rerender(tree(['a', 'c']));
    await act(() => Promise.resolve());
    expect(stops()).toEqual([item('c')]);
    expect(item('c')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(tree(KEYS));
    expect(pressed()).toEqual(['Item b']);
  });

  it('StrictMode keeps one tab stop and single change calls', async () => {
    const onValueChange = rs.fn();
    render(
      <StrictMode>
        <Fixture onValueChange={onValueChange} />
      </StrictMode>,
    );
    expect(stops()).toEqual([item('a')]);
    await userEvent.click(item('b'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(await keys('b', '{ArrowRight}')).toBe(item('c'));
    expect(stops()).toEqual([item('c')]);
  });

  it('consumer preventDefault on click cancels the press; onClick and onFocus compose', async () => {
    const onClick = rs.fn((event: MouseEvent) => event.preventDefault());
    const onFocus = rs.fn();
    render(<Fixture itemProps={{ onClick, onFocus }} />);
    await userEvent.click(item('b'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(pressed()).toEqual([]);
  });

  it('cascades data-testid: group, group--item', () => {
    render(<Fixture />);
    expect(screen.getAllByTestId('group--item')).toEqual(screen.getAllByRole('button'));
  });

  it('forwards data-analytics-id and data-analytics-props to the item button', async () => {
    const captured = captureAnalyticsClicks();
    const payload = '{"mark":"b"}';
    render(
      <Root data-testid='group' aria-label='Format'>
        <Item value='a'>Item a</Item>
        <Item value='b' data-analytics-id='MARK_B' data-analytics-props={payload}>
          Item b
        </Item>
      </Root>,
    );
    expect(item('b')).toHaveAttribute('data-analytics-props', payload);
    await userEvent.click(item('b'));
    expect(captured).toHaveBeenCalledWith('MARK_B', payload);
    expect(screen.getByTestId('group')).not.toHaveAttribute('data-analytics-id');
  });

  it('asChild item renders the consumer element with toggle semantics', async () => {
    render(
      <Root aria-label='Format'>
        <Item value='a' asChild>
          <span>Item a</span>
        </Item>
      </Root>,
    );
    const el = screen.getByText('Item a');
    expect(el.tagName).toBe('SPAN');
    expect(el).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(el);
    expect(el).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps options and zag attributes off the DOM', () => {
    render(<Fixture multiple loop={false} defaultValue={['a']} orientation='horizontal' />);
    const root = screen.getByTestId('group');
    expect(root.querySelectorAll('[data-scope], [data-part]')).toHaveLength(0);
    for (const attr of ['multiple', 'loop', 'deselectable', 'orientation', 'value', 'disabled']) {
      expect(root).not.toHaveAttribute(attr);
    }
  });

  it('useToggleGroupState reads the pressed keys of the nearest Root', async () => {
    function Count() {
      const value = useToggleGroupState(state => JSON.stringify(state.value));
      return <output>{value}</output>;
    }
    render(
      <Root aria-label='Format' multiple defaultValue={['a']}>
        <Item value='a'>Item a</Item>
        <Item value='b'>Item b</Item>
        <Count />
      </Root>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('["a"]');
    await userEvent.click(item('b'));
    expect(screen.getByRole('status')).toHaveTextContent('["a","b"]');
  });

  it('types the value by multiple and requires an item value', () => {
    type RootProps = ComponentProps<typeof Root>;
    const itemNeedsValue: Assignable<{ children: string }, ComponentProps<typeof Item>> = false;
    const multipleTakesArray: Assignable<{ multiple: true; defaultValue: 'a' }, RootProps> = false;
    const deselectableSingleOnly: Assignable<{ multiple: true; deselectable: true }, RootProps> =
      false;
    expect([itemNeedsValue, multipleTakesArray, deselectableSingleOnly]).toEqual([
      false,
      false,
      false,
    ]);
    // What an untyped caller may pass anyway.
    const item: ComponentProps<typeof Item> = { value: 'a', children: 'Item a' };
    Reflect.deleteProperty(item, 'value');
    const stringValue: RootProps = { 'aria-label': 'Multiple', multiple: true };
    Reflect.set(stringValue, 'defaultValue', 'a');
    const deselectable: RootProps = { 'aria-label': 'Multiple', multiple: true };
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
    expect(screen.getAllByRole('group')).toHaveLength(4);
  });
});

// UI SDK c0159a7b: packages/react/test/toggle-group-controller-values.test.tsx and the group cases of
// packages/core/test/toggle.test.ts, on our value shape (`string | null`, `string[]` with multiple).
describe('ToggleGroup controller', () => {
  it('toggle presses no value that no toggle has', () => {
    const controller = createToggleGroupController();
    render(<Fixture controller={controller} defaultValue='a' deselectable={false} />);
    let changed: boolean | undefined;
    act(() => {
      changed = controller.toggle('nope');
    });
    expect(changed).toBe(false);
    expect(controller.getValue()).toBe('a');
    act(() => {
      controller.toggle('c');
    });
    expect(pressed()).toEqual(['Item c']);
  });

  it('deselectable={false} keeps the pressed toggle pressed', () => {
    const controller = createToggleGroupController();
    render(<Fixture controller={controller} defaultValue='a' deselectable={false} />);
    expect(controller.toggle('a')).toBe(false);
    expect(controller.getValue()).toBe('a');
  });

  it('a disabled group and a disabled item refuse it', () => {
    const controller = createToggleGroupController();
    const { rerender } = render(<Fixture controller={controller} off={['b']} />);
    expect(controller.toggle('b')).toBe(false);
    rerender(<Fixture controller={controller} disabled />);
    expect(controller.toggle('a')).toBe(false);
  });

  it('writes report reason imperative; setValue keeps each value once; isPressed reads it', () => {
    const controller = createToggleGroupController();
    const onValueChange = rs.fn();
    render(<Fixture controller={controller} multiple onValueChange={onValueChange} />);
    act(() => {
      controller.setValue(['c', 'a', 'c']);
    });
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['c', 'a'],
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(controller.isPressed('a')).toBe(true);
    act(() => {
      controller.toggle('a');
    });
    expect(controller.getValue()).toEqual(['c']);
  });

  it('focus moves to an item, or to the tab stop', () => {
    const controller = createToggleGroupController();
    render(<Fixture controller={controller} defaultValue='b' />);
    act(() => controller.focus());
    expect(item('b')).toHaveFocus();
    act(() => controller.focus('c'));
    expect(item('c')).toHaveFocus();
  });

  it('an item icon is hidden and marks its item and the group', async () => {
    render(
      <Root aria-label='Align' data-testid='group'>
        <Item value='left' aria-label='Left'>
          <ItemIcon data-testid='icon'>←</ItemIcon>
        </Item>
      </Root>,
    );
    await act(async () => {
      // The icon finds its item a microtask after it binds.
    });
    expect(screen.getByTestId('icon')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Left' })).toHaveAttribute('data-has-icon', '');
    expect(screen.getByTestId('group')).toHaveAttribute('data-has-icons', '');
  });
});
