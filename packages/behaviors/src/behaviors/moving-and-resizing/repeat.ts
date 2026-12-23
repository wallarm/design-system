// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Press and hold to repeat. `bindRepeat` is UI SDK `direct-manipulation/repeat.ts`, on
// `bindHold`: a mouse or key steps on the press, a finger or pen on release or once held, repeats
// pause while the pointer is off `el`, and a click with no press behind it steps once.
// `holdToRepeat` is ours, the pointer part only, kept for NumberInput: a primary-button press
// steps at once, then after `delay` every `interval` until the pointer is released, cancelled or
// leaves `el` (Zag ends the spin on pointerleave; UI SDK only pauses it), or a step returns
// `false`, like at a bound. Keys, touch taps and the click after a press are left to the caller.
import { isPressEvent } from '../../kernel/narrow';
import { bindHold, type HoldDetails, type HoldInput } from './hold';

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

type Events = GlobalEventHandlersEventMap;

/** An element or a document: each fires every event of `Events`. */
interface Listens {
  addEventListener<K extends keyof Events>(type: K, listener: (event: Events[K]) => void): void;
  removeEventListener<K extends keyof Events>(type: K, listener: (event: Events[K]) => void): void;
}

function on<K extends keyof Events>(
  target: Listens,
  type: K,
  listener: (event: Events[K]) => void,
) {
  target.addEventListener(type, listener);
  return () => target.removeEventListener(type, listener);
}

/**
 * What `bindRepeat`'s `onStep` receives.
 * @experimental
 */
export interface RepeatDetails {
  /** The event behind the step: the press's `pointerdown` or `keydown`, the `pointerup` of a tap, or a `click`. */
  event: MouseEvent | KeyboardEvent;
  /**
   * What pressed. `click` is a click with no pointer press behind it, like a screen reader's,
   * Enter or Space when `keys` is empty, or `el.click()`.
   */
  input: HoldInput | 'click';
  /** Which step of the press this is, starting at 1. */
  count: number;
}

/**
 * What `bindRepeat`'s `onEnd` receives.
 * @experimental
 */
export interface RepeatEndDetails {
  /** The event that ended the press. */
  event: Event;
  /** What pressed. */
  input: HoldInput | 'click';
  /** How many times the press stepped. */
  count: number;
}

/**
 * How `bindRepeat` treats a press.
 * @experimental
 */
export interface BindRepeatOptions {
  /** How long a press lasts before it starts repeating, in milliseconds. Defaults to 400. */
  delay?: number;
  /** How often it steps again while held, in milliseconds. Defaults to 60. */
  repeat?: number;
  /**
   * The keys that press it while it has focus. An empty list leaves keys to the browser, which
   * clicks a button once per key press. Defaults to `[' ', 'Enter']`.
   */
  keys?: string[];
  /** Whether a press can't start, and a held one stops repeating. */
  disabled?: () => boolean;
  /** Runs as a press starts. Return `false` to ignore it. */
  onPress?: (details: HoldDetails) => boolean | void;
  /** Runs once for each press, then every `repeat` milliseconds while it's held. Return `false` to stop repeating, like at a bound. */
  onStep?: (details: RepeatDetails) => boolean | void;
  /** Runs once when a press ends, released or canceled, and after a click's step. */
  onEnd?: (details: RepeatEndDetails) => void;
}

// Presses without the click listener. Upstream exports it for a part that takes clicks through
// its slot's `on`; nothing here needs that yet.
function bindRepeatPresses(
  el: HTMLElement,
  options: BindRepeatOptions,
  onRefuse?: (press: HoldDetails) => void,
) {
  const { delay = 400, repeat = 60, keys = [' ', 'Enter'] } = options;
  let bound = true;
  let count = 0;
  let stopped = false;
  let inside = true;
  let unfollow: (() => void) | undefined;

  function step(event: RepeatDetails['event'], input: HoldInput) {
    if (stopped) return false;
    count += 1;
    stopped = options.onStep?.({ event, input, count }) === false;
    return !stopped;
  }

  function follow(down: PointerEvent) {
    const bounds = el.getBoundingClientRect();
    unfollow = on(el.ownerDocument, 'pointermove', move => {
      if (move.pointerId !== down.pointerId) return;
      inside =
        move.clientX >= bounds.left &&
        move.clientX <= bounds.right &&
        move.clientY >= bounds.top &&
        move.clientY <= bounds.bottom;
    });
  }

  function reset() {
    unfollow?.();
    unfollow = undefined;
    inside = true;
  }

  const unbindHold = bindHold(el, {
    delay,
    repeat,
    keys,
    tolerance: Number.POSITIVE_INFINITY,
    disabled: options.disabled,
    onPress: press => {
      if (options.onPress?.(press) === false) {
        onRefuse?.(press);
        return false;
      }
      count = 0;
      stopped = false;
      const { event } = press;
      if (press.input === 'touch' || press.input === 'pen') {
        if ('pointerId' in event) follow(event);
        return;
      }
      // The hold starts only once this returns, so a first step that unbinds or moves focus ends
      // the press here instead of leaving it repeating.
      let blur: FocusEvent | undefined;
      const unlistenBlur = on(el, 'blur', focus => {
        blur = focus;
      });
      step(press.event, press.input);
      unlistenBlur();
      if (!bound) return false;
      if (blur) {
        onRefuse?.(press);
        options.onEnd?.({ event: blur, input: press.input, count });
        return false;
      }
      if (press.input === 'mouse' && 'pointerId' in event) follow(event);
    },
    onHold: ({ event, input }) => !inside || step(event, input),
    onEnd: ({ event, input, held, canceled }) => {
      const tapped =
        (input === 'touch' || input === 'pen') &&
        !held &&
        !canceled &&
        inside &&
        !options.disabled?.();
      reset();
      if (tapped && isPressEvent(event)) step(event, input);
      options.onEnd?.({ event, input, count });
    },
  });

  return () => {
    bound = false;
    unbindHold();
    reset();
  };
}

/**
 * Makes `el` step once when pressed, then keep stepping while held, like a stepper's arrows or a
 * remote's volume button. A mouse or a key steps as it goes down. A finger or a pen steps on
 * release, or once held, so a scroll that starts on `el` never steps. Repeats wait while the
 * pointer is off `el` and go on when it comes back. A click with no press behind it steps once,
 * and the click that follows a press doesn't step again. While pressed, `el` has `data-holding`,
 * and `data-held` once repeating. Returns a cleanup.
 *
 * ```ts
 * bindRepeat(button, { onStep: () => zoomBy(5) });
 * ```
 * @experimental
 */
export function bindRepeat(el: HTMLElement, options: BindRepeatOptions = {}): () => void {
  let afterKey = false;
  let refusedKey: (() => void) | undefined;

  // A key press that didn't start leaves the browser its click: on keydown for Enter, on keyup for
  // Space, and once per repeat of a held Enter.
  function ignoreKeyClicks({ event }: HoldDetails) {
    refusedKey?.();
    const key = 'key' in event ? event.key : undefined;
    const view = el.ownerDocument.defaultView ?? window;
    const listeners = [
      on(el.ownerDocument, 'keyup', up => {
        if (up.key === key) view.setTimeout(() => refusedKey?.());
      }),
      on(el, 'blur', () => refusedKey?.()),
    ];
    refusedKey = () => {
      for (const remove of listeners) remove();
      refusedKey = undefined;
    };
  }

  const unbindPresses = bindRepeatPresses(
    el,
    {
      ...options,
      onEnd: details => {
        // `bindHold` clicks after a short key press, which stepped on keydown.
        if (details.input === 'keyboard') {
          afterKey = true;
          queueMicrotask(() => {
            afterKey = false;
          });
        }
        options.onEnd?.(details);
      },
    },
    press => {
      if (press.input === 'keyboard') ignoreKeyClicks(press);
    },
  );
  const unlistenClick = on(el, 'click', event => {
    if (
      event.detail !== 0 ||
      event.defaultPrevented ||
      afterKey ||
      refusedKey ||
      options.disabled?.()
    ) {
      return;
    }
    options.onStep?.({ event, input: 'click', count: 1 });
    options.onEnd?.({ event, input: 'click', count: 1 });
  });
  return () => {
    unbindPresses();
    unlistenClick();
    refusedKey?.();
  };
}
