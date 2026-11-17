import type { MovePoint, Store } from '@wallarm-org/behaviors';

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

/**
 * Paints a movable item from the store without a render: its committed position (UI SDK's `attrs`
 * style) and, while a pointer drags it, the draft offset and `data-dragging` (its `live`; UI SDK's
 * move-zoom example sets no `data-dragging`, hence `flag`).
 */
export function bindMoveItem<S extends { positions: Record<string, MovePoint> }>(
  el: HTMLElement,
  key: string,
  store: Store<S>,
  move: {
    bindStyle(el: HTMLElement, key: string): () => void;
    dragging(state: S, key: string): boolean;
  },
  flag = true,
) {
  const paint = () => {
    const state = store.get();
    const at = state.positions[key] ?? { x: 0, y: 0 };
    el.style.left = `${at.x}px`;
    el.style.top = `${at.y}px`;
    if (flag) el.toggleAttribute('data-dragging', move.dragging(state, key));
  };
  paint();
  const unsubscribe = store.subscribe(paint);
  const unbindStyle = move.bindStyle(el, key);
  return () => {
    unsubscribe();
    unbindStyle();
  };
}
