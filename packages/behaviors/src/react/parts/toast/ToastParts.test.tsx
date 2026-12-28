// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// `toast-progress.test.ts`, `toast-duration.test.ts` and the action cases of `toast.test.ts`
// ('buttons', 'a pending action pauses its own toast only'), on our store and React parts; the
// late-binding progress case is the back-in-view one (a React bar binds before its toast). Not
// ported: the `onDismiss` cancel case (our store has no `onDismiss`) and the debug log lines.
import { useSyncExternalStore } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createToastStore, REMOVE_DELAY, type ToastStore } from '../../../primitives/toast/toaster';
import {
  ToastAction,
  type ToastActionProps,
  ToastProgress,
  ToastRegion,
  ToastRoot,
  ToastTitle,
} from './ToastRegion';

type Content = {
  title: string;
  bar?: boolean;
  action?: ToastActionProps['onAction'];
  dismiss?: boolean;
};

function Region({
  store,
  onActionError,
  max,
}: {
  store: ToastStore<Content>;
  onActionError?: (error: unknown, id: string) => void;
  max?: number;
}) {
  const toasts = useSyncExternalStore(store.subscribe, store.toasts, store.toasts);
  return (
    <ToastRegion data-testid='region' store={store} onActionError={onActionError} max={max}>
      {toasts.map(toast => (
        <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id}>
          <ToastTitle>{toast.content.title}</ToastTitle>
          {toast.content.action && (
            <ToastAction
              data-testid={`${toast.id}--action`}
              onAction={toast.content.action}
              dismiss={toast.content.dismiss}
            >
              Undo
            </ToastAction>
          )}
          {toast.content.bar !== false && <ToastProgress data-testid={`${toast.id}--progress`} />}
        </ToastRoot>
      ))}
    </ToastRegion>
  );
}

// An animation as jsdom has none, at a time in ms that the test moves.
class FakeAnimation extends EventTarget implements Animation {
  id = '';
  currentTime = 0;
  overallProgress: number | null = null;
  effect: AnimationEffect | null = null;
  pending = false;
  playState: AnimationPlayState = 'running';
  playbackRate = 1;
  replaceState: AnimationReplaceState = 'active';
  startTime: CSSNumberish | null = null;
  timeline: AnimationTimeline | null = null;
  oncancel = null;
  onfinish = null;
  onremove = null;
  readonly ready: Promise<Animation> = Promise.resolve(this);
  readonly finished: Promise<Animation> = Promise.resolve(this);
  cancel = () => undefined;
  commitStyles = () => undefined;
  finish = () => undefined;
  pause = () => undefined;
  persist = () => undefined;
  play = () => undefined;
  reverse = () => undefined;
  updatePlaybackRate = () => undefined;
}
class FakeCssAnimation extends FakeAnimation implements CSSAnimation {
  constructor(readonly animationName: string) {
    super();
  }
}
class FakeCssTransition extends FakeAnimation implements CSSTransition {
  constructor(readonly transitionProperty: string) {
    super();
  }
}

// A bar's CSS animation and a transition, following the clock from the moment the bar binds, as
// a browser's would (jsdom has none).
const clocks = new WeakMap<
  Element,
  { animation: FakeCssAnimation; transition: FakeCssTransition }
>();
const clock = (el: Element) => {
  let entry = clocks.get(el);
  if (!entry) {
    entry = {
      animation: new FakeCssAnimation('toast-progress'),
      transition: new FakeCssTransition('opacity'),
    };
    clocks.set(el, entry);
  }
  return entry;
};
const bars = new Set<Element>();

let store: ToastStore<Content>;
const byId = (id: string) => screen.queryByTestId(id);
const bar = (id: string) => byId(`${id}--progress`);
// The element with the test id, which must be there.
const present = (id: string) => screen.getByTestId(id);
const barEl = (id: string) => present(`${id}--progress`);
const add = (id: string, duration: number, content: Partial<Content> = {}) =>
  act(() => {
    store.create({ id, type: 'info', duration, content: { title: id, ...content } });
  });
const run = (ms: number) =>
  act(() => {
    for (const el of bars) {
      clock(el).animation.currentTime += ms;
      clock(el).transition.currentTime += ms;
    }
    rs.advanceTimersByTime(ms);
  });
const settle = () => act(() => Promise.resolve());

beforeEach(() => {
  rs.useFakeTimers();
  store = createToastStore<Content>();
  bars.clear();
  // jsdom has no getAnimations: UI SDK's tests stub it the same way.
  Element.prototype.getAnimations = function (this: Element) {
    if (!this.getAttribute('data-testid')?.endsWith('--progress')) return [];
    bars.add(this);
    const { animation, transition } = clock(this);
    return [animation, transition];
  };
});
afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  rs.restoreAllMocks();
  rs.useRealTimers();
});

describe('toast progress', () => {
  it('shows only while a timer runs it out, hidden from screen readers', () => {
    render(<Region store={store} />);
    add('timed', 4000);
    add('kept', Infinity);
    add('loading', 4000);
    act(() => store.update('loading', { type: 'loading' }));
    expect(bar('timed')).toHaveAttribute('aria-hidden', 'true');
    expect(bar('kept')).toBeNull();
    expect(bar('loading')).toBeNull();
  });

  it('is paused with its timer', () => {
    render(<Region store={store} />);
    add('t', 4000);
    expect(bar('t')).not.toHaveAttribute('data-paused');
    fireEvent.pointerEnter(present('region'));
    expect(bar('t')).toHaveAttribute('data-paused', '');
    fireEvent.pointerLeave(present('region'));
    expect(bar('t')).not.toHaveAttribute('data-paused');
  });

  it('an update takes the progress back to its start, and leaves a transition alone', () => {
    render(<Region store={store} />);
    add('t', 4000);
    const el = barEl('t');
    run(1500);
    act(() => store.update('t', { duration: 2000, content: { title: 'Saved' } }));
    expect(clock(el).animation.currentTime).toBe(0);
    expect(clock(el).transition.currentTime).toBe(1500);
    expect(el.style.getPropertyValue('--toast-duration')).toBe('2000ms');
  });

  it('a pause leaves the progress where it is', () => {
    render(<Region store={store} />);
    add('t', 4000);
    const el = barEl('t');
    run(1500);
    fireEvent.pointerEnter(present('region'));
    fireEvent.pointerLeave(present('region'));
    expect(clock(el).animation.currentTime).toBe(1500);
  });

  it('a progress that mounts late starts from the time already gone', () => {
    render(<Region store={store} />);
    add('t', 4000, { bar: false });
    run(1500);
    act(() => store.update('t', { content: { title: 't', bar: true } }));
    const el = barEl('t');
    expect(clock(el).animation.currentTime).toBe(1500);
    expect(el.style.getPropertyValue('--toast-duration')).toBe('4000ms');
  });

  it("a closing toast's progress stands still", () => {
    render(<Region store={store} />);
    add('t', 4000);
    expect(bar('t')).not.toHaveAttribute('data-paused');
    act(() => store.dismiss('t'));
    expect(bar('t')).toHaveAttribute('data-paused', '');
  });
});

describe('toast duration', () => {
  const duration = (id: string) => byId(id)?.style.getPropertyValue('--toast-duration');

  it('a toast carries its duration, and one that stays carries none', () => {
    render(<Region store={store} />);
    add('timed', 4000);
    add('kept', Infinity);
    expect(duration('timed')).toBe('4000ms');
    expect(duration('kept')).toBe('');
  });

  it('an update gives the toast its new duration, and one that then stays loses it', () => {
    render(<Region store={store} />);
    add('t', 4000);
    run(1000);
    act(() => store.update('t', { duration: 2000 }));
    expect(duration('t')).toBe('2000ms');
    act(() => store.update('t', { duration: Infinity }));
    expect(duration('t')).toBe('');
  });

  it('a toast back in view carries its whole duration, and its bar the time already gone', () => {
    // The bar binds before its toast, as a child does in React.
    render(<Region store={store} max={1} />);
    add('first', 4000);
    run(1500);
    add('second', Infinity);
    expect(byId('first')?.style.visibility).toBe('hidden');
    // Its bar holds while its timer waits (O6).
    expect(bar('first')).toHaveAttribute('data-paused', '');
    run(10_000);
    act(() => store.dismiss('second'));
    act(() => rs.advanceTimersByTime(REMOVE_DELAY));
    expect(duration('first')).toBe('4000ms');
    expect(bar('first')).not.toHaveAttribute('data-paused');
    expect(clock(barEl('first')).animation.currentTime).toBe(1500);
  });
});

describe('toast action', () => {
  it('a press runs onAction and dismisses the toast; dismiss={false} keeps it', async () => {
    const onAction = rs.fn();
    render(<Region store={store} />);
    add('a', Infinity, { action: onAction });
    add('b', Infinity, { action: onAction, dismiss: false });
    expect(byId('a--action')).toHaveAttribute('type', 'button');
    fireEvent.click(present('a--action'));
    fireEvent.click(present('b--action'));
    expect(onAction).toHaveBeenCalledTimes(2);
    expect(byId('a')).toHaveAttribute('data-state', 'closed');
    expect(byId('b')).toHaveAttribute('data-state', 'open');
  });

  it('a pending action marks its button, pauses its own toast only and ignores presses', async () => {
    let finish = (): void => undefined;
    const onAction = rs.fn(() => new Promise<void>(resolve => (finish = resolve)));
    render(<Region store={store} />);
    add('first', 4000, { action: onAction });
    add('second', 4000);
    const button = present('first--action');
    fireEvent.click(button);
    expect(button).toHaveAttribute('data-pending', '');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(byId('first')).toHaveAttribute('data-paused', '');
    expect(byId('second')).not.toHaveAttribute('data-paused');
    expect(bar('first')).toHaveAttribute('data-paused', '');
    fireEvent.click(button);
    expect(onAction).toHaveBeenCalledTimes(1);
    // Its timer waits: past its duration, it is still open.
    run(4100);
    expect(byId('first')).toHaveAttribute('data-state', 'open');
    expect(byId('second')).toHaveAttribute('data-state', 'closed');
    finish();
    await settle();
    expect(button).not.toHaveAttribute('data-pending');
    expect(button).not.toHaveAttribute('aria-disabled');
    expect(byId('first')).toHaveAttribute('data-state', 'closed');
  });

  it('a failed action keeps its toast open and goes to onActionError', async () => {
    const onActionError = rs.fn();
    render(<Region store={store} onActionError={onActionError} />);
    add('t', 4000, { action: () => Promise.reject('offline') });
    fireEvent.click(present('t--action'));
    await settle();
    expect(onActionError).toHaveBeenCalledWith('offline', 't');
    expect(byId('t--action')).not.toHaveAttribute('data-pending');
    expect(byId('t')).toHaveAttribute('data-state', 'open');
    expect(byId('t')).not.toHaveAttribute('data-paused');
  });
});
