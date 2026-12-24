// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The disabled (and read-only) cases marked UI SDK c0159a7b are its specs', as unit cases, and the
// panel and item callback cases are from its packages/core/test/accordion.test.ts; the rest are ours.
import { type ComponentProps, StrictMode } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import { createAccordionController } from '../../../primitives/accordion/accordionPrimitive';
import { checkPattern, patternProblems } from '../../../testing';
import type { Assignable } from '../../../testing/typeEquals';
import { defined, ofType } from '../../../tests/dom';
import { Content, Heading, Indicator, Item, Root, Trigger } from './Accordion';

type FixtureProps = ComponentProps<typeof Root> & { off?: string[] };

const KEYS = ['a', 'b', 'c'];

function Fixture({ off = [], ...props }: FixtureProps) {
  return (
    // Kept, as the DS twin's, so closed panels can be read; the default is below.
    <Root data-testid='accordion' keepMounted {...props}>
      {KEYS.map(key => (
        <Item key={key} value={key} disabled={off.includes(key)}>
          <Heading>
            <Trigger value={key} disabled={off.includes(key)}>
              <Indicator value={key} disabled={off.includes(key)}>
                ›
              </Indicator>
              Section {key}
            </Trigger>
          </Heading>
          <Content value={key} disabled={off.includes(key)}>
            <span>Panel {key}</span>
          </Content>
        </Item>
      ))}
    </Root>
  );
}

const trigger = (key: string) => screen.getByRole('button', { name: `Section ${key}` });
const open = () =>
  screen
    .getAllByRole('button')
    .filter(el => el.getAttribute('aria-expanded') === 'true')
    .map(el => el.textContent);
const shown = () => screen.queryAllByRole('region').map(el => el.textContent);

async function press(start: string, keys: string) {
  act(() => trigger(start).focus());
  await userEvent.keyboard(keys);
  return document.activeElement;
}

const listeners: ((event: Event) => void)[] = [];
function captureAnalyticsClicks() {
  const captured = rs.fn();
  const listener = (event: Event) => {
    const target = ofType(event.target, Element).closest('[data-analytics-id]');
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

describe('Accordion primitive', () => {
  it('passes checkPattern accordion', async () => {
    render(<Fixture defaultValue={['a']} />);
    await checkPattern(screen.getByTestId('accordion'), 'accordion', { act });
  });

  it('passes checkPattern accordion with multiple and collapsible', async () => {
    const { unmount } = render(<Fixture multiple defaultValue={['a', 'b']} />);
    await checkPattern(screen.getByTestId('accordion'), 'accordion', { act });
    unmount();
    render(<Fixture collapsible />);
    await checkPattern(screen.getByTestId('accordion'), 'accordion', { act });
  });

  it('breaking the heading (a trigger outside Heading) is reported', async () => {
    render(
      <Root data-testid='accordion' defaultValue={['a']}>
        <Item value='a'>
          <Trigger value='a'>Section a</Trigger>
          <Content value='a'>Panel a</Content>
        </Item>
      </Root>,
    );
    const problems = await patternProblems(screen.getByTestId('accordion'), 'accordion', { act });
    expect(problems.join('\n')).toMatch(/sits in no heading/);
  });

  it('links each trigger and its region, with a heading of level 3 by default', () => {
    render(<Fixture defaultValue={['a']} />);
    const region = screen.getByRole('region');
    expect(trigger('a')).toHaveAttribute('aria-controls', region.id);
    expect(region).toHaveAttribute('aria-labelledby', trigger('a').id);
    expect(trigger('b')).toHaveAttribute(
      'aria-controls',
      trigger('b').id.replace('trigger', 'content'),
    );
    expect(trigger('a')).toHaveAttribute('type', 'button');
    for (const heading of screen.getAllByRole('heading')) {
      expect(heading).toHaveAttribute('aria-level', '3');
    }
  });

  it('headingLevel sets aria-level on every heading', () => {
    const { rerender } = render(<Fixture headingLevel={2} />);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3);
    rerender(<Fixture headingLevel={4} />);
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(3);
  });

  it('marks parts with data-state and data-orientation', async () => {
    render(<Fixture />);
    const item = screen.getAllByTestId('accordion--item')[0];
    const indicator = screen.getAllByTestId('accordion--indicator')[0];
    const content = screen.getAllByTestId('accordion--content')[0];
    for (const el of [screen.getByTestId('accordion'), item, trigger('a'), indicator, content]) {
      expect(el).toHaveAttribute('data-orientation', 'vertical');
    }
    for (const el of [item, trigger('a'), indicator, content]) {
      expect(el).toHaveAttribute('data-state', 'closed');
    }
    expect(indicator).toHaveAttribute('aria-hidden', 'true');
    expect(content).toHaveAttribute('hidden');
    await userEvent.click(trigger('a'));
    for (const el of [item, trigger('a'), indicator, content]) {
      expect(el).toHaveAttribute('data-state', 'open');
    }
    expect(content).not.toHaveAttribute('hidden');
  });

  it('a panel open at mount has no data-state until it changes, so it does not animate in', async () => {
    render(<Fixture multiple defaultValue={['a']} />);
    const [a, b] = screen.getAllByTestId('accordion--content');
    expect(a).not.toHaveAttribute('hidden');
    expect(a).not.toHaveAttribute('data-state');
    expect(screen.getAllByTestId('accordion--item')[0]).toHaveAttribute('data-state', 'open');
    expect(b).toHaveAttribute('data-state', 'closed');
    await userEvent.click(trigger('b'));
    // Another item changing leaves this one alone.
    expect(a).not.toHaveAttribute('data-state');
    expect(b).toHaveAttribute('data-state', 'open');
    await userEvent.click(trigger('a'));
    await userEvent.click(trigger('a'));
    expect(a).toHaveAttribute('data-state', 'open');
  });

  it('an open panel gets its measured height as --height', async () => {
    render(<Fixture />);
    const content = defined(screen.getAllByTestId('accordion--content')[0]);
    rs.spyOn(content, 'scrollHeight', 'get').mockReturnValue(120);
    await userEvent.click(trigger('a'));
    expect(content.style.getPropertyValue('--height')).toBe('120px');
  });

  it('a closing panel with an animation stays shown until the animation ends', async () => {
    render(<Fixture collapsible defaultValue={['a']} />);
    const content = defined(screen.getAllByTestId('accordion--content')[0]);
    content.style.animationName = 'collapse';
    await userEvent.click(trigger('a'));
    expect(content).toHaveAttribute('data-state', 'closed');
    expect(content).not.toHaveAttribute('hidden');
    // A descendant's animation is not the panel's.
    fireEvent.animationEnd(defined(content.firstElementChild, 'the panel child'));
    expect(content).not.toHaveAttribute('hidden');
    fireEvent.animationEnd(content);
    expect(content).toHaveAttribute('hidden');
  });

  it('a panel open at mount still animates out: the check runs once data-state is closed (as Ark)', async () => {
    const sheet = document.createElement('style');
    sheet.textContent = '[data-state="closed"] { animation-name: collapse; }';
    document.head.append(sheet);
    try {
      render(<Fixture collapsible defaultValue={['a']} />);
      const content = defined(screen.getAllByTestId('accordion--content')[0]);
      expect(content).not.toHaveAttribute('data-state');
      await userEvent.click(trigger('a'));
      expect(content).not.toHaveAttribute('hidden');
      fireEvent.animationEnd(content);
      expect(content).toHaveAttribute('hidden');
    } finally {
      sheet.remove();
    }
  });

  it('closing mid-open: the cancelled open animation does not hide the panel (as Ark)', async () => {
    render(<Fixture collapsible />);
    const content = defined(screen.getAllByTestId('accordion--content')[0]);
    content.style.animationName = 'collapse';
    await userEvent.click(trigger('a'));
    await userEvent.click(trigger('a'));
    // The open animation is replaced by the close one: its cancel is not the end.
    fireEvent(content, new Event('animationcancel'));
    expect(content).not.toHaveAttribute('hidden');
    fireEvent.animationEnd(content);
    expect(content).toHaveAttribute('hidden');
  });

  it('a closing panel whose animation is cancelled for good (reduced motion) hides', async () => {
    render(<Fixture collapsible defaultValue={['a']} />);
    const content = defined(screen.getAllByTestId('accordion--content')[0]);
    content.style.animationName = 'collapse';
    await userEvent.click(trigger('a'));
    content.style.animationName = 'none';
    fireEvent(content, new Event('animationcancel'));
    expect(content).toHaveAttribute('hidden');
  });

  it('a panel without an animation hides at once', async () => {
    render(<Fixture collapsible defaultValue={['a']} />);
    await userEvent.click(trigger('a'));
    expect(screen.getAllByTestId('accordion--content')[0]).toHaveAttribute('hidden');
  });

  it('a panel without an animation hides at once on every close', async () => {
    render(<Fixture collapsible defaultValue={['a']} />);
    await userEvent.click(trigger('a'));
    await userEvent.click(trigger('a'));
    await userEvent.click(trigger('a'));
    expect(screen.getAllByTestId('accordion--content')[0]).toHaveAttribute('hidden');
  });

  it('reopening a closing panel drops its exit; the next close waits for its own animation', async () => {
    render(<Fixture collapsible defaultValue={['a']} />);
    const content = defined(screen.getAllByTestId('accordion--content')[0]);
    content.style.animationName = 'collapse';
    await userEvent.click(trigger('a'));
    await userEvent.click(trigger('a'));
    fireEvent.animationEnd(content);
    expect(content).toHaveAttribute('data-state', 'open');
    await userEvent.click(trigger('a'));
    expect(content).not.toHaveAttribute('hidden');
    fireEvent.animationEnd(content);
    expect(content).toHaveAttribute('hidden');
  });

  it('single: opening one closes the other; not collapsible keeps the open one', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue={['a']} onValueChange={onValueChange} />);
    await userEvent.click(trigger('b'));
    expect(open()).toEqual(['›Section b']);
    expect(shown()).toEqual(['Panel b']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['b'],
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    await userEvent.click(trigger('b'));
    expect(open()).toEqual(['›Section b']);
    // APG: the open header of a panel that can't collapse is aria-disabled.
    expect(trigger('b')).toHaveAttribute('aria-disabled', 'true');
    expect(trigger('a')).not.toHaveAttribute('aria-disabled');
  });

  it('single collapsible: the open item closes', async () => {
    const onValueChange = rs.fn();
    render(<Fixture collapsible defaultValue={['a']} onValueChange={onValueChange} />);
    expect(trigger('a')).not.toHaveAttribute('aria-disabled');
    await userEvent.click(trigger('a'));
    expect(open()).toEqual([]);
    expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
  });

  it('multiple: items open and close independently', async () => {
    render(<Fixture multiple />);
    await userEvent.click(trigger('a'));
    await userEvent.click(trigger('c'));
    expect(open()).toEqual(['›Section a', '›Section c']);
    await userEvent.click(trigger('a'));
    expect(open()).toEqual(['›Section c']);
  });

  it('Enter and Space toggle the focused header', async () => {
    render(<Fixture collapsible />);
    await press('a', '{Enter}');
    expect(open()).toEqual(['›Section a']);
    await userEvent.keyboard(' ');
    expect(open()).toEqual([]);
  });

  it('every header is in the tab order; ArrowDown/ArrowUp/Home/End move focus and wrap', async () => {
    render(<Fixture />);
    for (const key of KEYS) expect(trigger(key).tabIndex).toBe(0);
    await userEvent.tab();
    expect(trigger('a')).toHaveFocus();
    await userEvent.tab();
    expect(trigger('b')).toHaveFocus();
    expect(await press('a', '{ArrowDown}')).toBe(trigger('b'));
    expect(await press('b', '{ArrowUp}')).toBe(trigger('a'));
    expect(await press('a', '{ArrowUp}')).toBe(trigger('c'));
    expect(await press('c', '{ArrowDown}')).toBe(trigger('a'));
    expect(await press('a', '{End}')).toBe(trigger('c'));
    expect(await press('c', '{Home}')).toBe(trigger('a'));
    expect(await press('a', '{ArrowRight}')).toBe(trigger('a'));
    expect(open()).toEqual([]);
  });

  it('a natively disabled item (focusableWhenDisabled false) is skipped by arrows, cannot toggle and marks its parts', async () => {
    const onValueChange = rs.fn();
    render(<Fixture off={['b']} focusableWhenDisabled={false} onValueChange={onValueChange} />);
    expect(trigger('b')).toBeDisabled();
    expect(trigger('b')).not.toHaveAttribute('aria-disabled');
    for (const id of ['item', 'indicator', 'content']) {
      expect(screen.getAllByTestId(`accordion--${id}`)[1]).toHaveAttribute('data-disabled', '');
    }
    expect(screen.getAllByTestId('accordion--item')[0]).not.toHaveAttribute('data-disabled');
    expect(await press('a', '{ArrowDown}')).toBe(trigger('c'));
    await userEvent.click(trigger('b'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(open()).toEqual([]);
  });

  it('disabled on Root disables every item, natively with focusableWhenDisabled false', async () => {
    const onValueChange = rs.fn();
    render(<Fixture disabled focusableWhenDisabled={false} onValueChange={onValueChange} />);
    for (const key of KEYS) expect(trigger(key)).toBeDisabled();
    for (const el of screen.getAllByTestId('accordion--item')) {
      expect(el).toHaveAttribute('data-disabled', '');
    }
    await userEvent.click(trigger('a'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('accordion')).not.toHaveAttribute('disabled');
  });

  it('every item natively disabled: no tab stop, keys do nothing, no error', async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <Fixture off={KEYS} focusableWhenDisabled={false} onValueChange={onValueChange} />
        <button type='button'>After</button>
      </>,
    );
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    act(() => trigger('a').focus());
    await userEvent.keyboard('{ArrowDown}{End}{Enter} ');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(open()).toEqual([]);
  });

  // UI SDK c0159a7b, tests/specs/accordion.spec.ts "disabled" and "keyboard", as unit cases.
  it("a disabled item's trigger is marked disabled and stays focusable; Tab and arrows reach it", async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <button type='button'>Before</button>
        <Fixture off={['b']} onValueChange={onValueChange} />
      </>,
    );
    expect(trigger('b')).not.toBeDisabled();
    expect(trigger('b')).toHaveAttribute('aria-disabled', 'true');
    expect(trigger('b')).toHaveAttribute('data-disabled', '');
    act(() => screen.getByRole('button', { name: 'Before' }).focus());
    for (const key of KEYS) {
      await userEvent.tab();
      expect(trigger(key)).toHaveFocus();
    }
    expect(await press('a', '{ArrowDown}')).toBe(trigger('b'));
    await userEvent.keyboard('{Enter} ');
    await userEvent.click(trigger('b'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(open()).toEqual([]);
  });

  it('a disabled accordion marks every trigger aria-disabled and opens nothing', async () => {
    const onValueChange = rs.fn();
    render(<Fixture disabled onValueChange={onValueChange} />);
    for (const key of KEYS) expect(trigger(key)).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(trigger('a'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('controlled value stays when the consumer ignores the change', async () => {
    const onValueChange = rs.fn();
    const { rerender } = render(<Fixture value={['a']} onValueChange={onValueChange} />);
    await userEvent.click(trigger('b'));
    expect(onValueChange).toHaveBeenCalledWith(['b'], expect.anything());
    expect(open()).toEqual(['›Section a']);
    rerender(<Fixture value={['b']} onValueChange={onValueChange} />);
    expect(open()).toEqual(['›Section b']);
    expect(screen.getAllByTestId('accordion--content')[1]).toHaveAttribute('data-state', 'open');
  });

  it('details.cancel() keeps the uncontrolled value', async () => {
    const onValueChange = (_value: string[], details: { cancel(): void }) => details.cancel();
    render(<Fixture multiple defaultValue={['a']} onValueChange={onValueChange} />);
    await userEvent.click(trigger('b'));
    await userEvent.click(trigger('a'));
    expect(open()).toEqual(['›Section a']);
  });

  const match = (el: Element | undefined) =>
    act(async () => {
      // As the browser: the event, then the attribute removed, whatever the event's outcome.
      el?.dispatchEvent(new Event('beforematch', { bubbles: true }));
      el?.removeAttribute('hidden');
    });

  it('a findable closed panel is hidden="until-found", and a match opens it', async () => {
    const onValueChange = rs.fn();
    render(<Fixture findable defaultValue={['a']} onValueChange={onValueChange} />);
    const [a, b] = screen.getAllByTestId('accordion--content');
    expect(a).not.toHaveAttribute('hidden');
    expect(b).toHaveAttribute('hidden', 'until-found');
    await match(b);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(
      ['b'],
      expect.objectContaining({ reason: 'find-in-page' }),
    );
    expect(b).not.toHaveAttribute('hidden');
    // No `data-state`, so the match shows at once; a press animates.
    expect(b).not.toHaveAttribute('data-state');
    expect(a).toHaveAttribute('hidden', 'until-found');
    await userEvent.click(trigger('a'));
    expect(a).toHaveAttribute('data-state', 'open');
    expect(b).toHaveAttribute('hidden', 'until-found');
  });

  it('without findable the markup is as before', async () => {
    const { rerender } = render(<Fixture defaultValue={['a']} />);
    const b = screen.getAllByTestId('accordion--content')[1];
    expect(b).toHaveAttribute('hidden', '');
    rerender(<Fixture findable defaultValue={['a']} />);
    await act(() => Promise.resolve());
    expect(b).toHaveAttribute('hidden', 'until-found');
    rerender(<Fixture defaultValue={['a']} />);
    await act(() => Promise.resolve());
    expect(b).toHaveAttribute('hidden', '');
  });

  it('a canceled find keeps it closed and findable', async () => {
    render(<Fixture findable onValueChange={(_value, details) => details.cancel()} />);
    const b = screen.getAllByTestId('accordion--content')[1];
    await match(b);
    expect(open()).toEqual([]);
    expect(b).toHaveAttribute('hidden', 'until-found');
  });

  it('a findable panel stays shown until its close animation ends', async () => {
    render(<Fixture findable collapsible defaultValue={['a']} />);
    const a = defined(screen.getAllByTestId('accordion--content')[0], 'panel a');
    a.style.animationName = 'close';
    await userEvent.click(trigger('a'));
    expect(a).not.toHaveAttribute('hidden');
    await act(async () => {
      fireEvent.animationEnd(a);
    });
    expect(a).toHaveAttribute('hidden', 'until-found');
  });

  it('a disabled item is not findable', () => {
    render(<Fixture findable off={['b']} />);
    const [, b, c] = screen.getAllByTestId('accordion--content');
    expect(b).toHaveAttribute('hidden', '');
    expect(c).toHaveAttribute('hidden', 'until-found');
  });

  it('a value naming no item opens nothing and does not crash', () => {
    render(<Fixture value={['missing']} />);
    expect(open()).toEqual([]);
    expect(shown()).toEqual([]);
  });

  it('server render has the open state, ids and headings', () => {
    const html = document.createElement('div');
    html.innerHTML = renderToString(<Fixture defaultValue={['b']} />);
    const expanded = [...html.querySelectorAll('button[aria-expanded="true"]')];
    expect(expanded.map(el => el.textContent)).toEqual(['›Section b']);
    expect(html.querySelectorAll('[role="heading"][aria-level="3"]')).toHaveLength(3);
    expect(html.querySelectorAll('[role="region"]:not([hidden])')).toHaveLength(1);
  });

  it('StrictMode makes one change call per press', async () => {
    const onValueChange = rs.fn();
    render(
      <StrictMode>
        <Fixture onValueChange={onValueChange} />
      </StrictMode>,
    );
    await userEvent.click(trigger('a'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(await press('a', '{ArrowDown}')).toBe(trigger('b'));
  });

  it('cascades data-testid: accordion, --item, --heading, --trigger, --indicator, --content', () => {
    render(<Fixture />);
    expect(screen.getAllByTestId('accordion--item')).toHaveLength(3);
    expect(screen.getAllByTestId('accordion--heading')).toEqual(screen.getAllByRole('heading'));
    expect(screen.getAllByTestId('accordion--trigger')).toEqual(screen.getAllByRole('button'));
    expect(screen.getAllByTestId('accordion--indicator')).toHaveLength(3);
    expect(screen.getAllByTestId('accordion--content')).toHaveLength(3);
  });

  it('forwards data-analytics-id and data-analytics-props to the trigger button', async () => {
    const captured = captureAnalyticsClicks();
    const payload = '{"section":"a"}';
    render(
      <Root>
        <Item value='a'>
          <Heading>
            <Trigger
              value='a'
              data-testid='t'
              data-analytics-id='OPEN_A'
              data-analytics-props={payload}
            >
              Section a
            </Trigger>
          </Heading>
          <Content value='a'>Panel a</Content>
        </Item>
      </Root>,
    );
    const button = screen.getByTestId('t');
    expect(button.tagName).toBe('BUTTON');
    await userEvent.click(button);
    expect(captured).toHaveBeenCalledWith('OPEN_A', payload);
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps zag attributes and options off the DOM; data-slot names', () => {
    render(<Fixture multiple collapsible headingLevel={2} disabled={false} defaultValue={['a']} />);
    const root = screen.getByTestId('accordion');
    expect(root.querySelectorAll('[data-scope], [data-part]')).toHaveLength(0);
    expect(root).toHaveAttribute('data-slot', 'accordion');
    expect(screen.getAllByTestId('accordion--item')[0]).toHaveAttribute(
      'data-slot',
      'accordion-item',
    );
    expect(screen.getAllByRole('heading')[0]).toHaveAttribute('data-slot', 'accordion-heading');
    expect(trigger('a')).toHaveAttribute('data-slot', 'accordion-trigger');
    expect(screen.getByRole('region')).toHaveAttribute('data-slot', 'accordion-content');
    for (const attr of [
      'multiple',
      'collapsible',
      'headinglevel',
      'defaultvalue',
      'value',
      'disabled',
    ]) {
      expect(root).not.toHaveAttribute(attr);
    }
  });

  it('Root ids override the trigger and content ids', () => {
    render(
      <Fixture
        defaultValue={['a']}
        ids={{ trigger: key => `h-${key}`, content: key => `p-${key}` }}
      />,
    );
    expect(trigger('a')).toHaveAttribute('id', 'h-a');
    expect(trigger('a')).toHaveAttribute('aria-controls', 'p-a');
    expect(screen.getByRole('region')).toHaveAttribute('aria-labelledby', 'h-a');
  });

  it('asChild trigger renders the consumer element with header semantics', async () => {
    render(
      <Root>
        <Item value='a'>
          <Heading>
            <Trigger value='a' asChild>
              <span>Section a</span>
            </Trigger>
          </Heading>
          <Content value='a'>Panel a</Content>
        </Item>
      </Root>,
    );
    const header = screen.getByText('Section a');
    expect(header).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'true');
  });

  it('types slot inputs: value is required on Item, Trigger and Content', () => {
    const itemNeedsValue: Assignable<{ children: string }, ComponentProps<typeof Item>> = false;
    const triggerNeedsValue: Assignable<
      { children: string },
      ComponentProps<typeof Trigger>
    > = false;
    const panelNeedsValue: Assignable<{ children: string }, ComponentProps<typeof Content>> = false;
    expect([itemNeedsValue, triggerNeedsValue, panelNeedsValue]).toEqual([false, false, false]);
    // An untyped caller's parts without their value.
    const item: ComponentProps<typeof Item> = { value: 'a' };
    Reflect.deleteProperty(item, 'value');
    const trigger: ComponentProps<typeof Trigger> = { value: 'a', children: 'Section' };
    Reflect.deleteProperty(trigger, 'value');
    const panel: ComponentProps<typeof Content> = { value: 'a', children: 'Panel' };
    Reflect.deleteProperty(panel, 'value');
    render(
      <Root>
        <Item {...item}>
          <Heading>
            <Trigger {...trigger} />
          </Heading>
          <Content {...panel} />
        </Item>
      </Root>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});

// UI SDK c0159a7b packages/core/test/accordion.test.ts (keepMounted, item callbacks, openAll and
// closeAll), through the React parts.
describe('UI SDK c0159a7b accordion panels and item callbacks', () => {
  type ItemCallbacks = Pick<ComponentProps<typeof Item>, 'onOpenChange' | 'onOpenChangeComplete'>;
  function Items({
    items = {},
    ...props
  }: Omit<FixtureProps, 'keepMounted'> & {
    keepMounted?: boolean;
    items?: Record<string, ItemCallbacks>;
  }) {
    return (
      <Root data-testid='accordion' {...props}>
        {KEYS.map(key => (
          <Item key={key} value={key} disabled={props.disabled} {...items[key]}>
            <Heading>
              <Trigger value={key}>Section {key}</Trigger>
            </Heading>
            <Content value={key}>Panel {key}</Content>
          </Item>
        ))}
      </Root>
    );
  }

  it('a closed panel is out of the page by default; keepMounted keeps it, hidden', async () => {
    const { unmount } = render(<Items collapsible defaultValue={['a']} />);
    expect(shown()).toEqual(['Panel a']);
    expect(screen.queryByText('Panel b')).toBeNull();
    await userEvent.click(trigger('a'));
    expect(screen.queryByText('Panel a')).toBeNull();
    unmount();
    render(<Items defaultValue={['a']} keepMounted />);
    expect(screen.getByText('Panel b')).toHaveAttribute('hidden');
  });

  it('an item hears about its change first, and can cancel it', async () => {
    const onValueChange = rs.fn();
    const onOpenChange = rs.fn((_open: boolean, details: { cancel: () => void }) =>
      details.cancel(),
    );
    render(<Items onValueChange={onValueChange} items={{ a: { onOpenChange } }} />);
    await userEvent.click(trigger('a'));
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(onValueChange).not.toHaveBeenCalled();
    expect(open()).toEqual([]);
  });

  it('closing one item to open another tells both items; one refusing to close keeps both', async () => {
    const calls: string[] = [];
    const told = (value: string) => ({
      onOpenChange: (isOpen: boolean) => calls.push(`${value}:${isOpen}`),
    });
    const { unmount } = render(
      <Items collapsible defaultValue={['a']} items={{ a: told('a'), b: told('b') }} />,
    );
    await userEvent.click(trigger('b'));
    expect(calls.sort()).toEqual(['a:false', 'b:true']);
    unmount();
    const refuse = (isOpen: boolean, details: { cancel: () => void }) => {
      if (!isOpen) details.cancel();
    };
    render(<Items collapsible defaultValue={['a']} items={{ a: { onOpenChange: refuse } }} />);
    await userEvent.click(trigger('b'));
    expect(open()).toEqual(['Section a']);
  });

  it('onOpenChangeComplete runs once the panel has opened or closed', async () => {
    const onOpenChangeComplete = rs.fn();
    render(<Items collapsible items={{ a: { onOpenChangeComplete } }} />);
    await userEvent.click(trigger('a'));
    expect(onOpenChangeComplete).toHaveBeenLastCalledWith(true);
    await userEvent.click(trigger('a'));
    expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(2);
  });

  it('openAll opens every enabled item, and closeAll closes them; toggle flips one', () => {
    const controller = createAccordionController();
    const onValueChange = rs.fn();
    render(
      <Root multiple controller={controller} onValueChange={onValueChange}>
        {KEYS.map(key => (
          <Item key={key} value={key} disabled={key === 'b'}>
            <Heading>
              <Trigger value={key}>Section {key}</Trigger>
            </Heading>
            <Content value={key}>Panel {key}</Content>
          </Item>
        ))}
      </Root>,
    );
    act(() => {
      controller.openAll();
    });
    expect(controller.getValue()).toEqual(['a', 'c']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['a', 'c'],
      expect.objectContaining({ reason: 'imperative' }),
    );
    act(() => {
      controller.closeAll();
    });
    expect(controller.getValue()).toEqual([]);
    act(() => {
      controller.toggle('c');
    });
    expect(controller.isOpen('c')).toBe(true);
  });

  it('closeAll leaves the one item that must stay open; openAll needs multiple', () => {
    const controller = createAccordionController();
    render(<Items controller={controller} defaultValue={['a']} collapsible={false} />);
    act(() => {
      controller.closeAll();
    });
    expect(controller.getValue()).toEqual(['a']);
    let opened = true;
    act(() => {
      opened = controller.openAll();
    });
    expect(opened).toBe(false);
  });
});
