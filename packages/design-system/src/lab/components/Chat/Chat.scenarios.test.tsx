// The scenarios of components/Chat/Chat.e2e.ts and ChatComposed.e2e.ts on the lab stories, under the
// same titles (R364). The visual ones are screenshots: `lab:a11y` and the look-parity tests check
// the look. The Hello runs on a fake IntersectionObserver and fake frames, as ChatWally.test.tsx.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { RUNTIME_KEY } from '../../../lib/agent-characters/runtime';
import { query } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import { setAgentMotion } from '../AgentAvatar';
import * as Stories from './Chat.stories';

const textarea = () => screen.getByTestId('chat--input--textarea');
const submit = () => screen.getByTestId('chat--input--submit');
const header = () => within(screen.getByTestId('chat--header'));

const openDrawer = async () => {
  await userEvent.click(screen.getByTestId('chat-trigger'));
  expect(await screen.findByTestId('chat')).toBeVisible();
};

describe('Wally Hello', () => {
  type Observer = {
    cb: IntersectionObserverCallback;
    el: Element | null;
    observer: IntersectionObserver;
    options?: IntersectionObserverInit;
  };
  let observers: Observer[] = [];
  const saved = globalThis.IntersectionObserver;
  class FakeEntry implements IntersectionObserverEntry {
    readonly boundingClientRect = new DOMRect();
    readonly intersectionRatio = 1;
    readonly intersectionRect = new DOMRect();
    readonly isIntersecting = true;
    readonly rootBounds = null;
    readonly time = 0;
    constructor(readonly target: Element) {}
  }
  class FakeIO implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '0px';
    readonly scrollMargin = '0px';
    readonly thresholds: readonly number[] = [];
    entry: Observer;
    constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.entry = { cb, el: null, observer: this, options };
      observers.push(this.entry);
    }
    observe(el: Element) {
      this.entry.el = el;
    }
    unobserve() {}
    disconnect() {
      observers = observers.filter(o => o !== this.entry);
    }
    takeRecords() {
      return [];
    }
  }
  // The greeting's own observer: the chat comes into view.
  const enterView = () =>
    act(() => {
      for (const o of observers.filter(x => x.options?.threshold === 0.6)) {
        o.cb([new FakeEntry(o.el ?? document.body)], o.observer);
      }
    });
  const advance = (ms: number) =>
    act(() => {
      rs.advanceTimersByTime(ms);
    });
  const fresh = () => {
    Reflect.deleteProperty(globalThis, RUNTIME_KEY);
  };
  const wally = () => screen.getByTestId('chat--greeting--wally');

  beforeEach(() => {
    fresh();
    observers = [];
    globalThis.IntersectionObserver = FakeIO;
    rs.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    });
  });
  afterEach(() => {
    rs.useRealTimers();
    globalThis.IntersectionObserver = saved;
    setAgentMotion(true);
    fresh();
  });

  it('Should play the Wally Hello once when the empty chat opens', () => {
    renderStory(Stories.Greeting);
    expect(wally()).toHaveAttribute('data-live', 'true');
    enterView();
    advance(250);
    expect(wally()).toHaveAttribute('data-state', 'hello');
    advance(5000);
    expect(wally()).toHaveAttribute('data-state', 'idle');
    // once: the chat stays in view, and no second Hello follows
    enterView();
    advance(1000);
    expect(wally()).toHaveAttribute('data-state', 'idle');
  });

  it('Should show the static Wally with no Hello under reduced motion', () => {
    setAgentMotion(false);
    renderStory(Stories.Greeting);
    expect(wally()).not.toHaveAttribute('data-live');
    enterView();
    advance(800);
    expect(wally()).toHaveAttribute('data-state', 'idle');
  });
});

describe('Interactions', () => {
  it('Should call the consumer onClick when a suggestion is clicked', async () => {
    renderStory(Stories.Greeting);
    await userEvent.click(screen.getByTestId('chat--suggestion-1'));
    expect(screen.getByTestId('chat--picked')).toHaveTextContent(
      'Picked: Show top attacked endpoints',
    );
  });

  it('Should show the Ask Wally tooltip when the trigger is hovered', async () => {
    renderStory(Stories.Trigger);
    await userEvent.hover(screen.getByTestId('chat-trigger'));
    expect(await screen.findByRole('tooltip', { name: 'Ask Wally' })).toBeVisible();
  });

  it('Should open the chat drawer when the trigger is clicked', async () => {
    renderStory(Stories.TriggerWithDrawer);
    const trigger = screen.getByTestId('chat-trigger');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await openDrawer();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('Should open the more menu when the ellipsis button is clicked', async () => {
    renderStory(Stories.HeaderDefault);
    await userEvent.click(header().getByRole('button', { name: 'More actions' }));
    expect(await screen.findByRole('menuitem', { name: 'Rename chat' })).toBeVisible();
  });

  it('Should resolve the docked approval when allow is clicked', async () => {
    renderStory(Stories.ApprovalDocked);
    expect(submit()).toHaveAccessibleName('Stop response');
    await userEvent.click(screen.getByTestId('chat--approve'));
    expect(screen.getByTestId('chat--approval-card--status')).toHaveTextContent('Approved');
    expect(submit()).toHaveAccessibleName('Send');
  });

  it('Should stop the reply when stop is clicked', async () => {
    renderStory(Stories.Streaming);
    expect(screen.getByTestId('chat--body')).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(submit());
    expect(screen.getByTestId('chat--body')).toHaveAttribute('aria-busy', 'false');
    expect(submit()).toHaveAccessibleName('Send');
  });

  it('Should keep the popover open when a permission is toggled', async () => {
    renderStory(Stories.Permissions);
    await userEvent.click(screen.getByTestId('chat--input--permissions--trigger'));
    const row = await screen.findByTestId('chat--permission-propose_add_to_denylist');
    const input = query(row, 'input', HTMLInputElement);
    expect(input).not.toBeChecked();
    await userEvent.click(row);
    expect(input).toBeChecked();
    expect(screen.getByTestId('chat--input--permissions--content')).toBeVisible();
  });

  it('Should close the drawer when close is clicked', async () => {
    renderStory(Stories.InDrawer);
    await openDrawer();
    await userEvent.click(header().getByRole('button', { name: 'Close chat' }));
    await waitFor(() => expect(screen.queryByTestId('chat')).toBeNull());
  });
});

describe('Accessibility', () => {
  it('Should show the trigger tooltip on keyboard focus', async () => {
    renderStory(Stories.TriggerWithDrawer);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Ask Wally' })).toHaveFocus();
    expect(await screen.findByRole('tooltip', { name: 'Ask Wally' })).toBeVisible();
  });

  it('Should be navigable from header to body via Tab key', async () => {
    renderStory(Stories.Greeting);
    await userEvent.tab();
    expect(header().getByRole('button', { name: 'Chat history' })).toHaveFocus();
    await userEvent.tab();
    expect(header().getByRole('button', { name: 'More actions' })).toHaveFocus();
    await userEvent.tab();
    expect(header().getByRole('button', { name: 'Close chat' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByTestId('chat--suggestion-0')).toHaveFocus();
  });

  it('Should be exposed as a named region with a message log via roles', () => {
    renderStory(Stories.Greeting);
    expect(screen.getByRole('region', { name: 'Wally chat' })).toBeVisible();
    expect(screen.getByRole('log', { name: 'Chat messages' })).toBeVisible();
  });

  it('Should be navigable from header to body to input via Tab key', async () => {
    renderStory(Stories.EmptyPanel);
    await userEvent.tab();
    expect(header().getByRole('button', { name: 'Chat history' })).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab();
    expect(header().getByRole('button', { name: 'Close chat' })).toHaveFocus();
    for (let index = 0; index < 3; index++) {
      await userEvent.tab();
      expect(screen.getByTestId(`chat--suggestion-${index}`)).toHaveFocus();
    }
    await userEvent.tab();
    expect(textarea()).toHaveFocus();
  });

  it('Should be stoppable via keyboard Escape key without closing the drawer', async () => {
    renderStory(Stories.InDrawer);
    await openDrawer();
    textarea().focus();
    await userEvent.keyboard('{Escape}');
    expect(submit()).toHaveAccessibleName('Send');
    expect(screen.getByTestId('chat')).toBeVisible();
  });
});
