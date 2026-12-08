import { DEV, devWarn } from '#dev';
import {
  type ActionDetails,
  actionErrors,
  announcePending,
  runAction,
} from '../../behaviors/action';
import { createDismissal, type DismissOptions } from '../../behaviors/dismissal';
import { insideActiveTrap, trapFocus } from '../../behaviors/focusTrap';
import {
  holdExiting,
  insideExiting,
  type Layer,
  type LayerDismissReason,
  layerOf,
  pushLayer,
} from '../../behaviors/layers';
import { inertOutside, lockScroll } from '../../behaviors/modal';
import { createReturnFocus } from '../../behaviors/returnFocus';
import { initialApple } from '../../behaviors/shortcut';
import { bindSlotShortcut, partPropsChanged, shortcutAttr } from '../../behaviors/shortcuts';
import { focusInto, initialFocus } from '../../behaviors/tabbable';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { mounted } from '../../kernel/mounted';
import { changeSource } from '../../kernel/source';
import type { ChangeDetails, Store } from '../../kernel/types';
import {
  type CloseOptions,
  contentUpdate,
  type OpenOptions,
  type OpenResult,
  type OverlayState,
  openedBy,
  overlayOpen,
  presenceUpdate,
  stopExit,
  trackPresence,
  whileOpen,
} from '../overlay';

/** @experimental */
export type DialogReason =
  | 'trigger-press'
  | 'close-press'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'parent-close'
  /** SearchModal's hotkey. */
  | 'shortcut'
  /** SearchModal's row press. */
  | 'item-press'
  | 'imperative';

/** @stable */
export interface DialogOptions extends DismissOptions {
  /** Whether it is open; pass it with `onOpenChange` to control it. */
  open?: boolean;
  /** Whether it starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called once the content has finished animating in (`true`), or out and unmounted (`false`). */
  onOpenChangeComplete?: (open: boolean) => void;
  /** Called before it opens or closes; `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: ChangeDetails<DialogReason>) => void;
  /** Default true: traps focus, locks the scroll and makes the page inert, one frame after open. */
  modal?: boolean;
  /** Default true. When false, Escape is still taken, so no layer below closes. */
  closeOnEscape?: boolean;
  /** Default true. Also gates the non-modal focus-outside close. */
  closeOnOutsidePress?: boolean;
  /** Default 'dialog'. */
  role?: 'dialog' | 'alertdialog';
  /** Focus on open; default: `[autofocus]`, else the first tabbable, else the content. */
  initialFocus?: () => HTMLElement | null;
  /**
   * Focus on a modal close; default: the trigger, else what was focused when the trap activated. When
   * none can take it, the nearest element that survived does.
   */
  finalFocus?: () => HTMLElement | null;
  /** Called when a Close part's `action` threw or rejected. The dialog stays open. */
  onActionError?: (error: unknown) => void;
}

/** @experimental */
export type DialogState = OverlayState & {
  labelled: boolean;
  described: boolean;
  /** The backdrop is in the page: while open, and after a close until its own exit ends. */
  backdropMounted: boolean;
  modal: boolean;
  role: 'dialog' | 'alertdialog';
  /** Whether a trigger's `aria-keyshortcuts` names Apple keys: the client's, once one binds. */
  apple: boolean;
  /** The Close part whose action is running: nothing but the app and a parent closes it meanwhile. */
  running: HTMLElement | null;
};

/** @experimental */
export interface DialogApi {
  /**
   * Resolves once the content's enter or exit animation has finished; at once when nothing animates.
   * @experimental
   */
  settled(): Promise<void>;
  isOpen(): boolean;
  /** Opens or closes it through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: DialogReason, event?: Event, close?: CloseOptions): boolean;
  /**
   * Closes it as a person's dismissal would, so `dismissible: false` refuses it; false when refused
   * or canceled. An agent's close calls it; `event` is for `onDismissAttempt`.
   * @experimental
   */
  dismiss(event?: Event): boolean;
  /**
   * Opens it with `imperative` and resolves at the next close with its reason, source and
   * `returnValue`; `payload` is `payload()` until then.
   * @experimental
   */
  open(options?: OpenOptions): Promise<OpenResult<DialogReason>>;
  /** The payload of the `open()` that opened it, until the close. @experimental */
  payload(): unknown;
  /** The content's layer while open: the logical parent of an overlay opened inside it. */
  layer(): Layer | null;
  /** For the parts: each binds its element, and the returned cleanup unbinds it. */
  bindTrigger(el: HTMLElement): () => void;
  /** For the parts: a press on the trigger, and on a Close part. */
  pressTrigger(event?: Event): void;
  pressClose(el: HTMLElement, props: CloseProps, event: Event): void;
  bindBackdrop(el: HTMLElement): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
}

type ContentProps = { parentLayer?: () => Layer | null };
type CloseProps = {
  /** What `open()` resolves with as `returnValue` when this closes it, like `"confirm"`. */
  value?: string;
  /**
   * Runs on a press, which then closes the dialog. While the Promise it returns is running, the part
   * has `data-pending`, and the dialog stays open if it rejects (`onActionError`).
   */
  action?: (event: Event, details: ActionDetails) => unknown;
};
type TriggerProps = {
  /** Keys that press it, like `"mod+k"`, while it's in the page; also its `aria-keyshortcuts`. */
  shortcut?: string;
};

const state = (open: boolean) => (open ? 'open' : 'closed');

/** Window capture, so it hears a key before the layers' document listener closes the dialog. */
function listen(win: Window, listeners: Record<string, (event: Event) => void>) {
  for (const [type, listener] of Object.entries(listeners))
    win.addEventListener(type, listener, true);
  return () => {
    for (const [type, listener] of Object.entries(listeners)) {
      win.removeEventListener(type, listener, true);
    }
  };
}

const focusable = (el: Element | null | undefined): el is HTMLElement =>
  el instanceof HTMLElement && el.isConnected;

/**
 * DS `useNonModalFocusReturn`: while a non-modal dialog is open, tracks the page element that last
 * opened it; on close, refocuses it (else the trigger) without scrolling, only when focus was lost
 * with the dialog, and never after a pointer press on the page. When neither can take it, `onward`
 * finds what can (R357). Call before the layer is pushed.
 */
function returnNonModal(
  el: HTMLElement,
  ownLayer: () => Layer | null,
  trigger: () => HTMLElement | null,
  reopened: () => boolean,
  onward: () => void,
) {
  const doc = el.ownerDocument;
  const onPage = (node: Node) => {
    const owner = layerOf(node);
    return !owner || (owner === ownLayer() && !!trigger()?.contains(node) && !el.contains(node));
  };
  const active = doc.activeElement;
  let target =
    active instanceof HTMLElement && active !== doc.body && onPage(active) ? active : null;
  let pressedOnPage = false;
  const stop = listen(doc.defaultView ?? window, {
    focusin: event => {
      const node = event.target;
      if (node instanceof HTMLElement && !el.contains(node) && onPage(node)) target = node;
    },
    pointerdown: event => {
      const node = event.target;
      pressedOnPage = node instanceof Element && !el.contains(node) && onPage(node);
    },
    keydown: () => {
      pressedOnPage = false;
    },
  });
  return () => {
    stop();
    if (pressedOnPage) return;
    queueMicrotask(() => {
      if (reopened()) return;
      const lost = () => {
        const focused = doc.activeElement;
        return !focused || focused === doc.body || el.contains(focused) || insideExiting(focused);
      };
      if (!lost()) return;
      const to = target?.isConnected ? target : trigger();
      to?.focus({ preventScroll: true });
      if (lost()) onward();
    });
  };
}

/**
 * Dialog: a window over the page that a trigger opens. Modal by default: it traps focus, hides
 * the rest of the page from screen readers and locks scrolling. Escape and an outside press close it.
 * @experimental
 */
export const dialog = definePrimitive({
  name: 'dialog',
  state: (options: DialogOptions): DialogState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return {
      open,
      mounted: open,
      backdropMounted: open,
      labelled: false,
      described: false,
      modal: options.modal ?? true,
      role: options.role ?? 'dialog',
      apple: initialApple(),
      running: null,
    };
  },
  sync: options => ({ modal: options.modal ?? true, role: options.role ?? 'dialog' }),
  controlled: ['open'],
  options: {
    onOpenChangeComplete: 'callback',
    closeOnEscape: 'boolean',
    closeOnOutsidePress: 'boolean',
    dismissible: 'boolean',
    onDismissAttempt: 'callback',
    initialFocus: 'action',
    finalFocus: 'action',
    onActionError: 'callback',
    open: 'boolean',
  },
  api: (ctx): DialogApi => {
    const presence = trackPresence(ctx);
    const change = createChange(ctx);
    const { store } = ctx;
    let trigger: HTMLElement | null = null;
    let backdrop: HTMLElement | null = null;
    let positioner: HTMLElement | null = null;
    let layer: Layer | null = null;
    let content: HTMLElement | null = null;
    // What was focused when the trap activated.
    let focusedBefore: Element | null = null;
    // What had focus when an agent opened it: the person's, which it returns to before the trigger (R358).
    let interrupted: Element | null = null;
    // What had focus as `open` turned true: an `autoFocus` field has it by the time the trap activates.
    let atOpen: Element | null = null;
    const returns = createReturnFocus({
      trigger: () => [interrupted, trigger, focusedBefore].find(focusable),
      content: () => content,
      finalFocus: () => ctx.options().finalFocus?.(),
    });
    const opener = openedBy(ctx);
    const setOpen = (
      open: boolean,
      reason: DialogReason = 'imperative',
      event?: Event,
      close?: CloseOptions,
    ) => change('open', open, { reason, event, ...close });
    const dismissal = createDismissal(ctx.options, {
      // After UI SDK `dialogRefusal`. Ours: silent where it reports an attempt, since "Discard
      // changes?" is wrong mid-save.
      refusal: reason => (store.get().running && reason !== 'parent-close' ? 'silent' : undefined),
    });
    // A closed one has nothing to refuse. The event stays off the change: an `imperative` one never
    // carries any.
    const dismiss = (event?: Event) =>
      (!store.get().open || dismissal.allows('imperative', event)) && setOpen(false, 'imperative');
    // Counts closes, so a Close action that outlives the open it started in changes nothing.
    let session = 0;
    let silence: (() => void) | undefined;
    // Written on the element, since two Close parts share their slot's attributes.
    const setPending = (el: HTMLElement | null) => {
      const { running } = store.get();
      if (running === el) return;
      running?.removeAttribute('aria-busy');
      running?.removeAttribute('data-pending');
      el?.setAttribute('aria-busy', 'true');
      el?.setAttribute('data-pending', '');
      silence?.();
      silence = el ? announcePending() : undefined;
      store.set({ running: el });
    };
    const endSession = () => {
      session++;
      setPending(null);
    };
    const pressTrigger = (event?: Event) => {
      if (!store.get().running) setOpen(!store.get().open, 'trigger-press', event);
    };
    ctx.onConnect(() => {
      let { open } = store.get();
      const unsubscribe = store.subscribe(() => {
        const next = store.get();
        if (next.open === open) return;
        open = next.open;
        if (open) {
          returns.opened();
          atOpen = document.activeElement;
        } else {
          returns.closed();
          endSession();
        }
        if (open && !(next.mounted && next.backdropMounted)) {
          store.set({ mounted: true, backdropMounted: true });
        }
      });
      return () => {
        unsubscribe();
        endSession();
      };
    });

    // Everything a dialog does while open; the returned cleanup undoes it on close or unbind.
    const whileShown = (el: HTMLElement, parent: () => Layer | null, onClose: () => void) => {
      const options = ctx.options();
      const doc = el.ownerDocument;
      // Picked at open, as DS reads `modal` when it opens: a flip while open is not a close.
      const modal = options.modal ?? true;
      let released = false;
      let parentClosed = false;
      let keyboard = false;
      focusedBefore = null;
      interrupted = null;
      returns.opened();
      const reopened = () => store.get().open && el.isConnected;
      const unlisten = listen(doc.defaultView ?? window, {
        keydown: () => {
          keyboard = true;
        },
        pointerdown: () => {
          keyboard = false;
        },
      });
      const returnFocus = modal
        ? null
        : returnNonModal(
            el,
            () => layer,
            () => trigger,
            reopened,
            returns.restore,
          );

      // Elements kept live over this dialog's inert page (a layer above it); applied at the freeze.
      const kept = new Set<{ el: HTMLElement; release?: () => void }>();
      let inert: ReturnType<typeof inertOutside> | null = null;
      let unlock: (() => void) | null = null;
      const keep = (node: HTMLElement) => {
        const entry: { el: HTMLElement; release?: () => void } = {
          el: node,
          release: inert?.keep(node),
        };
        kept.add(entry);
        return () => {
          kept.delete(entry);
          entry.release?.();
        };
      };

      const own = pushLayer({
        preset: 'dialog',
        owner: 'dialog',
        element: el,
        parent,
        inside: () => (trigger ? [trigger] : []),
        modal: () => ctx.options().modal ?? true,
        styleTargets: () => [backdrop, positioner],
        dismissOnEscape: () => ctx.options().closeOnEscape ?? true,
        dismissOnOutsidePress: () => ctx.options().closeOnOutsidePress ?? true,
        dismissOnFocusOutside: () => ctx.options().closeOnOutsidePress ?? true,
        keep,
        onDismiss: (reason: LayerDismissReason, event) => {
          if (!dismissal.allows(reason, event)) return;
          // Set first: an accepted close runs the cleanup below inside `setOpen`.
          parentClosed = reason === 'parent-close';
          if (!setOpen(false, reason, event)) parentClosed = false;
        },
      });
      layer = own;
      const unreturn = returns.bind(own);
      // The parent getters of children that bound first in this commit resolve now.
      own.sync();

      const first = () => ctx.options().initialFocus?.() ?? null;
      const untrap = modal
        ? trapFocus(() => [el], {
            initialFocus: first,
            contains: node => own.contains(node),
            onActivate: active => {
              focusedBefore = active;
              if (opener() === 'agent' && atOpen !== doc.body) interrupted = atOpen;
            },
          })
        : null;
      // Zag's rAF (M12): the freeze, or a non-modal dialog's initial focus.
      const frame = requestAnimationFrame(() => {
        if (released) return;
        if (!modal) {
          // Not when an agent opened it: the person's focus stays where it was (R265). A modal
          // one still takes it, as the page behind it is inert.
          if (!el.contains(doc.activeElement) && opener() !== 'agent') {
            focusInto(el, first() ?? initialFocus(el));
          }
          return;
        }
        unlock = lockScroll(doc, el);
        const live = [el, backdrop, positioner].filter(focusable);
        inert = inertOutside(live);
        for (const entry of kept) entry.release = inert.keep(entry.el);
      });

      return () => {
        released = true;
        cancelAnimationFrame(frame);
        unlisten();
        untrap?.();
        own.remove();
        unreturn();
        if (layer === own) layer = null;
        inert?.();
        unlock?.();
        if (!store.get().open && el.isConnected) onClose();
        returnFocus?.();
        if (!modal || parentClosed) return;
        // Zag `restoreFocus`: after the close settles, only where focus is safe to take over.
        const visible = keyboard;
        setTimeout(() => {
          if (reopened()) return;
          const active = doc.activeElement;
          const safe =
            !active || active === doc.body || el.contains(active) || insideActiveTrap(active);
          if (!safe) return;
          returns.restore({ focusVisible: visible });
        });
      };
    };

    return {
      isOpen: () => store.get().open,
      setOpen,
      dismiss,
      pressTrigger,
      // A Close part was pressed. Its action runs first, and a Promise keeps the dialog open until it settles.
      pressClose(el, { value, action }, event) {
        const close = (by?: Event) =>
          setOpen(
            false,
            'close-press',
            by,
            value === undefined ? undefined : { returnValue: value },
          );
        if (store.get().running) return;
        if (!action) {
          close(event);
          return;
        }
        if (!store.get().open) return;
        actionErrors.delete(el);
        // A close after waiting has no event: the press is long over.
        let waited = false;
        const started = session;
        runAction(details => action(event, details), changeSource('close-press', event), {
          pending(pending) {
            if (started !== session) return;
            waited = true;
            setPending(pending ? el : null);
          },
          done() {
            if (started === session) close(waited ? undefined : event);
          },
          // Ours: also after the dialog closed, or a save that failed then is lost.
          failed(error) {
            actionErrors.set(el, error);
            ctx.options().onActionError?.(error);
          },
        });
      },
      ...overlayOpen<DialogReason>(ctx, setOpen),
      settled: presence.settled,
      layer: () => layer,
      bindTrigger: el => {
        trigger = el;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindBackdrop: el => {
        backdrop = el;
        // Bound after the push (an overlay toggled while open): it gets the index now.
        layer?.sync();
        return () => {
          if (backdrop === el) backdrop = null;
        };
      },
      bindPositioner: el => {
        positioner = el;
        layer?.sync();
        return () => {
          if (positioner === el) positioner = null;
        };
      },
      bindContent: (el, parent) => {
        presence.see(el);
        content = el;
        // A closed content still in the page for its exit: focus landing in it is nobody's focus-outside.
        let exiting: (() => void) | null = null;
        const hold = () => {
          exiting = holdExiting(el);
        };
        const stop = whileOpen(store, () => {
          exiting?.();
          exiting = null;
          return whileShown(el, parent, hold);
        });
        return () => {
          stop();
          exiting?.();
          stopExit(el);
          if (content === el) content = null;
        };
      },
    };
  },
  agent: {
    actions: { setOpen: (api, open: boolean) => (open ? api.setOpen(true) : api.dismiss()) },
    reveals: false,
  },
  slots: {
    root: {},
    trigger: {
      typeOnButtonHost: true,
      props: slotProps<TriggerProps>({ shortcut: 'string' }),
      attrs: (s, view) => ({
        type: 'button',
        id: view.id('trigger'),
        'aria-haspopup': 'dialog',
        'aria-expanded': s.open,
        // Only while the content is in the page (O7).
        'aria-controls': s.open || s.mounted ? view.id('content') : undefined,
        'data-state': state(s.open),
        'aria-keyshortcuts': shortcutAttr(view.props.shortcut, s.apple),
      }),
      press: (ctx, event) => ctx.api.pressTrigger(event),
      bind: (el, ctx) => {
        const unbind = ctx.api.bindTrigger(el);
        // Its keys press it, so they toggle it too; on the page, a modal dialog pauses them.
        const offShortcut = bindSlotShortcut(el, ctx, ctx.api.pressTrigger);
        return () => {
          offShortcut();
          unbind();
        };
      },
      update: partPropsChanged,
    },
    backdrop: {
      present: s => s.open || s.backdropMounted,
      attrs: s => ({ 'data-state': state(s.open) }),
      bind: (el, ctx) => ctx.api.bindBackdrop(el),
      update: presenceUpdate('backdropMounted'),
    },
    positioner: {
      present: s => s.open || s.mounted,
      attrs: s => ({
        style: s.open && s.modal ? undefined : { pointerEvents: 'none' },
      }),
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    content: {
      props: slotProps<ContentProps>({ parentLayer: true }),
      present: s => s.open || s.mounted,
      attrs: (s, view) => ({
        role: s.role,
        id: view.id('content'),
        tabIndex: -1,
        'aria-modal': s.modal,
        // Only while the title / description part is bound: no dangling reference (O7).
        'aria-labelledby': s.labelled ? view.id('title') : undefined,
        'aria-describedby': s.described ? view.id('description') : undefined,
        'data-state': state(s.open),
        style: s.modal ? undefined : { pointerEvents: 'auto' },
      }),
      bind: (el, ctx) => {
        // After UI SDK cfd026e5: its fields would submit the form around it.
        if (DEV && el.parentElement?.closest('form'))
          devWarn(
            'WDS-B041',
            '[behaviors] dialog: The content renders inside a form, so its fields belong to that form and Enter in one can submit it. Render it in a Portal to put it elsewhere.',
          );
        return ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null);
      },
      update: contentUpdate,
    },
    title: {
      attrs: (_s, view) => ({ id: view.id('title') }),
      bind: (_el, ctx) => mounted(ctx.store, 'labelled'),
    },
    description: {
      attrs: (_s, view) => ({ id: view.id('description') }),
      bind: (_el, ctx) => mounted(ctx.store, 'described'),
    },
    close: {
      typeOnButtonHost: true,
      props: slotProps<CloseProps>({ value: 'string', action: 'action' }),
      // The value stays the button's attribute too, as a plain button's would.
      attrs: (s, view) => ({
        type: 'button',
        value: view.props.value,
        // UI SDK 29306333: presses on every Close part do nothing while one's action runs. Not the
        // native attribute, which would drop focus.
        'aria-disabled': s.running ? 'true' : undefined,
      }),
      on: {
        click: (event, ctx) => {
          // Zag's close trigger: the press stays with the dialog.
          event.stopPropagation();
          ctx.api.pressClose(ctx.el, ctx.props, event);
        },
      },
    },
  },
});
