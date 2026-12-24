// The scenarios of components/Conversation/Conversation.e2e.ts on the lab stories, under the same
// titles (R364). The visual ones are screenshots: `lab:a11y` and the look-parity tests check the
// look. Those that measure real frames while an answer streams run in the browser (lab:a11y). The
// layout and rAF fakes are the ones of components/Conversation/Conversation.test.tsx.
import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Conversation.stories';

const geo = { scrollHeight: 1000, clientHeight: 200, scrollTop: 0 };
const maxTop = () => Math.max(0, geo.scrollHeight - geo.clientHeight);
const originals = new Map<string, PropertyDescriptor | undefined>();

const FRAME_MS = 1000 / 60;
let frameQueue = new Map<number, FrameRequestCallback>();
let frameId = 0;
let clock = 0;
const originalRaf = global.requestAnimationFrame;
const originalCaf = global.cancelAnimationFrame;

/** A `matchMedia` answer that matches `prefers-reduced-motion: reduce` queries only. */
class ReducedMotionQuery extends EventTarget implements MediaQueryList {
  readonly media: string;
  readonly matches: boolean;
  onchange: MediaQueryList['onchange'] = null;
  constructor(media: string) {
    super();
    this.media = media;
    this.matches = media.includes('reduce');
  }
  // biome-ignore lint/suspicious/noEmptyBlockStatements: test double
  addListener() {}
  // biome-ignore lint/suspicious/noEmptyBlockStatements: test double
  removeListener() {}
}

const settle = () => {
  for (let i = 0; i < 1000 && frameQueue.size; i++) {
    clock += FRAME_MS;
    const callbacks = [...frameQueue.values()];
    frameQueue = new Map();
    act(() => {
      for (const callback of callbacks) callback(clock);
    });
  }
};

const log = () => screen.getByTestId('chat--body');
const scrollButton = () => screen.getByTestId('chat--scroll-button');
const distanceFromBottom = () => geo.scrollHeight - geo.scrollTop - geo.clientHeight;

/** The reader scrolls up, as the e2e's wheel; the button shows. */
const scrollUp = () => {
  fireEvent.wheel(log(), { deltaY: -600 });
  geo.scrollTop = 200;
  fireEvent.scroll(log());
  expect(scrollButton()).toBeVisible();
};

beforeEach(() => {
  Object.assign(geo, { scrollHeight: 1000, clientHeight: 200, scrollTop: 0 });
  frameQueue = new Map();
  clock = 0;
  global.requestAnimationFrame = (callback: FrameRequestCallback) => {
    frameQueue.set(++frameId, callback);
    return frameId;
  };
  global.cancelAnimationFrame = (id: number) => {
    frameQueue.delete(id);
  };
  for (const key of ['scrollHeight', 'clientHeight', 'scrollTop']) {
    originals.set(key, Object.getOwnPropertyDescriptor(Element.prototype, key));
  }
  Object.defineProperty(Element.prototype, 'scrollHeight', {
    configurable: true,
    get: () => geo.scrollHeight,
  });
  Object.defineProperty(Element.prototype, 'clientHeight', {
    configurable: true,
    get: () => geo.clientHeight,
  });
  Object.defineProperty(Element.prototype, 'scrollTop', {
    configurable: true,
    get: () => geo.scrollTop,
    set(this: Element, value: number) {
      const next = Math.min(Math.max(0, value), maxTop());
      if (next === geo.scrollTop) return;
      geo.scrollTop = next;
      this.dispatchEvent(new Event('scroll'));
    },
  });
});

afterEach(() => {
  global.requestAnimationFrame = originalRaf;
  global.cancelAnimationFrame = originalCaf;
  for (const [key, descriptor] of originals) {
    if (descriptor) Object.defineProperty(Element.prototype, key, descriptor);
    else Reflect.deleteProperty(Element.prototype, key);
  }
});

describe('Interactions', () => {
  it('Should return to the bottom when the scroll button is clicked', async () => {
    renderStory(Stories.Default);
    expect(distanceFromBottom()).toBeLessThanOrEqual(1);
    scrollUp();
    await userEvent.click(scrollButton());
    settle();
    expect(distanceFromBottom()).toBeLessThanOrEqual(1);
    expect(screen.queryByTestId('chat--scroll-button')).not.toBeInTheDocument();
  });
});

describe('Accessibility', () => {
  it('Should be named via aria-label', () => {
    renderStory(Stories.Default);
    scrollUp();
    expect(screen.getByRole('button', { name: 'Scroll to latest message' })).toBe(scrollButton());
  });

  it('Should hand focus to the end of the log via scroll button click', async () => {
    renderStory(Stories.Default);
    scrollUp();
    await userEvent.click(scrollButton());
    expect(screen.getByTestId('chat--end')).toHaveFocus();
  });

  it('Should stay at the bottom on Tab after the scroll button', async () => {
    renderStory(Stories.Default);
    scrollUp();
    scrollButton().focus();
    await userEvent.keyboard('{Enter}');
    settle();
    expect(distanceFromBottom()).toBeLessThanOrEqual(1);
    await userEvent.tab();
    settle();
    expect(distanceFromBottom()).toBeLessThanOrEqual(1);
  });

  it('Should reach the bottom via scroll button with reduced motion', async () => {
    const original = window.matchMedia;
    window.matchMedia = (query: string) => new ReducedMotionQuery(query);
    try {
      renderStory(Stories.Default);
      scrollUp();
      await userEvent.click(scrollButton());
      // No glide: the jump lands at once, with no frame to run.
      expect(distanceFromBottom()).toBeLessThanOrEqual(1);
    } finally {
      window.matchMedia = original;
    }
  });
});
