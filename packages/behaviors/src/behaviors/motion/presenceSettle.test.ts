// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import { animateIn, animateOut, settled, whenExitEnds, whenFinished } from './presence';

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

interface Fake {
  animation: Animation;
  resolve(): void;
  reject(): void;
}

// A fake `Animation`: a `finished` the test settles, and computed timing an infinite one reports.
function fake({ transition = false } = {}): Fake {
  const init = { effect: new FakeEffect({ endTime: Number.POSITIVE_INFINITY, localTime: 0 }) };
  const animation = transition ? new FakeTransition('opacity', init) : new FakeAnimation(init);
  return { animation, resolve: animation.end, reject: animation.fail };
}

function element(animations: Animation[] = [], duration = '0.2s') {
  const el = document.body.appendChild(document.createElement('div'));
  el.style.animationName = animations.length ? 'fade' : 'none';
  el.style.animationDuration = duration;
  el.getAnimations = () => animations;
  return el;
}

// jsdom has no pseudo-element styles (`::backdrop`): read the element's own instead.
const computed = window.getComputedStyle.bind(window);
beforeEach(() => {
  rs.useFakeTimers();
  rs.spyOn(window, 'getComputedStyle').mockImplementation(el => computed(el));
});
afterEach(() => {
  rs.restoreAllMocks();
  rs.useRealTimers();
  document.body.replaceChildren();
});

describe('whenFinished', () => {
  it('a stuck exit animation unmounts after its computed duration', async () => {
    const done = rs.fn();
    whenFinished(element([fake().animation]), done);
    await rs.advanceTimersByTimeAsync(249);
    expect(done).not.toHaveBeenCalled();
    await rs.advanceTimersByTimeAsync(1);
    expect(done).toHaveBeenCalledTimes(1);
    await rs.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a transition alone does not delay unmount', () => {
    const none = rs.fn();
    whenFinished(element(), none);
    const done = rs.fn();
    whenFinished(element([fake({ transition: true }).animation]), done);
    // Same tick as with nothing animating: no timer, no microtask.
    expect(none).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a canceled animation ends the wait', async () => {
    const done = rs.fn();
    const running = fake();
    whenFinished(element([running.animation]), done);
    expect(done).not.toHaveBeenCalled();
    running.reject();
    await rs.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledTimes(1);
    await rs.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a finished animation ends the wait, and the cancel stops it', async () => {
    const done = rs.fn();
    const running = fake();
    whenFinished(element([running.animation]), done);
    running.resolve();
    await rs.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledTimes(1);

    const stopped = rs.fn();
    const stop = whenFinished(element([fake().animation]), stopped);
    stop();
    await rs.advanceTimersByTimeAsync(1000);
    expect(stopped).not.toHaveBeenCalled();
  });

  // From f5d0ab3f (`building-blocks.test.ts`, `animateOut`).
  it("a scroll-driven animation inside doesn't hold the exit", async () => {
    // A scroll timeline: lib.dom has no `ScrollTimeline` yet.
    const timeline = { currentTime: null, duration: null, source: document.body };
    const scrolling = new FakeAnimation({
      timeline,
      effect: new FakeEffect({ endTime: 100_000, localTime: 0 }),
    });
    const done = rs.fn();
    whenExitEnds(element([scrolling]), done);
    await rs.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('whenExitEnds uses it when getAnimations exists', async () => {
    const done = rs.fn();
    whenExitEnds(element([fake().animation]), done);
    await rs.advanceTimersByTimeAsync(250);
    expect(done).toHaveBeenCalledTimes(1);
  });
});

describe('settled', () => {
  it('resolves once nothing animates', async () => {
    const running = fake();
    const done = rs.fn();
    settled(element([running.animation])).then(done);
    await rs.advanceTimersByTimeAsync(0);
    expect(done).not.toHaveBeenCalled();
    running.resolve();
    await rs.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledTimes(1);

    const idle = rs.fn();
    settled(element()).then(idle);
    await Promise.resolve();
    expect(idle).toHaveBeenCalledTimes(1);
  });
});

// bbe59fb8 and 40a6e137 (`building-blocks.test.ts`): an exit waits only for the animations it starts.
// Ours: fake timers stand in for frames throughout.
describe('animateOut holds only what it starts', () => {
  const mounted = (animations: Animation[]) => {
    const el = document.body.appendChild(document.createElement('div'));
    el.getAnimations = () => animations;
    return el;
  };
  const timing = (endTime: number, localTime: number) => new FakeEffect({ endTime, localTime });
  const clock = (currentTime: number) => ({ currentTime, duration: null });

  it("an animation already running inside doesn't hold the exit", async () => {
    const running = new FakeAnimation({
      startTime: 0,
      timeline: clock(1000),
      effect: timing(20_000, 0),
    });
    const leaving = new FakeAnimation({ pending: true, startTime: null });
    leaving.end();
    const done = rs.fn();
    animateOut(mounted([running, leaving]), done);
    await rs.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("a paused animation inside doesn't hold the exit", async () => {
    const paused = new FakeAnimation({
      playState: 'paused',
      pending: false,
      startTime: null,
      timeline: clock(1000),
      effect: timing(5000, 2000),
    });
    const done = rs.fn();
    animateOut(mounted([paused]), done);
    await rs.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a script animation the close starts with its start time set to now holds the exit', async () => {
    const settling = new FakeAnimation({
      pending: false,
      startTime: 1008,
      timeline: clock(1000),
      effect: timing(20_000, 0),
    });
    const { end } = settling;
    const done = rs.fn();
    const stop = animateOut(mounted([settling]), done);
    await rs.advanceTimersByTimeAsync(100);
    expect(done).not.toHaveBeenCalled();
    end();
    await rs.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledTimes(1);
    stop();
  });

  // 9f509d10: WebKit's clock can read just past a settle started this frame.
  it("a settle started in script just before the timeline's time holds the exit", async () => {
    const settle = new FakeAnimation({
      pending: false,
      startTime: 999,
      timeline: clock(1000),
      effect: timing(500, 1),
    });
    const done = rs.fn();
    animateOut(mounted([settle]), done);
    await rs.advanceTimersByTimeAsync(100);
    expect(done).not.toHaveBeenCalled();
    await rs.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  // 22d4adc5
  it('an exit stopped after it settles leaves inert as its owner last wrote it', async () => {
    const leaving = new FakeAnimation({ pending: true, startTime: null });
    leaving.end();
    const el = mounted([leaving]);
    el.setAttribute('inert', '');
    const stop = animateOut(el, () => undefined);
    await rs.advanceTimersByTimeAsync(100);
    expect(el.hasAttribute('inert')).toBe(true);
    el.removeAttribute('inert');
    stop();
    expect(el.hasAttribute('inert')).toBe(false);
  });

  it('an enter animation already playing when the starting style ends holds done until it finishes', async () => {
    const playing = new FakeAnimation({
      startTime: 0,
      timeline: clock(1000),
      effect: timing(20_000, 0),
    });
    const { end } = playing;
    const done = rs.fn();
    const stop = animateIn(mounted([playing]), done);
    await rs.advanceTimersByTimeAsync(100);
    expect(done).not.toHaveBeenCalled();
    end();
    await rs.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledTimes(1);
    stop();
  });
});
