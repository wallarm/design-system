import { type ComponentProps, type ReactNode, StrictMode } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { insideActiveTrap, trapFocus } from '../../../behaviors/focus-and-keys/focusTrap';
import { type Layer, pushLayer, topLayer } from '../../../behaviors/popups-and-layers/layers';
import type {
  TourOpenChange,
  TourStepChange,
  TourStepConfig,
} from '../../../primitives/tour/tourPrimitive';
import { patternProblems } from '../../../testing';
import { keys, settle } from '../../../testing/input';
import { byTestId, defined } from '../../../tests/dom';
import { captureNameWarnings } from '../../../tests/nameWarnings';
import { Portal } from '../../Portal';
import * as TooltipParts from '../tooltip/Tooltip';
import {
  Action,
  Backdrop,
  Close,
  Content,
  Control,
  Description,
  Positioner,
  Progress,
  Root,
  Spotlight,
  Title,
  useTourState,
} from './Tour';

const target = () => document.getElementById('target');
const steps: TourStepConfig[] = [
  { id: 'a', type: 'dialog' },
  { id: 'b', target },
  { id: 'c', type: 'dialog' },
];

const selectApi = (_state: unknown, api: { start(step?: string): void }) => api;

function Starter() {
  const api = useTourState(selectApi);
  function start() {
    api?.start();
  }
  return (
    <button type='button' onClick={start}>
      Start
    </button>
  );
}

type FixtureProps = Omit<ComponentProps<typeof Root>, 'steps'> & {
  steps?: TourStepConfig[];
  backdrop?: boolean;
  title?: boolean;
  description?: boolean;
  body?: ReactNode;
  custom?: ComponentProps<typeof Action>['action'];
};

// The DS Tour's shape, unstyled: a page target, then the portaled backdrop, spotlight and content.
function Fixture({
  backdrop = true,
  title = true,
  description = true,
  body,
  custom,
  ...props
}: FixtureProps) {
  return (
    <>
      <button type='button' id='target'>
        Target
      </button>
      <Root data-testid='tour' steps={steps} {...props}>
        <Starter />
        <Portal>
          {backdrop && <Backdrop />}
          <Spotlight />
          <Positioner>
            <Content>
              {title && <Title>Title</Title>}
              {description && <Description>About</Description>}
              <Close>X</Close>
              <Control>
                <Progress />
                <Action action='previous'>Back</Action>
                <Action action='next'>Next</Action>
                {custom && <Action action={custom}>Custom</Action>}
              </Control>
              {body}
            </Content>
          </Positioner>
        </Portal>
      </Root>
      <button type='button'>after</button>
    </>
  );
}

const byId = (id: string) => screen.queryByTestId(id);
// The element of a test id, or a thrown error while it isn't rendered.
const need = (id: string) => byTestId(id, HTMLElement);
const content = () => byId('tour--content');
const button = (name: string) => screen.getByRole('button', { name, hidden: true });
const flush = () => act(settle);

async function start() {
  const starter = button('Start');
  starter.focus();
  fireEvent.click(starter);
  await flush();
}
async function press(key: string) {
  await act(() => keys(document, [key]));
}
function mouse(type: string, el: Element, init: PointerEventInit = {}) {
  el.dispatchEvent(
    new PointerEvent(type, { bubbles: true, pointerType: 'mouse', button: 0, ...init }),
  );
}
async function pressAt(el: Element, clientX: number, clientY: number) {
  mouse('pointerdown', el, { clientX, clientY });
  mouse('pointerup', el, { clientX, clientY });
  fireEvent.click(el, { clientX, clientY });
  await flush();
}
const stubRect = (el: Element, left: number, top: number, width: number, height: number) => {
  el.getBoundingClientRect = () => new DOMRect(left, top, width, height);
};

afterEach(() => {
  expect(insideActiveTrap(document.body)).toBe(false);
});

describe('tour view: content', () => {
  it('ARIA while a step shows; closed, nothing is in the page', async () => {
    render(<Fixture />);
    expect(content()).toBe(null);
    await start();
    const el = need('tour--content');
    expect(el).toHaveAttribute('role', 'alertdialog');
    expect(el).toHaveAttribute('aria-modal', 'true');
    expect(el).toHaveAttribute('aria-live', 'polite');
    expect(el).toHaveAttribute('aria-atomic', 'true');
    expect(el).toHaveAttribute('tabindex', '-1');
    expect(el).toHaveAttribute('data-state', 'open');
    expect(el).toHaveAttribute('data-type', 'dialog');
    expect(el).toHaveAttribute('data-step', 'a');
    expect(el).not.toHaveAttribute('hidden');
    expect(el.getAttribute('aria-labelledby')).toBe(need('tour--title').id);
    expect(el.getAttribute('aria-describedby')).toBe(need('tour--description').id);
    expect(byId('tour--title')).toHaveAttribute('data-placement', 'center');
    const control = need('tour--control');
    expect(control).toHaveAttribute('data-slot', 'tour-control');
    expect(control).toHaveAttribute('data-type', 'dialog');
    expect(control).toHaveAttribute('data-placement', 'center');
    expect(control).not.toHaveAttribute('role');
    await press('Escape');
    expect(content()).toBe(null);
    expect(byId('tour--backdrop')).toBe(null);
  });

  // Ours (R288a): Ark keeps the reference while any part of the kind is mounted.
  it('keeps aria-describedby while a second description stays after the first unmounts', async () => {
    const more = <Description>More</Description>;
    const { rerender } = render(<Fixture body={more} />);
    await start();
    rerender(<Fixture description={false} body={more} />);
    await flush();
    expect(content()).toHaveAttribute('aria-describedby');
    await press('Escape');
  });

  it('no dangling aria refs without a title or description (O9)', async () => {
    const warnings = captureNameWarnings();
    render(<Fixture title={false} description={false} />);
    await start();
    expect(content()).not.toHaveAttribute('aria-labelledby');
    expect(content()).not.toHaveAttribute('aria-describedby');
    expect(await warnings()).toEqual([
      '[behaviors] tour.content has no accessible name. Add text, aria-label or aria-labelledby. (WDS-B010)',
    ]);
    await press('Escape');
  });

  it('actions carry no aria-label (O4); the X is "close tour"; next / previous disabled at the ends', async () => {
    render(<Fixture />);
    await start();
    expect(button('Back')).not.toHaveAttribute('aria-label');
    expect(button('Next')).not.toHaveAttribute('aria-label');
    expect(button('Back')).toBeDisabled();
    expect(button('Back')).toHaveAttribute('data-disabled');
    expect(button('Next')).toBeEnabled();
    expect(button('close tour')).toHaveAttribute('type', 'button');
    expect(byId('tour--close')).toHaveTextContent('X');
    expect(byId('tour--progress')).toHaveTextContent('1 of 3');
    fireEvent.click(button('Next'));
    fireEvent.click(button('Next'));
    await flush();
    expect(byId('tour--progress')).toHaveTextContent('3 of 3');
    expect(button('Next')).toBeDisabled();
    expect(button('Back')).toBeEnabled();
    await press('Escape');
  });

  it("checkPattern(content, 'alertdialog') gives 0 problems", async () => {
    render(<Fixture />);
    await start();
    // The content is portaled and has no trigger: check from the body.
    expect(await patternProblems(document.body, 'alertdialog', { act })).toEqual([]);
  });
});

describe('tour view: reasons', () => {
  it('default Next / Back report next-press / previous-press; the X closes with close-press', async () => {
    const onStepChange = rs.fn<(step: string | null, details: TourStepChange) => void>();
    const onOpenChange = rs.fn<(open: boolean, details: TourOpenChange) => void>();
    render(<Fixture onStepChange={onStepChange} onOpenChange={onOpenChange} />);
    await start();
    fireEvent.click(button('Next'));
    expect(onStepChange.mock.lastCall?.[1].reason).toBe('next-press');
    fireEvent.click(button('Back'));
    expect(onStepChange.mock.lastCall?.[1].reason).toBe('previous-press');
    fireEvent.click(button('close tour'));
    expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
    expect(onOpenChange.mock.lastCall?.[1]).toMatchObject({
      reason: 'close-press',
      status: 'dismissed',
    });
    await flush();
  });

  it("a custom action's next() reports action; on the last step it completes", async () => {
    const onStepChange = rs.fn<(step: string | null, details: TourStepChange) => void>();
    const onOpenChange = rs.fn<(open: boolean, details: TourOpenChange) => void>();
    const custom = (actions: { next(): void }) => actions.next();
    render(<Fixture onStepChange={onStepChange} onOpenChange={onOpenChange} custom={custom} />);
    await start();
    fireEvent.click(button('Custom'));
    expect(onStepChange.mock.lastCall).toEqual([
      'b',
      expect.objectContaining({ reason: 'action' }),
    ]);
    fireEvent.click(button('Custom'));
    fireEvent.click(button('Custom'));
    expect(onOpenChange.mock.lastCall?.[1]).toMatchObject({
      reason: 'action',
      status: 'completed',
    });
    await flush();
  });
});

describe('tour view: keys', () => {
  it('ArrowRight / ArrowLeft in the content move with keyboard, and stop at the ends', async () => {
    const onStepChange = rs.fn<(step: string | null, details: TourStepChange) => void>();
    render(<Fixture onStepChange={onStepChange} />);
    await start();
    need('tour--content').focus();
    await press('ArrowLeft');
    expect(content()).toHaveAttribute('data-step', 'a');
    await press('ArrowRight');
    expect(onStepChange.mock.lastCall?.[1].reason).toBe('list-navigation');
    need('tour--content').focus();
    await press('ArrowRight');
    need('tour--content').focus();
    await press('ArrowRight');
    expect(content()).toHaveAttribute('data-step', 'c');
    expect(content()).toHaveAttribute('data-state', 'open');
    need('tour--content').focus();
    await press('ArrowLeft');
    expect(content()).toHaveAttribute('data-step', 'b');
    await press('Escape');
  });

  it('keyboardNavigation false: the arrows do nothing', async () => {
    render(<Fixture keyboardNavigation={false} />);
    await start();
    need('tour--content').focus();
    await press('ArrowRight');
    expect(content()).toHaveAttribute('data-step', 'a');
    await press('Escape');
  });

  it('an arrow a child already handled (defaultPrevented) does not move', async () => {
    const handled = (event: { preventDefault(): void }) => event.preventDefault();
    render(<Fixture body={<input aria-label='Field' onKeyDown={handled} />} />);
    await start();
    screen.getByRole('textbox', { name: 'Field', hidden: true }).focus();
    await press('ArrowRight');
    expect(content()).toHaveAttribute('data-step', 'a');
    await press('Escape');
  });

  it('right to left: ArrowLeft goes next and ArrowRight previous (Zag)', async () => {
    render(
      <div dir='rtl'>
        <Root data-testid='tour' steps={steps.filter(step => step.type === 'dialog')}>
          <Starter />
          <Content>
            <Title>Title</Title>
          </Content>
        </Root>
      </div>,
    );
    await start();
    need('tour--content').focus();
    await press('ArrowLeft');
    expect(content()).toHaveAttribute('data-step', 'c');
    await press('ArrowRight');
    expect(content()).toHaveAttribute('data-step', 'a');
    await press('Escape');
  });

  it('Escape closes the tour, and focus returns to the element focused at start (O8)', async () => {
    const onOpenChange = rs.fn<(open: boolean, details: TourOpenChange) => void>();
    render(<Fixture onOpenChange={onOpenChange} />);
    await start();
    expect(need('tour--content').contains(document.activeElement)).toBe(true);
    await press('Escape');
    expect(onOpenChange.mock.lastCall?.[1]).toMatchObject({
      reason: 'escape-key',
      status: 'dismissed',
    });
    expect(content()).toBe(null);
    expect(document.activeElement).toBe(button('Start'));
    expect(topLayer()).toBeUndefined();
  });

  it('focus returns visibly after a keyboard close only (O8)', async () => {
    render(<Fixture defaultStep='b' />);
    const focus = rs.spyOn(button('Start'), 'focus');
    await start();
    await press('Escape');
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: true });
    await start();
    await pressAt(need('tour--backdrop'), 10, 10);
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: false });
  });

  it('closing over an open modal trap: focus in that trap is safe to take back (Zag)', async () => {
    const { container } = render(<Fixture />);
    const untrap = trapFocus(() => [container]);
    try {
      await start();
      await act(async () => {
        document.activeElement?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        button('after').focus();
      });
      await flush();
      expect(content()).toBe(null);
      expect(document.activeElement).toBe(button('Start'));
    } finally {
      untrap();
    }
  });

  it('a tour open at mount holds its layer and trap: Escape closes it', async () => {
    const onOpenChange = rs.fn<(open: boolean, details: TourOpenChange) => void>();
    render(<Fixture defaultOpen onOpenChange={onOpenChange} />);
    await flush();
    expect(topLayer()).toBeDefined();
    expect(insideActiveTrap(content())).toBe(true);
    await press('Escape');
    expect(onOpenChange.mock.lastCall?.[1]).toMatchObject({ reason: 'escape-key' });
    expect(content()).toBe(null);
  });

  it('StrictMode: a tour open at mount with a first-step effect shows that step on show()', async () => {
    let show = (): void => undefined;
    const cleanup = rs.fn();
    const effect = rs.fn((args: { show(): void }) => {
      show = args.show;
      return cleanup;
    });
    const withEffect: TourStepConfig[] = [{ id: 'a', type: 'dialog', effect }, ...steps.slice(1)];
    render(
      <StrictMode>
        <Fixture steps={withEffect} defaultOpen />
      </StrictMode>,
    );
    await flush();
    // The StrictMode disconnect cleaned the first run; the reconnect ran the effect again.
    expect(effect).toHaveBeenCalledTimes(2);
    expect(cleanup).toHaveBeenCalledTimes(1);
    // Nothing shows until the effect calls show() (StrictMode may keep a hidden content mounted).
    expect(content()?.hidden ?? true).toBe(true);
    act(() => show());
    await flush();
    expect(content()?.hidden).toBe(false);
    expect(content()?.getAttribute('data-state')).toBe('open');
    await press('Escape');
    expect(content()).toBe(null);
  });

  it('with a tooltip open inside, the first Escape closes the tooltip only (HoverCard precedent)', async () => {
    const tooltip = (
      <TooltipParts.Root data-testid='tip' defaultOpen>
        <TooltipParts.Trigger>Hint</TooltipParts.Trigger>
        <Portal>
          <TooltipParts.Positioner>
            <TooltipParts.Content>More</TooltipParts.Content>
          </TooltipParts.Positioner>
        </Portal>
      </TooltipParts.Root>
    );
    render(<Fixture body={tooltip} />);
    await start();
    expect(byId('tip--content')).not.toBe(null);
    await press('Escape');
    expect(byId('tip--content')).toBe(null);
    expect(content()).not.toBe(null);
    await press('Escape');
    expect(content()).toBe(null);
  });
});

describe('tour view: focus trap', () => {
  it('Tab and Shift+Tab cycle the content and the target and stay inside', async () => {
    render(<Fixture defaultStep='b' />);
    await start();
    expect(content()).toHaveAttribute('data-step', 'b');
    const seen = new Set<Element | null>();
    for (let i = 0; i < 6; i++) {
      await press('Tab');
      const active = document.activeElement;
      expect(need('tour--content').contains(active) || active === target()).toBe(true);
      seen.add(active);
    }
    expect(seen.has(target())).toBe(true);
    await press('Shift+Tab');
    expect(
      need('tour--content').contains(document.activeElement) || document.activeElement === target(),
    ).toBe(true);
    await press('Escape');
  });

  it('page code focusing an outside element: the trap pulls focus back and the tour stays open', async () => {
    render(<Fixture />);
    await start();
    await act(async () => button('after').focus());
    await flush();
    expect(content()).toHaveAttribute('data-state', 'open');
    expect(need('tour--content').contains(document.activeElement)).toBe(true);
    await press('Escape');
  });
});

describe('tour view: outside presses and the spotlight', () => {
  it('a press in the spotlight ring keeps the tour; one on the backdrop closes it', async () => {
    const onOpenChange = rs.fn<(open: boolean, details: TourOpenChange) => void>();
    render(<Fixture defaultStep='b' onOpenChange={onOpenChange} />);
    stubRect(defined(target(), 'target'), 100, 100, 50, 20);
    await start();
    // 5 px outside the target, inside its 8 px ring.
    await pressAt(need('tour--backdrop'), 95, 95);
    expect(content()).toHaveAttribute('data-state', 'open');
    await pressAt(need('tour--backdrop'), 10, 10);
    expect(onOpenChange.mock.lastCall?.[1]).toMatchObject({ reason: 'outside-press' });
    expect(content()).toBe(null);
  });

  it('closeOnInteractOutside false: a backdrop press keeps the tour', async () => {
    render(<Fixture closeOnInteractOutside={false} />);
    await start();
    await pressAt(need('tour--backdrop'), 10, 10);
    expect(content()).toHaveAttribute('data-state', 'open');
    await press('Escape');
  });

  it('a tooltip step: the spotlight rings the target, the backdrop gets the clip path; a dialog step clears both', async () => {
    render(<Fixture defaultStep='b' />);
    stubRect(defined(target(), 'target'), 100, 100, 50, 20);
    await start();
    const spotlight = need('tour--spotlight');
    const backdrop = need('tour--backdrop');
    expect(spotlight).not.toHaveAttribute('hidden');
    expect(spotlight.style.left).toBe('92px');
    expect(spotlight.style.top).toBe('92px');
    expect(spotlight.style.width).toBe('66px');
    expect(spotlight.style.height).toBe('36px');
    expect(spotlight.style.pointerEvents).toBe('none');
    // O5 fixed: the backdrop is fixed on a tooltip step too, its hole in viewport coordinates.
    expect(backdrop.style.position).toBe('fixed');
    expect(backdrop.style.getPropertyValue('clip-path')).toMatch(
      /^path\("M \d+ \d+ H 0 V 0 .* M 100 92 /,
    );
    // A scroll moves the target in the viewport: the hole follows it.
    stubRect(defined(target(), 'target'), 100, 40, 50, 20);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(backdrop.style.getPropertyValue('clip-path')).toMatch(/ M 100 32 /);
    // jsdom has no viewport height, so the bottom placement flips: the content follows the result.
    const placement = need('tour--positioner').getAttribute('data-placement');
    expect(['top', 'bottom']).toContain(placement);
    expect(content()).toHaveAttribute('data-placement', placement);
    expect(content()).toHaveAttribute('data-side', placement);
    expect(byId('tour--title')).toHaveAttribute('data-placement', placement);
    expect(need('tour--positioner').style.position).toBe('absolute');
    fireEvent.click(button('Next'));
    await flush();
    expect(spotlight).toHaveAttribute('hidden');
    expect(backdrop.style.position).toBe('fixed');
    expect(backdrop.style.getPropertyValue('clip-path')).toBe('');
    expect(need('tour--positioner').style.position).toBe('');
    expect(need('tour--positioner').style.transform).toBe('');
    await press('Escape');
  });

  it('a step with backdrop false hides the backdrop', async () => {
    render(<Fixture steps={[{ id: 'x', target, backdrop: false }]} />);
    await start();
    expect(byId('tour--backdrop')).toHaveAttribute('hidden');
    expect(byId('tour--spotlight')).not.toHaveAttribute('hidden');
    await press('Escape');
  });
});

describe('tour view: layer', () => {
  const index = (id: string) => need(id).style.getPropertyValue('--layer-index');

  it('backdrop, spotlight and positioner get --layer-index 0 at the top level', async () => {
    render(<Fixture />);
    await start();
    for (const id of ['tour--backdrop', 'tour--spotlight', 'tour--positioner']) {
      expect(index(id)).toBe('0');
    }
    await press('Escape');
  });

  it('over a kernel dialog-preset layer they get 1, and closing the tour leaves that layer', async () => {
    const below = document.body.appendChild(document.createElement('div'));
    const onDismiss = rs.fn();
    let layer: Layer | null = pushLayer({
      preset: 'dialog',
      element: below,
      dismissOnFocusOutside: () => false,
      onDismiss,
    });
    try {
      render(<Fixture />);
      await start();
      for (const id of ['tour--backdrop', 'tour--spotlight', 'tour--positioner']) {
        expect(index(id)).toBe('1');
      }
      await press('Escape');
      expect(onDismiss).not.toHaveBeenCalled();
      expect(topLayer()).toBe(layer);
    } finally {
      layer?.remove();
      layer = null;
      below.remove();
    }
  });
});

describe('tour view: exit', () => {
  afterEach(() => {
    for (const style of document.head.querySelectorAll('style[data-test]')) style.remove();
  });

  it('the backdrop fades out on close (DS Overlay); the content and spotlight go at once', async () => {
    const style = document.head.appendChild(document.createElement('style'));
    style.dataset.test = '';
    style.textContent =
      '[data-testid="tour--backdrop"][data-state="closed"] { animation-name: out; }';
    render(<Fixture />);
    await start();
    await press('Escape');
    expect(content()).toBe(null);
    expect(byId('tour--spotlight')).toBe(null);
    const backdrop = need('tour--backdrop');
    expect(backdrop).toHaveAttribute('data-state', 'closed');
    expect(backdrop).not.toHaveAttribute('hidden');
    fireEvent.animationEnd(backdrop);
    await flush();
    expect(byId('tour--backdrop')).toBe(null);
  });

  // UI SDK 69d62871, as the popover's content: a backdrop removed while it fades out ends its exit,
  // so it doesn't come back closed when it renders again.
  it('a backdrop removed while it fades out ends its exit at once', async () => {
    const style = document.head.appendChild(document.createElement('style'));
    style.dataset.test = '';
    style.textContent =
      '[data-testid="tour--backdrop"][data-state="closed"] { animation-name: out; }';
    const { rerender } = render(<Fixture />);
    await start();
    await press('Escape');
    expect(byId('tour--backdrop')).toHaveAttribute('data-state', 'closed');
    rerender(<Fixture backdrop={false} />);
    await flush();
    rerender(<Fixture />);
    await flush();
    expect(byId('tour--backdrop')).toBe(null);
  });

  it('a card with an exit stays, closed and shown, until its exit ends', async () => {
    const style = document.head.appendChild(document.createElement('style'));
    style.dataset.test = '';
    // As in a browser, the card hidden before its step shows animates nothing.
    style.textContent =
      '[data-testid="tour--content"][data-state="closed"]:not([hidden]) { animation-name: out; }';
    // Controlled, as the story: the first render after the open shows no step yet.
    const { rerender } = render(<Fixture open={false} />);
    rerender(<Fixture open />);
    await flush();
    rerender(<Fixture open={false} />);
    const card = need('tour--content');
    expect(card).toHaveAttribute('data-state', 'closed');
    expect(card).not.toHaveAttribute('hidden');
    fireEvent.animationEnd(card);
    await flush();
    expect(content()).toBe(null);
  });

  it('a card that never showed leaves at once on close', async () => {
    const style = document.head.appendChild(document.createElement('style'));
    style.dataset.test = '';
    style.textContent =
      '[data-testid="tour--content"][data-state="closed"] { animation-name: out; }';
    const waiting = [{ id: 'w', type: 'wait' as const }, ...steps];
    const { rerender } = render(<Fixture steps={waiting} open />);
    await flush();
    expect(content()).toHaveAttribute('hidden');
    rerender(<Fixture steps={waiting} open={false} />);
    await flush();
    expect(content()).toBe(null);
  });
});

describe('tour view: placement attributes', () => {
  it('a dialog step sits at center with no side (Zag); a tooltip step at its placement', async () => {
    render(<Fixture />);
    await start();
    for (const el of [need('tour--content'), need('tour--positioner')]) {
      expect(el).toHaveAttribute('data-placement', 'center');
      expect(el).not.toHaveAttribute('data-side');
    }
    fireEvent.click(button('Next'));
    await flush();
    expect(need('tour--content').getAttribute('data-side')).toMatch(/^(top|bottom)$/);
  });
});

describe('tour view: focus return (UI SDK f128ea6e)', () => {
  // As in Popover.test.tsx: focus goes back to what had it before after the close (a timer, as
  // Zag `restoreFocus`), so the content holds its exit until then.
  it('closing a tour moves focus back before the content leaves', async () => {
    render(<Fixture />);
    await start();
    const inside = button('Next');
    act(() => inside.focus());
    expect(document.activeElement).toBe(inside);
    const leftFor: (EventTarget | null)[] = [];
    const onFocusOut = (event: FocusEvent) => leftFor.push(event.relatedTarget);
    document.addEventListener('focusout', onFocusOut);
    const actEnv: unknown = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
    // React's own scheduling renders the close before the focus returns.
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
    try {
      inside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(leftFor).toEqual([button('Start')]);
      expect(document.activeElement).toBe(button('Start'));
      expect(inside.isConnected).toBe(false);
    } finally {
      Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnv);
      document.removeEventListener('focusout', onFocusOut);
    }
  });
});
