// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { settled, whenExitEnds, whenFinished } from './presence';

interface Fake {
  animation: Animation;
  resolve(): void;
  reject(): void;
}

// A fake `Animation`: a `finished` the test settles, and computed timing an infinite one reports.
function fake({ transition = false } = {}): Fake {
  let resolve = () => undefined as void;
  let reject = () => undefined as void;
  const finished = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = () => no(new DOMException('canceled', 'AbortError'));
  });
  finished.catch(() => undefined);
  const animation = {
    finished,
    effect: { getComputedTiming: () => ({ endTime: Number.POSITIVE_INFINITY, localTime: 0 }) },
    ...(transition ? { transitionProperty: 'opacity' } : {}),
  } as unknown as Animation;
  return { animation, resolve, reject };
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
    const scrolling = {
      finished: new Promise(() => undefined),
      timeline: { source: document.body },
      effect: { getComputedTiming: () => ({ endTime: 100_000, localTime: 0 }) },
    } as unknown as Animation;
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
