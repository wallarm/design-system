// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Pointer gestures that sliders, canvases and sortable lists share: following one pointer until it
// lifts. UI SDK's `repeatWhileHeld` is left out: `holdToRepeat` (`repeat.ts`) is ours.

/**
 * Where the pointer is in the viewport (`clientX`, `clientY`), and how far it moved since the last report. The same object every report, so read it, don't keep it.
 * @stable
 */
type PointerSample = {
  x: number;
  y: number;
  // Accumulated since the previous report. Under pointer lock, the only movement there is.
  movementX: number;
  movementY: number;
  // Whether the pointer is locked, so the real cursor is hidden and still.
  locked: boolean;
  event: PointerEvent;
};

/**
 * What `bindDrag` reports, and when.
 * @stable
 */
type BindDragOptions = {
  /** At most once per frame (see `coalesce`), with the latest position and the movement since the last call. */
  onMove: (sample: PointerSample) => void;
  /**
   * Whether moves inside one frame are reported once, at the frame. `false` reports each
   * pointermove as it comes, like a slider whose every move changes its value (Ark). Defaults to
   * `true`. Our addition, not in UI SDK.
   */
  coalesce?: boolean;
  /**
   * Whether the element captures the pointer. `false` follows it on the document only, so
   * `:hover`, the cursor and the release's click go to what is under the pointer, like Ark's
   * slider (zag listens on the document). Defaults to `true`. Our addition, not in UI SDK.
   */
  capture?: boolean;
  /**
   * Whether a release after a drag swallows the click it sends. `false` lets that click through
   * to what it lands on and to document listeners, like Ark's slider (a release on a tick clicks
   * it). Defaults to `true`. Our addition, not in UI SDK.
   */
  swallowClick?: boolean;
  /**
   * The pointer lifted, or the browser took it over, like for a scroll, or the
   * window lost focus, which ends it as canceled with a `pointercancel` at the
   * last position. A move still pending runs first, so the last position is
   * never lost. Runs for a
   * press that never passed `threshold` too, when neither `onStart` nor `onMove` did.
   */
  onEnd: (event: PointerEvent, canceled: boolean) => void;
  /**
   * How far, in CSS pixels, the pointer moves along either axis before moves
   * are reported, so a press that barely moves stays a click. Defaults to 0.
   */
  threshold?: number;
  /**
   * Runs once, on the first move past `threshold`, before its `onMove`.
   * Return `false` to stop following the pointer, like when a drag can't start.
   */
  onStart?: (event: PointerEvent) => boolean | void;
  /**
   * Locks the pointer once it has moved past `dragThreshold`, so it can travel
   * without limit, like a scrub, while a plain click never hides the cursor.
   * Falls back to capture where the browser refuses, as Safari does.
   */
  lock?: boolean;
  /**
   * Ends the gesture as canceled when Escape is pressed once it has started,
   * and keeps that press from reaching anything else, like a popup around it.
   * `onEnd` gets the last pointer event. Defaults to `false`.
   */
  cancelOnEscape?: boolean;
};

/**
 * Follows the pointer that pressed `el` until it lifts, for a drag of your
 * own: a slider, a splitter, an item dragged to a new place. Uses pointer
 * capture, and listens on the document too, so the gesture keeps going
 * outside the element, outside the window, and when the element moves in the
 * document. With a `threshold`, the capture waits until the pointer passes
 * it. The window losing focus ends it as canceled, since the release can
 * then happen where the page never hears it. Moves arrive at most once per frame. A release after the pointer
 * moved past `dragThreshold` swallows the click it sends, so a drag never
 * presses what it ends on, like a link, and the browser's own drag of an image or a link under
 * the press never starts. Returns a cleanup that ends it
 * without calling `onEnd`; call it when the component is destroyed. It
 * follows any button's press: check `event.button`, or use `createDragSession`.
 *
 * ```ts
 * on: {
 *   pointerdown: (event, { el }) => {
 *     if (event.button !== 0) return;
 *     let dragged = false;
 *     bindDrag(el, event, {
 *       threshold: dragThreshold,
 *       onStart: () => {
 *         dragged = true;
 *       },
 *       onMove: ({ x, y }) => moveTo(x, y),
 *       // A plain press ends here too, and its click comes next.
 *       onEnd: (_event, canceled) => {
 *         if (dragged) canceled ? putBack() : commit();
 *       },
 *     });
 *   },
 * }
 * ```
 * @stable
 */
function bindDrag(el: HTMLElement, down: PointerEvent, options: BindDragOptions) {
  followed.add(down);
  const view = el.ownerDocument.defaultView ?? window;
  const pointerId = down.pointerId;
  let frame = 0;
  let hasPending = false;
  const pending: PointerSample = {
    x: 0,
    y: 0,
    movementX: 0,
    movementY: 0,
    locked: false,
    event: down,
  };
  let lastX = down.clientX;
  let lastY = down.clientY;
  let started = !options.threshold && !options.onStart;
  let dragged = false;

  const capture = () => {
    try {
      if (options.capture !== false) el.setPointerCapture(pointerId);
    } catch {
      // Synthetic events have no active pointer to capture.
    }
  };
  // A captured press sends its click to `el`, so with a threshold the capture
  // waits for the drag: a press that lifts first clicks what was pressed, like a handle.
  if (!options.threshold) {
    capture();
  }
  // Lock is granted later, or refused, so each move checks.
  const locked = () => el.ownerDocument.pointerLockElement === el;

  const flush = () => {
    frame = 0;
    if (!hasPending) {
      return;
    }
    hasPending = false;
    options.onMove(pending);
    pending.movementX = 0;
    pending.movementY = 0;
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) {
      return;
    }
    // A mouse released outside a frame that missed the pointerup.
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      return end(event, false);
    }
    if (!started) {
      const threshold = options.threshold ?? 0;
      const dx = Math.abs(event.clientX - down.clientX);
      const dy = Math.abs(event.clientY - down.clientY);
      if (threshold && dx < threshold && dy < threshold) {
        return;
      }
      started = true;
      if (options.onStart?.(event) === false) {
        return stop();
      }
      if (threshold) {
        capture();
      }
      if (options.cancelOnEscape) {
        el.ownerDocument.addEventListener('keydown', onEscape, true);
      }
    }
    if (!dragged && isDrag(event.clientX - down.clientX, event.clientY - down.clientY)) {
      dragged = true;
      if (options.lock && down.pointerType === 'mouse') {
        requestLock(el);
      }
    }
    const isLocked = locked();
    pending.movementX += isLocked ? event.movementX : event.clientX - lastX;
    pending.movementY += isLocked ? event.movementY : event.clientY - lastY;
    pending.x = lastX = event.clientX;
    pending.y = lastY = event.clientY;
    pending.locked = isLocked;
    pending.event = event;
    hasPending = true;
    if (options.coalesce === false) {
      flush();
    } else {
      frame ||= view.requestAnimationFrame(flush);
    }
  };

  const onUp = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) {
      return;
    }
    if (dragged && options.swallowClick !== false) {
      swallowNextClick(el.ownerDocument);
    }
    end(event, false);
  };
  const onCancel = (event: PointerEvent) => {
    if (event.pointerId === pointerId) {
      end(event, true);
    }
  };
  const onEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (dragged) {
      swallowNextClick(el.ownerDocument, true, pointerId);
    }
    end(pending.event, true);
  };

  const onBlur = () => end(lostPointer(view, pending.event), true);

  // Ours: an image or a link under the press would start the browser's own drag, whose
  // pointercancel ends this one after its first move.
  const onNativeDrag = (event: Event) => event.preventDefault();
  const listeners: [
    'pointermove' | 'pointerup' | 'pointercancel',
    (event: PointerEvent) => void,
  ][] = [
    ['pointermove', onMove],
    ['pointerup', onUp],
    ['pointercancel', onCancel],
  ];
  // Listening on the document too covers pointers the element couldn't
  // capture, and the moves pointer lock sends to the locked element.
  for (const [type, listener] of listeners) {
    el.ownerDocument.addEventListener(type, listener);
  }
  el.ownerDocument.addEventListener('dragstart', onNativeDrag);
  if (started && options.cancelOnEscape) {
    el.ownerDocument.addEventListener('keydown', onEscape, true);
  }
  view.addEventListener('blur', onBlur);

  function stop() {
    if (frame) {
      view.cancelAnimationFrame(frame);
    }
    frame = 0;
    for (const [type, listener] of listeners) {
      el.ownerDocument.removeEventListener(type, listener);
    }
    el.ownerDocument.removeEventListener('dragstart', onNativeDrag);
    el.ownerDocument.removeEventListener('keydown', onEscape, true);
    view.removeEventListener('blur', onBlur);
    if (el.hasPointerCapture?.(pointerId)) {
      el.releasePointerCapture(pointerId);
    }
    if (locked()) {
      el.ownerDocument.exitPointerLock();
    }
  }

  function end(event: PointerEvent, canceled: boolean) {
    flush();
    stop();
    options.onEnd(event, canceled);
  }

  return stop;
}

// A release the page never heard, like after the window lost focus, reported
// as the browser taking the pointer where it last was.
function lostPointer(view: Window & typeof globalThis, last: PointerEvent) {
  return new view.PointerEvent('pointercancel', {
    pointerId: last.pointerId,
    pointerType: last.pointerType,
    isPrimary: last.isPrimary,
    clientX: last.clientX,
    clientY: last.clientY,
  });
}

// The presses a drag follows, so a gesture around one, like a sheet's swipe, leaves it alone.
const followed = new WeakSet<Event>();

/**
 * Whether a drag already follows this press, so a gesture around it, like a sheet's swipe or a
 * sortable item's drag, leaves it to the drag inside.
 * @experimental
 */
const isDragPress = (event: Event) => followed.has(event);

// A mouse is always primary, and a synthetic event without a type says nothing.
const isSecondary = (event: PointerEvent) =>
  !event.isPrimary && event.pointerType !== 'mouse' && event.pointerType !== '';

/**
 * One drag at a time for a component: `if (drags.accepts(event)) drags.start(el, event, options)`,
 * with `bindDrag`'s options. `accepts` takes only the main button, and not a second finger or pen,
 * a press whose default a handler already prevented, or the press of the running drag bubbling on:
 * a resize handle inside a moved item starts its drag, and the item's handler is refused.
 * A drag cut short, like by the component going away, ends as canceled, so its draft goes back:
 * `createDragSession(cancel => ctx.onConnect(() => cancel))`.
 * @experimental
 */
function createDragSession(onDestroy?: (cleanup: () => void) => void) {
  let running: { down: PointerEvent; cancel: () => void } | undefined;
  onDestroy?.(() => running?.cancel());
  const session = {
    /**
     * Whether a press can start a drag now. Check it first, before the
     * component's own guards: ending a stale drag can change what they read.
     */
    accepts(event: PointerEvent) {
      if (event.button !== 0 || isSecondary(event) || event.defaultPrevented) {
        return false;
      }
      // A new primary press of the same kind means the running drag missed its release. The
      // press that started it, bubbling to a part around, like a handle's to its box, doesn't.
      if (running && running.down !== event && running.down.pointerType === event.pointerType) {
        running.cancel();
      }
      return !running;
    },
    /** Follows the press, like `bindDrag`, as this component's one drag. */
    start(el: HTMLElement, down: PointerEvent, options: BindDragOptions) {
      const finish = () => {
        if (running === drag) {
          running = undefined;
        }
      };
      const onStart = options.onStart;
      const stop = bindDrag(el, down, {
        ...options,
        // A drag that can't start leaves the way clear for the next press.
        onStart:
          onStart &&
          (event => {
            const started = onStart(event);
            if (started === false) {
              finish();
            }
            return started;
          }),
        onEnd(event, canceled) {
          finish();
          options.onEnd(event, canceled);
        },
      });
      const drag = {
        down,
        cancel() {
          finish();
          stop();
          options.onEnd(down, true);
        },
      };
      running = drag;
    },
    /**
     * Waits for the press to move until `pick` decides: `undefined` to keep
     * waiting, `false` to let it go, like a scroll, or `true` to follow it from
     * that move, like `start`. The pointer isn't captured while it waits, so
     * a press that lifts first stays a click, and `onTap` hears it.
     */
    startOnMove(
      el: HTMLElement,
      down: PointerEvent,
      {
        pick,
        onTap,
        ...options
      }: BindDragOptions & {
        pick: (move: PointerEvent) => boolean | undefined;
        onTap?: (up: PointerEvent) => void;
      },
    ) {
      const doc = el.ownerDocument;
      const ours = (event: PointerEvent) => event.pointerId === down.pointerId;
      // Ours: plain listeners, where UI SDK uses its kernel's `on`.
      const on = (
        type: 'pointermove' | 'pointerup' | 'pointercancel',
        listener: (event: PointerEvent) => void,
      ) => {
        doc.addEventListener(type, listener);
        return () => doc.removeEventListener(type, listener);
      };
      const stopWaiting = () => {
        for (const off of offs) off();
        if (running === waiting) {
          running = undefined;
        }
      };
      const offs = [
        on('pointermove', move => {
          if (!ours(move)) {
            return;
          }
          const picked = pick(move);
          if (picked === undefined) {
            return;
          }
          stopWaiting();
          if (!picked) {
            return;
          }
          // The swipe follows from the move that picked it, but counts as a drag from the press.
          session.start(el, move, {
            ...options,
            onEnd(up, canceled) {
              const from = (event: PointerEvent) =>
                isDrag(up.clientX - event.clientX, up.clientY - event.clientY);
              if (!canceled && from(down) && !from(move)) {
                swallowNextClick(doc);
              }
              options.onEnd(up, canceled);
            },
          });
        }),
        on('pointerup', up => {
          if (!ours(up)) {
            return;
          }
          stopWaiting();
          onTap?.(up);
        }),
        on('pointercancel', cancel => {
          if (ours(cancel)) stopWaiting();
        }),
      ];
      const waiting = { down, cancel: stopWaiting };
      running = waiting;
    },
    /** Ends the running drag, if any, as canceled. */
    cancel: () => running?.cancel(),
  };
  return session;
}

/** @experimental */
type DragSession = ReturnType<typeof createDragSession>;

/**
 * How far a press moves, in CSS pixels, before it counts as a drag rather than a click.
 * @stable
 */
const dragThreshold = 3;

/**
 * Whether a movement from where the press started is a drag.
 * @experimental
 */
function isDrag(dx: number, dy: number) {
  return Math.abs(dx) >= dragThreshold || Math.abs(dy) >= dragThreshold;
}

// Pointer lock hides the cursor and frees it from the screen's edges. Safari
// shows a banner and can refuse, so failures fall back to plain movement.
function requestLock(el: HTMLElement) {
  if (typeof el.requestPointerLock !== 'function') {
    return;
  }
  try {
    // A Promise in newer browsers, nothing in older ones.
    const result: unknown = el.requestPointerLock();
    if (result instanceof Promise) {
      result.catch(() => undefined);
    }
  } catch {
    // Refused, like by Safari: plain movement stays.
  }
}

// Swallows the click a drag's release sends, so the drag doesn't press what
// it ends on, like a link. Call it in the release's task, or on the press with
// `untilRelease`. It stops after the release's task, or at the next press, so
// a later click goes through.
function swallowNextClick(
  doc: Document,
  untilRelease = false,
  pointerId?: number,
  // A click on one of these goes through, like a resize handle's own (UI SDK c0159a7b).
  spared: Element[] = [],
) {
  const view = doc.defaultView ?? window;
  // With `pointerId`, another pointer's press, release or click, like a second finger's, leaves it armed.
  const ours = (event: Event) =>
    pointerId === undefined || !('pointerId' in event) || event.pointerId === pointerId;
  const swallow = (event: Event) => {
    if (!ours(event)) {
      return;
    }
    const { target } = event;
    if (!spared.some(el => target instanceof view.Node && el.contains(target))) {
      event.preventDefault();
      event.stopPropagation();
    }
    doc.removeEventListener('click', swallow, true);
    doc.removeEventListener('auxclick', swallow, true);
  };
  const forget = () => {
    doc.removeEventListener('click', swallow, true);
    doc.removeEventListener('auxclick', swallow, true);
    doc.removeEventListener('pointerdown', press, true);
    doc.removeEventListener('pointerup', release, true);
    doc.removeEventListener('pointercancel', release, true);
  };
  const press = (event: Event) => ours(event) && forget();
  const release = (event: Event) => ours(event) && view.setTimeout(forget);
  doc.addEventListener('click', swallow, true);
  doc.addEventListener('auxclick', swallow, true);
  doc.addEventListener('pointerdown', press, true);
  if (!untilRelease) {
    return view.setTimeout(forget);
  }
  doc.addEventListener('pointerup', release, true);
  doc.addEventListener('pointercancel', release, true);
}

export {
  type BindDragOptions,
  bindDrag,
  createDragSession,
  type DragSession,
  dragThreshold,
  isDrag,
  isDragPress,
  type PointerSample,
  swallowNextClick,
};
