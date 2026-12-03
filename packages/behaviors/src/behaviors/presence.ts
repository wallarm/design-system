// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Deviation: CSS transitions are ignored, as Zag presence ignores them (lab/DS parity).
const animationNames = (el: HTMLElement) => getComputedStyle(el).animationName;

/**
 * A running CSS animation on `el` (jsdom and `animation: none`, as under reduced motion, give none).
 * @experimental
 */
export function animates(el: HTMLElement): boolean {
  const name = animationNames(el);
  return name !== '' && name !== 'none';
}

const isTransition = (animation: Animation) => 'transitionProperty' in animation;

function seconds(value: string) {
  return value.split(',').map(part => {
    // jsdom leaves unset durations empty: they count as 0.
    const number = parseFloat(part) || 0;
    return part.trim().endsWith('ms') ? number / 1000 : number;
  });
}

// The longest transition or one iteration of the longest animation, in ms,
// on the element or its ::backdrop, which a popup in the top layer animates too.
function longest(el: HTMLElement) {
  return Math.max(durationOf(getComputedStyle(el)), durationOf(getComputedStyle(el, '::backdrop')));
}

function durationOf(style: CSSStyleDeclaration) {
  const pairs = (durations: string, delays: string, iterations = '1') => {
    const d = seconds(durations);
    const l = seconds(delays);
    const n = iterations
      .split(',')
      .map(part => (part.trim() === 'infinite' ? 1 : parseFloat(part) || 1));
    return d.map(
      (duration, index) =>
        (duration * (n[index % n.length] ?? 1) + (l[index % l.length] ?? 0)) * 1000,
    );
  };
  return Math.max(
    0,
    ...pairs(style.transitionDuration, style.transitionDelay),
    ...pairs(style.animationDuration, style.animationDelay, style.animationIterationCount),
  );
}

// How long, in ms, until the last of these animations ends. Script animations,
// like a sheet's spring, have no CSS duration to read, so their own timing
// counts. Infinite ones are left to the CSS fallback.
function remaining(animations: Animation[]) {
  let longestLeft = 0;
  for (const animation of animations) {
    const timing = animation.effect?.getComputedTiming();
    const end = Number(timing?.endTime);
    if (!timing || !Number.isFinite(end)) {
      continue;
    }
    longestLeft = Math.max(longestLeft, end - (Number(timing.localTime) || 0));
  }
  return longestLeft;
}

// A scroll-driven animation runs on its scroller's timeline, so it has no end in time.
const onClock = (animation: Animation) => !animation.timeline || !('source' in animation.timeline);

/**
 * Calls `done` once every running animation on `el` has finished or been canceled, or after a
 * timeout from the computed durations plus 50 ms, so an infinite or stuck animation cannot block
 * it. Transitions and scroll-driven animations are ignored. Right away when nothing animates.
 * Needs `el.getAnimations`.
 * Returns a cancel.
 * @experimental
 */
export function whenFinished(el: HTMLElement, done: () => void): () => void {
  let finished = false;
  // Reading animations flushes styles, so animations just triggered are included.
  const animations = el
    .getAnimations()
    .filter(animation => !isTransition(animation) && onClock(animation));
  const finish = () => {
    if (finished) {
      return;
    }
    finished = true;
    clearTimeout(timer);
    done();
  };
  const timer = animations.length
    ? setTimeout(finish, Math.max(longest(el), remaining(animations)) + 50)
    : undefined;
  if (!animations.length) {
    finish();
  } else {
    Promise.allSettled(animations.map(animation => animation.finished)).then(finish);
  }
  return () => {
    finished = true;
    clearTimeout(timer);
  };
}

/**
 * Calls `done` once the exit animation on `el` ends: right away when nothing animates. Where
 * `el.getAnimations` exists, through `whenFinished` (with its timeout). Else on `animationend`, or
 * on `animationcancel` of a still-current animation (`el` or an ancestor got `display: none`) or
 * with nothing left animating. A close that replaces an open cancels the open keyframes, whose name
 * is no longer current: that is not the end. Returns a cancel.
 * Call it once `el` shows its exit state, so the exit animation is the one running.
 * @experimental
 */
export function whenExitEnds(el: HTMLElement, done: () => void): () => void {
  if (typeof el.getAnimations === 'function') return whenFinished(el, done);
  const end = (event: AnimationEvent) => {
    if (event.target !== el) return;
    if (
      event.type === 'animationcancel' &&
      animates(el) &&
      !animationNames(el).split(', ').includes(event.animationName)
    )
      return;
    stop();
    done();
  };
  const stop = () => {
    el.removeEventListener('animationend', end);
    el.removeEventListener('animationcancel', end);
  };
  if (!animates(el)) {
    done();
    return stop;
  }
  el.addEventListener('animationend', end);
  el.addEventListener('animationcancel', end);
  return stop;
}

/**
 * Resolves once nothing animates on `el` (see `whenExitEnds`); in a microtask when nothing does.
 * @experimental
 */
export function settled(el: HTMLElement): Promise<void> {
  return new Promise(resolve => {
    whenExitEnds(el, resolve);
  });
}
