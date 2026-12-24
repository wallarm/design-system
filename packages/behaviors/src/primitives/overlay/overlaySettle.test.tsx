import { useEffect } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import * as Accordion from '../../react/parts/accordion/Accordion';
import {
  Content,
  Positioner,
  Root,
  Trigger,
  usePopoverState,
} from '../../react/parts/popover/Popover';
import { Portal } from '../../react/Portal';
import type { PopoverApi } from '../popover/popoverPrimitive';

// The part of an `Animation` (a `CSSTransition` with `transitionProperty`) presence reads.
interface FakeAnimation {
  finished: Promise<void>;
  effect: { getComputedTiming(): { endTime: number; localTime: number } };
  transitionProperty?: string;
}

interface Running {
  animation: FakeAnimation;
  resolve(): void;
}

function animation({ transition = false } = {}): Running {
  let resolve: () => void = () => undefined;
  const finished = new Promise<void>(yes => {
    resolve = yes;
  });
  const fake: FakeAnimation = {
    finished,
    // A minute long: the timeout (its end plus 50 ms) never beats the test on a slow runner.
    effect: { getComputedTiming: () => ({ endTime: 60_000, localTime: 0 }) },
    ...(transition ? { transitionProperty: 'opacity' } : {}),
  };
  return { animation: fake, resolve };
}

// What the content's (or panel's) `getAnimations` returns; everything else animates nothing.
let running: FakeAnimation[] = [];
// jsdom has no pseudo-element styles (`::backdrop`): read the element's own instead.
const computed = window.getComputedStyle.bind(window);
function stubAnimations() {
  rs.spyOn(window, 'getComputedStyle').mockImplementation(el => computed(el));
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
    configurable: true,
    writable: true,
    value(this: HTMLElement) {
      return this.dataset.testid === 'content' ? running : [];
    },
  });
}

afterEach(() => {
  rs.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
  running = [];
});

let api: PopoverApi | undefined;
function Probe() {
  const instance = usePopoverState((_state, next) => next);
  useEffect(() => {
    api = instance;
  }, [instance]);
  return null;
}

function Fixture(props: { onOpenChangeComplete?: (open: boolean) => void }) {
  return (
    <Root data-testid='popover' onOpenChangeComplete={props.onOpenChangeComplete}>
      <Probe />
      <Trigger data-testid='trigger'>Open</Trigger>
      <Portal>
        <Positioner>
          <Content data-testid='content' aria-label='Details'>
            Body
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

const content = () => screen.queryByTestId('content');
const toggle = () => act(() => fireEvent.click(screen.getByTestId('trigger')));
const flush = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));

// Whether the closed content is gone right after the click, before any timer or frame runs.
function goneOnClose() {
  const { unmount } = render(<Fixture />);
  toggle();
  toggle();
  const gone = content() === null;
  unmount();
  return gone;
}

function accordionGoneOnClose() {
  const { unmount } = render(
    <Accordion.Root defaultValue={['a']} collapsible keepMounted>
      <Accordion.Item value='a'>
        <Accordion.Heading>
          <Accordion.Trigger value='a' data-testid='accordion-trigger'>
            A
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Content value='a' data-testid='content'>
          Panel
        </Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>,
  );
  act(() => fireEvent.click(screen.getByTestId('accordion-trigger')));
  const { hidden } = screen.getByTestId('content');
  unmount();
  return hidden;
}

describe('overlay presence settle', () => {
  it('a transition-only popover content unmounts on the same tick as before', () => {
    const before = goneOnClose();
    const accordionBefore = accordionGoneOnClose();
    stubAnimations();
    running = [animation({ transition: true }).animation];
    expect(goneOnClose()).toBe(before);
    expect(before).toBe(true);
    expect(accordionGoneOnClose()).toBe(accordionBefore);
    expect(accordionBefore).toBe(true);
  });

  it('onOpenChangeComplete fires once after the exit and once after the enter', async () => {
    stubAnimations();
    const onOpenChangeComplete = rs.fn();
    render(<Fixture onOpenChangeComplete={onOpenChangeComplete} />);

    let enter = animation();
    running = [enter.animation];
    toggle();
    await flush();
    expect(onOpenChangeComplete).not.toHaveBeenCalled();
    enter.resolve();
    await flush();
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(1);
    expect(onOpenChangeComplete).toHaveBeenLastCalledWith(true);

    const exit = animation();
    running = [exit.animation];
    toggle();
    await flush();
    expect(content()).not.toBe(null);
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(1);
    exit.resolve();
    await flush();
    expect(content()).toBe(null);
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(2);
    expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);

    // The next open waits for its own enter again.
    enter = animation();
    running = [enter.animation];
    toggle();
    enter.resolve();
    await flush();
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(3);
  });

  it('settled resolves once nothing animates', async () => {
    stubAnimations();
    render(<Fixture />);
    toggle();
    await flush();
    const exit = animation();
    running = [exit.animation];
    toggle();
    const done = rs.fn();
    api?.settled().then(done);
    await flush();
    expect(done).not.toHaveBeenCalled();
    exit.resolve();
    await flush();
    expect(done).toHaveBeenCalledTimes(1);
    expect(content()).toBe(null);

    const idle = rs.fn();
    api?.settled().then(idle);
    await Promise.resolve();
    expect(idle).toHaveBeenCalledTimes(1);
  });
});
