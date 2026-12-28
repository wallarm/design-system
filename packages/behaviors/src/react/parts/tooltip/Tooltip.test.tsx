import type { ComponentProps, ReactElement } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { layerShared, pushLayer, topLayer } from '../../../behaviors/popups-and-layers/layers';
import { createController } from '../../../kernel/controller';
import type { TooltipApi } from '../../../primitives/tooltip/tooltipPrimitive';
import { patternProblems } from '../../../testing';
import { keys, settle } from '../../../testing/input';
import { defined } from '../../../tests/dom';
import { fakeTimers, realTimers } from '../../../tests/frames';
import { LayerParentContext } from '../../LayerParentContext';
import { Portal } from '../../Portal';
import * as Popover from '../popover/Popover';
import { Content, Positioner, Root, Trigger } from './Tooltip';

type TipProps = ComponentProps<typeof Root> & { name?: string; tip?: string };

// The DS Tooltip `Basic` story's shape: a trigger and a portaled tooltip.
function Tip({ name = 'Copy', tip = 'Copies the link', ...props }: TipProps) {
  return (
    <Root data-testid={name.toLowerCase()} {...props}>
      <Trigger>{name}</Trigger>
      <Portal>
        <Positioner>
          <Content>{tip}</Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

function Fixture(props: TipProps) {
  return (
    <>
      <button type='button'>before</button>
      <Tip {...props} />
    </>
  );
}

const trigger = (name = 'Copy') => screen.getByRole('button', { name });
const tooltip = (text = 'Copies the link') =>
  screen.queryAllByRole('tooltip').find(el => el.textContent === text) ?? null;
const shownTooltip = (text?: string) => defined(tooltip(text), 'the tooltip');
const mouse = { pointerType: 'mouse' };

// A person's hover, as Ark reads it: moves over the trigger, then leaves it.
const hover = (el: Element) => fireEvent.pointerMove(el, mouse);
const leave = (el: Element) => fireEvent.pointerLeave(el, mouse);
const wait = (ms: number) => act(() => rs.advanceTimersByTime(ms));
const pressEscape = () =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
// The last input decides whether focus opens it, as in Ark (Zag's focus-visible).
const lastInputKeyboard = () => fireEvent.keyDown(document.body, { key: 'Tab' });
const lastInputPointer = () => fireEvent.pointerDown(document.body, mouse);
// Focus no script call made, as a screen reader's: the tooltip patches `focus` to tell them apart.
const nativeFocus = HTMLElement.prototype.focus;

describe('tooltip primitive', () => {
  beforeEach(async () => {
    await fakeTimers();
  });
  afterEach(async () => {
    await realTimers();
    document.head.querySelector('style[data-test]')?.remove();
  });

  it('opens after openDelay on hover', () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    expect(trigger()).not.toHaveAttribute('data-expanded');
    hover(trigger());
    wait(399);
    expect(tooltip()).toBe(null);
    hover(trigger());
    wait(1);
    const tip = shownTooltip();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
    expect(tip).toHaveAttribute('data-state', 'open');
    expect(tip).toHaveAttribute('data-floating-content');
    expect(tip).toHaveAttribute('data-testid', 'copy--content');
    expect(tip).not.toHaveAttribute('tabindex');
    expect(trigger()).toHaveAttribute('aria-describedby', tip.id);
    expect(trigger()).toHaveAttribute('data-state', 'open');
    // Zag's trigger marks open with data-expanded too.
    expect(trigger()).toHaveAttribute('data-expanded', '');
    // Portaled: positioner, then the body.
    expect(tip.parentElement?.parentElement).toBe(document.body);
    // Not interactive: the pointer goes through it, as in Ark.
    expect(tip.style.pointerEvents).toBe('none');
  });

  it('openDelay sets the delay', () => {
    render(<Fixture openDelay={100} />);
    hover(trigger());
    wait(100);
    expect(tooltip()).not.toBe(null);
  });

  it('closes after closeDelay on leave', () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(400);
    leave(trigger());
    wait(149);
    // Ark keeps it open, described and in the stack while it waits.
    expect(tooltip()).toHaveAttribute('data-state', 'open');
    expect(trigger()).toHaveAttribute('aria-describedby');
    wait(1);
    expect(tooltip()).toBe(null);
    expect(trigger()).not.toHaveAttribute('aria-describedby');
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
  });

  it('closeDelay sets the delay', () => {
    render(<Fixture closeDelay={0} />);
    hover(trigger());
    wait(400);
    leave(trigger());
    wait(0);
    expect(tooltip()).toBe(null);
  });

  it('leaving before openDelay never opens it; coming back while it waits to close keeps it', () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(200);
    leave(trigger());
    wait(1000);
    expect(tooltip()).toBe(null);
    expect(onOpenChange).not.toHaveBeenCalled();
    hover(trigger());
    wait(400);
    leave(trigger());
    wait(80);
    hover(trigger());
    wait(1000);
    expect(tooltip()).toHaveAttribute('data-state', 'open');
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  // UI SDK a07c1cc8: `setOpen(true)` asks for the state it has; `open()` still keeps it.
  it('setOpen(true) while it waits to close does not keep it open, open() does', () => {
    const controller = createController<TooltipApi>();
    render(<Fixture controller={controller} />);
    for (const keep of [false, true]) {
      hover(trigger());
      wait(400);
      leave(trigger());
      act(() => {
        if (keep) controller.open();
        else controller.setOpen(true);
      });
      wait(1000);
      expect(tooltip() !== null).toBe(keep);
    }
  });

  it('stays mounted until its exit animation ends', () => {
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=tooltip][data-state="closed"] { animation-name: fade-out; }';
    render(<Fixture />);
    hover(trigger());
    wait(400);
    leave(trigger());
    wait(150);
    const tip = shownTooltip();
    expect(tip).toHaveAttribute('data-state', 'closed');
    expect(trigger()).not.toHaveAttribute('aria-describedby');
    expect(topLayer()).toBe(undefined);
    fireEvent.animationEnd(tip);
    expect(tooltip()).toBe(null);
  });

  it('opens at once on keyboard focus and closes at once on blur', () => {
    render(<Fixture />);
    lastInputKeyboard();
    act(() => trigger().focus());
    expect(tooltip()).toHaveAttribute('data-state', 'open');
    expect(document.activeElement).toBe(trigger());
    act(() => screen.getByRole('button', { name: 'before' }).focus());
    expect(tooltip()).toBe(null);
  });

  it('does not open on pointer focus without hover', () => {
    render(<Fixture />);
    lastInputPointer();
    act(() => trigger().focus());
    wait(1000);
    expect(tooltip()).toBe(null);
  });

  it('opens on a focus no input preceded (a screen reader), not on a script focus', () => {
    render(<Fixture />);
    lastInputPointer();
    act(() => trigger().focus());
    expect(tooltip()).toBe(null);
    act(() => screen.getByRole('button', { name: 'before' }).focus());
    act(() => nativeFocus.call(trigger()));
    expect(tooltip()).toHaveAttribute('data-state', 'open');
    expect(trigger()).toHaveAttribute('aria-describedby', shownTooltip().id);
  });

  it('Escape closes; it opens again only after the pointer leaves and comes back', () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(400);
    pressEscape();
    expect(tooltip()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    hover(trigger());
    wait(1000);
    expect(tooltip()).toBe(null);
    leave(trigger());
    hover(trigger());
    wait(400);
    expect(tooltip()).not.toBe(null);
  });

  it('closeOnEscape false keeps it open on Escape', () => {
    render(<Fixture closeOnEscape={false} />);
    hover(trigger());
    wait(400);
    pressEscape();
    expect(tooltip()).not.toBe(null);
  });

  it('closeOnPointerDown: a press on the trigger closes it, and moving on it does not reopen it', () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(400);
    fireEvent.pointerDown(trigger(), mouse);
    expect(tooltip()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    fireEvent.pointerUp(trigger(), mouse);
    fireEvent.click(trigger());
    hover(trigger());
    wait(1000);
    expect(tooltip()).toBe(null);
  });

  it('closeOnPointerDown false: the press keeps it, the click still closes it, as in Ark', () => {
    render(<Fixture closeOnPointerDown={false} />);
    hover(trigger());
    wait(400);
    fireEvent.pointerDown(trigger(), mouse);
    expect(tooltip()).not.toBe(null);
    fireEvent.click(trigger());
    expect(tooltip()).toBe(null);
  });

  it('a click on the trigger cancels the delay and closes a focus-opened tooltip (Enter too)', () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(200);
    fireEvent.click(trigger());
    wait(1000);
    expect(tooltip()).toBe(null);
    expect(onOpenChange).not.toHaveBeenCalled();
    lastInputKeyboard();
    act(() => trigger().focus());
    expect(tooltip()).not.toBe(null);
    // A button's Enter is a click.
    fireEvent.click(trigger());
    expect(tooltip()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('closeOnScroll: a scroll anywhere closes it, or cancels its delay', () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(400);
    fireEvent.scroll(document.body);
    expect(tooltip()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'scroll' }),
    );
    leave(trigger());
    hover(trigger());
    wait(200);
    fireEvent.scroll(document.body);
    wait(1000);
    expect(tooltip()).toBe(null);
  });

  it('closeOnScroll false keeps it open on scroll', () => {
    render(<Fixture closeOnScroll={false} />);
    hover(trigger());
    wait(400);
    fireEvent.scroll(document.body);
    expect(tooltip()).not.toBe(null);
  });

  it('interactive: pointer over content keeps it open', () => {
    render(<Fixture interactive />);
    hover(trigger());
    wait(400);
    const tip = shownTooltip();
    expect(tip.style.pointerEvents).toBe('auto');
    leave(trigger());
    wait(100);
    fireEvent.pointerEnter(tip, mouse);
    wait(1000);
    expect(tooltip()).toHaveAttribute('data-state', 'open');
    fireEvent.pointerLeave(tip, mouse);
    wait(149);
    expect(tooltip()).not.toBe(null);
    wait(1);
    expect(tooltip()).toBe(null);
  });

  it('not interactive: the content does not keep it open', () => {
    render(<Fixture />);
    hover(trigger());
    wait(400);
    leave(trigger());
    fireEvent.pointerEnter(shownTooltip(), mouse);
    wait(150);
    expect(tooltip()).toBe(null);
  });

  it('disabled never opens', () => {
    const onOpenChange = rs.fn();
    render(<Fixture disabled onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(1000);
    lastInputKeyboard();
    act(() => trigger().focus());
    expect(tooltip()).toBe(null);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('disabled closes an open one; enabled again, it opens on the next hover (no Ark sticky bug)', () => {
    const onOpenChange = rs.fn();
    const { rerender } = render(<Fixture onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(400);
    rerender(<Fixture disabled onOpenChange={onOpenChange} />);
    expect(tooltip()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'disabled' }),
    );
    // Ark ignores this leave while disabled and then never opens on hover again until a second leave.
    leave(trigger());
    rerender(<Fixture />);
    hover(trigger());
    wait(400);
    expect(tooltip()).not.toBe(null);
  });

  it('second trigger opens at once while warm', () => {
    render(
      <>
        <Tip />
        <Tip name='Share' tip='Shares the link' />
      </>,
    );
    hover(trigger());
    wait(400);
    leave(trigger());
    wait(100);
    hover(trigger('Share'));
    expect(tooltip('Shares the link')).not.toBe(null);
    expect(tooltip()).toBe(null);
    // Once none is open or waiting to close, the delay is back.
    leave(trigger('Share'));
    wait(150);
    hover(trigger());
    wait(399);
    expect(tooltip()).toBe(null);
    wait(1);
    expect(tooltip()).not.toBe(null);
  });

  it('only one tooltip open', () => {
    render(
      <>
        <Tip />
        <Tip name='Share' tip='Shares the link' />
      </>,
    );
    hover(trigger());
    wait(400);
    lastInputKeyboard();
    act(() => trigger('Share').focus());
    expect(tooltip('Shares the link')).not.toBe(null);
    expect(tooltip()).toBe(null);
    expect(layerShared().openTooltip).not.toBe(null);
  });

  it('stays one open when the replaced one cancels its close', () => {
    const cancel = rs.fn((open: boolean, details: { cancel(): void }) => {
      if (!open) details.cancel();
    });
    render(
      <>
        <Tip onOpenChange={cancel} />
        <Tip name='Share' tip='Shares the link' />
      </>,
    );
    hover(trigger());
    wait(400);
    leave(trigger());
    hover(trigger('Share'));
    expect(cancel).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'tooltip-switch' }),
    );
    expect(tooltip('Shares the link')).toHaveAttribute('data-state', 'open');
    expect(tooltip()?.getAttribute('data-state')).not.toBe('open');
  });

  it('unmount while open removes its layer and frees the warm slot', () => {
    const { unmount } = render(<Fixture />);
    hover(trigger());
    wait(400);
    expect(topLayer()).not.toBe(undefined);
    unmount();
    expect(topLayer()).toBe(undefined);
    expect(layerShared().openTooltip).toBe(null);
  });

  it('controlled open + onOpenChange(open, details); details.cancel() keeps it closed', () => {
    const onOpenChange = rs.fn();
    const { rerender } = render(<Fixture open={false} onOpenChange={onOpenChange} />);
    hover(trigger());
    wait(400);
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
    expect(tooltip()).toBe(null);
    rerender(<Fixture open onOpenChange={onOpenChange} />);
    expect(tooltip()).not.toBe(null);
    rerender(<Fixture open={false} onOpenChange={onOpenChange} />);
    expect(tooltip()).toBe(null);

    const cancel = rs.fn((_open: boolean, details: { cancel(): void }) => details.cancel());
    rerender(<Fixture onOpenChange={cancel} />);
    leave(trigger());
    hover(trigger());
    wait(400);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(tooltip()).toBe(null);
  });

  it('defaultOpen opens at mount', () => {
    render(<Fixture defaultOpen />);
    expect(tooltip()).toHaveAttribute('data-state', 'open');
  });

  it('content holds no focus', () => {
    render(<Fixture />);
    lastInputKeyboard();
    act(() => trigger().focus());
    const tip = shownTooltip();
    expect(tip).not.toHaveAttribute('tabindex');
    expect(document.activeElement).toBe(trigger());
  });

  it('pushes a tooltip layer under the enclosing one', () => {
    render(<Fixture />);
    hover(trigger());
    wait(400);
    expect(topLayer()?.preset).toBe('tooltip');
    expect(shownTooltip().style.getPropertyValue('--layer-index')).toBe('0');
  });
});

// Ark sets no `type` on an `<a>` trigger (probed on the DS HoverCard WithTooltip story, R127).
describe('tooltip trigger type', () => {
  function Link(props: ComponentProps<'a'>) {
    return <a {...props}>Docs</a>;
  }

  it('is type="button" only on a button host', () => {
    render(
      <>
        <Root>
          <Trigger data-testid='part'>Part</Trigger>
        </Root>
        <Root>
          <Trigger asChild data-testid='button'>
            <button type='button'>Button</button>
          </Trigger>
        </Root>
        <Root>
          <Trigger asChild data-testid='anchor'>
            <a href='#docs'>Anchor</a>
          </Trigger>
        </Root>
        <Root>
          <Trigger asChild data-testid='component'>
            <Link href='#docs' />
          </Trigger>
        </Root>
      </>,
    );
    expect(screen.getByTestId('part')).toHaveAttribute('type', 'button');
    expect(screen.getByTestId('button')).toHaveAttribute('type', 'button');
    expect(screen.getByTestId('anchor')).not.toHaveAttribute('type');
    expect(screen.getByTestId('component')).not.toHaveAttribute('type');
  });

  it("keeps a consumer's type: an asChild submit button still submits", () => {
    render(
      <Root>
        <Trigger asChild data-testid='submit'>
          <button type='submit'>Send</button>
        </Trigger>
      </Root>,
    );
    expect(screen.getByTestId('submit')).toHaveAttribute('type', 'submit');
  });
});

// Real timers: the popover moves focus a frame later.
describe('tooltip primitive, with real timers', () => {
  it("checkPattern(root, 'tooltip') gives 0 problems", async () => {
    const { container } = render(<Fixture />);
    lastInputKeyboard();
    act(() => trigger().focus());
    expect(await patternProblems(container, 'tooltip')).toEqual([]);
  });

  function InPopover() {
    return (
      <Popover.Root>
        <Popover.Trigger>Open</Popover.Trigger>
        <Portal>
          <Popover.Positioner>
            <Popover.Content aria-label='Details'>
              <Tip />
            </Popover.Content>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
    );
  }

  it('tooltip in popover: Escape closes tooltip, then popover', async () => {
    render(<InPopover />);
    act(() => screen.getByRole('button', { name: 'Open' }).focus());
    // Enter opens the popover and moves focus to the trigger inside, which opens the tooltip.
    await keys(document, ['Enter']);
    expect(document.activeElement).toBe(trigger());
    expect(tooltip()).not.toBe(null);
    expect(topLayer()?.preset).toBe('tooltip');
    await keys(document, ['Escape']);
    expect(tooltip()).toBe(null);
    expect(screen.queryByRole('dialog')).not.toBe(null);
    await keys(document, ['Escape']);
    expect(screen.queryByRole('dialog')).toBe(null);
  });

  it('Escape while it waits to close goes to the popover, as in Ark', async () => {
    render(<InPopover />);
    act(() => screen.getByRole('button', { name: 'Open' }).focus());
    await keys(document, ['Enter']);
    hover(trigger());
    leave(trigger());
    await keys(document, ['Escape']);
    expect(screen.queryByRole('dialog')).toBe(null);
  });

  // DS composes a tooltip and a popover on one button through a shared `ids.trigger`; here the
  // triggers nest through `asChild`, so the tooltip trigger sets no id of its own.
  it('nests with a popover trigger on one button, in either order', async () => {
    for (const tooltipOutside of [true, false]) {
      const button = <button type='button'>Both</button>;
      const tip = (child: ReactElement) => <Trigger asChild>{child}</Trigger>;
      const pop = (child: ReactElement) => <Popover.Trigger asChild>{child}</Popover.Trigger>;
      const { unmount } = render(
        <Popover.Root>
          <Root>
            {tooltipOutside ? tip(pop(button)) : pop(tip(button))}
            <Portal>
              <Positioner>
                <Content>Tip</Content>
              </Positioner>
            </Portal>
          </Root>
          <Portal>
            <Popover.Positioner>
              <Popover.Content aria-label='Details'>Body</Popover.Content>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>,
      );
      const both = screen.getByRole('button', { name: 'Both' });
      lastInputKeyboard();
      act(() => both.focus());
      expect(both).toHaveAttribute('aria-describedby', tooltip('Tip')?.id);
      fireEvent.click(both);
      await act(settle);
      expect(both).toHaveAttribute('aria-controls', screen.getByRole('dialog').id);
      expect(both.id).not.toBe('');
      unmount();
    }
  });

  it('a press on the tooltip trigger inside a popover keeps the popover open', async () => {
    render(<InPopover />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    await act(settle);
    hover(trigger());
    await act(() => new Promise(resolve => setTimeout(resolve, 420)));
    expect(tooltip()).not.toBe(null);
    fireEvent.pointerDown(trigger(), mouse);
    await act(settle);
    expect(tooltip()).toBe(null);
    expect(screen.queryByRole('dialog')).not.toBe(null);
  });

  it('closes with parent-close, once, when its logical parent layer is removed', async () => {
    const parent = pushLayer({
      preset: 'dialog',
      element: document.body.appendChild(document.createElement('div')),
      onDismiss: () => undefined,
    });
    const onOpenChange = rs.fn();
    render(
      <LayerParentContext value={() => parent}>
        <Fixture defaultOpen onOpenChange={onOpenChange} />
      </LayerParentContext>,
    );
    await act(settle);
    act(() => parent.remove());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
  });
});
