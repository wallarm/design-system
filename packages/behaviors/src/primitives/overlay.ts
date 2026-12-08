// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// What every overlay primitive shares. Only the focus targets (`InitialFocus`, `FinalFocus`,
// `focusTarget`), the `method="dialog"` form close and the disabled trigger attributes are UI SDK's
// (`foundation/popups/popup.ts`, `components/dialog/dialog.ts`); the rest is ours.
import { popupResult } from '../behaviors/action';
import { whenExitEnds } from '../behaviors/presence';
import { changeSource } from '../kernel/source';
import type { ChangeSource, PrimitiveContext, Store } from '../kernel/types';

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
  settled(): Promise<void>;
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

/** The pending exit of each leaving content: its cancel. */
const exits = new WeakMap<HTMLElement, () => void>();
export const stopExit = (el: HTMLElement) => {
  exits.get(el)?.();
  exits.delete(el);
};

/**
 * A slot's `update` for a part with its own presence: after each render, a part that shows
 * `data-state="closed"` stays until its exit animation ends, then `key` goes false. Read from the
 * DOM: with `open` controlled, the store catches up only after this runs. With `settles`, it
 * reports to the instance's `trackPresence`.
 */
export function presenceUpdate<K extends string>(key: K, settles = false) {
  return (el: HTMLElement, ctx: { store: Store<Record<K, boolean>> }) => {
    const presence = settles ? presences.get(ctx.store) : undefined;
    presence?.see(el);
    if (el.getAttribute('data-state') !== 'closed') stopExit(el);
    else if (!exits.has(el)) {
      // With nothing animating, `done` runs inside `whenExitEnds`: nothing is left pending.
      let ended = false;
      const cancel = whenExitEnds(el, () => {
        ended = true;
        exits.delete(el);
        ctx.store.set({ [key]: false } as Record<K, boolean>);
        presence?.end(false);
      });
      if (!ended) exits.set(el, cancel);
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
): (show: () => boolean, signal?: AbortSignal) => Promise<OpenResult<R>> {
  let pending:
    | { promise: Promise<OpenResult<R>>; resolve: (result: OpenResult<R>) => void }
    | undefined;
  // The accepted close the store is closing for; a close the owner made by itself has none.
  let requested: OpenResult<R> | undefined;
  const settle = (result: OpenResult<R>) => {
    const done = pending;
    pending = undefined;
    done?.resolve(result);
  };
  ctx.onChange((key, value, details) => {
    if (key !== 'open') return;
    if (value) {
      requested = undefined;
      return;
    }
    const { returnValue } = details as { returnValue?: string };
    requested = {
      reason: details.reason as R,
      source: details.source,
      ...(returnValue !== undefined && { returnValue }),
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
        settle(requested ?? { reason: 'imperative' as R, source: 'programmatic' });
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
      Promise.resolve<OpenResult<R>>({
        reason: 'imperative' as R,
        source: changeSource('imperative'),
      }),
    );
  return (show, signal) => {
    if (signal?.aborted || !show()) return unopened();
    if (!pending) {
      let resolve!: (result: OpenResult<R>) => void;
      const promise = popupResult(
        new Promise<OpenResult<R>>(done => {
          resolve = done;
        }),
      );
      pending = { promise, resolve };
    }
    if (signal) {
      const abort = () => hide();
      signal.addEventListener('abort', abort, { once: true });
      pending.promise.then(() => signal.removeEventListener('abort', abort));
    }
    return pending.promise;
  };
}

/**
 * An overlay api's `open(options)` and `payload()` on its `setOpen`: `open` stores the payload for
 * this open (put back when the open is refused) and opens with `imperative`; the close clears it.
 * @internal
 */
export function overlayOpen<R extends string>(
  ctx: OverlayContext,
  setOpen: (open: boolean, reason: 'imperative') => boolean,
) {
  const result = openResult<R>(ctx, () => setOpen(false, 'imperative'));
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
  return {
    payload: () => payload,
    open: ({ payload: next, signal }: OpenOptions = {}) =>
      result(() => {
        const before = payload;
        payload = next;
        const opened = setOpen(true, 'imperative');
        if (!opened) payload = before;
        return opened;
      }, signal),
  };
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
  const onSubmit = (event: Event, form = event.target as HTMLFormElement) => {
    seen = event;
    const submitter = (event as SubmitEvent).submitter as HTMLButtonElement | null;
    const method = submitter?.getAttribute('formmethod') ?? form.getAttribute('method');
    if (event.defaultPrevented || method?.toLowerCase() !== 'dialog' || !ownForm(form)) return;
    event.preventDefault();
    close(event, submitter?.value || undefined);
  };
  let late: ReturnType<typeof setTimeout> | undefined;
  const onOwnSubmit = (event: Event) => {
    const form = event.target as HTMLFormElement;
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
