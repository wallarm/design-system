/**
 * Holds a canvas surface for `createViewport` (UI SDK reads it with `context.element`, which our
 * kernel has no equivalent of) and sends it the wheel through a non-passive listener: React's
 * `onWheel` is passive, so Ctrl+wheel would zoom the page as well.
 */
export function surfaceHolder() {
  let surface: HTMLElement | null = null;
  return {
    get: () => surface,
    bind(el: HTMLElement, wheel: (event: WheelEvent) => void) {
      surface = el;
      el.addEventListener('wheel', wheel, { passive: false });
      return () => {
        surface = null;
        el.removeEventListener('wheel', wheel);
      };
    },
  };
}

/** Places an item at its canvas point (UI SDK sets it in `attrs().style`; our attrs carry no style). */
export function place(el: HTMLElement, { props }: { props: { x: number; y: number } }) {
  el.style.left = `${props.x}px`;
  el.style.top = `${props.y}px`;
}
