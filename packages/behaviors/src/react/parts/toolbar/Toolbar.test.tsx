// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The disabled (and read-only) cases marked UI SDK c0159a7b are its specs', as unit cases; the rest are ours.
import { type ComponentProps, StrictMode } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { checkPattern, patternProblems } from '../../../testing';
import { queryAll } from '../../../tests/dom';
import { Item as ToggleItem, Root as ToggleRoot } from '../toggleGroup/ToggleGroup';
import { Item, Root, Separator, useToolbarState } from './Toolbar';

const KEYS = ['a', 'b', 'c'];

type FixtureProps = ComponentProps<typeof Root> & {
  keys?: string[];
  off?: string[];
  itemProps?: ComponentProps<typeof Item>;
};

function Fixture({ keys = KEYS, off = [], itemProps, ...props }: FixtureProps) {
  return (
    <Root data-testid='bar' aria-label='Editor' {...props}>
      {keys.map(key => (
        <Item key={key} type='button' disabled={off.includes(key)} {...itemProps}>
          Item {key}
        </Item>
      ))}
    </Root>
  );
}

// A toolbar with a nested toggle group that joins its roving: the toggle items are toolbar items.
// `focusableWhenDisabled` reaches the toggle group too.
function Nested({ off = [], ...props }: ComponentProps<typeof Root> & { off?: string[] }) {
  return (
    <Root data-testid='bar' aria-label='Editor' {...props}>
      <Item type='button'>Cut</Item>
      <Separator />
      <ToggleRoot
        aria-label='Style'
        multiple
        rovingFocus={false}
        focusableWhenDisabled={props.focusableWhenDisabled}
        data-testid='style'
      >
        {['bold', 'italic'].map(key => (
          <Item key={key} value={key} asChild disabled={off.includes(key)}>
            <ToggleItem value={key} disabled={off.includes(key)}>
              {key}
            </ToggleItem>
          </Item>
        ))}
      </ToggleRoot>
      <Item asChild>
        <a href='#help'>Help</a>
      </Item>
    </Root>
  );
}

const control = (name: string) =>
  screen.queryByRole('button', { name }) ?? screen.getByRole('link', { name });
const item = (key: string) => control(`Item ${key}`);
const all = () => queryAll(screen.getByTestId('bar'), 'button, a', HTMLElement);
const stops = () => all().filter(el => el.tabIndex === 0);

async function keys(start: HTMLElement, sequence: string) {
  act(() => start.focus());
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

describe('Toolbar primitive', () => {
  it('passes checkPattern toolbar: horizontal, vertical, a disabled item, rtl, no loop, nested toggle group', async () => {
    const cases = [
      <Fixture key='h' />,
      <Fixture key='v' orientation='vertical' />,
      <Fixture key='off' off={['a']} />,
      <Fixture key='rtl' dir='rtl' />,
      <Fixture key='clamp' loop={false} />,
      <Nested key='nested' />,
      <Nested key='nested-off' off={['bold']} />,
    ];
    for (const tree of cases) {
      const { unmount } = render(tree);
      await checkPattern(screen.getByTestId('bar'), 'toolbar', { act });
      unmount();
    }
  });

  it('breaking the single tab stop is reported: a plain button in the toolbar keeps Tab', async () => {
    // The kernel's tabIndex wins over a consumer prop, so the break is a control that isn't an Item.
    render(
      <Root data-testid='bar' aria-label='Editor'>
        <Item type='button'>Item a</Item>
        <button type='button'>Plain</button>
      </Root>,
    );
    const problems = await patternProblems(screen.getByTestId('bar'), 'toolbar', { act });
    expect(problems.join('\n')).toMatch(/2 tab stops/);
  });

  it('breaking the name is reported: two toolbars on the page, one has no name', async () => {
    render(
      <>
        <Fixture />
        <Root data-testid='second'>
          <Item type='button'>Item x</Item>
        </Root>
      </>,
    );
    const problems = await patternProblems(screen.getByTestId('second'), 'toolbar', { act });
    expect(problems.join('\n')).toMatch(/name/);
  });

  it('renders role="toolbar" with orientation, items and a separator across it', () => {
    render(
      <Root data-testid='bar' aria-label='Editor'>
        <Item type='button'>Item a</Item>
        <Separator />
        <Item type='button'>Item b</Item>
      </Root>,
    );
    const bar = screen.getByRole('toolbar', { name: 'Editor' });
    expect(bar).toBe(screen.getByTestId('bar'));
    expect(bar).toHaveAttribute('data-slot', 'toolbar');
    expect(bar).toHaveAttribute('aria-orientation', 'horizontal');
    expect(bar).toHaveAttribute('data-orientation', 'horizontal');
    expect(bar).not.toHaveAttribute('data-disabled');
    expect(item('a')).toHaveAttribute('data-slot', 'toolbar-item');
    expect(item('a')).toHaveAttribute('data-orientation', 'horizontal');
    expect(item('a')).not.toHaveAttribute('data-disabled');
    const separator = screen.getByRole('separator');
    expect(separator).toHaveAttribute('data-slot', 'toolbar-separator');
    expect(separator).toHaveAttribute('aria-orientation', 'vertical');
    expect(separator).toHaveAttribute('data-orientation', 'vertical');
  });

  it('a vertical toolbar uses Up/Down and lays its separators across', async () => {
    render(
      <Root data-testid='bar' aria-label='Editor' orientation='vertical'>
        <Item type='button'>Item a</Item>
        <Separator />
        <Item type='button'>Item b</Item>
      </Root>,
    );
    expect(screen.getByRole('toolbar')).toHaveAttribute('aria-orientation', 'vertical');
    expect(item('a')).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
    expect(await keys(item('a'), '{ArrowRight}')).toBe(item('a'));
    expect(await keys(item('a'), '{ArrowDown}')).toBe(item('b'));
    expect(await keys(item('b'), '{ArrowUp}')).toBe(item('a'));
  });

  it('arrows move focus, Home/End jump, the ends wrap; nothing is pressed', async () => {
    const onClick = rs.fn();
    render(<Fixture itemProps={{ onClick }} />);
    expect(await keys(item('a'), '{ArrowRight}')).toBe(item('b'));
    expect(await keys(item('b'), '{ArrowLeft}')).toBe(item('a'));
    expect(await keys(item('a'), '{ArrowLeft}')).toBe(item('c'));
    expect(await keys(item('c'), '{ArrowRight}')).toBe(item('a'));
    expect(await keys(item('b'), '{Home}')).toBe(item('a'));
    expect(await keys(item('a'), '{End}')).toBe(item('c'));
    expect(await keys(item('a'), '{ArrowDown}')).toBe(item('a'));
    expect(onClick).not.toHaveBeenCalled();
    expect(stops()).toEqual([item('a')]);
  });

  it('loop false clamps at the ends', async () => {
    render(<Fixture loop={false} />);
    expect(await keys(item('a'), '{ArrowLeft}')).toBe(item('a'));
    expect(await keys(item('c'), '{ArrowRight}')).toBe(item('c'));
  });

  it('rtl swaps the horizontal arrows', async () => {
    render(<Fixture dir='rtl' />);
    expect(await keys(item('a'), '{ArrowLeft}')).toBe(item('b'));
    expect(await keys(item('b'), '{ArrowRight}')).toBe(item('a'));
  });

  it('Enter and Space click the focused button (native), arrows do not', async () => {
    const onClick = rs.fn();
    render(<Fixture itemProps={{ onClick }} />);
    await keys(item('b'), '{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('the first enabled item is the tab stop; Tab back lands on the item focused last', async () => {
    render(
      <>
        <Fixture off={['a']} />
        <button type='button'>After</button>
      </>,
    );
    expect(stops()).toEqual([item('b')]);
    await userEvent.tab();
    expect(item('b')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(item('c')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(item('c')).toHaveFocus();
  });

  it('a clicked item takes the tab stop', async () => {
    render(<Fixture />);
    await userEvent.click(item('c'));
    expect(stops()).toEqual([item('c')]);
  });

  it('a natively disabled item (focusableWhenDisabled false) is skipped by arrows and marked', async () => {
    render(<Fixture off={['b']} focusableWhenDisabled={false} />);
    expect(item('b')).toBeDisabled();
    expect(item('b')).toHaveAttribute('data-disabled', '');
    expect(await keys(item('a'), '{ArrowRight}')).toBe(item('c'));
  });

  it('every item natively disabled: no tab stop, keys do nothing, no error', async () => {
    const onClick = rs.fn();
    render(
      <>
        <Fixture off={KEYS} focusableWhenDisabled={false} itemProps={{ onClick }} />
        <button type='button'>After</button>
      </>,
    );
    expect(stops()).toEqual([]);
    await checkPattern(screen.getByTestId('bar'), 'toolbar', { act });
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{End}{Enter} ');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('a disabled Root disables every item natively (focusableWhenDisabled false), nested toggle items too, and marks the toolbar', async () => {
    render(<Nested disabled focusableWhenDisabled={false} />);
    expect(screen.getByTestId('bar')).toHaveAttribute('data-disabled', '');
    for (const el of all().filter(el => el.tagName === 'BUTTON')) expect(el).toBeDisabled();
    expect(control('Help')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(control('bold'));
    expect(control('bold')).toHaveAttribute('aria-pressed', 'false');
    await checkPattern(screen.getByTestId('bar'), 'toolbar', { act });
  });

  it('a natively disabled link does not navigate; its onClick still runs (it runs before the slot)', async () => {
    const onClick = rs.fn((event: { defaultPrevented: boolean }) => event.defaultPrevented);
    render(
      <Root data-testid='bar' aria-label='Editor' disabled focusableWhenDisabled={false}>
        <Item asChild onClick={onClick}>
          <a href='#help'>Help</a>
        </Item>
      </Root>,
    );
    const seen: boolean[] = [];
    const listener = (event: Event) => seen.push(event.defaultPrevented);
    document.addEventListener('click', listener);
    await userEvent.click(control('Help'));
    document.removeEventListener('click', listener);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(seen).toEqual([true]);
  });

  // UI SDK c0159a7b, tests/specs/toolbar.spec.ts and packages/core/test/toolbar-disabled.test.ts.
  it("a disabled button stays reachable, says it's disabled and does nothing", async () => {
    const onClick = rs.fn();
    render(<Fixture off={['b']} itemProps={{ onClick }} />);
    expect(item('b')).not.toBeDisabled();
    expect(item('b')).toHaveAttribute('aria-disabled', 'true');
    expect(item('b')).toHaveAttribute('data-disabled', '');
    expect(await keys(item('a'), '{ArrowRight}')).toBe(item('b'));
    await userEvent.keyboard('{Enter} ');
    await userEvent.click(item('b'));
    expect(onClick).not.toHaveBeenCalled();
    expect(await keys(item('b'), '{ArrowRight}')).toBe(item('c'));
  });

  // UI SDK `refuse`: a component rendered through a disabled item (a menu trigger) hears no
  // press or using key, but the arrows still move past it.
  it('a disabled item that keeps focus refuses presses and keys, and the arrows still move', async () => {
    const onKeyDown = rs.fn();
    const onPointerDown = rs.fn();
    render(<Fixture off={['b']} itemProps={{ onKeyDown, onPointerDown }} />);
    expect(await keys(item('b'), '{ArrowDown}{Enter}')).toBe(item('b'));
    await userEvent.click(item('b'));
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(onPointerDown).not.toHaveBeenCalled();
    expect(item('b')).toHaveFocus();
    expect(await keys(item('b'), '{ArrowRight}')).toBe(item('c'));
    expect(await keys(item('b'), '{Home}')).toBe(item('a'));
  });

  it("a disabled toolbar keeps one tab stop, and every item says it's disabled", async () => {
    const onClick = rs.fn();
    render(
      <>
        <button type='button'>Before</button>
        <Nested disabled />
        <button type='button'>After</button>
      </>,
    );
    act(() => screen.getByRole('button', { name: 'Before' }).focus());
    await userEvent.tab();
    expect(control('Cut')).toHaveFocus();
    for (const el of all()) expect(el).toHaveAttribute('aria-disabled', 'true');
    control('Help').addEventListener('click', onClick);
    await userEvent.keyboard(' ');
    expect(await keys(control('Cut'), '{ArrowRight}')).toBe(control('bold'));
    await userEvent.keyboard(' ');
    expect(control('bold')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(control('Help'));
    expect(onClick).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('a button that becomes disabled and unfocusable hands the tab stop to the next one', () => {
    const tree = (props: ComponentProps<typeof Item>) => (
      <Root aria-label='Editor' data-testid='bar'>
        <Item type='button' {...props}>
          Item a
        </Item>
        <Item type='button'>Item b</Item>
      </Root>
    );
    const { rerender } = render(tree({}));
    expect(stops()).toEqual([item('a')]);
    rerender(tree({ disabled: true, focusableWhenDisabled: false }));
    expect(stops()).toEqual([item('b')]);
  });

  it('removing the focused item moves focus to the new stop', async () => {
    const tree = (list: string[]) => <Fixture keys={list} />;
    const { rerender } = render(tree(KEYS));
    act(() => item('b').focus());
    rerender(tree(['a', 'c']));
    await act(() => Promise.resolve());
    expect(stops()).toHaveLength(1);
    expect(document.activeElement).toBe(stops()[0]);
  });

  it('StrictMode keeps one tab stop', async () => {
    render(
      <StrictMode>
        <Fixture />
      </StrictMode>,
    );
    expect(stops()).toEqual([item('a')]);
    expect(await keys(item('a'), '{ArrowRight}')).toBe(item('b'));
    expect(stops()).toEqual([item('b')]);
  });

  it('cascades data-testid: bar, bar--item, bar--separator', () => {
    render(
      <Root data-testid='bar' aria-label='Editor'>
        <Item type='button'>Item a</Item>
        <Separator />
      </Root>,
    );
    expect(screen.getByTestId('bar--item')).toBe(item('a'));
    expect(screen.getByTestId('bar--separator')).toBe(screen.getByRole('separator'));
  });

  it('forwards data-analytics-id and data-analytics-props to the item; onClick and onKeyDown compose', async () => {
    const captured = captureAnalyticsClicks();
    const onKeyDown = rs.fn();
    const payload = '{"action":"cut"}';
    render(
      <Root data-testid='bar' aria-label='Editor'>
        <Item type='button' data-analytics-id='CUT' data-analytics-props={payload}>
          Item a
        </Item>
        <Item type='button' onKeyDown={onKeyDown}>
          Item b
        </Item>
      </Root>,
    );
    await userEvent.click(item('a'));
    expect(captured).toHaveBeenCalledWith('CUT', payload);
    expect(screen.getByTestId('bar')).not.toHaveAttribute('data-analytics-id');
    expect(await keys(item('b'), '{ArrowRight}')).toBe(item('a'));
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it('asChild item: a link joins the roving', async () => {
    render(
      <Root data-testid='bar' aria-label='Editor'>
        <Item type='button'>Item a</Item>
        <Item asChild>
          <a href='#b'>Item b</a>
        </Item>
      </Root>,
    );
    expect(item('b').tagName).toBe('A');
    expect(item('b').tabIndex).toBe(-1);
    expect(await keys(item('a'), '{ArrowRight}')).toBe(item('b'));
  });

  it('keeps options and zag attributes off the DOM', () => {
    render(<Fixture loop={false} orientation='horizontal' disabled={false} />);
    const bar = screen.getByTestId('bar');
    expect(bar.querySelectorAll('[data-scope], [data-part]')).toHaveLength(0);
    for (const attr of ['loop', 'orientation', 'disabled']) expect(bar).not.toHaveAttribute(attr);
    for (const el of all()) expect(el).not.toHaveAttribute('value');
  });

  it('useToolbarState reads the orientation of the nearest Root', () => {
    function Orientation() {
      return <output>{useToolbarState(state => state.orientation)}</output>;
    }
    render(
      <Root aria-label='Editor' orientation='vertical'>
        <Orientation />
      </Root>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('vertical');
  });
});

describe('Toolbar primitive with a nested toggle group', () => {
  it('one tab stop for the whole toolbar; arrows cross into and out of the group', async () => {
    render(<Nested />);
    expect(stops()).toEqual([control('Cut')]);
    expect(await keys(control('Cut'), '{ArrowRight}')).toBe(control('bold'));
    expect(stops()).toEqual([control('bold')]);
    expect(await keys(control('bold'), '{ArrowRight}')).toBe(control('italic'));
    expect(await keys(control('italic'), '{ArrowRight}')).toBe(control('Help'));
    expect(await keys(control('Help'), '{ArrowRight}')).toBe(control('Cut'));
    expect(await keys(control('Cut'), '{End}')).toBe(control('Help'));
  });

  it('the toggle items keep their semantics and press on Space/Enter', async () => {
    render(<Nested />);
    const bold = control('bold');
    expect(bold).toHaveAttribute('data-slot', 'toggle-group-item');
    expect(bold).toHaveAttribute('aria-pressed', 'false');
    await keys(bold, ' ');
    expect(bold).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{Enter}');
    expect(bold).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(control('italic'));
    expect(control('italic')).toHaveAttribute('aria-pressed', 'true');
    expect(stops()).toEqual([control('italic')]);
  });

  it('a natively disabled toggle item is skipped by the toolbar arrows', async () => {
    render(<Nested off={['bold']} focusableWhenDisabled={false} />);
    expect(await keys(control('Cut'), '{ArrowRight}')).toBe(control('italic'));
  });

  it('a toggle group with rovingFocus false alone has no roving of its own', async () => {
    render(
      <ToggleRoot aria-label='Style' rovingFocus={false}>
        <ToggleItem value='a'>A</ToggleItem>
        <ToggleItem value='b'>B</ToggleItem>
      </ToggleRoot>,
    );
    for (const el of screen.getAllByRole('button')) expect(el).not.toHaveAttribute('tabindex');
    expect(await keys(control('A'), '{ArrowRight}')).toBe(control('A'));
    await userEvent.click(control('B'));
    expect(control('B')).toHaveAttribute('aria-pressed', 'true');
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 toolbar fix, titled by its commit subject.
describe('UI SDK 64223f12 toolbar fixes', () => {
  // d6174a54, from tests/specs/toolbar.spec.ts. Ours has no toggle scope a toggle binds into: a
  // toggle item wrapped by `Item asChild` is the toolbar item, so it stands in for UI SDK's
  // ToolbarButton rendering a Toggle.
  it('keep one tab stop for a toolbar button that renders a toggle', async () => {
    render(
      <>
        <Nested />
        <button type='button'>After</button>
      </>,
    );
    expect(await keys(control('Help'), '{ArrowLeft}')).toBe(control('italic'));
    await userEvent.keyboard(' ');
    expect(control('italic')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(control('italic')).toHaveFocus();
    expect(stops()).toEqual([control('italic')]);
  });
});
