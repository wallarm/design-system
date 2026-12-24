// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// What every overlay primitive shares. Only the focus targets (`InitialFocus`, `FinalFocus`,
// `focusTarget`), the `method="dialog"` form close and the disabled trigger attributes are UI SDK's
// (`foundation/popups/popup.ts`, `components/dialog/dialog.ts`), and the payload a trigger hands its
// content (`foundation/popups/popup-payload.ts`); the rest is ours.
import { popupResult } from '../../behaviors/core/action';
import { whenExitEnds } from '../../behaviors/motion/presence';
import { changeDetails } from '../../kernel/changeDetails';
import { isKeyOf, prop, viewOf } from '../../kernel/narrow';
import type { EventOf } from '../../kernel/reasons';
import { changeSource } from '../../kernel/source';
import { entry } from '../../kernel/store';
import type { ChangeDetails, ChangeSource, PrimitiveContext, Store } from '../../kernel/types';

/** The state an overlay primitive shares: whether it is open, and whether its content is in the page. */
export interface OverlayState {
  open: boolean;
  /** The content is in the page: while open, and after a close until its exit animation ends. */
  mounted: boolean;
}

/**
 * The source of the change that opened the overlay, while it is still open (R265): a non-modal
 * overlay an agent opened leaves the person's focus where it was. It records only an accepted
 * `open` true, and forgets it once `open` turns false, and when the owner's next options leave
 * `open` false (an ignored controlled open), so a later open through the `open` prop never reads a
 * stale `'agent'`.
 * @internal
 */
export function openedBy(
  ctx: Pick<
    PrimitiveContext<unknown, OverlayState>,
    'store' | 'onChange' | 'onConnect' | 'onOptions'
  >,
): () => ChangeSource | undefined {
  let source: ChangeSource | undefined;
  ctx.onChange((key, value, details) => {
    if (key === 'open' && value === true) source = details.source;
  });
  ctx.onConnect(() => {
    const forget = () => {
      if (!ctx.store.get().open) source = undefined;
    };
    const unsubscribe = ctx.store.subscribe(forget);
    const unlisten = ctx.onOptions(forget);
    return () => {
      unsubscribe();
      unlisten();
    };
  });
  return () => source;
}

/**
 * Whether a close leaves focus where it is instead of giving it back: an agent's close, or any close
 * of an overlay an agent opened (`opener`), while the person's focus is outside the content (R265).
 * @internal
 */
export const keepsFocus = (
  content: HTMLElement | null,
  reason: string,
  event?: Event,
  opener?: ChangeSource,
) =>
  (opener === 'agent' || changeSource(reason, event) === 'agent') &&
  !content?.contains(content.ownerDocument.activeElement);

/** Runs `start` while the overlay is open; the returned cleanup stops it and listening. */
export function whileOpen(store: Store<OverlayState>, start: () => () => void) {
  let stop = store.get().open ? start() : null;
  const unsubscribe = store.subscribe(() => {
    const { open } = store.get();
    if (open && !stop) stop = start();
    else if (!open && stop) {
      stop();
      stop = null;
    }
  });
  return () => {
    unsubscribe();
    stop?.();
  };
}

/** @internal */
export interface Presence {
  /** Starts the wait on a new `data-state` of the content: its bind and each update call it. */
  see(el: HTMLElement): void;
  /** Ends it: an exit ends from `presenceUpdate`, once `mounted` is false. */
  end(open: boolean): void;
  /** Resolves once the enter or exit under way has finished; in a microtask when none is. */
  settled: () => Promise<void>;
}

/** The presence of each overlay's content, by its instance store (see `trackPresence`). */
const presences = new WeakMap<object, Presence>();

/**
 * An overlay's presence: the content's bind and `contentUpdate` start it on each new `data-state`
 * of the content (an update runs only from the render after the bind); once the enter or the exit
 * has finished (after `mounted` turns false on an exit), it calls `onOpenChangeComplete` and
 * resolves the pending `settled()` promises.
 */
export function trackPresence(ctx: {
  store: Store<OverlayState>;
  options(): { onOpenChangeComplete?: (open: boolean) => void };
}): Presence {
  // The `data-state` the content showed last.
  let shown: string | null | undefined;
  let busy = false;
  let stop: (() => void) | undefined;
  let waiters: (() => void)[] = [];
  const presence: Presence = {
    see(el) {
      const state = el.getAttribute('data-state');
      if (state === shown) return;
      shown = state;
      stop?.();
      stop = undefined;
      busy = true;
      // A close ends through the exit in `presenceUpdate`, once `mounted` is false.
      if (state === 'closed') return;
      const cancel = whenExitEnds(el, () => presence.end(true));
      if (busy) stop = cancel;
    },
    end(open) {
      busy = false;
      stop = undefined;
      ctx.options().onOpenChangeComplete?.(open);
      const resolve = waiters;
      waiters = [];
      for (const settle of resolve) settle();
    },
    settled: () => (busy ? new Promise(resolve => waiters.push(resolve)) : Promise.resolve()),
  };
  presences.set(ctx.store, presence);
  return presence;
}

/** What holds each overlay's finished exit (by its instance store; see `holdExit`). */
const holds = new WeakMap<object, (end: () => void) => void>();

/**
 * Lets an overlay hold an exit that has finished until it has given focus back, so the content's
 * blur says where focus went (f128ea6e). Each close calls the returned `hand`: `hand(true)` holds as
 * a close with focus inside hands it back, and returns the release to call once focus is back;
 * `hand(false)` holds nothing. A release ends only its own close's hold, never a newer close's. A
 * reopen or an unbind before then settles it as usual.
 * @internal
 */
export function holdExit(store: object) {
  let holding = false;
  let closes = 0;
  let held: (() => void) | undefined;
  holds.set(store, end => {
    if (holding) held = end;
    else end();
  });
  return (on: boolean) => {
    const close = ++closes;
    holding = on;
    const release = () => {
      if (close !== closes) return;
      holding = false;
      const end = held;
      held = undefined;
      end?.();
    };
    if (!on) release();
    return release;
  };
}

/** The pending exit of each leaving content: its cancel, and its end. */
const exits = new WeakMap<HTMLElement, { cancel: () => void; end: () => void }>();
// A reopen cancels the exit: the part stays.
const cancelExit = (el: HTMLElement) => {
  exits.get(el)?.cancel();
  exits.delete(el);
};
/**
 * A part's unbind: removed mid-exit, its exit ends now rather than on a timer after it's gone
 * (69d62871), so `mounted` goes false and `onOpenChangeComplete(false)` runs.
 */
export const stopExit = (el: HTMLElement) => {
  const exit = exits.get(el);
  exit?.end();
  exit?.cancel();
};

/**
 * A slot's `update` for a part with its own presence: after each render, a part that shows
 * `data-state="closed"` stays until its exit animation ends, then `key` goes false. Read from the
 * DOM: with `open` controlled, the store catches up only after this runs. With `settles`, it
 * reports to the instance's `trackPresence`.
 */
/*! @__NO_SIDE_EFFECTS__ */ export function presenceUpdate<K extends string>(
  key: K,
  settles = false,
) {
  return (el: HTMLElement, ctx: { store: Store<Record<K, boolean>> }) => {
    const presence = settles ? presences.get(ctx.store) : undefined;
    presence?.see(el);
    if (el.getAttribute('data-state') !== 'closed') cancelExit(el);
    else if (!exits.has(el)) {
      // With nothing animating, `done` runs inside `whenExitEnds`: nothing is left pending.
      let ended = false;
      let canceled = false;
      const end = () => {
        if (ended || canceled) return;
        ended = true;
        exits.delete(el);
        ctx.store.set(entry<Record<K, boolean>, K>(key, false));
        presence?.end(false);
      };
      const hold = settles ? holds.get(ctx.store) : undefined;
      const stop = whenExitEnds(el, () => (hold ? hold(end) : end()));
      const cancel = () => {
        canceled = true;
        stop();
      };
      if (!ended) exits.set(el, { cancel, end });
    }
  };
}

/** A content slot's `update`: the content stays mounted (`mounted`) until its exit animation ends. */
export const contentUpdate = presenceUpdate('mounted', true);

/**
 * What an overlay's `open()` resolves with: why and how it closed next (upstream `PopupResult`).
 * `unmount` when it left the page while open.
 * @experimental
 */
export interface OpenResult<R extends string, V = string> {
  reason: R | 'unmount';
  source: ChangeSource;
  /** What the close passed (`setOpen(false, reason, event, { returnValue })`). */
  returnValue?: V;
}

/**
 * What an overlay's `open()` takes: `payload` is what `api.payload()` returns until the close, and
 * aborting `signal` closes it (`imperative`); one aborted already opens nothing.
 * @experimental
 */
export interface OpenOptions {
  payload?: unknown;
  signal?: AbortSignal;
}

/**
 * What a close may carry besides its reason and event: `returnValue` resolves `open()` with it.
 * @experimental
 */
export interface CloseOptions {
  returnValue?: string;
}

/** What `openResult` reads of an overlay's context (any overlay's, whatever its other state keys). */
type OverlayContext = Pick<
  PrimitiveContext<unknown, OverlayState>,
  'store' | 'onChange' | 'onConnect' | 'onOptions'
>;

/**
 * The promise `open()` returns (upstream `result` / `unopened`): `show` asks to open, and the
 * promise resolves with the reason, source and `returnValue` of the next close, at once with
 * `imperative` when the open is refused or `signal` was aborted already, and with `unmount` when
 * the instance disconnects while one is pending. Aborting `signal` later calls `hide`. Opens that
 * overlap share one promise.
 */
export function openResult<R extends string>(
  ctx: OverlayContext,
  hide: () => void,
  reasons: Readonly<Record<R, unknown>>,
): (show: () => boolean, signal?: AbortSignal) => Promise<OpenResult<R | 'imperative'>> {
  let pending: Promise<OpenResult<R | 'imperative'>> | undefined;
  let resolvePending: ((result: OpenResult<R | 'imperative'>) => void) | undefined;
  // The accepted close the store is closing for; a close the owner made by itself has none.
  let requested: OpenResult<R | 'imperative'> | undefined;
  const settle = (result: OpenResult<R | 'imperative'>) => {
    const done = resolvePending;
    pending = undefined;
    resolvePending = undefined;
    done?.(result);
  };
  ctx.onChange((key, value, details) => {
    if (key !== 'open') return;
    if (value) {
      requested = undefined;
      return;
    }
    const returnValue = prop(details, 'returnValue');
    const { reason } = details;
    requested = {
      reason: isKeyOf(reasons, reason) ? reason : 'imperative',
      source: details.source,
      ...(typeof returnValue === 'string' && { returnValue }),
    };
  });
  ctx.onConnect(() => {
    let { open } = ctx.store.get();
    // A controlled close the owner ignored: its next options leave the overlay open, so a close it
    // makes later by itself never reads the refused request (as `openedBy` forgets).
    const unlisten = ctx.onOptions(() => {
      if (ctx.store.get().open) requested = undefined;
    });
    const unsubscribe = ctx.store.subscribe(() => {
      const next = ctx.store.get().open;
      if (next === open) return;
      open = next;
      if (open) return;
      // An uncontrolled close tells `onChange` after the store: read its details a microtask later.
      queueMicrotask(() => {
        if (ctx.store.get().open) return;
        settle(requested ?? { reason: 'imperative', source: 'programmatic' });
        requested = undefined;
      });
    });
    return () => {
      unsubscribe();
      unlisten();
      // A close that unmounts it before its microtask (nothing animating, the host drops it at
      // once) still answers with its own reason and `returnValue`.
      settle(
        !ctx.store.get().open && requested
          ? requested
          : { reason: 'unmount', source: 'programmatic' },
      );
    };
  });
  const unopened = () =>
    popupResult(
      Promise.resolve<OpenResult<R | 'imperative'>>({
        reason: 'imperative',
        source: changeSource('imperative'),
      }),
    );
  return (show, signal) => {
    if (signal?.aborted || !show()) return unopened();
    pending ??= popupResult(
      new Promise<OpenResult<R | 'imperative'>>(done => {
        resolvePending = done;
      }),
    );
    if (signal) {
      const abort = () => hide();
      signal.addEventListener('abort', abort, { once: true });
      void pending.then(() => signal.removeEventListener('abort', abort));
    }
    return pending;
  };
}

/**
 * Why an overlay's payload changed (UI SDK `PopupPayloadChangeReason`): a trigger opened it or took
 * the open one over, or `open({ payload })` did.
 * @experimental
 */
export type PayloadChangeReason =
  | 'trigger-press'
  | 'trigger-hover'
  | 'trigger-focus'
  | 'imperative';

/**
 * Hears the payload the content shows change: a trigger opens the overlay with its `payload`, or
 * takes the open one over (no `onOpenChange` then), or `open({ payload })` replaces it while open.
 * `details.cancel()` keeps the previous one.
 * @experimental
 */
export type OnPayloadChange = (
  payload: unknown,
  details: ChangeDetails<PayloadChangeReason>,
) => void;

/**
 * An overlay api's `open(options)` and `payload()` on its `setOpen`: `open` stores the payload for
 * this open (put back when the open is refused) and opens with `imperative`; the close clears it.
 * `take` is a trigger's open or handover (UI SDK `popup-payload.ts`): closed, it writes the
 * trigger's key and payload, then opens, and puts both back when the open is canceled; open, it
 * hands the overlay to that trigger with no open change. Every payload change asks
 * `onPayloadChange` first. Ours: the payload clears on close, so a reopen reports it again.
 * @internal
 */
export function overlayOpen<R extends string>(
  ctx: Omit<OverlayContext, 'store'> & {
    store: Store<OverlayState & { trigger?: string | null }>;
    options(): object;
  },
  setOpen: (open: boolean, reason: 'imperative') => boolean,
  reasons: Readonly<Record<R, unknown>>,
) {
  const result = openResult<R>(ctx, () => setOpen(false, 'imperative'), reasons);
  let payload: unknown;
  ctx.onConnect(() => {
    let { open } = ctx.store.get();
    return ctx.store.subscribe(() => {
      const next = ctx.store.get().open;
      if (next === open) return;
      open = next;
      if (!open) payload = undefined;
    });
  });
  // Asks `onPayloadChange`, then writes it; false when canceled. The same payload is no change.
  const change = (
    next: unknown,
    reason: PayloadChangeReason,
    event?: EventOf<PayloadChangeReason>,
  ) => {
    if (Object.is(next, payload)) return true;
    const details = changeDetails(reason, event);
    const onPayloadChange = prop(ctx.options(), 'onPayloadChange');
    if (typeof onPayloadChange === 'function') onPayloadChange(next, details);
    if (details.canceled) return false;
    payload = next;
    return true;
  };
  // Before an open: writes the payload, so `onOpenChange` reads it; the returned undo puts it back.
  const opening = (
    next: unknown,
    reason: PayloadChangeReason,
    event?: EventOf<PayloadChangeReason>,
  ) => {
    const before = payload;
    change(next, reason, event);
    return () => {
      if (!change(before, reason, event)) payload = before;
    };
  };
  const { store } = ctx;
  return {
    payload: () => payload,
    open: (options: OpenOptions = {}) =>
      result(() => {
        // Open already: a payload it passes replaces the shown one, like a handover.
        if (store.get().open) {
          if ('payload' in options) change(options.payload, 'imperative');
          return setOpen(true, 'imperative');
        }
        const undo = opening(options.payload, 'imperative');
        const opened = setOpen(true, 'imperative');
        if (!opened) undo();
        return opened;
      }, options.signal),
    take: (
      key: string | null,
      next: unknown,
      reason: PayloadChangeReason,
      event: EventOf<PayloadChangeReason> | undefined,
      show: () => boolean,
    ): boolean => {
      if (store.get().open) {
        store.set({ trigger: key });
        change(next, reason, event);
        return true;
      }
      const before = store.get().trigger ?? null;
      store.set({ trigger: key });
      const undo = opening(next, reason, event);
      const opened = show();
      if (!opened) {
        store.set({ trigger: before });
        undo();
      }
      return opened;
    },
  };
}

/**
 * The trigger elements of an overlay several triggers share, each with its key (its `value`); the
 * state's `trigger` names the one that opened it. `active()` is that trigger's element, else the
 * one bound last, as with a single trigger.
 * @internal
 */
export function overlayTriggers(store: Store<{ trigger: string | null }>) {
  const all = new Map<HTMLElement, string | null>();
  let last: HTMLElement | null = null;
  return {
    bind(el: HTMLElement, key: string | undefined): () => void {
      all.set(el, key ?? null);
      last = el;
      return () => {
        all.delete(el);
        if (last === el) last = [...all.keys()].at(-1) ?? null;
      };
    },
    /** Every trigger: a press on any of them is no outside press. */
    all: (): HTMLElement[] => [...all.keys()],
    active: (): HTMLElement | null => {
      const { trigger } = store.get();
      for (const [el, key] of all) if (key === trigger) return el;
      return last;
    },
  };
}

/**
 * Whether a trigger part is the one the overlay is open for: its key is the state's `trigger`. A
 * single keyless trigger always is.
 * @internal
 */
export const isActiveTrigger = (state: { trigger: string | null }, key: string | undefined) =>
  state.trigger === (key ?? null);

/**
 * `whileOpen`, started again when another trigger takes the open overlay over, so a positioner
 * moves to its new anchor.
 * @internal
 */
export function whileOpenFor(
  store: Store<OverlayState & { trigger: string | null }>,
  start: () => () => void,
) {
  return whileOpen(store, () => {
    let at = store.get().trigger;
    let stop = start();
    const unsubscribe = store.subscribe(() => {
      if (store.get().trigger === at) return;
      at = store.get().trigger;
      stop();
      stop = start();
    });
    return () => {
      unsubscribe();
      stop();
    };
  });
}

/**
 * Closes an open overlay when the window loses focus, like a click into an iframe or a switch to
 * another window (UI SDK's preset `blur: 'always'`, reason `window-blur`). Returns a cleanup.
 * @internal
 */
export function closeOnWindowBlur(store: Store<OverlayState>, close: (event: Event) => void) {
  return whileOpen(store, () => {
    const win = window;
    // Not capturing: an element's blur doesn't bubble, so only the window's own reaches here.
    const onBlur = (event: Event) => close(event);
    win.addEventListener('blur', onBlur);
    return () => win.removeEventListener('blur', onBlur);
  });
}

/**
 * Where focus goes as an overlay opens (UI SDK `DialogInitialFocus`). `'auto'` is the overlay's
 * default; `'content'` focuses the content itself; `'none'` leaves focus where it is. A CSS selector
 * (looked up inside the content), an element or a function picks one; when it finds nothing, `'auto'`
 * applies. A target that can't take focus, like a disabled button, leaves it on the content.
 * @experimental
 */
export type InitialFocus =
  | 'auto'
  | 'content'
  | 'none'
  | (string & {})
  | HTMLElement
  | (() => HTMLElement | null | undefined);

/**
 * Where focus goes as an overlay closes and gives it back (UI SDK `PopupFocusTarget`). `'trigger'`
 * is the default chain: the trigger, what had focus before, the nearest element that survived.
 * `'none'` leaves focus alone. A CSS selector (looked up in the document), an element or a function
 * picks one; when it finds nothing, the chain applies.
 * @experimental
 */
export type FinalFocus =
  | 'trigger'
  | 'none'
  | (string & {})
  | HTMLElement
  | (() => HTMLElement | null | undefined);

/**
 * Resolves a selector, element or function focus target; the keyword ones are the overlay's, so
 * they resolve to nothing here (UI SDK `resolveTarget`).
 * @internal
 */
export function focusTarget(
  target: InitialFocus | FinalFocus | undefined,
  root: ParentNode,
): HTMLElement | null {
  if (typeof target === 'function') return target() ?? null;
  if (typeof target !== 'string') return target ?? null;
  if (['auto', 'content', 'none', 'trigger'].includes(target)) return null;
  return root.querySelector<HTMLElement>(target);
}

/**
 * Resolves `initialFocus` against an open content: an element to focus, `null` for the overlay's
 * default, or `false` to leave focus where it is.
 * @internal
 */
export function openFocus(
  setting: InitialFocus | undefined,
  content: HTMLElement,
): HTMLElement | null | false {
  if (setting === 'none') return false;
  if (setting === 'content') return content;
  return focusTarget(setting, content);
}

/**
 * A form inside the overlay's content with `method="dialog"` (or a submitter's `formmethod`) closes
 * it, as one in a native `<dialog>` does, with the submitter's `value` as the close's `returnValue`
 * (UI SDK `popup.ts`). Listens on the root node, so the page's submit handlers run first and a
 * prevented submit leaves it open; a submit stopped before the root is checked once it's done.
 * Only forms `ownForm` accepts count: those whose nearest layer is the overlay's. Returns a cleanup.
 * @internal
 */
export function closeOnDialogForm(
  el: HTMLElement,
  ownForm: (form: HTMLFormElement) => boolean,
  close: (event: Event, returnValue: string | undefined) => void,
): () => void {
  let seen: Event | undefined;
  const view = viewOf(el);
  const onSubmit = (event: Event, form = event.target) => {
    seen = event;
    if (!(form instanceof view.HTMLFormElement)) return;
    const found = prop(event, 'submitter');
    const submitter =
      found instanceof view.HTMLButtonElement || found instanceof view.HTMLInputElement
        ? found
        : null;
    const method = submitter?.getAttribute('formmethod') ?? form.getAttribute('method');
    if (event.defaultPrevented || method?.toLowerCase() !== 'dialog' || !ownForm(form)) return;
    event.preventDefault();
    close(event, submitter?.value || undefined);
  };
  let late: ReturnType<typeof setTimeout> | undefined;
  const onOwnSubmit = (event: Event) => {
    const form = event.target;
    late = setTimeout(() => seen !== event && onSubmit(event, form));
  };
  const root = el.getRootNode();
  root.addEventListener('submit', onSubmit);
  el.addEventListener('submit', onOwnSubmit, true);
  return () => {
    root.removeEventListener('submit', onSubmit);
    el.removeEventListener('submit', onOwnSubmit, true);
    clearTimeout(late);
  };
}

/**
 * A trigger's `disabled` and `focusableWhenDisabled` (UI SDK `disabledTriggerAttrs`): natively
 * disabled by default; with `focusableWhenDisabled`, `aria-disabled` keeps it in the tab order, so
 * it can host a tooltip that says why. Either way `data-disabled` is set, and presses do nothing.
 * @internal
 */
export const disabledTriggerAttrs = (props: {
  disabled?: boolean;
  focusableWhenDisabled?: boolean;
}) => {
  // Nothing at all while enabled: a `disabled` the page writes on the element itself stays.
  if (!props.disabled) return {};
  return props.focusableWhenDisabled
    ? { 'aria-disabled': 'true', 'data-disabled': '' }
    : { disabled: true, 'data-disabled': '' };
};
