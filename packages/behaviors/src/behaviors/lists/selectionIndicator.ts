import { bindIndicator, directionBetween, type IndicatorOptions } from './indicator';
import type { layoutBox } from './layout';

/**
 * What `bindSelectionIndicator` takes: `bindIndicator`'s options without `write`, plus the
 * orientation the direction is read along.
 * @internal
 */
export interface SelectionIndicatorOptions extends Omit<IndicatorOptions, 'write'> {
  /** The axis `data-activation-direction` is read along. */
  orientation: () => 'horizontal' | 'vertical';
}

// Ark's names, which the DS recipes read (`left-(--left) w-(--width)`).
const VARS = [
  ['--left', 'left'],
  ['--top', 'top'],
  ['--width', 'width'],
  ['--height', 'height'],
] as const;

// Ark's inline transition, written only while the selection moves.
const MOTION = [
  ['will-change', 'left, right, top, bottom, width, height'],
  ['transition-property', 'left, right, top, bottom, width, height'],
  ['transition-duration', 'var(--transition-duration, 150ms)'],
  ['transition-timing-function', 'var(--transition-timing-function)'],
] as const;

function write(el: HTMLElement, box: ReturnType<typeof layoutBox> | undefined) {
  for (const [name, side] of VARS) {
    if (box) el.style.setProperty(name, `${box[side]}px`);
    else el.style.removeProperty(name);
  }
  // As Ark: an empty box (a list not laid out yet) draws nothing either.
  el.hidden = !box || (!box.left && !box.top && !box.width && !box.height);
}

/**
 * The line or pill under a list's selected item, with Ark's contract so the DS recipes draw it
 * unchanged: `position: absolute` inline (the list positions it), the box as `--left`, `--top`,
 * `--width` and `--height`, `hidden` without a selected item or with an empty box. When the
 * selection moves from one item to another, `data-activation-direction` (UI SDK) is set before the
 * box moves, and `data-moving` plus Ark's inline transition (`--transition-duration`, 150ms by
 * default) stay until the indicator's `transitionend` (or a frame on, when no transition starts),
 * so a resize or a late font never animates.
 * Returns a cleanup.
 * @internal
 */
export function bindSelectionIndicator(el: HTMLElement, options: SelectionIndicatorOptions) {
  let shown: HTMLElement | undefined;
  const moving = (on: boolean) => {
    el.toggleAttribute('data-moving', on);
    for (const [name, value] of MOTION) {
      if (on) el.style.setProperty(name, value);
      else el.style.removeProperty(name);
    }
  };
  const settle = (event: Event) => {
    if (event.target === el) moving(false);
  };
  el.style.position = 'absolute';
  if (!el.hasAttribute('data-activation-direction')) {
    el.setAttribute('data-activation-direction', 'none');
  }
  el.addEventListener('transitionend', settle);
  el.addEventListener('transitioncancel', settle);
  const stop = bindIndicator({
    ...options,
    active: () => {
      shown = options.active() ?? undefined;
      return shown;
    },
    subscribe: remeasure =>
      options.subscribe(() => {
        const next = options.active() ?? undefined;
        if (shown?.isConnected && next && next !== shown) {
          // Ahead of the move, so styles keyed on the direction apply to it.
          el.setAttribute(
            'data-activation-direction',
            directionBetween(
              shown.getBoundingClientRect(),
              next.getBoundingClientRect(),
              options.orientation(),
            ),
          );
          moving(true);
          remeasure();
          // Ours: a move that starts no transition (`--transition-duration: 0s` under reduced
          // motion, a list an ancestor hides) gets no `transitionend`, so it settles a frame on.
          if (typeof el.getAnimations === 'function') {
            requestAnimationFrame(() => {
              if (!el.getAnimations().length) moving(false);
            });
          }
          return;
        }
        remeasure();
      }),
    write: box => write(el, box),
  });
  return () => {
    stop();
    el.removeEventListener('transitionend', settle);
    el.removeEventListener('transitioncancel', settle);
  };
}
