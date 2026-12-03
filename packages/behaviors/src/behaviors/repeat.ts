// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Press and hold to repeat, like a stepper's arrows: the pointer part of UI SDK
// `direct-manipulation/repeat.ts`. A primary-button press steps at once, then after `delay` every
// `interval` until the pointer is released, cancelled or leaves `el` (Zag ends the spin on
// pointerleave; UI SDK only pauses it), or a step returns `false`, like at a bound. Keys, touch
// taps and the click after a press are left to the caller.

/**
 * Makes a press on `el` call `step(pointerdown)` once, then keep calling it while held. Returns the
 * cleanup, which also stops a running hold.
 * @experimental
 */
export function holdToRepeat(
  el: HTMLElement,
  step: (event: Event) => boolean,
  { delay = 400, interval = 60 }: { delay?: number; interval?: number } = {},
): () => void {
  const doc = el.ownerDocument;
  const view = doc.defaultView ?? window;
  let timer: number | undefined;

  const stop = () => {
    view.clearTimeout(timer);
    view.clearInterval(timer);
    timer = undefined;
    el.removeEventListener('pointerleave', stop);
    doc.removeEventListener('pointerup', stop);
    doc.removeEventListener('pointercancel', stop);
  };
  const onDown = (down: PointerEvent) => {
    if (down.button !== 0) return;
    stop();
    if (!step(down)) return;
    el.addEventListener('pointerleave', stop);
    doc.addEventListener('pointerup', stop);
    doc.addEventListener('pointercancel', stop);
    timer = view.setTimeout(() => {
      timer = view.setInterval(() => {
        if (!step(down)) stop();
      }, interval);
    }, delay);
  };
  el.addEventListener('pointerdown', onDown);
  return () => {
    stop();
    el.removeEventListener('pointerdown', onDown);
  };
}
