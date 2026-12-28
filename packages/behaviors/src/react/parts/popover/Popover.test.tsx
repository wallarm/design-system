import { type ComponentProps, type ReactNode, StrictMode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { layerCount, pushLayer, topLayer } from '../../../behaviors/popups-and-layers/layers';
import { createController } from '../../../kernel/controller';
import type { PopoverApi } from '../../../primitives/popover/popoverPrimitive';
import { patternProblems } from '../../../testing';
import { keys, settle } from '../../../testing/input';
import { emulateAndroidBack, openCloseWatchers, pressBack } from '../../../tests/androidBack';
import { ofType } from '../../../tests/dom';
import { LayerParentContext } from '../../LayerParentContext';
import { Portal } from '../../Portal';
import { Close, Content, Positioner, Root, Trigger, usePopoverState } from './Popover';

type FixtureProps = ComponentProps<typeof Root> & { body?: ReactNode };

const BODY = (
  <>
    <p>Text</p>
    <button type='button'>One</button>
    <button type='button'>Two</button>
  </>
);

// The DS Popover `Basic` story's shape: a portaled dialog with buttons, and a page around the trigger.
function Fixture({ body = BODY, children, ...props }: FixtureProps) {
  return (
    <>
      <button type='button'>before</button>
      <Root data-testid='popover' {...props}>
        <Trigger>Open</Trigger>
        <Portal>
          <Positioner>
            <Content aria-label='Details'>
              {body}
              {children}
            </Content>
          </Positioner>
        </Portal>
      </Root>
      <button type='button'>after</button>
    </>
  );
}

const trigger = () => screen.getByRole('button', { name: 'Open' });
// An effect 300 ms long that hasn't started.
class StuckEffect implements AnimationEffect {
  getComputedTiming(): ComputedEffectTiming {
    return { endTime: 300, localTime: 0 };
  }
  getTiming() {
    return {};
  }
  updateTiming = () => undefined;
}

// An animation that never finishes (jsdom has no `Animation`).
class StuckAnimation extends EventTarget implements Animation {
  id = '';
  currentTime: CSSNumberish | null = null;
  overallProgress: number | null = null;
  effect: AnimationEffect | null = new StuckEffect();
  pending = false;
  playState: AnimationPlayState = 'running';
  playbackRate = 1;
  replaceState: AnimationReplaceState = 'active';
  startTime: CSSNumberish | null = null;
  timeline: AnimationTimeline | null = null;
  oncancel = null;
  onfinish = null;
  onremove = null;
  readonly finished = new Promise<Animation>(() => undefined);
  readonly ready: Promise<Animation> = Promise.resolve(this);
  cancel = () => undefined;
  commitStyles = () => undefined;
  finish = () => undefined;
  pause = () => undefined;
  persist = () => undefined;
  play = () => undefined;
  reverse = () => undefined;
  updatePlaybackRate = () => undefined;
}

const dialog = () => screen.queryByRole('dialog');
// The open dialog, or a thrown error when none is open.
const openDialog = () => screen.getByRole('dialog');
const button = (name: string) => screen.getByRole('button', { name });
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));

function mouse(type: string, target: Element, button = 0) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, composed: true, pointerType: 'mouse', button }),
  );
}
// A mouse press outside: Ark dismisses a frame after pointerdown, once the press moved focus.
async function pressOutside(target: Element, button = 0) {
  mouse('pointerdown', target, button);
  if (target instanceof HTMLElement && target.matches('button')) target.focus();
  mouse('pointerup', target, button);
  fireEvent.click(target);
  await act(settle);
}

async function openByClick() {
  fireEvent.click(trigger());
  await act(settle);
}

afterEach(() => {
  document.head.querySelector('style[data-test]')?.remove();
});

describe('popover primitive', () => {
  it('trigger click toggles open', async () => {
    render(<Fixture />);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(dialog()).toBe(null);
    await openByClick();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('data-state', 'open');
    const content = openDialog();
    expect(trigger()).toHaveAttribute('aria-controls', content.id);
    expect(content).toHaveAttribute('data-state', 'open');
    expect(content).toHaveAttribute('data-floating-content');
    expect(content).toHaveAttribute('tabindex', '-1');
    expect(content).toHaveAttribute('data-testid', 'popover--content');
    // Portaled: positioner, then the body.
    expect(content.parentElement?.parentElement).toBe(document.body);
    fireEvent.click(trigger());
    await act(settle);
    expect(dialog()).toBe(null);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('controlled open + onOpenChange(open, details)', async () => {
    const onOpenChange = rs.fn();
    const { rerender } = render(<Fixture open={false} onOpenChange={onOpenChange} />);
    await openByClick();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(dialog()).toBe(null);
    rerender(<Fixture open onOpenChange={onOpenChange} />);
    await act(settle);
    expect(dialog()).not.toBe(null);
    // Opened by its parent, focus still moves in, as Ark's controlled open does.
    expect(document.activeElement).toBe(button('One'));
    await keys(document, ['Escape']);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    expect(dialog()).not.toBe(null);
    rerender(<Fixture open={false} onOpenChange={onOpenChange} />);
    await act(settle);
    expect(dialog()).toBe(null);
    expect(document.activeElement).toBe(trigger());
  });

  it('details.cancel() keeps it closed', async () => {
    const onOpenChange = rs.fn((_open: boolean, details: { cancel(): void }) => details.cancel());
    render(<Fixture onOpenChange={onOpenChange} />);
    await openByClick();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(dialog()).toBe(null);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('Escape closes and focuses trigger', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await openByClick();
    await keys(document, ['Escape']);
    expect(dialog()).toBe(null);
    expect(document.activeElement).toBe(trigger());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
  });

  it('closeOnEscape false keeps it open', async () => {
    render(<Fixture closeOnEscape={false} />);
    await openByClick();
    await keys(document, ['Escape']);
    expect(dialog()).not.toBe(null);
  });

  it('outside press closes and focuses trigger', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await openByClick();
    await pressOutside(document.body);
    expect(dialog()).toBe(null);
    expect(document.activeElement).toBe(trigger());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'outside-press' }),
    );
  });

  it('an outside press on a focusable element leaves focus there, as Ark does', async () => {
    render(<Fixture />);
    await openByClick();
    await pressOutside(button('before'));
    expect(dialog()).toBe(null);
    expect(document.activeElement).toBe(button('before'));
  });

  it('a right press outside closes without moving focus back, as Ark does', async () => {
    render(<Fixture />);
    await openByClick();
    act(() => button('One').focus());
    await pressOutside(document.body, 2);
    expect(dialog()).toBe(null);
    expect(document.activeElement).not.toBe(trigger());
  });

  it('closeOnOutsidePress false keeps it open on an outside press and outside focus', async () => {
    render(<Fixture closeOnOutsidePress={false} />);
    await openByClick();
    await pressOutside(document.body);
    expect(dialog()).not.toBe(null);
    act(() => button('after').focus());
    await act(settle);
    expect(dialog()).not.toBe(null);
  });

  it('a press inside the content keeps it open', async () => {
    render(<Fixture />);
    await openByClick();
    await pressOutside(screen.getByText('Text'));
    expect(dialog()).not.toBe(null);
  });

  it('focus moves into content on open: the first tabbable element', async () => {
    render(<Fixture />);
    act(() => trigger().focus());
    await keys(document, ['Enter']);
    expect(document.activeElement).toBe(button('One'));
  });

  it('focus moves onto the content when it holds no tabbable element', async () => {
    render(<Fixture body={<p>Only text</p>} />);
    await openByClick();
    expect(document.activeElement).toBe(dialog());
  });

  it('an [autofocus] element takes focus on open', async () => {
    render(
      <Fixture
        body={
          <>
            <button type='button'>One</button>
            <input aria-label='Name' data-autofocus='' />
          </>
        }
      />,
    );
    await openByClick();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
  });

  it('defaultOpen opens at mount and moves no focus, as Ark does', async () => {
    render(<Fixture defaultOpen />);
    await act(settle);
    expect(dialog()).not.toBe(null);
    expect(document.activeElement).toBe(document.body);
  });

  it('Tab past the last element goes to the one after the trigger and closes it', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await openByClick();
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(button('Two'));
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(button('after'));
    expect(dialog()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'focus-out' }),
    );
  });

  it('Shift+Tab from the first element goes to the trigger and keeps it open; Tab goes back in', async () => {
    render(<Fixture />);
    await openByClick();
    await keys(document, ['Shift+Tab']);
    expect(document.activeElement).toBe(trigger());
    expect(dialog()).not.toBe(null);
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(button('One'));
    await keys(document, ['Shift+Tab', 'Shift+Tab']);
    expect(document.activeElement).toBe(button('before'));
    expect(dialog()).toBe(null);
  });

  it('Tab from a content with no tabbable element goes to the one after the trigger', async () => {
    render(<Fixture body={<p>Only text</p>} />);
    await openByClick();
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(button('after'));
    expect(dialog()).toBe(null);
  });

  it('Close closes and focuses trigger', async () => {
    const onOpenChange = rs.fn();
    render(
      <Fixture onOpenChange={onOpenChange}>
        <Close>Dismiss</Close>
      </Fixture>,
    );
    await openByClick();
    expect(button('Dismiss')).toHaveAttribute('type', 'button');
    fireEvent.click(button('Dismiss'));
    await act(settle);
    expect(dialog()).toBe(null);
    expect(document.activeElement).toBe(trigger());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'close-press' }),
    );
  });

  it('a close by a pick or an action inside (item-press, action) focuses the trigger', async () => {
    let api: PopoverApi | undefined;
    function Probe() {
      // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
      api = usePopoverState((_state, instance) => instance);
      return null;
    }
    const onOpenChange = rs.fn();
    render(
      <Fixture onOpenChange={onOpenChange}>
        <Probe />
      </Fixture>,
    );
    for (const reason of ['item-press', 'action'] as const) {
      await openByClick();
      expect(document.activeElement).not.toBe(trigger());
      act(() => {
        api?.setOpen(false, reason);
      });
      await act(settle);
      expect(dialog()).toBe(null);
      expect(document.activeElement).toBe(trigger());
      expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason }));
    }
  });

  it('content stays mounted until exit animation ends', async () => {
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=dialog][data-state="closed"] { animation-name: fade-out; }';
    render(<Fixture />);
    await openByClick();
    await keys(document, ['Escape']);
    const content = openDialog();
    expect(content).toHaveAttribute('data-state', 'closed');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveAttribute('aria-controls', content.id);
    // Leaving, it is no layer: a second Escape has nothing to close.
    expect(topLayer()).toBe(undefined);
    fireEvent.animationEnd(content);
    expect(dialog()).toBe(null);
    expect(trigger()).not.toHaveAttribute('aria-controls');
  });

  it('reopening while it leaves keeps the same content and drops the exit', async () => {
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.dataset.test = '';
    sheet.textContent = '[role=dialog][data-state="closed"] { animation-name: fade-out; }';
    render(<Fixture />);
    await openByClick();
    await keys(document, ['Escape']);
    const content = openDialog();
    await openByClick();
    expect(dialog()).toBe(content);
    expect(content).toHaveAttribute('data-state', 'open');
    expect(topLayer()).not.toBe(undefined);
    fireEvent.animationEnd(content);
    expect(dialog()).toBe(content);
  });

  it('unmount while open removes the layer', async () => {
    const { unmount } = render(<Fixture />);
    await openByClick();
    expect(topLayer()).not.toBe(undefined);
    unmount();
    expect(topLayer()).toBe(undefined);
  });

  it('pushes its layer and sets --layer-index on the content', async () => {
    render(<Fixture />);
    await openByClick();
    expect(openDialog().style.getPropertyValue('--layer-index')).toBe('0');
  });

  it('a nested popover is a logical child: a press in it keeps the outer one, Escape closes it first', async () => {
    render(
      <StrictMode>
        <Fixture>
          <Root>
            <Trigger>Inner</Trigger>
            <Portal>
              <Positioner>
                <Content aria-label='Inner details'>
                  <button type='button'>Deep</button>
                </Content>
              </Positioner>
            </Portal>
          </Root>
        </Fixture>
      </StrictMode>,
    );
    await openByClick();
    fireEvent.click(button('Inner'));
    await act(settle);
    const inner = screen.getByRole('dialog', { name: 'Inner details' });
    expect(inner.style.getPropertyValue('--layer-index')).toBe('1');
    // The inner content is portaled to the body, outside the outer content's DOM.
    expect(screen.getByRole('dialog', { name: 'Details' }).contains(inner)).toBe(false);
    await pressOutside(button('Deep'));
    expect(screen.getAllByRole('dialog')).toHaveLength(2);
    await keys(document, ['Escape']);
    expect(screen.getAllByRole('dialog').map(el => el.getAttribute('aria-label'))).toEqual([
      'Details',
    ]);
    expect(document.activeElement).toBe(button('Inner'));
    await keys(document, ['Escape']);
    expect(dialog()).toBe(null);
  });

  it('positions the positioner while open', async () => {
    render(<Fixture />);
    await openByClick();
    await frame();
    const positioner = ofType(openDialog().parentElement, HTMLElement, 'positioner');
    expect(positioner).toHaveAttribute('data-side', 'bottom');
    expect(dialog()).toHaveAttribute('data-side', 'bottom');
    expect(positioner.style.position).toBe('absolute');
  });

  it('measures the anchor instead of the trigger when one is given (a date picker control)', async () => {
    const anchor = document.createElement('div');
    document.body.append(anchor);
    const measured = rs.spyOn(anchor, 'getBoundingClientRect');
    render(<Fixture anchor={anchor} />);
    const fromTrigger = rs.spyOn(trigger(), 'getBoundingClientRect');
    await openByClick();
    await frame();
    expect(measured).toHaveBeenCalled();
    expect(fromTrigger).not.toHaveBeenCalled();
    anchor.remove();
  });

  it('measures a virtual anchor (a rect with no element) when one is given', async () => {
    const getBoundingClientRect = rs.fn(() => ({
      x: 10,
      y: 20,
      left: 10,
      top: 20,
      right: 60,
      bottom: 40,
      width: 50,
      height: 20,
    }));
    render(<Fixture anchor={{ getBoundingClientRect }} />);
    await openByClick();
    await frame();
    expect(getBoundingClientRect).toHaveBeenCalled();
  });

  it("checkPattern(root, 'dialog') gives 0 problems", async () => {
    const { container } = render(<Fixture />);
    act(() => trigger().focus());
    await keys(document, ['Enter']);
    expect(await patternProblems(container, 'dialog')).toEqual([]);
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
    await frame();
    act(() => parent.remove());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
    await frame();
    expect(document.activeElement).not.toBe(trigger());
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 popover fix, titled by its commit subject.
describe('UI SDK 64223f12 popover fixes', () => {
  // f29cbc41, from tests/specs/popover.spec.ts; its select half is in Select.test.tsx.
  it("handle escape on a popup's content before its ancestors", async () => {
    const heard = rs.fn();
    const onKeyDown = (event: KeyboardEvent) => heard(event.defaultPrevented);
    document.body.addEventListener('keydown', onKeyDown);
    try {
      render(<Fixture />);
      await openByClick();
      await keys(document, ['Escape']);
      expect(dialog()).toBe(null);
      expect(heard.mock.calls).toEqual([[true]]);
    } finally {
      document.body.removeEventListener('keydown', onKeyDown);
    }
  });

  // 359cbf39, from tests/specs/popover.enhancements.spec.ts. Skipped by R288: Zag 1.43.3 dismisses
  // on `focusin` outside, which focus leaving the page never fires, so a DS popover stays open.
  it.skip('close a non-modal popup when tab takes focus out of the page', async () => {
    render(<Fixture />);
    button('after').setAttribute('disabled', '');
    await openByClick();
    act(() => button('Two').focus());
    fireEvent.keyDown(button('Two'), { key: 'Tab' });
    act(() => button('Two').blur());
    await act(settle);
    expect(dialog()).toBe(null);
  });

  // a07c1cc8: a view that writes `open` back while or after it changes. Its menu specs are in
  // Menu.test.tsx. Focus the person moved out stays there, as without the write.
  it.each(['during', 'after'])(
    'ignore setOpen for the state a popup has or is changing to: written back %s',
    async when => {
      const controller = createController<PopoverApi>();
      const onOpenChange = rs.fn((open: boolean) => {
        if (when === 'during') controller.setOpen(open);
        else queueMicrotask(() => controller.setOpen(open));
      });
      render(<Fixture controller={controller} onOpenChange={onOpenChange} />);
      await openByClick();
      expect(document.activeElement).toBe(button('One'));
      act(() => button('Two').focus());
      await act(async () => {
        controller.setOpen(true);
        await settle();
      });
      expect(document.activeElement).toBe(button('Two'));
      act(() => button('after').focus());
      await act(settle);
      expect(dialog()).toBe(null);
      expect(document.activeElement).toBe(button('after'));
      expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
    },
  );

  // 708ac1d5, from packages/react/test/popover-nested-open-shows.test.tsx. Ours orders the stack
  // by nesting instead of showing again, so each level is pushed once.
  it('show nested popups mounted open together once per enclosing level', async () => {
    const nest = (level: number): ReactNode =>
      level === 8 ? (
        'Leaf'
      ) : (
        <Root defaultOpen>
          <Trigger>Level {level}</Trigger>
          <Portal>
            <Positioner>
              <Content aria-label={`Level ${level}`}>{nest(level + 1)}</Content>
            </Positioner>
          </Portal>
        </Root>
      );
    const before = layerCount();
    render(nest(0));
    await act(settle);
    expect(layerCount() - before).toBe(8);
    const levels = Array.from({ length: 8 }, (_, level) =>
      screen
        .getByRole('dialog', { name: `Level ${level}` })
        .style.getPropertyValue('--layer-index'),
    );
    expect(levels).toEqual(['0', '1', '2', '3', '4', '5', '6', '7']);
  });

  // e1ccd556, from packages/core/test/popup-exit-release.test.ts. A kept exit would be stopped, and
  // so unlisten, as the content leaves.
  it("release a closed popup's content when its exit has nothing to animate", async () => {
    render(<Fixture />);
    await openByClick();
    const removed = rs.spyOn(openDialog(), 'removeEventListener');
    fireEvent.click(trigger());
    await act(settle);
    expect(dialog()).toBe(null);
    expect(removed).not.toHaveBeenCalledWith('animationend', expect.anything());
  });

  const nests = (warn: { mock: { calls: unknown[][] } }) =>
    warn.mock.calls.some(call => String(call[0]).includes('nests forms'));

  // 349836bd's popover half, from packages/core/test/popup-in-form.test.ts: a dev warning when the
  // content holds a form and renders inside another one. Its command half is in Command.test.tsx.
  it.each([
    ['holding a form, warns', true],
    ['holding only fields, stays quiet', false],
  ])("keep a popover's command and form from submitting the form around it: %s", (_, warned) => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      render(
        <form>
          <Root defaultOpen>
            <Trigger>Filter</Trigger>
            <Positioner>
              <Content aria-label='Filter'>
                {warned ? (
                  <form>
                    <input aria-label='Name' />
                  </form>
                ) : (
                  <input aria-label='Name' />
                )}
              </Content>
            </Positioner>
          </Root>
        </form>,
      );
      expect(nests(warn)).toBe(warned);
    } finally {
      warn.mockRestore();
    }
  });
});

// UI SDK ae79760a (`tests/specs/popover.spec.ts`, "Android's back gesture").
describe("Android's back gesture (UI SDK)", () => {
  let undo: () => void = () => undefined;
  afterEach(() => {
    undo();
    rs.restoreAllMocks();
  });

  it('Back closes the popover with reason back and returns focus to the trigger', async () => {
    undo = emulateAndroidBack();
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    trigger().focus();
    await openByClick();
    await frame();
    act(() => pressBack());
    await act(settle);
    expect(dialog()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'back' }),
    );
    expect(document.activeElement).toBe(trigger());
  });

  it('a popover closed another way leaves Back to the page', async () => {
    undo = emulateAndroidBack();
    render(<Fixture />);
    await openByClick();
    expect(openCloseWatchers()).toBe(1);
    await keys(document, ['Escape']);
    expect(dialog()).toBe(null);
    expect(openCloseWatchers()).toBe(0);
  });

  for (const [cancelable, title] of [
    [true, 'with a user activation to spend, it keeps Back too'],
    [false, 'without one, the next Back goes to the page'],
  ] as const) {
    it(`Back reports an attempt and keeps a popover that isn't dismissible open; ${title}`, async () => {
      undo = emulateAndroidBack();
      const attempt = rs.fn();
      render(<Fixture dismissible={false} onDismissAttempt={attempt} />);
      await openByClick();
      act(() => pressBack({ cancelable }));
      await act(settle);
      expect(dialog()).not.toBe(null);
      expect(attempt).toHaveBeenCalledTimes(1);
      expect(attempt).toHaveBeenCalledWith(expect.objectContaining({ reason: 'back' }));
      expect(openCloseWatchers()).toBe(cancelable ? 1 : 0);
    });
  }
});

describe('UI SDK popover fixes after c0159a7b', () => {
  // 69d62871, from packages/react/test/popover-unmount-mid-exit.test.tsx.
  it('a popover removed while it animates out ends its exit at once', async () => {
    const completed: boolean[] = [];
    const onOpenChangeComplete = (open: boolean) => completed.push(open);
    const { unmount } = render(<Fixture defaultOpen onOpenChangeComplete={onOpenChangeComplete} />);
    await act(settle);
    const stuck: Animation[] = [new StuckAnimation()];
    const getAnimations = rs.fn(() => stuck);
    Element.prototype.getAnimations = getAnimations;
    try {
      act(() => button('One').focus());
      await keys(document, ['Escape']);
      expect(completed).not.toContain(false);
      unmount();
      expect(completed).toContain(false);
    } finally {
      Reflect.deleteProperty(Element.prototype, 'getAnimations');
    }
  });

  // f128ea6e, from packages/react/test/popover-controlled-close-focusout.test.tsx. Ours returns
  // focus a frame on (as Ark) for an uncontrolled close too, so both hold the content until then.
  it.each([
    ['controlled', true],
    ['uncontrolled', false],
  ])(
    'closing a %s popover moves focus to the trigger before the content leaves',
    async (_, controlled) => {
      function Controlled() {
        const [open, setOpen] = useState(true);
        return <Fixture open={open} onOpenChange={setOpen} />;
      }
      render(controlled ? <Controlled /> : <Fixture defaultOpen />);
      await act(settle);
      const inside = button('One');
      act(() => inside.focus());
      expect(document.activeElement).toBe(inside);
      const leftFor: (EventTarget | null)[] = [];
      const onFocusOut = (event: FocusEvent) => leftFor.push(event.relatedTarget);
      document.addEventListener('focusout', onFocusOut);
      const actEnv: unknown = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
      // React's own scheduling renders the close before a frame runs.
      Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
      try {
        inside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 50));
        expect(leftFor).toEqual([trigger()]);
        expect(document.activeElement).toBe(trigger());
        expect(inside.isConnected).toBe(false);
      } finally {
        Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnv);
        document.removeEventListener('focusout', onFocusOut);
      }
    },
  );
});
