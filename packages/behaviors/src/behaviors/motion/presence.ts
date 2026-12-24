// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// When enter and exit animations end. `whenExitEnds` and `settled` ignore CSS transitions, as Zag
// presence does (lab/DS parity); `animateIn` and `animateOut` wait for them too.
const animationNames = (el: HTMLElement) => getComputedStyle(el).animationName;

/**
 * A running CSS animation on `el` (jsdom and `animation: none`, as under reduced motion, give none).
 * @experimental
 */
export function animates(el: HTMLElement): boolean {
  const name = animationNames(el);
  return name !== '' && name !== 'none';
}

const isTransition = (animation: Animation): animation is CSSTransition =>
  'transitionProperty' in animation;

const targetOf = (animation: Animation) => {
  const effect: Partial<KeyframeEffect> | null = animation.effect;
  return effect?.target;
};

const continues = (animation: CSSTransition, moving: CSSTransition) =>
  targetOf(animation) === targetOf(moving) &&
  animation.transitionProperty === moving.transitionProperty;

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

// Only what an exit starts holds it (bbe59fb8, 40a6e137): one started in script, like a sheet's
// settle, starts this frame, though WebKit's clock can read just past it (9f509d10); a progress
// bar inside started before, or is paused. An enter reads a frame late, so keeps them all.
const startsNow = (animation: Animation) =>
  onClock(animation) &&
  animation.playState !== 'paused' &&
  (animation.pending ||
    typeof animation.startTime !== 'number' ||
    animation.startTime + 2 >= Number(animation.timeline?.currentTime ?? Number.POSITIVE_INFINITY));

/**
 * Calls `done` once every running animation on `el` has finished or been canceled, or after a
 * timeout from the computed durations plus 50 ms, so an infinite or stuck animation cannot block
 * it. Scroll-driven animations are ignored, and so are transitions and what's inside `el` unless
 * the options count them. Right away when nothing animates. Returns a cancel.
 * @experimental
 */
export function whenFinished(
  el: HTMLElement,
  done: () => void,
  { transitions = false, subtree = false }: { transitions?: boolean; subtree?: boolean } = {},
): () => void {
  return waitFor(
    el,
    done,
    subtree,
    animation => (transitions || !isTransition(animation)) && onClock(animation),
  );
}

function waitFor(
  el: HTMLElement,
  done: () => void,
  subtree: boolean,
  holds: (animation: Animation) => boolean,
) {
  let finished = false;
  // Reading animations flushes styles, so animations just triggered are included.
  // Ours: a test DOM has no getAnimations.
  const animations = (el.getAnimations?.({ subtree }) ?? []).filter(holds);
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
    void Promise.allSettled(animations.map(animation => animation.finished)).then(finish);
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
    ) {
      return;
    }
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

// What upstream's helpers wait for: everything that moves, inside too.
const everything = { transitions: true, subtree: true };

const pendingResets = new WeakMap<HTMLElement, () => void>();

/**
 * Starts an element's enter animation: `data-starting-style` for its first
 * frame, so CSS transitions from it. `done` runs once the animation has
 * finished, for parts that hold a measured size while animating. Returns a
 * cleanup that stops it.
 * @experimental
 */
export function animateIn(el: HTMLElement, done?: () => void) {
  pendingResets.get(el)?.();
  // An element already shown would transition to its starting style and back,
  // so it jumps there with what's inside it, like an icon's path. Anything
  // already moving eases back instead. jsdom has no getAnimations.
  const running = el.getAnimations?.({ subtree: true }).filter(isTransition);
  const settled = running?.every(animation => targetOf(animation) !== el);
  el.setAttribute('data-starting-style', '');
  if (running && settled) {
    for (const animation of el.getAnimations?.({ subtree: true }) ?? []) {
      if (isTransition(animation) && !running.some(moving => continues(animation, moving))) {
        animation.finish();
      }
    }
  }
  let stopWaiting: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const frame = requestAnimationFrame(
    () =>
      (timer = setTimeout(() => {
        el.removeAttribute('data-starting-style');
        if (done) {
          stopWaiting = whenFinished(el, done, everything);
        }
      })),
  );
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    stopWaiting?.();
    el.removeAttribute('data-starting-style');
  };
}

/**
 * Plays an element's exit animation: `data-ending-style` and `inert` while
 * it animates out, then `done`, once every running animation has finished or
 * a timeout from the computed durations has passed. Unmount the element in
 * `done`: after an animation it keeps `data-ending-style` until then, and
 * loses it and `inert` two frames later if it stays mounted. Returns a
 * cleanup that stops it.
 * @experimental
 */
export function animateOut(el: HTMLElement, done: () => void) {
  return exit(el, (settle, animated) => {
    settle(animated);
    done();
  });
}

/**
 * `animateOut` for parts that leave together, like a popup's content and its backdrop: they keep
 * their ending styles until the last one finishes, so a shorter exit doesn't run back to the open
 * look while the others still play. Returns a cleanup that stops it.
 * @experimental
 */
export function animateOutTogether(els: HTMLElement[], done: () => void) {
  let left = els.length;
  let animated = false;
  const settles: ((animated: boolean) => void)[] = [];
  const stops = els.map(el =>
    exit(el, (settle, moved) => {
      settles.push(settle);
      animated ||= moved;
      if (--left > 0) {
        return;
      }
      settles.forEach(settle => settle(animated));
      done();
    }),
  );
  return () => stops.forEach(stop => stop());
}

function exit(
  el: HTMLElement,
  finished: (settle: (animated: boolean) => void, animated: boolean) => void,
) {
  pendingResets.get(el)?.();
  el.removeAttribute('data-starting-style');
  el.setAttribute('data-ending-style', '');
  const wasInert = el.hasAttribute('inert');
  if (!wasInert) {
    el.setAttribute('inert', '');
  }
  // An owner that writes `inert` during the exit, like `inert={!open}` on a panel
  // kept mounted, keeps what it wrote.
  const Observer = el.ownerDocument?.defaultView?.MutationObserver;
  let written = false;
  const owner = Observer && new Observer(() => (written = true));
  owner?.observe(el, { attributeFilter: ['inert'] });
  let frame = 0;
  let isReset = false;
  // Stopped after it settled, as a reopen does, it leaves `inert` to the owner,
  // whose writes since then nothing observed.
  const reset = () => {
    if (isReset) {
      return;
    }
    isReset = true;
    cancelAnimationFrame(frame);
    pendingResets.delete(el);
    el.removeAttribute('data-ending-style');
    written ||= !!owner?.takeRecords().length;
    owner?.disconnect();
    if (!written) {
      el.toggleAttribute('inert', wasInert);
    }
  };
  // Frameworks unmount on their next render, and CSS keyed on the ending style
  // would show the open look until then. A frame requested as animations
  // finish can still run before this frame's paint, hence two.
  const settle = (animated: boolean) => {
    if (!animated) {
      return reset();
    }
    pendingResets.set(el, reset);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(reset);
    });
  };
  let isAnimating = false;
  const stop = waitFor(el, () => finished(settle, isAnimating), true, startsNow);
  // Without animations `finished` ran already, before anything painted the ending style.
  isAnimating = true;
  return () => {
    stop();
    reset();
  };
}
