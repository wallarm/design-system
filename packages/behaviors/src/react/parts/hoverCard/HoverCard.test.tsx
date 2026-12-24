import { type ComponentProps, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { pushLayer } from '../../../behaviors/popups-and-layers/layers';
import { createController } from '../../../kernel/controller';
import type { HoverCardApi } from '../../../primitives/hoverCard/hoverCardPrimitive';
import { settle } from '../../../testing/input';
import { LayerParentContext } from '../../LayerParentContext';
import { Portal } from '../../Portal';
import { Content, Positioner, Root, Trigger } from './HoverCard';

type CardProps = ComponentProps<typeof Root>;

// The DS HoverCard stories' shape: a link trigger and a portaled card.
function Card(props: CardProps) {
  return (
    <>
      <button type='button' data-testid='before'>
        before
      </button>
      <Root data-testid='card' {...props}>
        <Trigger asChild>
          <a href='#jane'>Jane</a>
        </Trigger>
        <Portal>
          <Positioner>
            <Content>Card body</Content>
          </Positioner>
        </Portal>
      </Root>
    </>
  );
}

const trigger = () => screen.getByTestId('card--trigger');
const content = () => screen.queryByTestId('card--content');
const getContent = () => screen.getByTestId('card--content');
const mouse = { pointerType: 'mouse' };
const touch = { pointerType: 'touch' };
const enter = (el: Element, init = mouse) => fireEvent.pointerEnter(el, init);
const leave = (el: Element, init = mouse) => fireEvent.pointerLeave(el, init);
const wait = (ms: number) => act(() => rs.advanceTimersByTime(ms));
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const fadeOut = () => {
  const sheet = document.head.appendChild(document.createElement('style'));
  sheet.dataset.test = '';
  sheet.textContent =
    '[data-slot=hover-card-content][data-state="closed"] { animation-name: out; }';
};

describe('hoverCard primitive', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
    document.head.querySelector('style[data-test]')?.remove();
  });

  it('1. opens 600 ms after a pointer enter, or after a focus', () => {
    const { unmount } = render(<Card />);
    enter(trigger());
    wait(599);
    expect(content()).toBe(null);
    wait(1);
    expect(content()).toHaveAttribute('data-state', 'open');
    expect(trigger()).toHaveAttribute('data-state', 'open');
    unmount();

    render(<Card />);
    act(() => trigger().focus());
    wait(599);
    expect(content()).toBe(null);
    wait(1);
    expect(content()).toHaveAttribute('data-state', 'open');
  });

  it('1b. a focus-opened card the pointer then enters survives the trigger blur', () => {
    render(<Card />);
    act(() => trigger().focus());
    wait(600);
    enter(getContent());
    act(() => trigger().blur());
    wait(1000);
    expect(content()).toHaveAttribute('data-state', 'open');
  });

  it('2. closes 300 ms after a leave, and unmounts after the exit animation', () => {
    fadeOut();
    render(<Card />);
    enter(trigger());
    wait(600);
    leave(trigger());
    wait(299);
    expect(content()).toHaveAttribute('data-state', 'open');
    wait(1);
    const el = getContent();
    expect(el).toHaveAttribute('data-state', 'closed');
    fireEvent.animationEnd(el);
    expect(content()).toBe(null);
  });

  it('3. crossing between the trigger and the content within the delay keeps it open', () => {
    render(<Card />);
    enter(trigger());
    wait(600);
    leave(trigger());
    wait(200);
    enter(getContent());
    wait(1000);
    expect(content()).toHaveAttribute('data-state', 'open');
    leave(getContent());
    wait(200);
    enter(trigger());
    wait(1000);
    expect(content()).toHaveAttribute('data-state', 'open');
  });

  it('4. a leave while opening mounts nothing and calls nothing (R125)', () => {
    const onOpenChange = rs.fn();
    render(<Card onOpenChange={onOpenChange} />);
    enter(trigger());
    wait(300);
    leave(trigger());
    wait(1000);
    expect(content()).toBe(null);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('5. a blur closes a focus-opened card at once, not a pointer-entered one', () => {
    const onOpenChange = rs.fn();
    const { unmount } = render(<Card onOpenChange={onOpenChange} />);
    act(() => trigger().focus());
    wait(600);
    act(() => trigger().blur());
    expect(content()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'focus-out' }),
    );
    unmount();

    render(<Card />);
    enter(trigger());
    act(() => trigger().focus());
    wait(600);
    act(() => trigger().blur());
    wait(1000);
    expect(content()).toHaveAttribute('data-state', 'open');
  });

  it('6. Escape and an outside press close it from open, not while it waits to close', async () => {
    const onOpenChange = rs.fn();
    const { unmount } = render(<Card onOpenChange={onOpenChange} />);
    enter(trigger());
    wait(600);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(content()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    enter(trigger());
    wait(600);
    fireEvent.pointerDown(screen.getByTestId('before'), mouse);
    await frame();
    expect(content()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'outside-press' }),
    );
    unmount();

    render(<Card />);
    enter(trigger());
    wait(600);
    leave(trigger());
    wait(100);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    fireEvent.pointerDown(screen.getByTestId('before'), mouse);
    await frame();
    expect(content()).toHaveAttribute('data-state', 'open');
    wait(200);
    expect(content()).toBe(null);
  });

  it('7. a touch enter opens nothing', () => {
    render(<Card />);
    enter(trigger(), touch);
    wait(1200);
    expect(content()).toBe(null);
  });

  it('8. a re-enter while it fades out reopens at 0 ms without unmounting', () => {
    fadeOut();
    render(<Card />);
    enter(trigger());
    wait(600);
    const el = getContent();
    leave(trigger());
    wait(350);
    expect(el).toHaveAttribute('data-state', 'closed');
    enter(trigger());
    wait(0);
    expect(content()).toBe(el);
    expect(el).toHaveAttribute('data-state', 'open');
    fireEvent.animationEnd(el);
    expect(content()).toBe(el);
  });

  it('10. onOpenChange runs before data-state flips', () => {
    const seen: (string | null)[] = [];
    const onOpenChange = () => seen.push(content()?.getAttribute('data-state') ?? null);
    render(<Card onOpenChange={onOpenChange} />);
    enter(trigger());
    wait(600);
    leave(trigger());
    wait(300);
    // Opening, the content is not in the page yet; closing, it still shows open.
    expect(seen).toEqual([null, 'open']);
  });

  it('11. trigger and content attributes', () => {
    render(<Card />);
    const a = trigger();
    expect(a.tagName).toBe('A');
    expect(a).not.toHaveAttribute('type');
    expect(a).not.toHaveAttribute('id');
    expect(a.getAttributeNames().filter(name => name.startsWith('aria-'))).toEqual([]);
    expect(a).toHaveAttribute('data-state', 'closed');
    expect(a).toHaveAttribute('data-slot', 'hover-card-trigger');
    enter(a);
    wait(600);
    const el = getContent();
    expect(el).toHaveAttribute('tabindex', '-1');
    expect(el).not.toHaveAttribute('role');
    expect(el).toHaveAttribute('data-floating-content');
    expect(el).toHaveAttribute('data-slot', 'hover-card-content');
    expect(el.parentElement).toHaveAttribute('data-slot', 'hover-card-positioner');
    expect(document.activeElement).toBe(document.body);
  });

  it('12. a reopen mid-exit reports reopen: true, a normal open reopen: false', () => {
    fadeOut();
    const onOpenChange = rs.fn();
    render(<Card onOpenChange={onOpenChange} />);
    enter(trigger());
    wait(600);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-hover', reopen: false }),
    );
    leave(trigger());
    wait(300);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'trigger-hover', reopen: false }),
    );
    enter(getContent());
    wait(0);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-hover', reopen: true }),
    );
  });
});

function Controlled({ onOpenChange }: { onOpenChange?: CardProps['onOpenChange'] }) {
  const [open, setOpen] = useState(false);
  const show = () => setOpen(true);
  const hide = () => setOpen(false);
  return (
    <>
      <button type='button' data-testid='show' onClick={show}>
        show
      </button>
      <button type='button' data-testid='hide' onClick={hide}>
        hide
      </button>
      <Card open={open} onOpenChange={onOpenChange} />
    </>
  );
}

// Real timers: the position lands after the floating-ui promise and a frame.
describe('hoverCard primitive, controlled', () => {
  afterEach(() => {
    document.head.querySelector('style[data-test]')?.remove();
  });

  it('9. the parent opens, positions and closes it; a leave asks and waits', async () => {
    fadeOut();
    const onOpenChange = rs.fn();
    render(<Controlled onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByTestId('show'));
    await act(settle);
    const el = getContent();
    expect(el).toHaveAttribute('data-state', 'open');
    expect(el).toHaveAttribute('data-side', 'bottom');
    expect(el).toHaveAttribute('data-placement', 'bottom');

    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      enter(trigger());
      leave(trigger());
      wait(300);
    } finally {
      rs.useRealTimers();
    }
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
    expect(content()).toHaveAttribute('data-state', 'open');

    fireEvent.click(screen.getByTestId('hide'));
    expect(content()).toHaveAttribute('data-state', 'closed');
    fireEvent.animationEnd(el);
    expect(content()).toBe(null);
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
        <Card defaultOpen onOpenChange={onOpenChange} />
      </LayerParentContext>,
    );
    await frame();
    act(() => parent.remove());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
  });
});

// C19 probes: one case per UI SDK 64223f12 hover card fix, titled by its commit subject.
describe('UI SDK 64223f12 hover card fixes', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  // ddee2a45, from tests/specs/hover-card.spec.ts: the half for one trigger (ours shares no card).
  // Skipped by R288: Zag 1.43.3's `open` takes POINTER_LEAVE to `closing` whatever has focus.
  it.skip('let keyboard focus move an open shared hover card to the next trigger', () => {
    render(<Card />);
    enter(trigger());
    wait(600);
    act(() => trigger().focus());
    leave(trigger());
    wait(1000);
    expect(content()).toHaveAttribute('data-state', 'open');
  });

  // 28f70b21, from packages/core/test/create-popup.test.ts. Skipped by R288: a Zag 1.43.3 hover
  // card knows no other one, so a DS card stays for its own close delay.
  it.skip('close a hover-opened popup when another opens on hover', () => {
    render(
      <>
        <Card openDelay={0} />
        <Card openDelay={0} data-testid='second' />
      </>,
    );
    enter(trigger());
    wait(0);
    leave(trigger());
    enter(screen.getByTestId('second--trigger'));
    wait(0);
    expect(screen.getByTestId('second--content')).toHaveAttribute('data-state', 'open');
    expect(content()).toBe(null);
  });

  // a07c1cc8: `setOpen(true)` on an open card no longer keeps it once the pointer leaves.
  it('ignore setOpen for the state a popup has or is changing to', () => {
    const controller = createController<HoverCardApi>();
    render(<Card controller={controller} />);
    enter(trigger());
    wait(600);
    leave(trigger());
    wait(100);
    act(() => {
      controller.setOpen(true);
    });
    wait(200);
    expect(content()).toBe(null);
  });
});
