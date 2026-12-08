import { type Layer, pushLayer } from '../../behaviors/layers';
import { autoPosition, type PositionOptions } from '../../behaviors/position';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';
import {
  type CloseOptions,
  contentUpdate,
  type OpenOptions,
  type OpenResult,
  type OverlayState,
  overlayOpen,
  stopExit,
  trackPresence,
  whileOpen,
} from '../overlay';

/** @experimental */
export type HoverCardReason =
  | 'trigger-hover'
  | 'trigger-focus'
  | 'focus-out'
  | 'escape-key'
  | 'outside-press'
  | 'parent-close'
  | 'imperative';

/** @experimental */
export interface HoverCardOptions {
  /** Whether it is open; pass it with `onOpenChange` to control it. */
  open?: boolean;
  /** Whether it starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called once the content has finished animating in (`true`), or out and unmounted (`false`). */
  onOpenChangeComplete?: (open: boolean) => void;
  /** `reopen` is true for an open while the content still fades out from the last close. */
  onOpenChange?: (
    open: boolean,
    details: ChangeDetails<HoverCardReason> & { reopen: boolean },
  ) => void;
  /** Time before it opens on a pointer enter or a focus, in ms. Default 600, as in Ark. */
  openDelay?: number;
  /** Time before it closes once the pointer leaves the trigger and the content, in ms. Default 300. */
  closeDelay?: number;
  /** Where the content sits. Default `{ placement: 'bottom' }`, as in Ark. */
  positioning?: PositionOptions;
}

/** @experimental */
export interface HoverCardState extends OverlayState {
  /** The pointer entered the trigger or the content since it last closed: a blur keeps it open. */
  pointer: boolean;
}

/** @experimental */
export interface HoverCardApi {
  /**
   * Resolves once the content's enter or exit animation has finished; at once when nothing animates.
   * @experimental
   */
  settled(): Promise<void>;
  /** Opens or closes it at once through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: HoverCardReason, event?: Event, close?: CloseOptions): boolean;
  /**
   * Opens it with `imperative` and resolves at the next close with its reason, source and
   * `returnValue`; `payload` is `payload()` until then.
   * @experimental
   */
  open(options?: OpenOptions): Promise<OpenResult<HoverCardReason>>;
  /** The payload of the `open()` that opened it, until the close. @experimental */
  payload(): unknown;
  /** The open card's layer: the logical parent of a popover or tooltip opened from inside it. */
  layer(): Layer | null;
  /** For the parts: each binds its element, and the returned cleanup unbinds it. */
  bindTrigger(el: HTMLElement): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
  /** For the parts: what the trigger and the content do on each event. */
  on: {
    enter(event: PointerEvent): void;
    leave(event: PointerEvent): void;
    focus(event: FocusEvent): void;
    blur(event: FocusEvent): void;
  };
}

type ContentProps = { parentLayer?: () => Layer | null };

/**
 * HoverCard: a card a link shows on hover or focus, after a delay, with Ark's (Zag's) timing.
 * Zag's phases: `closed`, `opening` (the open delay runs), `open` and `closing` (the close delay
 * runs; still open). There is no safe area: the close delay covers the gap to the content.
 * @experimental
 */
export const hoverCard = definePrimitive({
  name: 'hover-card',
  state: (options: HoverCardOptions): HoverCardState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return { open, mounted: open, pointer: false };
  },
  controlled: ['open'],
  options: {
    onOpenChangeComplete: 'callback',
    openDelay: 'number',
    closeDelay: 'number',
    positioning: 'value',
    open: 'boolean',
  },
  api: (ctx): HoverCardApi => {
    const presence = trackPresence(ctx);
    const change = createChange(ctx);
    const { store } = ctx;
    const options = ctx.options;
    let trigger: HTMLElement | null = null;
    let layer: Layer | null = null;
    let phase: 'opening' | 'closing' | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clear = () => {
      clearTimeout(timer);
      phase = null;
    };
    const after = (next: 'opening' | 'closing', ms: number, run: () => void) => {
      clear();
      phase = next;
      timer = setTimeout(() => {
        phase = null;
        run();
      }, ms);
    };
    const setOpen = (
      open: boolean,
      reason: HoverCardReason = 'imperative',
      event?: Event,
      close?: CloseOptions,
    ) => {
      // Already open, it still closes once its delay ends, as Zag's and UI SDK's (a07c1cc8).
      if (!(open && change.to('open'))) clear();
      const { mounted, open: was } = store.get();
      const details = { reason, event, reopen: open && mounted && !was, ...close };
      return change('open', open, details);
    };
    // Back to `closed` from `opening`: Zag calls `onOpenChange(false)` for a card that never
    // opened (R125), not copied.
    const drop = () => {
      clear();
      store.set({ pointer: false });
    };
    // `closed` to `opening`; a reopen while the content still fades out waits 0 ms.
    const open = (reason: HoverCardReason, event: Event) => {
      const { mounted } = store.get();
      after('opening', mounted ? 0 : (options().openDelay ?? 600), () =>
        setOpen(true, reason, event),
      );
    };
    const closed = () => !store.get().open && phase === null;

    ctx.onConnect(() => {
      let { open: was } = store.get();
      const unsubscribe = store.subscribe(() => {
        const state = store.get();
        if (state.open === was) return;
        was = state.open;
        if (was && !state.mounted) store.set({ mounted: true });
        // Entering `closed` clears the pointer, as Zag's `clearIsPointer`.
        if (!was) drop();
      });
      return () => {
        unsubscribe();
        clear();
      };
    });

    return {
      setOpen,
      // `open()` keeps an open one the pointer already left.
      ...overlayOpen<HoverCardReason>(ctx, (open, reason) => {
        clear();
        return setOpen(open, reason);
      }),
      settled: presence.settled,
      layer: () => layer,
      bindTrigger: el => {
        trigger = el;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindPositioner: el =>
        whileOpen(store, () =>
          trigger
            ? autoPosition(trigger, el, options().positioning ?? { placement: 'bottom' })
            : () => undefined,
        ),
      bindContent: (el, parent) => {
        presence.see(el);
        const stop = whileOpen(store, () => {
          const own = pushLayer({
            preset: 'popover',
            owner: 'hover-card',
            element: el,
            parent,
            inside: () => (trigger ? [trigger] : []),
            // Zag's `closing` handles neither, and closes when its delay ends (copied).
            dismissOnEscape: () => phase !== 'closing',
            dismissOnOutsidePress: () => phase !== 'closing',
            // Zag prevents the focus-outside dismissal: focus moving out never closes it.
            dismissOnFocusOutside: () => false,
            // Focus-outside never comes: `dismissOnFocusOutside` is false.
            onDismiss: (reason, event) => {
              if (reason !== 'focus-out') setOpen(false, reason, event);
            },
          });
          layer = own;
          // Children that bound first in this commit find their parent only now.
          own.sync();
          return () => {
            own.remove();
            if (layer === own) layer = null;
          };
        });
        return () => {
          stop();
          stopExit(el);
        };
      },
      on: {
        enter: event => {
          if (event.pointerType === 'touch' || phase === 'opening') return;
          store.set({ pointer: true });
          if (phase === 'closing') clear();
          else if (closed()) open('trigger-hover', event);
        },
        leave: event => {
          if (event.pointerType === 'touch') return;
          if (phase === 'opening') drop();
          else if (store.get().open && phase === null)
            after('closing', options().closeDelay ?? 300, () =>
              setOpen(false, 'trigger-hover', event),
            );
        },
        focus: event => {
          if (phase === 'closing') clear();
          else if (closed()) open('trigger-focus', event);
        },
        blur: event => {
          if (store.get().pointer) return;
          if (phase === 'opening') drop();
          else if (store.get().open && phase === null) setOpen(false, 'focus-out', event);
        },
      },
    };
  },
  agent: { actions: { setOpen: (api, open: boolean) => api.setOpen(open, 'imperative') } },
  slots: {
    root: {},
    trigger: {
      // Ark's trigger sets no type, id or ARIA: it is usually a link.
      attrs: state => ({ 'data-state': state.open ? 'open' : 'closed' }),
      on: {
        pointerenter: (event, ctx) => ctx.api.on.enter(event),
        pointerleave: (event, ctx) => ctx.api.on.leave(event),
        focus: (event, ctx) => ctx.api.on.focus(event),
        blur: (event, ctx) => ctx.api.on.blur(event),
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    positioner: {
      present: state => state.open || state.mounted,
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    content: {
      props: slotProps<ContentProps>({ parentLayer: true }),
      present: state => state.open || state.mounted,
      attrs: state => ({
        tabIndex: -1,
        'data-state': state.open ? 'open' : 'closed',
        'data-floating-content': '',
      }),
      on: {
        pointerenter: (event, ctx) => ctx.api.on.enter(event),
        pointerleave: (event, ctx) => ctx.api.on.leave(event),
      },
      bind: (el, ctx) => ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null),
      update: contentUpdate,
    },
  },
});
