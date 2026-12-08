// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The hidden-tab case is UI SDK's (tests/specs/tabs.spec.ts, 8636bcf7), as a unit case, and so
// are the 'UI SDK c0159a7b disabled and default tabs' cases (tests/specs/tabs.spec.ts,
// tabs.enhancements.spec.ts, packages/core/test/tabs-streamed-default.test.ts); the rest are ours.
import {
  Activity,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  StrictMode,
  useState,
} from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { checkPattern, patternProblems } from '../../../testing';
import { Content, Indicator, List, Root, Trigger } from './Tabs';

type FixtureProps = ComponentProps<typeof Root> & {
  'aria-label'?: string;
  disabled?: string[];
  triggerProps?: Omit<ComponentProps<typeof Trigger>, 'value'>;
};

function Fixture({
  'aria-label': label = 'Sections',
  disabled = [],
  triggerProps,
  defaultValue = 'a',
  ...props
}: FixtureProps) {
  return (
    <Root data-testid='tabs' defaultValue={defaultValue} {...props}>
      <List aria-label={label}>
        {['a', 'b', 'c'].map(key => (
          <Trigger key={key} value={key} disabled={disabled.includes(key)} {...triggerProps}>
            Tab {key}
          </Trigger>
        ))}
      </List>
      {['a', 'b', 'c'].map(key => (
        <Content key={key} value={key}>
          Panel {key}
        </Content>
      ))}
    </Root>
  );
}

// Uncompiled, so the inline ref is a new callback each render and re-binds the trigger in the
// same commit as the `disabled` change.
function InlineRef({ disabled }: { disabled: boolean }) {
  'use no memo';
  return (
    <Root value={null}>
      <List aria-label='Sections'>
        <Trigger value='a' disabled={disabled} ref={() => undefined}>
          Tab a
        </Trigger>
        <Trigger value='b'>Tab b</Trigger>
      </List>
    </Root>
  );
}

const tab = (key: string) => screen.getByRole('tab', { name: `Tab ${key}` });
const stops = () => screen.getAllByRole('tab').filter(el => el.tabIndex === 0);
const selected = () =>
  screen
    .getAllByRole('tab')
    .filter(el => el.getAttribute('aria-selected') === 'true')
    .map(el => el.textContent);
const shown = () => screen.queryAllByRole('tabpanel').map(el => el.textContent);

async function press(start: string, keys: string) {
  act(() => tab(start).focus());
  await userEvent.keyboard(keys);
  return document.activeElement;
}

// How an analytics SDK resolves a click: the closest data-analytics-id from the target.
const listeners: ((event: Event) => void)[] = [];
function captureAnalyticsClicks() {
  const captured = rs.fn();
  const listener = (event: Event) => {
    const target = (event.target as Element).closest('[data-analytics-id]');
    if (target)
      captured(
        target.getAttribute('data-analytics-id'),
        target.getAttribute('data-analytics-props'),
      );
  };
  document.addEventListener('click', listener, true);
  listeners.push(listener);
  return captured;
}
afterEach(() => {
  for (const listener of listeners.splice(0)) document.removeEventListener('click', listener, true);
});

describe('Tabs primitive', () => {
  it('passes checkPattern tabs', async () => {
    render(<Fixture aria-label='Sections' />);
    // checkPattern dispatches raw DOM events, so React's updates need act around each key.
    await checkPattern(screen.getByTestId('tabs'), 'tabs', { act });
  });

  it('breaking aria-labelledby on a panel is reported', async () => {
    render(
      <Root data-testid='tabs' defaultValue='a'>
        <List aria-label='Sections'>
          <Trigger value='a'>Tab a</Trigger>
          <Trigger value='b'>Tab b</Trigger>
        </List>
        <Content value='a' aria-labelledby='nowhere'>
          Panel a
        </Content>
        <Content value='b'>Panel b</Content>
      </Root>,
    );
    const problems = await patternProblems(screen.getByTestId('tabs'), 'tabs', { act });
    expect(problems.join('\n')).toMatch(/is labelled by its tab/);
  });

  it('marks every part with data-orientation and the panels with data-state', () => {
    const { rerender } = render(<Fixture />);
    const parts = () => [
      screen.getByTestId('tabs'),
      screen.getByRole('tablist'),
      ...screen.getAllByRole('tab'),
      ...screen.getAllByTestId('tabs--content'),
    ];
    for (const el of parts()) expect(el).toHaveAttribute('data-orientation', 'horizontal');
    const [a, b] = screen.getAllByTestId('tabs--content');
    expect(a).toHaveAttribute('data-state', 'open');
    expect(a).toHaveAttribute('data-selected', '');
    expect(b).toHaveAttribute('data-state', 'closed');
    expect(b).not.toHaveAttribute('data-selected');
    rerender(<Fixture orientation='vertical' />);
    for (const el of parts()) expect(el).toHaveAttribute('data-orientation', 'vertical');
  });

  it('nothing selected (value null): the first enabled tab is the tab stop', async () => {
    const onValueChange = rs.fn();
    render(<Fixture value={null} disabled={['a']} onValueChange={onValueChange} />);
    expect(selected()).toEqual([]);
    expect(stops()).toEqual([tab('b')]);
    expect(shown()).toEqual([]);
    await userEvent.tab();
    expect(tab('b')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('every tab disabled, natively (focusableWhenDisabled false): no tab takes focus, keys do nothing', async () => {
    const onValueChange = rs.fn();
    render(
      <Fixture
        disabled={['a', 'b', 'c']}
        focusableWhenDisabled={false}
        onValueChange={onValueChange}
      />,
    );
    // The disabled selected tab keeps tabindex 0 (as Ark), but a disabled button takes no focus.
    expect(stops()).toEqual([tab('a')]);
    await userEvent.tab();
    // Tab skips the tablist and lands on the panel.
    expect(screen.getByRole('tabpanel')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{End}{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selected()).toEqual(['Tab a']);
  });

  it('removing the selected, focused tab keeps the value and moves focus to the first enabled tab', async () => {
    const onValueChange = rs.fn();
    const tree = (keys: string[]) => (
      <Root value='b' onValueChange={onValueChange}>
        <List aria-label='Sections'>
          {keys.map(key => (
            <Trigger key={key} value={key} disabled={key === 'a'}>
              Tab {key}
            </Trigger>
          ))}
        </List>
      </Root>
    );
    const { rerender } = render(tree(['a', 'b', 'c']));
    act(() => tab('b').focus());
    rerender(tree(['a', 'c']));
    await act(() => Promise.resolve());
    expect(tab('c')).toHaveFocus();
    // The value names no tab, so no tab is a stop (as Ark).
    expect(stops()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selected()).toEqual([]);
    rerender(tree(['a', 'b', 'c']));
    expect(selected()).toEqual(['Tab b']);
    expect(stops()).toEqual([tab('b')]);
  });

  it('first render already has one tab stop on the selected tab', () => {
    // No effects run on the server, so no trigger has bound to roving yet.
    const html = document.createElement('div');
    html.innerHTML = renderToString(<Fixture defaultValue='b' />);
    const serverStops = [...html.querySelectorAll('[role="tab"][tabindex="0"]')];
    expect(serverStops.map(el => el.textContent)).toEqual(['Tab b']);

    render(<Fixture defaultValue='b' />);
    expect(stops()).toEqual([tab('b')]);
    expect(tab('b')).toHaveAttribute('id', expect.stringMatching(/-trigger-b$/));
    expect(tab('b')).toHaveAttribute('aria-controls', tab('b').id.replace('trigger', 'content'));
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('click selects and shows only its panel', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    await userEvent.click(tab('c'));
    expect(selected()).toEqual(['Tab c']);
    expect(shown()).toEqual(['Panel c']);
    expect(tab('c')).toHaveAttribute('data-selected', '');
    expect(tab('a')).not.toHaveAttribute('data-selected');
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveAttribute('aria-labelledby', tab('c').id);
    expect(panel).toHaveAttribute('tabindex', '0');
    expect(onValueChange).toHaveBeenCalledWith(
      'c',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('ArrowRight/ArrowLeft move and select (automatic), Home/End jump', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    expect(await press('a', '{ArrowRight}')).toBe(tab('b'));
    expect(selected()).toEqual(['Tab b']);
    expect(tab('b')).toHaveAttribute('data-focus', '');
    expect(tab('a')).not.toHaveAttribute('data-focus');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'b',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    expect(await press('b', '{ArrowLeft}')).toBe(tab('a'));
    expect(await press('a', '{ArrowLeft}')).toBe(tab('c'));
    expect(await press('c', '{Home}')).toBe(tab('a'));
    expect(await press('a', '{End}')).toBe(tab('c'));
    expect(selected()).toEqual(['Tab c']);
    expect(stops()).toEqual([tab('c')]);
  });

  it('ArrowRight and ArrowLeft skip tabs the page hides', async () => {
    render(<Fixture />);
    tab('b').setAttribute('hidden', '');
    expect(await press('a', '{ArrowRight}')).toBe(tab('c'));
    expect(await press('c', '{ArrowLeft}')).toBe(tab('a'));
    expect(shown()).toEqual(['Panel a']);
  });

  it('vertical orientation uses Up/Down', async () => {
    render(<Fixture orientation='vertical' />);
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
    expect(await press('a', '{ArrowRight}')).toBe(tab('a'));
    expect(await press('a', '{ArrowDown}')).toBe(tab('b'));
  });

  it('manual activation selects only on Enter/Space', async () => {
    render(<Fixture activationMode='manual' />);
    expect(await press('a', '{ArrowRight}')).toBe(tab('b'));
    expect(selected()).toEqual(['Tab a']);
    await userEvent.keyboard('{Enter}');
    expect(selected()).toEqual(['Tab b']);
    await userEvent.keyboard('{ArrowRight}');
    expect(selected()).toEqual(['Tab b']);
    await userEvent.keyboard(' ');
    expect(selected()).toEqual(['Tab c']);
    expect(shown()).toEqual(['Panel c']);
  });

  it('a natively disabled tab (focusableWhenDisabled false) is skipped by arrows and not selectable by click', async () => {
    const onValueChange = rs.fn();
    render(
      <Fixture disabled={['b']} focusableWhenDisabled={false} onValueChange={onValueChange} />,
    );
    expect(tab('b')).toBeDisabled();
    expect(tab('b')).toHaveAttribute('data-disabled', '');
    expect(await press('a', '{ArrowRight}')).toBe(tab('c'));
    onValueChange.mockClear();
    await userEvent.click(tab('b'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selected()).toEqual(['Tab c']);
  });

  it('controlled value stays when consumer ignores change', async () => {
    const onValueChange = rs.fn();
    render(<Fixture value='a' onValueChange={onValueChange} />);
    await userEvent.click(tab('b'));
    expect(await press('a', '{ArrowRight}')).toBe(tab('b'));
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(selected()).toEqual(['Tab a']);
    expect(shown()).toEqual(['Panel a']);
  });

  const match = (el: Element | undefined) =>
    act(async () => {
      // As the browser: the event, then the attribute removed, whatever the event's outcome.
      el?.dispatchEvent(new Event('beforematch', { bubbles: true }));
      el?.removeAttribute('hidden');
    });

  it('a findable closed panel is hidden="until-found", and a match selects its tab', async () => {
    const onValueChange = rs.fn();
    render(<Fixture findable onValueChange={onValueChange} />);
    const [a, b] = screen.getAllByTestId('tabs--content');
    expect(b).toHaveAttribute('hidden', 'until-found');
    // It still has a box, so it must not take Tab.
    expect(b).not.toHaveAttribute('tabindex');
    await match(b);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(
      'b',
      expect.objectContaining({ reason: 'find-in-page' }),
    );
    expect(selected()).toEqual(['Tab b']);
    expect(b).not.toHaveAttribute('hidden');
    expect(b).toHaveAttribute('tabindex', '0');
    expect(a).toHaveAttribute('hidden', 'until-found');
  });

  it('without findable a closed panel is hidden, and only the shown one is a tab stop', () => {
    render(<Fixture />);
    const [a, b] = screen.getAllByTestId('tabs--content');
    expect(b).toHaveAttribute('hidden', '');
    expect(b).not.toHaveAttribute('tabindex');
    expect(a).toHaveAttribute('tabindex', '0');
  });

  it('a canceled find, or one in a disabled tab, keeps it closed and findable', async () => {
    const onValueChange = rs.fn((_value: string, details: { cancel(): void }) => details.cancel());
    render(<Fixture findable disabled={['c']} onValueChange={onValueChange} />);
    const [, b, c] = screen.getAllByTestId('tabs--content');
    await match(b);
    await match(c);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(selected()).toEqual(['Tab a']);
    expect(b).toHaveAttribute('hidden', 'until-found');
    expect(c).toHaveAttribute('hidden', 'until-found');
  });

  it('value that names no tab: no tab stop (as Ark)', () => {
    render(<Fixture value='missing' disabled={['a']} />);
    expect(stops()).toEqual([]);
    expect(selected()).toEqual([]);
  });

  it('consumer preventDefault on keydown cancels navigation', async () => {
    const onKeyDown = (event: KeyboardEvent) => event.preventDefault();
    render(<Fixture triggerProps={{ onKeyDown }} />);
    expect(await press('a', '{ArrowRight}')).toBe(tab('a'));
    expect(selected()).toEqual(['Tab a']);
  });

  it('StrictMode keeps one tab stop and single change calls', async () => {
    const onValueChange = rs.fn();
    render(
      <StrictMode>
        <Fixture onValueChange={onValueChange} />
      </StrictMode>,
    );
    expect(stops()).toEqual([tab('a')]);
    await userEvent.click(tab('b'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await press('b', '{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(stops()).toEqual([tab('c')]);
  });

  it('cascades data-testid: tabs, tabs--list, tabs--trigger, tabs--content', () => {
    render(<Fixture />);
    expect(screen.getByTestId('tabs').tagName).toBe('DIV');
    expect(screen.getByTestId('tabs--list')).toBe(screen.getByRole('tablist'));
    expect(screen.getAllByTestId('tabs--trigger')).toEqual(screen.getAllByRole('tab'));
    expect(screen.getAllByTestId('tabs--content')).toHaveLength(3);
  });

  it('forwards data-analytics-id and data-analytics-props to the trigger button', async () => {
    const captured = captureAnalyticsClicks();
    const payload = '{"tab":"b","count":3}';
    render(
      <Root data-testid='tabs' defaultValue='a'>
        <List aria-label='Sections'>
          <Trigger value='a'>Tab a</Trigger>
          <Trigger
            value='b'
            data-testid='tab-b'
            data-analytics-id='TABS_B'
            data-analytics-props={payload}
          >
            Tab b
          </Trigger>
        </List>
      </Root>,
    );
    const trigger = screen.getByTestId('tab-b');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'TABS_B');
    expect(trigger).toHaveAttribute('data-analytics-props', payload);
    await userEvent.click(trigger);
    expect(captured).toHaveBeenCalledWith('TABS_B', payload);
    expect(screen.getByTestId('tabs--list')).not.toHaveAttribute('data-analytics-id');
  });

  it('composes consumer onClick and onFocus', async () => {
    const onClick = rs.fn();
    const onFocus = rs.fn();
    render(<Fixture triggerProps={{ onClick, onFocus }} />);
    await userEvent.click(tab('b'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(selected()).toEqual(['Tab b']);
    expect(tab('b')).toHaveAttribute('data-focus', '');
  });

  it('consumer preventDefault on click cancels selection', async () => {
    const onClick = (event: MouseEvent) => event.preventDefault();
    render(<Fixture triggerProps={{ onClick }} />);
    await userEvent.click(tab('b'));
    expect(selected()).toEqual(['Tab a']);
  });

  it('asChild trigger renders the consumer element with tab semantics', async () => {
    render(
      <Root defaultValue='a'>
        <List aria-label='Sections'>
          <Trigger value='a'>Tab a</Trigger>
          <Trigger value='b' asChild>
            <a href='#b'>Tab b</a>
          </Trigger>
        </List>
        <Content value='b'>Panel b</Content>
      </Root>,
    );
    const link = tab('b');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('aria-selected', 'false');
    expect(link).toHaveAttribute('tabindex', '-1');
    await userEvent.click(link);
    expect(link).toHaveAttribute('aria-selected', 'true');
    expect(shown()).toEqual(['Panel b']);
  });

  it('does not render data-slot-overriding or zag attributes', () => {
    render(<Fixture activationMode='manual' orientation='horizontal' loop={false} />);
    const root = screen.getByTestId('tabs');
    expect(root.querySelectorAll('[data-scope], [data-part]')).toHaveLength(0);
    expect(root).toHaveAttribute('data-slot', 'tabs');
    expect(screen.getByRole('tablist')).toHaveAttribute('data-slot', 'tabs-list');
    expect(tab('a')).toHaveAttribute('data-slot', 'tabs-trigger');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('data-slot', 'tabs-content');
    for (const attr of ['activationmode', 'orientation', 'loop', 'defaultvalue', 'value']) {
      expect(root).not.toHaveAttribute(attr);
      expect(tab('a')).not.toHaveAttribute(attr);
    }
  });

  it('loop false clamps at the ends', async () => {
    render(<Fixture loop={false} />);
    expect(await press('a', '{ArrowLeft}')).toBe(tab('a'));
    expect(await press('c', '{ArrowRight}')).toBe(tab('c'));
  });

  it('a re-bind in the same commit as a disabled change sees the new props', () => {
    const { rerender } = render(<InlineRef disabled={false} />);
    expect(stops()).toEqual([tab('a')]);
    rerender(<InlineRef disabled />);
    expect(stops()).toEqual([tab('b')]);
    rerender(<InlineRef disabled={false} />);
    expect(stops()).toEqual([tab('a')]);
  });

  it('tab stop follows selection after an Activity is hidden and shown again', async () => {
    const { rerender } = render(
      <Activity mode='visible'>
        <Fixture />
      </Activity>,
    );
    rerender(
      <Activity mode='hidden'>
        <Fixture />
      </Activity>,
    );
    await act(() => Promise.resolve());
    rerender(
      <Activity mode='visible'>
        <Fixture />
      </Activity>,
    );
    await userEvent.click(tab('b'));
    expect(selected()).toEqual(['Tab b']);
    expect(stops()).toEqual([tab('b')]);
  });

  it('ids built from values with spaces stay valid idrefs that link trigger and panel', () => {
    render(
      <Root defaultValue='a b'>
        <List aria-label='Sections'>
          <Trigger value='a b'>Tab a b</Trigger>
        </List>
        <Content value='a b'>Panel</Content>
      </Root>,
    );
    const trigger = screen.getByRole('tab');
    const panel = screen.getByRole('tabpanel');
    expect(trigger.id).not.toMatch(/\s/);
    expect(trigger).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', trigger.id);
  });

  it('Root ids override generated ids on every slot that builds or references them', () => {
    render(
      <Fixture ids={{ trigger: key => `my-tab-${key}`, content: key => `my-panel-${key}` }} />,
    );
    expect(tab('a')).toHaveAttribute('id', 'my-tab-a');
    expect(tab('a')).toHaveAttribute('aria-controls', 'my-panel-a');
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveAttribute('id', 'my-panel-a');
    expect(panel).toHaveAttribute('aria-labelledby', 'my-tab-a');
    expect(screen.getByTestId('tabs')).not.toHaveAttribute('ids');
  });

  it('a consumer id on a part with a generated id throws in development, pointing to Root ids', () => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <Root defaultValue='a'>
          <List aria-label='Sections'>
            <Trigger value='a' id='mine'>
              Tab a
            </Trigger>
          </List>
        </Root>,
      ),
    ).toThrow(/TabsTrigger.*Root `ids`/);
    rs.restoreAllMocks();
  });

  it('types slot inputs: value is required on Trigger and Content, disabled is boolean', () => {
    render(
      <Root defaultValue='a'>
        <List aria-label='Sections'>
          {/* @ts-expect-error a trigger needs its value */}
          <Trigger>Tab a</Trigger>
          <Trigger value='b' disabled>
            Tab b
          </Trigger>
        </List>
        {/* @ts-expect-error a panel needs its value */}
        <Content>Panel</Content>
      </Root>,
    );
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });

  it('the selected tab is the tab stop even when natively disabled: Tab skips the tabs (as Ark)', async () => {
    render(<Fixture defaultValue='a' disabled={['a']} focusableWhenDisabled={false} />);
    expect(stops()).toEqual([tab('a')]);
    await userEvent.tab();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel a');
    expect(screen.getByRole('tabpanel')).toHaveFocus();
  });

  it('tabbable triggers each take Tab, the natively disabled one skipped; arrows still move and select', async () => {
    render(
      <Fixture disabled={['b']} focusableWhenDisabled={false} triggerProps={{ tabbable: true }} />,
    );
    expect(stops()).toEqual(screen.getAllByRole('tab'));
    expect(tab('a')).not.toHaveAttribute('tabbable');
    await userEvent.tab();
    expect(tab('a')).toHaveFocus();
    await userEvent.tab();
    expect(tab('c')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('tabpanel')).toHaveFocus();
    expect(await press('a', '{ArrowRight}')).toBe(tab('c'));
    expect(selected()).toEqual(['Tab c']);
  });

  it('triggers are type=button: pressing one inside a form does not submit it', async () => {
    const onSubmit = rs.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form onSubmit={e => onSubmit(e.nativeEvent as SubmitEvent)}>
        <Fixture />
      </form>,
    );
    for (const el of screen.getAllByRole('tab')) expect(el).toHaveAttribute('type', 'button');
    await userEvent.click(tab('b'));
    await userEvent.keyboard('{Enter}');
    expect(selected()).toEqual(['Tab b']);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('manual activation: Tab back into the tablist lands on the selected tab', async () => {
    render(<Fixture activationMode='manual' />);
    expect(await press('a', '{ArrowRight}')).toBe(tab('b'));
    await userEvent.tab();
    expect(screen.getByRole('tabpanel')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(tab('a')).toHaveFocus();
    expect(stops()).toEqual([tab('a')]);
  });
});

describe('UI SDK c0159a7b disabled and default tabs', () => {
  it('disabled tabs are focusable but never selected', async () => {
    const onValueChange = rs.fn();
    render(<Fixture disabled={['b']} onValueChange={onValueChange} />);
    expect(tab('b')).not.toBeDisabled();
    expect(tab('b')).toHaveAttribute('aria-disabled', 'true');
    expect(tab('b')).toHaveAttribute('data-disabled', '');
    expect(await press('a', '{ArrowRight}')).toBe(tab('b'));
    expect(selected()).toEqual(['Tab a']);
    expect(shown()).toEqual(['Panel a']);
    expect(await press('b', '{ArrowRight}')).toBe(tab('c'));
    expect(selected()).toEqual(['Tab c']);
  });

  it('clicking a disabled tab, or Enter on it, does nothing', async () => {
    const onValueChange = rs.fn();
    render(<Fixture disabled={['b']} activationMode='manual' onValueChange={onValueChange} />);
    await userEvent.click(tab('b'));
    await press('b', '{Enter} ');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selected()).toEqual(['Tab a']);
  });

  it('every tab disabled: the selected one keeps the tab stop and takes focus, keys select nothing', async () => {
    const onValueChange = rs.fn();
    render(<Fixture disabled={['a', 'b', 'c']} onValueChange={onValueChange} />);
    await userEvent.tab();
    expect(tab('a')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('b')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selected()).toEqual(['Tab a']);
  });

  it('without a default value, the first enabled tab is selected, calling nothing', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue={null} disabled={['a']} onValueChange={onValueChange} />);
    await act(() => Promise.resolve());
    expect(selected()).toEqual(['Tab b']);
    expect(shown()).toEqual(['Panel b']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a default whose tab never renders selects the first enabled tab', async () => {
    render(<Fixture defaultValue='missing' />);
    await act(() => Promise.resolve());
    expect(selected()).toEqual(['Tab a']);
  });

  // packages/core/test/tabs-streamed-default.test.ts: the default's tab binds after the others.
  it('a default whose tab renders later (Suspense) is selected once it does; the first tab stands in', async () => {
    const onValueChange = rs.fn();
    const tree = (keys: string[]) => (
      <Root defaultValue='b' onValueChange={onValueChange}>
        <List aria-label='Sections'>
          {keys.map(key => (
            <Trigger key={key} value={key}>
              Tab {key}
            </Trigger>
          ))}
        </List>
      </Root>
    );
    const { rerender } = render(tree(['a']));
    await act(() => Promise.resolve());
    expect(selected()).toEqual(['Tab a']);
    rerender(tree(['a', 'b']));
    await act(() => Promise.resolve());
    expect(selected()).toEqual(['Tab b']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a pick before the late default tab renders keeps the pick', async () => {
    const tree = (keys: string[]) => (
      <Root defaultValue='c'>
        <List aria-label='Sections'>
          {keys.map(key => (
            <Trigger key={key} value={key}>
              Tab {key}
            </Trigger>
          ))}
        </List>
      </Root>
    );
    const { rerender } = render(tree(['a', 'b']));
    await act(() => Promise.resolve());
    await userEvent.click(tab('b'));
    rerender(tree(['a', 'b', 'c']));
    await act(() => Promise.resolve());
    expect(selected()).toEqual(['Tab b']);
  });

  it('removing the selected tab selects the first enabled one, reason item-removed', async () => {
    const onValueChange = rs.fn();
    const tree = (keys: string[]) => (
      <Root defaultValue='b' onValueChange={onValueChange}>
        <List aria-label='Sections'>
          {keys.map(key => (
            <Trigger key={key} value={key} disabled={key === 'a'}>
              Tab {key}
            </Trigger>
          ))}
        </List>
      </Root>
    );
    const { rerender } = render(tree(['a', 'b', 'c']));
    await act(() => Promise.resolve());
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(tree(['a', 'c']));
    await act(() => Promise.resolve());
    expect(onValueChange).toHaveBeenCalledWith(
      'c',
      expect.objectContaining({ reason: 'item-removed' }),
    );
    expect(selected()).toEqual(['Tab c']);
  });

  it('controlled tabs keep a value that names no tab', async () => {
    const onValueChange = rs.fn();
    render(<Fixture value='missing' onValueChange={onValueChange} />);
    await act(() => Promise.resolve());
    expect(selected()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a panel that holds a field is not a tab stop of its own', async () => {
    render(
      <Root defaultValue='a'>
        <List aria-label='Sections'>
          <Trigger value='a'>Tab a</Trigger>
        </List>
        <Content value='a' data-testid='panel'>
          <input aria-label='Current password' />
        </Content>
      </Root>,
    );
    expect(screen.getByTestId('panel')).not.toHaveAttribute('tabindex');
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole('textbox', { name: 'Current password' })).toHaveFocus();
  });
});

describe('Tabs indicator', () => {
  function WithIndicator(props: ComponentProps<typeof Root>) {
    return (
      <Root data-testid='tabs' {...props}>
        <List aria-label='Sections'>
          <Trigger value='a'>Tab a</Trigger>
          <Trigger value='b'>Tab b</Trigger>
          <Indicator />
        </List>
      </Root>
    );
  }

  it('is hidden from assistive tech, cascades its test id and covers the selected tab', async () => {
    render(<WithIndicator defaultValue='a' />);
    const indicator = screen.getByTestId('tabs--indicator');
    expect(indicator.getAttribute('aria-hidden')).toBe('true');
    expect(indicator.getAttribute('data-slot')).toBe('tabs-indicator');
    expect(indicator.getAttribute('data-orientation')).toBe('horizontal');
    await act(() => Promise.resolve());
    expect(indicator.hidden).toBe(false);
    expect(indicator.style.getPropertyValue('--width')).toMatch(/px$/);
  });

  it('hides while a controlled value stays null', async () => {
    const user = userEvent.setup();
    render(<WithIndicator value={null} />);
    const indicator = screen.getByTestId('tabs--indicator');
    await act(() => Promise.resolve());
    expect(indicator.hidden).toBe(true);
    expect(indicator.style.getPropertyValue('--left')).toBe('');
    // Controlled at null, a press doesn't select, so it stays hidden.
    await user.click(screen.getByRole('tab', { name: 'Tab a' }));
    expect(indicator.hidden).toBe(true);
  });

  it('follows the selection', async () => {
    const user = userEvent.setup();
    // Controlled from null: uncontrolled tabs would select the first tab at mount.
    function Selecting() {
      const [value, setValue] = useState<string | null>(null);
      return <WithIndicator value={value} onValueChange={setValue} />;
    }
    render(<Selecting />);
    const indicator = screen.getByTestId('tabs--indicator');
    await act(() => Promise.resolve());
    expect(indicator.hidden).toBe(true);
    await user.click(screen.getByRole('tab', { name: 'Tab b' }));
    await act(() => Promise.resolve());
    expect(indicator.hidden).toBe(false);
  });
});

describe('Tabs with link triggers', () => {
  function Links(
    props: ComponentProps<typeof Root> & { onLinkClick?: (event: MouseEvent) => void },
  ) {
    const { onLinkClick, ...rest } = props;
    return (
      <Root data-testid='tabs' {...rest}>
        <List aria-label='Sections'>
          {['a', 'b', 'c'].map(key => (
            <Trigger key={key} value={key} asChild>
              <a href={`#${key}`} onClick={onLinkClick}>
                Tab {key}
              </a>
            </Trigger>
          ))}
        </List>
      </Root>
    );
  }

  it('keeps the tab role on the link and follows the link when an arrow selects it', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    const onLinkClick = rs.fn();
    render(<Links defaultValue='a' onValueChange={onValueChange} onLinkClick={onLinkClick} />);
    const first = screen.getByRole('tab', { name: 'Tab a' });
    expect(first.tagName).toBe('A');
    expect(first.hasAttribute('type')).toBe(false);
    await user.click(first);
    onLinkClick.mockClear();
    onValueChange.mockClear();
    await user.keyboard('{ArrowRight}');
    expect(onLinkClick).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe('b');
    expect(onValueChange.mock.calls[0]?.[1].reason).toBe('item-press');
  });

  it('leaves a modified click to the browser without selecting', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    const onLinkClick = rs.fn();
    render(<Links defaultValue='a' onValueChange={onValueChange} onLinkClick={onLinkClick} />);
    await user.keyboard('{Meta>}');
    await user.click(screen.getByRole('tab', { name: 'Tab b' }));
    await user.keyboard('{/Meta}');
    expect(onLinkClick).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('manual activation moves focus without following the link', async () => {
    const user = userEvent.setup();
    const onLinkClick = rs.fn((event: MouseEvent) => event.preventDefault());
    render(<Links defaultValue='a' activationMode='manual' onLinkClick={onLinkClick} />);
    await user.click(screen.getByRole('tab', { name: 'Tab a' }));
    onLinkClick.mockClear();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Tab b' }));
    expect(onLinkClick).not.toHaveBeenCalled();
  });
});
