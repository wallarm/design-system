// A keyboard handle that sizes one box. Like a table column's edge or a side panel's: a
// focusable WAI-ARIA window splitter (`role="separator"` with a value) that a pointer drags and
// the arrow keys, Home and End move. One size in pixels, no neighbor to give the space back to:
// the panel model of `resizable` sums to 100 %, which a column or a drawer doesn't.
import { bindDrag } from '../drag-and-drop/drag';

/**
 * Why a size handle changed the size.
 * @experimental
 */
export type SizeHandleReason = 'drag' | 'handle-key';

/**
 * How `bindSizeHandle` reads and changes the size. Each is read on every use, so props can change
 * without a rebind.
 * @experimental
 */
export interface SizeHandleOptions {
  /** The size now, in pixels. */
  value(): number;
  /** The smallest size. @defaultValue 0 */
  min?(): number;
  /** The largest size. @defaultValue Infinity (no `aria-valuemax`) */
  max?(): number;
  /** Which way the separator line runs: `vertical` sizes a width (Left and Right), `horizontal` a height (Up and Down). @defaultValue 'vertical' */
  orientation?(): 'vertical' | 'horizontal';
  /** The box grows toward the start, like a panel on the end side: a drag and the arrows flip. @defaultValue false */
  fromEnd?(): boolean;
  /** Pixels an arrow moves. @defaultValue 10 */
  step?: number;
  /** Sets the size, clamped to `min` and `max`. Write it back, or `value()` stays where it was. */
  onChange: (value: number, details: { reason: SizeHandleReason; event: Event }) => void;
  /** A drag or a key press ended, with the size it left: save it here. */
  onCommit?: (value: number) => void;
}

/**
 * Makes `el` the handle that sizes a box: `role="separator"`, `aria-orientation`,
 * `aria-valuenow` / `aria-valuemin` / `aria-valuemax` and `tabindex="0"`, so a keyboard reaches
 * it. A pointer drag follows the pointer from where it pressed; Left and Right (Up and Down for a
 * horizontal line) move it by `step`, swapped right to left, and Home and End go to `min` and
 * `max`. Name it with `aria-label` (what it sizes). Call `update()` after the size changed, so
 * `aria-valuenow` follows; `disconnect()` takes it all off.
 *
 * ```ts
 * const handle = bindSizeHandle(edge, {
 *   value: () => column.getSize(),
 *   min: () => 60,
 *   onChange: width => table.setColumnSizing(sizes => ({ ...sizes, [column.id]: width })),
 * })
 * ```
 * @experimental
 */
export function bindSizeHandle(
  el: HTMLElement,
  options: SizeHandleOptions,
): { update(): void; disconnect(): void } {
  const vertical = () => (options.orientation?.() ?? 'vertical') === 'vertical';
  const clamp = (value: number) =>
    Math.min(options.max?.() ?? Number.POSITIVE_INFINITY, Math.max(options.min?.() ?? 0, value));
  const rtl = () => vertical() && getComputedStyle(el).direction === 'rtl';
  // +1 when moving right (down) grows the box.
  const sign = () => ((options.fromEnd?.() ?? false) !== rtl() ? -1 : 1);

  const update = () => {
    el.setAttribute('role', 'separator');
    el.setAttribute('aria-orientation', vertical() ? 'vertical' : 'horizontal');
    el.setAttribute('aria-valuenow', String(Math.round(options.value())));
    el.setAttribute('aria-valuemin', String(options.min?.() ?? 0));
    const max = options.max?.();
    if (max !== undefined && Number.isFinite(max)) el.setAttribute('aria-valuemax', String(max));
    else el.removeAttribute('aria-valuemax');
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
  };

  const set = (value: number, reason: SizeHandleReason, event: Event) => {
    const next = clamp(value);
    if (next !== options.value()) options.onChange(next, { reason, event });
    update();
  };

  let stop: (() => void) | undefined;
  const onPointerDown = (down: PointerEvent) => {
    if (down.button !== 0) return;
    down.preventDefault();
    const from = options.value();
    const origin = vertical() ? down.clientX : down.clientY;
    stop?.();
    stop = bindDrag(el, down, {
      onMove: ({ x, y, event }) =>
        set(from + ((vertical() ? x : y) - origin) * sign(), 'drag', event),
      onEnd: () => {
        stop = undefined;
        options.onCommit?.(options.value());
      },
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = options.step ?? 10;
    const back = vertical() ? 'ArrowLeft' : 'ArrowUp';
    const forth = vertical() ? 'ArrowRight' : 'ArrowDown';
    let next: number | undefined;
    if (event.key === back) next = options.value() - step * sign();
    else if (event.key === forth) next = options.value() + step * sign();
    else if (event.key === 'Home') next = options.min?.() ?? 0;
    else if (event.key === 'End' && Number.isFinite(options.max?.() ?? Number.NaN)) {
      next = options.max?.();
    }
    if (next === undefined) return;
    event.preventDefault();
    set(next, 'handle-key', event);
    options.onCommit?.(options.value());
  };

  update();
  el.addEventListener('pointerdown', onPointerDown);
  el.addEventListener('keydown', onKeyDown);
  return {
    update,
    disconnect() {
      stop?.();
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('keydown', onKeyDown);
    },
  };
}
