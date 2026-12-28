// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Ours, after Ark's (Zag's) tooltip; only `type`, `toggleable`, `closeOnPress`, the trigger payload
// and the `window-blur` / `anchor-hidden` closes are UI SDK's (`components/tooltip/tooltip.ts`).

import { announce } from '../../behaviors/platform/announce';
import { type Layer, layerShared, pushLayer } from '../../behaviors/popups-and-layers/layers';
import { autoPosition, type PositionOptions } from '../../behaviors/popups-and-layers/position';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { EventOf } from '../../kernel/reasons';
import type { ChangeDetails, Store } from '../../kernel/types';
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

/**
 * UI SDK's words, plus three of ours: `scroll` (a scroll closed it), `tooltip-switch` and `disabled`.
 * @stable
 */
export type TooltipReason =
  | 'trigger-hover'
  | 'trigger-focus'
  | 'focus-out'
  | 'escape-key'
  | 'trigger-press'
  /** The window lost focus, like a click into an iframe. */
  | 'window-blur'
  /** Its trigger stopped rendering while it was open. */
  | 'anchor-hidden'
  | 'scroll'
  | 'parent-close'
  /** Another tooltip opened (one open at a time). */
  | 'tooltip-switch'
  /** `disabled` turned on while open. */
  | 'disabled'
  | 'imperative';

// Every reason an open can close with, so `open()` resolves with one of them.
const TOOLTIP_REASONS = {
  'trigger-hover': 0,
  'trigger-focus': 0,
  'focus-out': 0,
  'escape-key': 0,
  'trigger-press': 0,
  'window-blur': 0,
  'anchor-hidden': 0,
  scroll: 0,
  'parent-close': 0,
  'tooltip-switch': 0,
  disabled: 0,
  imperative: 0,
} satisfies Record<TooltipReason, 0>;

/** @experimental */
export interface TooltipOptions {
  /** Whether it is open; pass it with `onOpenChange` to control it. */
  open?: boolean;
  /** Whether it starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called once the content has finished animating in (`true`), or out and unmounted (`false`). */
  onOpenChangeComplete?: (open: boolean) => void;
  /** Called before it opens or closes; `details.reason` says why. */
  onOpenChange?: (open: boolean, details: ChangeDetails<TooltipReason>) => void;
  /** Hover time before it opens, in ms. Default 400, as in Ark. */
  openDelay?: number;
  /** Time before it closes once the pointer leaves, in ms. Default 150, as in Ark. */
  closeDelay?: number;
  /** Default true. A click on the trigger closes it either way, as Ark's `closeOnClick`. */
  closeOnPointerDown?: boolean;
  /**
   * UI SDK's name for `closeOnPointerDown`, which it wins over. `false` also keeps it open on the
   * click, like a copy button whose tooltip turns into "Copied". Default true.
   */
  closeOnPress?: boolean;
  /**
   * Default false. True: pressing the trigger opens and closes it, so touch screens show it too,
   * and a press that opens it announces its text. A press keeps one the pointer opened, and one a
   * press opened stays when the pointer leaves. For info buttons whose only job is the tip.
   */
  toggleable?: boolean;
  /**
   * Whether it names its trigger (`'label'`, `aria-labelledby`) or describes it (`'description'`,
   * `aria-describedby`), while closed too: the content stays in the page, `hidden` while closed.
   * Default: none, as Ark's, the trigger is described only while it is open and the content leaves
   * the page on close. UI SDK's default (name a trigger that has none) is not ours.
   */
  type?: 'label' | 'description';
  /**
   * Called when the payload the content shows changes: a trigger with its `payload` opens it, or
   * takes the open tooltip over (no `onOpenChange` then), or `open({ payload })` replaces it.
   * `details.cancel()` keeps the previous one.
   */
  onPayloadChange?: OnPayloadChange;
  /** Default true. */
  closeOnEscape?: boolean;
  /** Default true: a scroll anywhere in the page closes it. */
  closeOnScroll?: boolean;
  /** Default false. True keeps it open while the pointer is over the content. */
  interactive?: boolean;
  /** Default false. True never opens it, and closes it when open. */
  disabled?: boolean;
  /** Where the content sits; `autoPosition`'s defaults when not given. */
  positioning?: PositionOptions;
}

/** @experimental */
export interface TooltipState extends OverlayState {
  disabled: boolean;
  interactive: boolean;
  /** `TooltipOptions.type`. */
  type: 'label' | 'description' | undefined;
  /** The key (`value`) of the trigger it is open for; null for a keyless one. */
  trigger: string | null;
}

/** @experimental */
export interface TooltipApi {
  /**
   * Resolves once the content's enter or exit animation has finished; at once when nothing animates.
   * @experimental
   */
  settled(): Promise<void>;
  /** Opens or closes it at once through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: TooltipReason, event?: Event, close?: CloseOptions): boolean;
  /**
   * Opens it with `imperative` and resolves at the next close with its reason, source and
   * `returnValue`; `payload` is `payload()` until then.
   * @experimental
   */
  open(options?: OpenOptions): Promise<OpenResult<TooltipReason>>;
  /** The payload of the `open()` that opened it, until the close. @experimental */
  payload(): unknown;
  /** For the parts: each binds its element, and the returned cleanup unbinds it. */
  bindTrigger(el: HTMLElement, key?: string): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
  /**
   * For the parts: what the trigger and the content do on each event. `from` is the trigger's key
   * and payload, when several triggers share the tooltip.
   */
  on: {
    triggerMove(event: PointerEvent, from?: TooltipTriggerFrom): void;
    triggerLeave(event: PointerEvent, from?: TooltipTriggerFrom): void;
    triggerFocus(event: FocusEvent, from?: TooltipTriggerFrom): void;
    triggerBlur(event: FocusEvent, from?: TooltipTriggerFrom): void;
    triggerPointerDown(event: PointerEvent, from?: TooltipTriggerFrom): void;
    triggerClick(event: MouseEvent, from?: TooltipTriggerFrom): void;
    contentEnter(): void;
    contentLeave(event: PointerEvent): void;
  };
}

// Zag's focus-visible: focus opens a tooltip after a key, or with no input before it (a screen
// reader's, "virtual"), not after a pointer or a script `focus()`, which Zag patches to tell apart.
// ponytail: Zag's label-click focus case is left out; a tooltip trigger is not a label's control.
let keyboard = false;
let inputBeforeFocus = false;
let windowBlurred = false;
const tracked = new WeakSet<Document>();
function trackModality(doc: Document) {
  const win = doc.defaultView;
  if (!win || tracked.has(doc)) return;
  tracked.add(doc);
  const mac = /mac/i.test(navigator.platform);
  const onKey = (event: KeyboardEvent) => {
    inputBeforeFocus = true;
    const modifier = event.metaKey || event.ctrlKey || (!mac && event.altKey);
    if (!modifier && !['Control', 'Shift', 'Meta'].includes(event.key)) keyboard = true;
  };
  let last: { x: number; y: number } | null = null;
  const onPointer = (event: PointerEvent) => {
    // A move the page made under a still pointer is no input.
    const still = last?.x === event.clientX && last?.y === event.clientY;
    if (event.type === 'pointermove' && still) return;
    last = { x: event.clientX, y: event.clientY };
    keyboard = false;
    if (event.type === 'pointerdown') inputBeforeFocus = true;
  };
  // A click with no pointer behind it (detail 0) is a screen reader's or a key's.
  const onClick = (event: MouseEvent) => {
    const pointer: Partial<PointerEvent> = event;
    if (event.detail !== 0 || pointer.pointerType) return;
    inputBeforeFocus = true;
    keyboard = true;
  };
  const onFocus = (event: FocusEvent) => {
    if (event.target === win || event.target === doc || !event.isTrusted) return;
    if (!inputBeforeFocus && !windowBlurred) keyboard = true;
    inputBeforeFocus = false;
    windowBlurred = false;
  };
  const proto = win.HTMLElement.prototype;
  // oxlint-disable-next-line typescript/unbound-method -- the original focus, only ever called through `apply` with the element as `this`
  const focus = proto.focus;
  function patched(this: HTMLElement, ...args: Parameters<HTMLElement['focus']>) {
    inputBeforeFocus = true;
    focus.apply(this, args);
  }
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'focus');
  // An accessor (a devtools or test hook, as Storybook's) takes the patch through its setter;
  // a data property keeps its descriptor (enumerable, configurable) and only the value changes.
  if (descriptor?.set) proto.focus = patched;
  else if (!descriptor?.get) {
    Object.defineProperty(proto, 'focus', { ...descriptor, value: patched });
  }
  for (const type of ['keydown', 'keyup'] as const) doc.addEventListener(type, onKey, true);
  for (const type of ['pointerdown', 'pointermove', 'pointerup'] as const) {
    doc.addEventListener(type, onPointer, true);
  }
  doc.addEventListener('click', onClick, true);
  win.addEventListener('focus', onFocus, true);
  win.addEventListener('blur', () => {
    inputBeforeFocus = false;
    windowBlurred = true;
  });
}

/**
 * A trigger part's key and payload, which the tooltip's handlers take.
 * @experimental
 */
export interface TooltipTriggerFrom {
  key?: string;
  payload?: unknown;
}

type ContentProps = { parentLayer?: () => Layer | null };
type TriggerProps = {
  /** Its key among the tooltip's triggers. */
  value?: string;
  /** What the content shows while this trigger has it open (`api.payload()`). */
  payload?: unknown;
};

const sync = (options: TooltipOptions) => ({
  disabled: options.disabled ?? false,
  interactive: options.interactive ?? false,
  type: options.type,
});

// With a `type`, the content stays in the page while closed, `hidden`, so it names or describes.
const shows = (state: TooltipState) => state.open || state.mounted;
const present = (state: TooltipState) => shows(state) || state.type !== undefined;

// A trigger part's key and payload, for the api's handlers.
const from = (ctx: { key: string | undefined; props: TriggerProps }): TooltipTriggerFrom => ({
  key: ctx.key,
  payload: ctx.props.payload,
});

// Ark's content takes the pointer only when interactive; otherwise it lets presses through.
const pointerEvents = (el: HTMLElement, ctx: { store: Store<TooltipState> }) => {
  el.style.pointerEvents = ctx.store.get().interactive ? 'auto' : 'none';
};

/**
 * Tooltip: a description its trigger shows on hover after a delay, or at once on keyboard focus.
 * Timing, dismissal and the warm hand-over between tooltips follow Ark's (Zag's) tooltip.
 * @experimental
 */
export const tooltip = definePrimitive({
  name: 'tooltip',
  state: (options: TooltipOptions): TooltipState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return { open, mounted: open, trigger: null, ...sync(options) };
  },
  sync,
  options: {
    onOpenChangeComplete: 'callback',
    onPayloadChange: 'callback',
    closeOnPress: 'boolean',
    toggleable: 'boolean',
    type: 'string',
    openDelay: 'number',
    closeDelay: 'number',
    closeOnPointerDown: 'boolean',
    closeOnEscape: 'boolean',
    closeOnScroll: 'boolean',
    interactive: 'boolean',
    disabled: 'boolean',
    positioning: 'value',
    open: 'boolean',
  },
  api: (ctx): TooltipApi => {
    const presence = trackPresence(ctx);
    const change = createChange(ctx);
    const { store } = ctx;
    const options = ctx.options;
    const shared = layerShared();
    const triggers = overlayTriggers(store);
    let content: HTMLElement | null = null;
    // The pending delay, if any: before it opens, or before it closes while still open.
    let phase: 'opening' | 'closing' | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Opened by the pointer: moving on the trigger won't reopen it until the pointer leaves, as in Ark.
    let pointerOpened = false;
    // A toggleable one a press opened or took from the pointer: leaving the trigger keeps it (UI SDK
    // `closesOnLeave`).
    let pressed = false;
    const clear = () => {
      clearTimeout(timer);
      phase = null;
    };
    const setOpen = (
      open: boolean,
      reason: TooltipReason = 'imperative',
      event?: Event,
      close?: CloseOptions,
    ) => {
      // Already open, it still closes once its delay ends, as Zag's and UI SDK's (a07c1cc8).
      if (!(open && change.to('open'))) clear();
      return change('open', open, { reason, event, ...close });
    };
    const after = (next: 'opening' | 'closing', ms: number, run: () => void) => {
      clear();
      phase = next;
      timer = setTimeout(() => {
        phase = null;
        run();
      }, ms);
    };
    // Its entry in the shared record while open, so the next tooltip closes it and opens at once.
    // Ark has no veto here: a cancel is ignored, so only one stays open. Controlled, the parent decides.
    const self = {
      close: () => {
        if (!setOpen(false, 'tooltip-switch') && options().open === undefined) {
          store.set({ open: false });
        }
      },
    };
    const visible = () => shared.openTooltip === self;
    const disabled = () => store.get().disabled;
    const { take, ...opens } = overlayOpen<TooltipReason>(
      ctx,
      (open, reason) => {
        clear();
        return setOpen(open, reason);
      },
      TOOLTIP_REASONS,
    );
    // A trigger's open, or its handover of the open tooltip; `show` opens a closed one.
    const openFrom = (
      from: TooltipTriggerFrom | undefined,
      reason: 'trigger-hover' | 'trigger-focus' | 'trigger-press',
      event: EventOf<'trigger-hover' | 'trigger-focus' | 'trigger-press'>,
      show = () => setOpen(true, reason, event),
    ) => take(from?.key ?? null, from?.payload, reason, event, show);
    // A trigger that isn't the one the tooltip is open for: its events hand the tooltip over.
    const other = (from?: TooltipTriggerFrom) =>
      store.get().open && !isActiveTrigger(store.get(), from?.key);
    const closesOnPress = () => options().closeOnPress ?? options().closeOnPointerDown ?? true;
    const closeLater = (event: Event) =>
      after('closing', options().closeDelay ?? 150, () => setOpen(false, 'trigger-hover', event));

    ctx.onConnect(() => {
      trackModality(document);
      let open = false;
      let wasDisabled = false;
      const onState = () => {
        const state = store.get();
        if (state.disabled !== wasDisabled) {
          wasDisabled = state.disabled;
          if (state.disabled && (state.open || phase)) setOpen(false, 'disabled');
        }
        const now = store.get().open;
        if (now === open) return;
        open = now;
        if (open) {
          if (!store.get().mounted) store.set({ mounted: true });
          const other = shared.openTooltip;
          shared.openTooltip = self;
          if (other && other !== self) other.close();
        } else {
          clear();
          pressed = false;
          if (visible()) shared.openTooltip = null;
        }
      };
      onState();
      const unsubscribe = store.subscribe(onState);
      // Ark listens on every scroll container around the trigger and the window; the window,
      // capturing, hears them all. Not while it waits to close.
      const onScroll = (event: Event) => {
        if (!(options().closeOnScroll ?? true) || phase === 'closing') return;
        if (phase === 'opening' || store.get().open) setOpen(false, 'scroll', event);
      };
      window.addEventListener('scroll', onScroll, { capture: true, passive: true });
      // UI SDK: leaving the window closes it, like a click into an iframe.
      const unblur = closeOnWindowBlur(store, event => setOpen(false, 'window-blur', event));
      return () => {
        unblur();
        unsubscribe();
        window.removeEventListener('scroll', onScroll, true);
        clear();
        if (visible()) shared.openTooltip = null;
      };
    });

    return {
      settled: presence.settled,
      setOpen,
      // `open()` keeps an open one the pointer already left.
      ...opens,
      bindTrigger: (el, key) => triggers.bind(el, key),
      bindPositioner: el =>
        whileOpenFor(store, () => {
          const trigger = triggers.active();
          return trigger
            ? autoPosition(trigger, el, {
                ...options().positioning,
                onAnchorHidden: () => setOpen(false, 'anchor-hidden'),
              })
            : () => undefined;
        }),
      bindContent: (el, parent) => {
        content = el;
        // Kept in the page while closed (a `type`), it has no presence to wait for.
        if (shows(store.get())) presence.see(el);
        const stop = whileOpen(store, () => {
          const own = pushLayer({
            preset: 'tooltip',
            owner: 'tooltip',
            element: el,
            parent,
            inside: triggers.all,
            // Waiting to close, it lets Escape through to the layer below, as Ark does.
            dismissOnEscape: () => (options().closeOnEscape ?? true) && phase !== 'closing',
            // A tooltip layer hears only Escape and its parent closing.
            onDismiss: (reason, event) =>
              setOpen(false, reason === 'parent-close' ? reason : 'escape-key', event),
          });
          return () => own.remove();
        });
        return () => {
          stop();
          stopExit(el);
          if (content === el) content = null;
        };
      },
      on: {
        triggerMove: (event, from) => {
          if (disabled() || event.pointerType === 'touch') return;
          if (store.get().open) {
            if (phase === 'closing') {
              clear();
              pointerOpened = true;
            }
            if (other(from)) openFrom(from, 'trigger-hover', event);
            return;
          }
          if (pointerOpened || phase === 'opening') return;
          const open = () => {
            pointerOpened = true;
            openFrom(from, 'trigger-hover', event);
          };
          // While another one is open or waiting to close, it opens at once.
          if (shared.openTooltip && !visible()) open();
          else after('opening', options().openDelay ?? 400, open);
        },
        // Ark skips this while disabled and keeps `pointerOpened`, so the tooltip never opens on
        // hover again once enabled: a bug, not copied.
        triggerLeave: (event, from) => {
          pointerOpened = false;
          if (disabled() || other(from) || pressed) return;
          if (phase === 'opening') clear();
          else if (store.get().open && phase === null) {
            if (visible()) closeLater(event);
            else setOpen(false, 'trigger-hover', event);
          }
        },
        triggerFocus: (event, from) => {
          if (disabled() || !keyboard) return;
          if (!store.get().open || other(from)) openFrom(from, 'trigger-focus', event);
        },
        triggerBlur: (event, from) => {
          if (!disabled() && store.get().open && !other(from)) setOpen(false, 'focus-out', event);
        },
        triggerPointerDown: (event, from) => {
          if (disabled() || event.button !== 0 || !store.get().open || other(from)) return;
          // A toggleable one decides on the click.
          if (options().toggleable) return;
          if (closesOnPress()) setOpen(false, 'trigger-press', event);
        },
        // Ark's `closeOnClick`, which DS leaves on: a click, Enter on a button included, closes it.
        triggerClick: (event, from) => {
          if (disabled()) return;
          if (options().toggleable) {
            const was = store.get().open;
            // UI SDK: a press closes it, unless the pointer opened it; then the press keeps it.
            if (was && !other(from) && !pointerOpened) {
              setOpen(false, 'trigger-press', event);
              return;
            }
            clear();
            if (!openFrom(from, 'trigger-press', event)) return;
            pressed = true;
            pointerOpened = false;
            // UI SDK: a press that opens it says its text, as a touch shows no hover.
            if (!was) {
              requestAnimationFrame(() => {
                const text = content?.textContent?.trim();
                if (text && store.get().open) announce(text);
              });
            }
            return;
          }
          if (options().closeOnPress === false || other(from)) return;
          if (phase === 'opening' || store.get().open) setOpen(false, 'trigger-press', event);
        },
        contentEnter: () => {
          if (store.get().interactive && phase === 'closing') clear();
        },
        contentLeave: event => {
          const { interactive, open } = store.get();
          if (interactive && open && phase === null) closeLater(event);
        },
      },
    };
  },
  agent: { actions: { setOpen: (api, open: boolean) => api.setOpen(open, 'imperative') } },
  slots: {
    root: {},
    trigger: {
      props: slotProps<TriggerProps>({ value: true, payload: true }),
      // No id: nothing points at it, and a popover trigger it shares a button with (nested
      // `asChild`, either way round) keeps its own.
      attrs: (state, view) => {
        // Open for this trigger; with several, only the one that has it.
        const mine = isActiveTrigger(state, view.key);
        const open = state.open && mine;
        // With a `type`, the content names or describes the trigger while closed too; with
        // several triggers, only the one it is open for, or every one before any opened it.
        const refers = state.type !== undefined && (mine || state.trigger === null);
        const id = view.id('content');
        return {
          type: 'button',
          'aria-describedby':
            (state.type === undefined && open) || (refers && state.type === 'description')
              ? id
              : undefined,
          'aria-labelledby': refers && state.type === 'label' ? id : undefined,
          'data-expanded': open ? '' : undefined,
          'data-state': open ? 'open' : 'closed',
        };
      },
      // Ark sets no `type` on an `asChild` `<a>` (R127).
      typeOnButtonHost: true,
      // Ark sets no `type` at all: a consumer's (a submit button with a tooltip) stays.
      typeYieldsToUser: true,
      on: {
        pointermove: (event, ctx) => ctx.api.on.triggerMove(event, from(ctx)),
        pointerover: (event, ctx) => ctx.api.on.triggerMove(event, from(ctx)),
        pointerleave: (event, ctx) => ctx.api.on.triggerLeave(event, from(ctx)),
        pointercancel: (event, ctx) => ctx.api.on.triggerLeave(event, from(ctx)),
        focus: (event, ctx) => ctx.api.on.triggerFocus(event, from(ctx)),
        blur: (event, ctx) => ctx.api.on.triggerBlur(event, from(ctx)),
        pointerdown: (event, ctx) => ctx.api.on.triggerPointerDown(event, from(ctx)),
        click: (event, ctx) => ctx.api.on.triggerClick(event, from(ctx)),
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el, ctx.key),
    },
    positioner: {
      present,
      attrs: state => ({ hidden: shows(state) ? undefined : true }),
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    content: {
      role: 'tooltip',
      props: slotProps<ContentProps>({ parentLayer: true }),
      present,
      attrs: (state, view) => ({
        hidden: shows(state) ? undefined : true,
        id: view.id('content'),
        'data-state': state.open ? 'open' : 'closed',
        'data-floating-content': '',
      }),
      on: {
        pointerenter: (_event, ctx) => ctx.api.on.contentEnter(),
        pointerleave: (event, ctx) => ctx.api.on.contentLeave(event),
      },
      bind: (el, ctx) => {
        pointerEvents(el, ctx);
        return ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null);
      },
      update: (el, ctx) => {
        pointerEvents(el, ctx);
        // Hidden in the page while closed (a `type`), it has no exit to wait for.
        if (shows(ctx.store.get())) contentUpdate(el, ctx);
      },
    },
  },
});
