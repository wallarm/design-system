// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Press and hold: a long press that opens a context menu on a touch screen, a button held to
// confirm, a key held to talk. A short press clicks as usual; a press that's held doesn't.
// Ours: a stepper's repeat stays `holdToRepeat` (repeat.ts), which steps on the press itself.
import { swallowNextClick } from '../drag-and-drop/drag';

/**
 * What pressed: a pointer's type, or `keyboard` for a key.
 * @experimental
 */
export type HoldInput = 'mouse' | 'touch' | 'pen' | 'keyboard';

/**
 * What `bindHold`'s callbacks receive.
 * @experimental
 */
export interface HoldDetails {
  /** The event that started the press: its `pointerdown` or `keydown`. */
  event: PointerEvent | KeyboardEvent;
  /** What pressed. */
  input: HoldInput;
}

/**
 * What `bindHold` reports when a press ends.
 * @experimental
 */
export interface HoldEndDetails {
  /** The event that ended the press. */
  event: Event;
  /** What pressed. */
  input: HoldInput;
  /** Whether the press lasted past `delay`. */
  held: boolean;
  /**
   * Whether it ended without a release: the pointer moved past `tolerance`, a finger started to
   * scroll, Escape was pressed, or focus left the element or the window. A canceled press doesn't click.
   */
  canceled: boolean;
}

/**
 * How `bindHold` treats a press.
 * @experimental
 */
export interface BindHoldOptions {
  /** How long a press lasts before it's held, in milliseconds. Defaults to 500. */
  delay?: number;
  /** Runs `onHold` again this often while held, in milliseconds. Without it, `onHold` runs once. */
  repeat?: number;
  /**
   * How far a pointer can move before it's held, in pixels, before the press is canceled, like
   * when a finger starts to scroll. Defaults to 10; 0 cancels on any move.
   */
  tolerance?: number;
  /**
   * The keys that press it while it has focus. A short press clicks it, as a pointer's does. An
   * empty list leaves keys alone. Defaults to `[' ', 'Enter']`.
   */
  keys?: string[];
  /** Whether a press can't start, and a held one stops repeating. */
  disabled?: () => boolean;
  /** Runs as a press starts. Return `false` to ignore it, like a mouse press where only touch holds. */
  onPress?: (details: HoldDetails) => boolean | void;
  /**
   * Runs once the press is held, then every `repeat` milliseconds. Return `false` to stop
   * repeating, like at a bound; the press goes on until it ends.
   */
  onHold?: (details: HoldDetails & { count: number }) => boolean | void;
  /** Runs once when the press ends, released or canceled. */
  onEnd?: (details: HoldEndDetails) => void;
}

interface Press {
  input: HoldInput;
  pointerId?: number;
  key?: string;
  held: boolean;
  timer?: number;
  unlisten: () => void;
}

type Events = GlobalEventHandlersEventMap;

/** An element, document or window: each fires every event of `Events`. */
interface Listens {
  addEventListener<K extends keyof Events>(
    type: K,
    listener: (event: Events[K]) => void,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof Events>(
    type: K,
    listener: (event: Events[K]) => void,
    options?: AddEventListenerOptions,
  ): void;
}

function on<K extends keyof Events>(
  target: Listens,
  type: K,
  listener: (event: Events[K]) => void,
  options?: AddEventListenerOptions,
) {
  target.addEventListener(type, listener, options);
  return () => target.removeEventListener(type, listener, options);
}

/**
 * Makes `el` respond to a press that's held: after `delay`, `onHold` runs, and runs again every
 * `repeat` milliseconds when set. Works with a mouse, touch, a pen, and Space or Enter while `el`
 * has focus. Only a short press that's released clicks; a held or canceled one doesn't.
 *
 * While pressed, `el` has `data-holding`, and `data-held` once held, and `--hold-delay` is
 * `delay`, so CSS can fill a hold-to-confirm button over it. It turns off iOS's long-press
 * callout on `el`, and the context menu a long press opens while a finger or pen presses. Returns
 * a cleanup that stops a press under way without calling `onEnd`.
 *
 * ```ts
 * bindHold(button, { delay: 1000, onHold: () => deleteProject() });
 * ```
 * @experimental
 */
export function bindHold(el: HTMLElement, options: BindHoldOptions = {}): () => void {
  const doc = el.ownerDocument;
  const view = doc.defaultView ?? window;
  const { delay = 500, tolerance = 10, keys = [' ', 'Enter'] } = options;
  let press: Press | undefined;

  el.style.setProperty('--hold-delay', `${delay}ms`);
  el.style.setProperty('-webkit-touch-callout', 'none');

  function start(
    details: HoldDetails,
    extra: Pick<Press, 'pointerId' | 'key'>,
    listen: () => (() => void)[],
  ) {
    if (press || options.disabled?.() || options.onPress?.(details) === false) return false;
    let count = 0;
    const tick = () => {
      const current = press;
      if (!current || options.disabled?.()) return;
      current.held = true;
      el.setAttribute('data-held', '');
      const repeats = options.onHold?.({ ...details, count: ++count }) !== false;
      // onHold may have ended the press, like by unbinding or moving focus.
      if (repeats && options.repeat && press === current) {
        current.timer = view.setTimeout(tick, options.repeat);
      }
    };
    const listeners = listen();
    press = {
      input: details.input,
      ...extra,
      held: false,
      timer: view.setTimeout(tick, delay),
      unlisten: () => {
        for (const remove of listeners) remove();
      },
    };
    el.setAttribute('data-holding', '');
    return true;
  }

  function stop() {
    const current = press;
    press = undefined;
    if (!current) return;
    view.clearTimeout(current.timer);
    current.unlisten();
    el.removeAttribute('data-holding');
    el.removeAttribute('data-held');
    return current;
  }

  function end(event: Event, canceled: boolean) {
    const current = stop();
    if (!current) return;
    const { input, pointerId, key, held } = current;
    // A release still to come, after Escape or focus leaving, waits for it.
    if (pointerId !== undefined && (held || canceled) && event.type !== 'pointercancel') {
      const released = event.type === 'pointerup';
      swallowNextClick(doc, !released, released ? undefined : pointerId);
    }
    if (key !== undefined && canceled && doc.activeElement === el) swallowKey(key);
    options.onEnd?.({ event, input, held, canceled });
    if (key !== undefined && !held && !canceled) el.click();
  }

  // A button clicks on Enter's repeats and Space's keyup, so a canceled press keeps both until its
  // key comes up.
  function swallowKey(key: string) {
    const listeners = [
      on(el, 'keydown', down => {
        if (down.key === key) down.preventDefault();
      }),
      on(el, 'keyup', up => {
        if (up.key !== key) return;
        up.preventDefault();
        for (const remove of listeners) remove();
      }),
      on(el, 'blur', () => {
        for (const remove of listeners) remove();
      }),
    ];
  }

  // Escape cancels a press without reaching a popup or dialog around it, and so does focus leaving
  // the element or the window.
  const cancels = () => [
    on(
      doc,
      'keydown',
      event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        end(event, true);
      },
      { capture: true },
    ),
    on(el, 'blur', blur => end(blur, true)),
    on(view, 'blur', blur => end(blur, true)),
  ];

  const onPointerDown = (event: PointerEvent) => {
    // A mouse is always primary; a second finger or pen joins no press.
    const secondary = !event.isPrimary && event.pointerType !== 'mouse';
    if (event.button !== 0 || secondary || event.defaultPrevented) return;
    const { pointerType } = event;
    const input: HoldInput =
      pointerType === 'touch' || pointerType === 'pen' ? pointerType : 'mouse';
    const ours = (move: PointerEvent) => move.pointerId === event.pointerId;
    start({ event, input }, { pointerId: event.pointerId }, () => [
      on(doc, 'pointermove', move => {
        if (!ours(move)) return;
        // A mouse released outside a frame that missed the pointerup.
        if (move.pointerType === 'mouse' && move.buttons === 0) return end(move, false);
        const distance = Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY);
        if (!press?.held && distance > tolerance) end(move, true);
      }),
      on(doc, 'pointerup', up => {
        if (ours(up)) end(up, false);
      }),
      on(doc, 'pointercancel', cancel => {
        if (ours(cancel)) end(cancel, true);
      }),
      on(doc, 'contextmenu', menu => {
        if (input !== 'mouse') menu.preventDefault();
      }),
      ...cancels(),
    ]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target !== el || !keys.includes(event.key)) return;
    // The keyboard's own repeats would click a button again and again.
    if (press?.input === 'keyboard') return event.preventDefault();
    if (event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const started = start({ event, input: 'keyboard' }, { key: event.key }, () => [
      on(el, 'keyup', up => {
        if (up.key !== event.key) return;
        up.preventDefault();
        end(up, false);
      }),
      ...cancels(),
    ]);
    if (started) event.preventDefault();
  };

  const listeners = [on(el, 'pointerdown', onPointerDown), on(el, 'keydown', onKeyDown)];
  return () => {
    stop();
    for (const remove of listeners) remove();
    el.style.removeProperty('--hold-delay');
    el.style.removeProperty('-webkit-touch-callout');
  };
}
