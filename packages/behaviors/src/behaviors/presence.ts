const animationNames = (el: HTMLElement) => getComputedStyle(el).animationName;

/**
 * A running CSS animation on `el` (jsdom and `animation: none`, as under reduced motion, give none).
 * @experimental
 */
export function animates(el: HTMLElement): boolean {
  const name = animationNames(el);
  return name !== '' && name !== 'none';
}

/**
 * Calls `done` once the exit animation on `el` ends: right away when nothing animates, else on
 * `animationend`, or on `animationcancel` of a still-current animation (`el` or an ancestor got
 * `display: none`) or with nothing left animating. A close that replaces an open cancels the
 * open keyframes, whose name is no longer current: that is not the end. Returns a cancel.
 * Call it once `el` shows its exit state, so the exit animation is the one running.
 * @experimental
 */
export function whenExitEnds(el: HTMLElement, done: () => void): () => void {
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
