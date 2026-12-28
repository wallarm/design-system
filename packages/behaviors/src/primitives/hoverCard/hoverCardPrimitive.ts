// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Ours, after Ark's (Zag's) hover card; only `disabled`, Tab `flow`, the trigger payload and the
// `window-blur` / `anchor-hidden` closes are UI SDK's (`components/hover-card/hover-card.ts`,
// `foundation/popups/popup-behavior.ts`).

import {
  escapeLayer,
  type Layer,
  type LayerDismissReason,
  pushLayer,
} from '../../behaviors/popups-and-layers/layers';
import { autoPosition, type PositionOptions } from '../../behaviors/popups-and-layers/position';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { EventOf } from '../../kernel/reasons';
import type { ChangeDetails } from '../../kernel/types';
import {
  type CloseOptions,
  closeOnWindowBlur,
  contentUpdate,
  isActiveTrigger,
  type OnPayloadChange,
  type OpenOptions,
  type OpenResult,
  type OverlayState,
  overlayOpen,
  overlayTriggers,
  stopExit,
  trackPresence,
  whileOpen,
  whileOpenFor,
} from '../overlay/overlay';
import { proxyTab } from '../popover/popoverPrimitive';

/** @experimental */
export type HoverCardReason =
  | 'trigger-hover'
  | 'trigger-focus'
  | 'focus-out'
  | 'escape-key'
  | 'outside-press'
  | 'parent-close'
  /** The window lost focus, like a click into an iframe. */
  | 'window-blur'
  /** Its trigger stopped rendering while it was open. */
  | 'anchor-hidden'
  /** Ours: `disabled` turned on while open. */
  | 'disabled'
  | 'imperative';

// Every reason an open can close with, so `open()` resolves with one of them.
const HOVER_CARD_REASONS = {
  'trigger-hover': 0,
  'trigger-focus': 0,
  'focus-out': 0,
  'escape-key': 0,
  'outside-press': 0,
  'parent-close': 0,
  'window-blur': 0,
  'anchor-hidden': 0,
  disabled: 0,
  imperative: 0,
} satisfies Record<HoverCardReason, 0>;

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
  /** Default false. True never opens it, and closes it when open; the trigger stays a link. */
  disabled?: boolean;
  /**
   * How Tab moves. Default `'native'`, as Ark's: focus never goes into the card, Tab goes on to the
   * page and the trigger's blur closes it. `'flow'` (UI SDK's default, ours only by option): Tab on
   * the trigger goes into the card, past its last element on to what follows the trigger, and
   * focus leaving both closes it, so actions in the card are reachable by keyboard.
   */
  tab?: 'native' | 'flow';
  /**
   * Called when the payload the content shows changes: a trigger with its `payload` opens it, or
   * takes the open card over (no `onOpenChange` then), or `open({ payload })` replaces it.
   * `details.cancel()` keeps the previous one.
   */
  onPayloadChange?: OnPayloadChange;
}

/** @experimental */
export interface HoverCardState extends OverlayState {
  /** The pointer entered the trigger or the content since it last closed: a blur keeps it open. */
  pointer: boolean;
  disabled: boolean;
  /** The key (`value`) of the trigger it is open for; null for a keyless one. */
  trigger: string | null;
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
  bindTrigger(el: HTMLElement, key?: string): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
  /**
   * For the parts: what the trigger and the content do on each event. `from` is the trigger's key
   * and payload, when several triggers share the card; the content passes none.
   */
  on: {
    enter(event: PointerEvent, from?: HoverCardTriggerFrom): void;
    leave(event: PointerEvent, from?: HoverCardTriggerFrom): void;
    focus(event: FocusEvent, from?: HoverCardTriggerFrom): void;
    blur(event: FocusEvent, from?: HoverCardTriggerFrom): void;
  };
}

/**
 * A trigger part's key and payload, which the hover card's handlers take.
 * @experimental
 */
export interface HoverCardTriggerFrom {
  key?: string;
  payload?: unknown;
}

type ContentProps = { parentLayer?: () => Layer | null };
type TriggerProps = {
  /** Its key among the card's triggers. */
  value?: string;
  /** What the content shows while this trigger has it open (`api.payload()`). */
  payload?: unknown;
};
const from = (ctx: { key: string | undefined; props: TriggerProps }): HoverCardTriggerFrom => ({
  key: ctx.key,
  payload: ctx.props.payload,
});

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
    return { open, mounted: open, pointer: false, trigger: null, disabled: false };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  controlled: ['open'],
  options: {
    onOpenChangeComplete: 'callback',
    onPayloadChange: 'callback',
    disabled: 'boolean',
    tab: 'string',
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
    const triggers = overlayTriggers(store);
    let content: HTMLElement | null = null;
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
    const { take, ...opens } = overlayOpen<HoverCardReason>(
      ctx,
      (open, reason) => {
        clear();
        return setOpen(open, reason);
      },
      HOVER_CARD_REASONS,
    );
    // `closed` to `opening`; a reopen while the content still fades out waits 0 ms.
    const open = (
      reason: 'trigger-hover' | 'trigger-focus',
      event: EventOf<'trigger-hover' | 'trigger-focus'>,
      by?: HoverCardTriggerFrom,
    ) => {
      const { mounted } = store.get();
      after('opening', mounted ? 0 : (options().openDelay ?? 600), () =>
        take(by?.key ?? null, by?.payload, reason, event, () => setOpen(true, reason, event)),
      );
    };
    const closed = () => !store.get().open && phase === null;
    // A trigger other than the one the card is open for hands the open card over at once.
    const other = (by?: HoverCardTriggerFrom): by is HoverCardTriggerFrom =>
      by !== undefined && store.get().open && !isActiveTrigger(store.get(), by.key);
    const handOver = (
      reason: 'trigger-hover' | 'trigger-focus',
      event: EventOf<'trigger-hover' | 'trigger-focus'>,
      by: HoverCardTriggerFrom,
    ) => {
      clear();
      take(by.key ?? null, by.payload, reason, event, () => true);
    };
    const flows = () => options().tab === 'flow';

    ctx.onConnect(() => {
      let { open: was, disabled: wasDisabled } = store.get();
      // UI SDK: leaving the window closes it, as a passing preview.
      const unblur = closeOnWindowBlur(store, event => setOpen(false, 'window-blur', event));
      const unsubscribe = store.subscribe(() => {
        const state = store.get();
        if (state.disabled !== wasDisabled) {
          wasDisabled = state.disabled;
          if (state.disabled) {
            if (state.open) setOpen(false, 'disabled');
            else if (phase === 'opening') drop();
          }
        }
        if (state.open === was) return;
        was = state.open;
        if (was && !state.mounted) store.set({ mounted: true });
        // Entering `closed` clears the pointer, as Zag's `clearIsPointer`.
        if (!was) drop();
      });
      return () => {
        unblur();
        unsubscribe();
        clear();
      };
    });

    return {
      setOpen,
      // `open()` keeps an open one the pointer already left.
      ...opens,
      settled: presence.settled,
      layer: () => layer,
      bindTrigger: (el, key) => triggers.bind(el, key),
      bindPositioner: el =>
        whileOpenFor(store, () => {
          const trigger = triggers.active();
          return trigger
            ? autoPosition(trigger, el, {
                ...(options().positioning ?? { placement: 'bottom' }),
                onAnchorHidden: () => setOpen(false, 'anchor-hidden'),
              })
            : () => undefined;
        }),
      bindContent: (el, parent) => {
        presence.see(el);
        content = el;
        const stop = whileOpen(store, () => {
          const own = pushLayer({
            preset: 'popover',
            owner: 'hover-card',
            element: el,
            parent,
            inside: triggers.all,
            // Zag's `closing` handles neither, and closes when its delay ends (copied).
            dismissOnEscape: () => phase !== 'closing',
            dismissOnOutsidePress: () => phase !== 'closing',
            // Zag prevents the focus-outside dismissal: focus moving out never closes it. With Tab
            // `flow`, focus leaving the trigger and the card closes it (UI SDK).
            dismissOnFocusOutside: flows,
            // No close watcher (`back`), as UI SDK's hover card.
            onDismiss: (reason: Exclude<LayerDismissReason, 'back'>, event?: Event) => {
              if (reason !== 'focus-out' || flows()) setOpen(false, reason, event);
            },
          });
          layer = own;
          // Children that bound first in this commit find their parent only now.
          own.sync();
          const unproxy = flows() ? proxyTab(el, triggers.active) : () => undefined;
          return () => {
            unproxy();
            own.remove();
            if (layer === own) layer = null;
          };
        });
        return () => {
          stop();
          stopExit(el);
          if (content === el) content = null;
        };
      },
      on: {
        enter: (event, by) => {
          if (event.pointerType === 'touch' || store.get().disabled) return;
          if (other(by)) return handOver('trigger-hover', event, by);
          if (phase === 'opening') return;
          store.set({ pointer: true });
          if (phase === 'closing') clear();
          else if (closed()) open('trigger-hover', event, by);
        },
        leave: (event, by) => {
          if (event.pointerType === 'touch' || other(by)) return;
          if (phase === 'opening') drop();
          else if (store.get().open && phase === null) {
            after('closing', options().closeDelay ?? 300, () =>
              setOpen(false, 'trigger-hover', event),
            );
          }
        },
        focus: (event, by) => {
          if (store.get().disabled) return;
          if (other(by)) return handOver('trigger-focus', event, by);
          if (phase === 'closing') clear();
          else if (closed()) open('trigger-focus', event, by);
        },
        blur: (event, by) => {
          if (store.get().pointer || other(by)) return;
          // With Tab `flow`, focus moving into the card keeps it open.
          const to = event.relatedTarget;
          if (flows() && to instanceof Node && content?.contains(to)) return;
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
      props: slotProps<TriggerProps>({ value: true, payload: true }),
      // Ark's trigger sets no type, id or ARIA: it is usually a link.
      attrs: (state, view) => ({
        'data-state': state.open && isActiveTrigger(state, view.key) ? 'open' : 'closed',
      }),
      on: {
        pointerenter: (event, ctx) => ctx.api.on.enter(event, from(ctx)),
        pointerleave: (event, ctx) => ctx.api.on.leave(event, from(ctx)),
        focus: (event, ctx) => ctx.api.on.focus(event, from(ctx)),
        blur: (event, ctx) => ctx.api.on.blur(event, from(ctx)),
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el, ctx.key),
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
        // Escape closes it before its ancestors hear the key (UI SDK f29cbc41).
        keydown: (event, ctx) => escapeLayer(ctx.el, event),
      },
      bind: (el, ctx) => ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null),
      update: contentUpdate,
    },
  },
});
