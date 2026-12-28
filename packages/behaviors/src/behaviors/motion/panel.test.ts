// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { afterEach, describe, expect, rs, test } from '@rstest/core';

import { bindFindable, bindPanel } from './panel';
import { animateIn, animateOut, animateOutTogether } from './presence';

afterEach(() => {
  rs.useRealTimers();
  document.body.replaceChildren();
});

async function nextFrames(count: number) {
  for (let index = 0; index < count; index++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
}

// A fake `AnimationEffect`: the computed timing it's given, and the element it moves.
class FakeEffect implements AnimationEffect {
  constructor(
    private readonly timing: ComputedEffectTiming = {},
    readonly target: Element | null = null,
  ) {}
  getComputedTiming() {
    return this.timing;
  }
  getTiming() {
    return {};
  }
  updateTiming = () => undefined;
}

type AnimationInit = Partial<
  Pick<Animation, 'effect' | 'pending' | 'playState' | 'startTime' | 'timeline'>
>;

// A fake `Animation`, as jsdom has none: a `finished` the test settles with `end` or `cancel`.
class FakeAnimation extends EventTarget implements Animation {
  id = '';
  currentTime: CSSNumberish | null = null;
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
  readonly finished: Promise<Animation>;
  readonly ready: Promise<Animation> = Promise.resolve(this);
  end: () => void = () => undefined;
  fail: () => void = () => undefined;
  finish = rs.fn(() => undefined);
  constructor(init: AnimationInit = {}) {
    super();
    Object.assign(this, init);
    this.finished = new Promise((resolve, reject) => {
      this.end = () => resolve(this);
      this.fail = () => reject(new DOMException('canceled', 'AbortError'));
    });
    this.finished.catch(() => undefined);
  }
  cancel = () => undefined;
  commitStyles = () => undefined;
  pause = () => undefined;
  persist = () => undefined;
  play = () => undefined;
  reverse = () => undefined;
  updatePlaybackRate = () => undefined;
}

// A fake `CSSTransition`: a `FakeAnimation` with the property it transitions.
class FakeTransition extends FakeAnimation implements CSSTransition {
  constructor(
    readonly transitionProperty: string,
    init: AnimationInit = {},
  ) {
    super(init);
  }
}

// A transition on `target` whose `finished` has settled.
const transition = (target: Element, transitionProperty = 'opacity') => {
  const animation = new FakeTransition(transitionProperty, { effect: new FakeEffect({}, target) });
  animation.end();
  return animation;
};

describe('animateIn', () => {
  test('an enter jumps the transitions its starting style starts, inside the element too', () => {
    const el = document.createElement('span');
    const path = el.appendChild(document.createElement('i'));
    const hover = transition(path, 'color');
    const enter = transition(path);
    el.getAnimations = options =>
      !options?.subtree ? [] : el.hasAttribute('data-starting-style') ? [hover, enter] : [hover];
    const stop = animateIn(el);
    expect(enter.finish).toHaveBeenCalledOnce();
    expect(hover.finish).not.toHaveBeenCalled();
    stop();
  });

  test('an enter leaves an element alone while a transition of its own runs', () => {
    const el = document.createElement('span');
    const leaving = transition(el);
    const back = transition(el);
    el.getAnimations = () => (el.hasAttribute('data-starting-style') ? [leaving, back] : [leaving]);
    const stop = animateIn(el);
    expect(back.finish).not.toHaveBeenCalled();
    stop();
  });

  test('an enter lets a transition inside ease back from where its exit left it', () => {
    const el = document.createElement('span');
    const path = el.appendChild(document.createElement('i'));
    const leaving = transition(path);
    const back = transition(path);
    el.getAnimations = () => (el.hasAttribute('data-starting-style') ? [back] : [leaving]);
    const stop = animateIn(el);
    expect(back.finish).not.toHaveBeenCalled();
    stop();
  });
});

describe('bindPanel', () => {
  test('a closing panel settles, and an exiting one reports when its exit ends', () => {
    let open = true;
    let exiting = false;
    const listeners = new Set<() => void>();
    const settled = rs.fn();
    const exited = rs.fn();
    const sizes: string[] = [];
    const el = document.createElement('div');
    el.getAnimations = () => [];
    document.body.append(el);
    const cleanup = bindPanel(el, {
      size: (_el, height) => sizes.push(height),
      isOpen: () => open,
      isExiting: () => exiting,
      isFindable: () => false,
      opening: () => 'mount',
      reveal: () => undefined,
      trigger: () => undefined,
      subscribe: listener => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      settled,
      exited,
    });
    expect(sizes.at(-1)).toBe('auto');
    open = false;
    listeners.forEach(listener => listener());
    expect(settled).toHaveBeenLastCalledWith(false);
    expect(sizes.at(-1)).toBe('0px');
    open = true;
    listeners.forEach(listener => listener());
    open = false;
    exiting = true;
    listeners.forEach(listener => listener());
    // No animation runs, so the exit ends at once.
    expect(exited).toHaveBeenCalledTimes(1);
    expect(el.hasAttribute('data-ending-style')).toBe(false);
    cleanup();
  });

  // Ours: a test DOM has no `getAnimations`.
  test('a panel opens and closes where elements have no getAnimations', () => {
    let open = false;
    let notify: () => void = () => undefined;
    const exited = rs.fn();
    const trigger = document.body.appendChild(document.createElement('button'));
    const el = document.body.appendChild(document.createElement('div'));
    const field = el.appendChild(document.createElement('input'));
    const cleanup = bindPanel(el, {
      size: () => undefined,
      isOpen: () => open,
      isExiting: () => !open,
      isFindable: () => false,
      opening: () => 'instant',
      reveal: () => undefined,
      trigger: () => trigger,
      subscribe: listener => {
        notify = listener;
        return () => undefined;
      },
      settled: () => undefined,
      exited,
    });
    open = true;
    notify();
    field.focus();
    open = false;
    notify();
    expect(exited).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(trigger);
    cleanup();
  });
});

// Ours: upstream covers it in its browser specs.
describe('bindFindable', () => {
  test('keeps until-found on a closed panel, and plain hidden once it is not findable', async () => {
    const el = document.body.appendChild(document.createElement('div'));
    let shown = false;
    let findable = true;
    const reveal = rs.fn();
    const stop = bindFindable(el, { shown: () => shown, findable: () => findable, reveal });
    expect(el).toHaveAttribute('hidden', 'until-found');
    // As React writes it.
    el.setAttribute('hidden', '');
    await Promise.resolve();
    expect(el).toHaveAttribute('hidden', 'until-found');
    el.dispatchEvent(new Event('beforematch', { bubbles: true }));
    expect(reveal).toHaveBeenCalledTimes(1);
    findable = false;
    stop.check();
    expect(el).toHaveAttribute('hidden', '');
    shown = true;
    el.removeAttribute('hidden');
    await Promise.resolve();
    expect(el).not.toHaveAttribute('hidden');
    stop();
    el.dispatchEvent(new Event('beforematch', { bubbles: true }));
    expect(reveal).toHaveBeenCalledTimes(1);
  });

  // c34f0aff (`findable-panel.test.ts`).
  test('a findable panel hidden and shown again before its framework renders shows', () => {
    const el = document.createElement('div');
    let shown = true;
    const found = bindFindable(el, { shown: () => shown, findable: () => true, reveal: rs.fn() });
    shown = false;
    found.check();
    expect(el.getAttribute('hidden')).toBe('until-found');
    shown = true;
    found.check();
    expect(el.hasAttribute('hidden')).toBe(false);
    found();
  });

  // 95abf4fd: what it wrote goes on a reopen even once findability is off; a framework's own stays.
  test('a written until-found clears on reopen once findability is off', () => {
    const el = document.createElement('div');
    let shown = false;
    let findable = true;
    const found = bindFindable(el, {
      shown: () => shown,
      findable: () => findable,
      reveal: rs.fn(),
    });
    expect(el.getAttribute('hidden')).toBe('until-found');
    findable = false;
    shown = true;
    found.check();
    expect(el.hasAttribute('hidden')).toBe(false);
    el.setAttribute('hidden', 'until-found');
    found.check();
    expect(el.getAttribute('hidden')).toBe('until-found');
    found();
  });
});

describe('animateOut', () => {
  const animating = () => {
    const el = document.createElement('div');
    const animation = new FakeAnimation();
    animation.end();
    el.getAnimations = () => [animation];
    document.body.append(el);
    return el;
  };

  test('an exited element keeps its ending style until the framework unmounts it', async () => {
    const el = animating();
    const exitingAtUnmount: boolean[] = [];
    animateOut(el, () => {
      queueMicrotask(() => {
        exitingAtUnmount.push(el.hasAttribute('data-ending-style') && el.hasAttribute('inert'));
        el.remove();
      });
    });
    await nextFrames(1);
    expect(exitingAtUnmount).toEqual([true]);
  });

  test('an element still mounted after its exit loses its ending style and inert', async () => {
    const el = animating();
    const exitingAtDone: boolean[] = [];
    animateOut(el, () => exitingAtDone.push(el.hasAttribute('data-ending-style')));
    await nextFrames(3);
    expect(exitingAtDone).toEqual([true]);
    expect(el.hasAttribute('data-ending-style')).toBe(false);
    expect(el.hasAttribute('inert')).toBe(false);
  });

  test("a scroll-driven animation inside doesn't hold the exit", async () => {
    rs.useFakeTimers();
    const el = document.createElement('div');
    // A scroll timeline: lib.dom has no `ScrollTimeline` yet.
    const timeline = { currentTime: null, duration: null, source: document.body };
    const scrolling = new FakeAnimation({
      timeline,
      effect: new FakeEffect({ endTime: 100_000, localTime: 0 }),
    });
    el.getAnimations = () => [scrolling];
    document.body.append(el);
    const done = rs.fn();
    animateOut(el, done);
    await rs.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  test('an inert its owner writes during the exit stays, and one it had before comes back', async () => {
    const el = animating();
    animateOut(el, () => undefined);
    el.setAttribute('inert', '');
    await nextFrames(3);
    expect(el.hasAttribute('inert')).toBe(true);

    const kept = animating();
    kept.setAttribute('inert', '');
    animateOut(kept, () => undefined);
    await nextFrames(3);
    expect(kept.hasAttribute('inert')).toBe(true);
  });

  // Ours: `whenExitEnds` ignores transitions and what's inside; these helpers don't.
  test('animateOut waits for a data-ending-style transition', async () => {
    const el = document.body.appendChild(document.createElement('div'));
    const running = new FakeTransition('height');
    el.getAnimations = options =>
      options?.subtree && el.hasAttribute('data-ending-style') ? [running] : [];
    const done = rs.fn();
    animateOut(el, done);
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();
    running.end();
    await nextFrames(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  // Ours: upstream covers it in its browser specs.
  test('parts that leave together keep their ending styles until the last one finishes', async () => {
    const quick = animating();
    const slow = document.body.appendChild(document.createElement('div'));
    const running = new FakeAnimation();
    slow.getAnimations = () => [running];
    const done = rs.fn();
    animateOutTogether([quick, slow], done);
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();
    expect(quick).toHaveAttribute('data-ending-style');
    running.end();
    await nextFrames(3);
    expect(done).toHaveBeenCalledTimes(1);
    expect(quick).not.toHaveAttribute('data-ending-style');
    expect(slow).not.toHaveAttribute('data-ending-style');
  });
});
