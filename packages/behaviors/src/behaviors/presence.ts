/** A running CSS animation on `el` (jsdom and `animation: none`, as under reduced motion, give none). */
export function animates(el: HTMLElement): boolean {
  const name = getComputedStyle(el).animationName;
  return name !== '' && name !== 'none';
}

/**
 * Calls `done` once the exit animation on `el` ends: right away when nothing animates, else on
 * `animationend`, or on `animationcancel` not followed by another animation (a close that
 * replaces an open cancels the open one: that is not the end). Returns a cancel.
 * Call it once `el` shows its exit state, so the exit animation is the one running.
 */
export function whenExitEnds(el: HTMLElement, done: () => void): () => void {
  const end = (event: AnimationEvent) => {
    if (event.target !== el || (event.type === 'animationcancel' && animates(el))) return;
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
