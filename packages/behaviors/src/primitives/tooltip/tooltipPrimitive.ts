import { type Layer, layerShared, pushLayer } from '../../behaviors/layers';
import { autoPosition, type PositionOptions } from '../../behaviors/position';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, Store } from '../../kernel/types';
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
  | 'scroll'
  | 'parent-close'
  /** Another tooltip opened (one open at a time). */
  | 'tooltip-switch'
  /** `disabled` turned on while open. */
  | 'disabled'
  | 'imperative';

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
  bindTrigger(el: HTMLElement): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
  /** For the parts: what the trigger and the content do on each event. */
  on: {
    triggerMove(event: PointerEvent): void;
    triggerLeave(event: PointerEvent): void;
    triggerFocus(event: FocusEvent): void;
    triggerBlur(event: FocusEvent): void;
    triggerPointerDown(event: PointerEvent): void;
    triggerClick(event: MouseEvent): void;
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
    if (event.detail !== 0 || (event as PointerEvent).pointerType) return;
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
  const focus = proto.focus;
  function patched(this: HTMLElement, ...args: Parameters<HTMLElement['focus']>) {
    inputBeforeFocus = true;
    focus.apply(this, args);
  }
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'focus');
  // An accessor (a devtools or test hook, as Storybook's) takes the patch through its setter;
  // a data property keeps its descriptor (enumerable, configurable) and only the value changes.
  if (descriptor?.set) proto.focus = patched;
  else if (!descriptor?.get)
    Object.defineProperty(proto, 'focus', { ...descriptor, value: patched });
  for (const type of ['keydown', 'keyup'] as const) doc.addEventListener(type, onKey, true);
  for (const type of ['pointerdown', 'pointermove', 'pointerup'] as const)
    doc.addEventListener(type, onPointer, true);
  doc.addEventListener('click', onClick, true);
  win.addEventListener('focus', onFocus, true);
  win.addEventListener('blur', () => {
    inputBeforeFocus = false;
    windowBlurred = true;
  });
}

type ContentProps = { parentLayer?: () => Layer | null };

const sync = (options: TooltipOptions) => ({
  disabled: options.disabled ?? false,
  interactive: options.interactive ?? false,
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
    return { open, mounted: open, ...sync(options) };
  },
  sync,
  options: {
    onOpenChangeComplete: 'callback',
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
    let trigger: HTMLElement | null = null;
    // The pending delay, if any: before it opens, or before it closes while still open.
    let phase: 'opening' | 'closing' | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Opened by the pointer: moving on the trigger won't reopen it until the pointer leaves, as in Ark.
    let pointerOpened = false;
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
        if (!setOpen(false, 'tooltip-switch') && options().open === undefined)
          store.set({ open: false });
      },
    };
    const visible = () => shared.openTooltip === self;
    const disabled = () => store.get().disabled;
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
      return () => {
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
      ...overlayOpen<TooltipReason>(ctx, (open, reason) => {
        clear();
        return setOpen(open, reason);
      }),
      bindTrigger: el => {
        trigger = el;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindPositioner: el =>
        whileOpen(store, () =>
          trigger ? autoPosition(trigger, el, options().positioning) : () => undefined,
        ),
      bindContent: (el, parent) => {
        presence.see(el);
        const stop = whileOpen(store, () => {
          const own = pushLayer({
            preset: 'tooltip',
            owner: 'tooltip',
            element: el,
            parent,
            inside: () => (trigger ? [trigger] : []),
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
        };
      },
      on: {
        triggerMove: event => {
          if (disabled() || event.pointerType === 'touch') return;
          if (store.get().open) {
            if (phase === 'closing') {
              clear();
              pointerOpened = true;
            }
            return;
          }
          if (pointerOpened || phase === 'opening') return;
          const open = () => {
            pointerOpened = true;
            setOpen(true, 'trigger-hover', event);
          };
          // While another one is open or waiting to close, it opens at once.
          if (shared.openTooltip && !visible()) open();
          else after('opening', options().openDelay ?? 400, open);
        },
        // Ark skips this while disabled and keeps `pointerOpened`, so the tooltip never opens on
        // hover again once enabled: a bug, not copied.
        triggerLeave: event => {
          pointerOpened = false;
          if (disabled()) return;
          if (phase === 'opening') clear();
          else if (store.get().open && phase === null) {
            if (visible()) closeLater(event);
            else setOpen(false, 'trigger-hover', event);
          }
        },
        triggerFocus: event => {
          if (!disabled() && !store.get().open && keyboard) setOpen(true, 'trigger-focus', event);
        },
        triggerBlur: event => {
          if (!disabled() && store.get().open) setOpen(false, 'focus-out', event);
        },
        triggerPointerDown: event => {
          if (disabled() || event.button !== 0 || !store.get().open) return;
          if (options().closeOnPointerDown ?? true) setOpen(false, 'trigger-press', event);
        },
        // Ark's `closeOnClick`, which DS leaves on: a click, Enter on a button included, closes it.
        triggerClick: event => {
          if (!disabled() && (phase === 'opening' || store.get().open))
            setOpen(false, 'trigger-press', event);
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
      // No id: nothing points at it, and a popover trigger it shares a button with (nested
      // `asChild`, either way round) keeps its own.
      attrs: (state, view) => ({
        type: 'button',
        'aria-describedby': state.open ? view.id('content') : undefined,
        'data-expanded': state.open ? '' : undefined,
        'data-state': state.open ? 'open' : 'closed',
      }),
      // Ark sets no `type` on an `asChild` `<a>` (R127).
      typeOnButtonHost: true,
      on: {
        pointermove: (event, ctx) => ctx.api.on.triggerMove(event),
        pointerover: (event, ctx) => ctx.api.on.triggerMove(event),
        pointerleave: (event, ctx) => ctx.api.on.triggerLeave(event),
        pointercancel: (event, ctx) => ctx.api.on.triggerLeave(event),
        focus: (event, ctx) => ctx.api.on.triggerFocus(event),
        blur: (event, ctx) => ctx.api.on.triggerBlur(event),
        pointerdown: (event, ctx) => ctx.api.on.triggerPointerDown(event),
        click: (event, ctx) => ctx.api.on.triggerClick(event),
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    positioner: {
      present: state => state.open || state.mounted,
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    content: {
      role: 'tooltip',
      props: slotProps<ContentProps>({ parentLayer: true }),
      present: state => state.open || state.mounted,
      attrs: (state, view) => ({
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
        contentUpdate(el, ctx);
      },
    },
  },
});
