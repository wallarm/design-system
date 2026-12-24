import { DEV, devWarn } from '#dev';

import {
  type ActionDetails,
  actionErrors,
  announcePending,
  runAction,
} from '../../behaviors/core/action';
import { insideActiveTrap, trapFocus } from '../../behaviors/focus-and-keys/focusTrap';
import { activeElement } from '../../behaviors/focus-and-keys/keepFocus';
import { createReturnFocus } from '../../behaviors/focus-and-keys/returnFocus';
import { initialApple } from '../../behaviors/focus-and-keys/shortcut';
import {
  bindSlotShortcut,
  partPropsChanged,
  shortcutAttr,
} from '../../behaviors/focus-and-keys/shortcuts';
import { focusInto, initialFocus, isTabbable } from '../../behaviors/focus-and-keys/tabbable';
import { createDismissal, type DismissOptions } from '../../behaviors/popups-and-layers/dismissal';
import {
  escapeLayer,
  holdExiting,
  insideExiting,
  type Layer,
  type LayerDismissReason,
  layerOf,
  pushLayer,
} from '../../behaviors/popups-and-layers/layers';
import { inertOutside, lockScroll } from '../../behaviors/popups-and-layers/modal';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { mounted } from '../../kernel/mounted';
import { changeSource } from '../../kernel/source';
import type { ChangeDetails, Store } from '../../kernel/types';
import {
  type CloseOptions,
  closeOnDialogForm,
  contentUpdate,
  disabledTriggerAttrs,
  type FinalFocus,
  focusTarget,
  holdExit,
  type InitialFocus,
  type OpenOptions,
  type OpenResult,
  type OverlayState,
  openedBy,
  overlayOpen,
  presenceUpdate,
  stopExit,
  trackPresence,
  whileOpen,
} from '../overlay/overlay';

/** @experimental */
export type DialogReason =
  | 'trigger-press'
  | 'close-press'
  | 'escape-key'
  /** Android's back gesture. */
  | 'back'
  | 'outside-press'
  | 'focus-out'
  | 'parent-close'
  /** The DS Command's hotkey. */
  | 'shortcut'
  /** The DS Command's row press. */
  | 'item-press'
  | 'imperative';

// Every reason an open can close with, so `open()` resolves with one of them.
const DIALOG_REASONS = {
  'trigger-press': 0,
  'close-press': 0,
  'escape-key': 0,
  back: 0,
  'outside-press': 0,
  'focus-out': 0,
  'parent-close': 0,
  shortcut: 0,
  'item-press': 0,
  imperative: 0,
} satisfies Record<DialogReason, 0>;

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
  /**
   * Default true: traps focus, locks the scroll and makes the page inert, one frame after open.
   * `'trap-focus'` only traps focus: the page stays scrollable and clickable, and an outside press
   * closes it. `false`: a dialog beside the page. An `alertdialog` is always modal.
   */
  modal?: boolean | 'trap-focus';
  /** Default true. When false, Escape is still taken, so no layer below closes. */
  closeOnEscape?: boolean;
  /** Default true; never for an `alertdialog`. Also gates the non-modal focus-outside close. */
  closeOnOutsidePress?: boolean;
  /**
   * When an outside mouse press closes it: `'click'` (default, UI SDK), once it was released outside
   * too, so a text selection dragged out of a field never does; `'pointerdown'` as Ark does.
   */
  outsidePress?: 'pointerdown' | 'click';
  /**
   * A non-modal dialog takes Escape only while focus is inside it (UI SDK), so the page keeps the
   * key otherwise. `true` takes it whatever has focus while it is the top layer, as Ark does. A
   * modal one always takes it. Default false.
   */
  escapeWithFocusOutside?: boolean;
  /**
   * Default 'dialog'. An `'alertdialog'` is always modal, an outside press never closes it, and its
   * `'auto'` focus is an `[autofocus]` element, else its first Close part, the least destructive.
   */
  role?: 'dialog' | 'alertdialog';
  /**
   * Focus on open. Default `'auto'`: `[autofocus]`, else the first tabbable, else the content (an
   * alert dialog: its first Close part before the first tabbable). `'content'`, `'none'`, a selector
   * inside the content, an element or a function; see `InitialFocus`.
   */
  initialFocus?: InitialFocus;
  /**
   * Focus on a modal close. Default `'trigger'`: the trigger, else what was focused when the trap
   * activated, else the nearest element that survived. `'none'`, a selector, an element or a
   * function; see `FinalFocus`.
   */
  finalFocus?: FinalFocus;
  /**
   * Elements that stay usable while a modal dialog makes the page inert, like a chat launcher or the
   * toaster: elements, selectors, or a function that returns elements, read as it opens. Presses and
   * focus on them never close it.
   */
  persistentElements?: (Element | string)[] | (() => Element[]);
  /** What screen readers hear while a Close part's action runs; default "Loading". */
  pendingAnnouncement?: string;
  /** Called when a Close part's `action` threw or rejected. The dialog stays open. */
  onActionError?: (error: unknown) => void;
}

/** @experimental */
export type DialogState = OverlayState & {
  labelled: boolean;
  described: boolean;
  /** The backdrop is in the page: while open, and after a close until its own exit ends. */
  backdropMounted: boolean;
  /** `true` for an alert dialog, whatever the option. */
  modal: boolean | 'trap-focus';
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
  bindClose(el: HTMLElement): () => void;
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
  /** Stops it from opening the dialog: natively disabled, unless `focusableWhenDisabled`. */
  disabled?: boolean;
  /**
   * Keeps a disabled trigger in the tab order with `aria-disabled` instead of the native attribute,
   * so it can host a tooltip that says why. Presses still do nothing. Default false.
   */
  focusableWhenDisabled?: boolean;
};

/** An alert dialog is always modal (UI SDK `alertDialog`). */
const modalOf = (options: DialogOptions) =>
  options.role === 'alertdialog' ? true : (options.modal ?? true);

/** UI SDK `resolveElements`: `persistentElements`, read as it opens. */
function persistentOf(list: DialogOptions['persistentElements'], doc: Document): Element[] {
  if (!list) return [];
  if (typeof list === 'function') return list();
  return list.flatMap(item =>
    typeof item === 'string' ? [...doc.querySelectorAll(item)] : [item],
  );
}

const state = (open: boolean) => (open ? 'open' : 'closed');

/** Window capture, so it hears a key before the layers' document listener closes the dialog. */
function listen(win: Window, listeners: Record<string, (event: Event) => void>) {
  for (const [type, listener] of Object.entries(listeners)) {
    win.addEventListener(type, listener, true);
  }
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
      modal: modalOf(options),
      role: options.role ?? 'dialog',
      apple: initialApple(),
      running: null,
    };
  },
  sync: options => ({ modal: modalOf(options), role: options.role ?? 'dialog' }),
  controlled: ['open'],
  options: {
    onOpenChangeComplete: 'callback',
    closeOnEscape: 'boolean',
    closeOnOutsidePress: 'boolean',
    outsidePress: 'string',
    escapeWithFocusOutside: 'boolean',
    dismissible: 'boolean',
    onDismissAttempt: 'callback',
    initialFocus: 'value',
    finalFocus: 'value',
    onActionError: 'callback',
    persistentElements: 'value',
    pendingAnnouncement: 'string',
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
    // Close parts, for an alert dialog's first focus.
    const closes = new Set<HTMLElement>();
    const returns = createReturnFocus({
      trigger: () => [interrupted, trigger, focusedBefore].find(focusable),
      content: () => content,
      finalFocus: () => focusTarget(ctx.options().finalFocus, document),
    });
    const returnsFocus = () => ctx.options().finalFocus !== 'none';
    const handOver = holdExit(store);
    // UI SDK `closesOnOutsidePress`: never for an alert dialog.
    const outsidePress = () =>
      ctx.options().role !== 'alertdialog' && (ctx.options().closeOnOutsidePress ?? true);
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
      silence = el ? announcePending(ctx.options().pendingAnnouncement) : undefined;
      store.set({ running: el });
    };
    const endSession = () => {
      session++;
      setPending(null);
    };
    const pressTrigger = (event?: Event) => {
      if (!store.get().running) setOpen(!store.get().open, 'trigger-press', event);
    };
    // UI SDK `preferredFocus`: an `[autofocus]` element, and in an alert dialog its first Close part.
    const preferredFocus = (el: HTMLElement) => {
      const auto = el.querySelector<HTMLElement>('[autofocus], [data-autofocus]');
      if (auto && isTabbable(auto)) return auto;
      if (store.get().role !== 'alertdialog') return null;
      return (
        [...closes]
          .filter(close => el.contains(close) && isTabbable(close))
          .sort((a, b) =>
            a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
          )
          .at(0) ?? null
      );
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
      const modal = modalOf(options);
      // Only `true` makes the page inert and locks its scroll; `'trap-focus'` keeps the trap alone.
      const blocking = modal === true;
      const persistent = persistentOf(options.persistentElements, doc);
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
      const returnFocus =
        modal !== false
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
        inside: () => (trigger ? [trigger, ...persistent] : persistent),
        modal: () => modalOf(ctx.options()) === true,
        styleTargets: () => [backdrop, positioner],
        dismissOnEscape: () => ctx.options().closeOnEscape ?? true,
        // UI SDK 139307b4: a non-modal one closes on Escape only while focus is inside it.
        takesEscape: () =>
          modalOf(ctx.options()) !== false ||
          !!ctx.options().escapeWithFocusOutside ||
          own.contains(activeElement(doc)),
        outsidePress: ctx.options().outsidePress ?? 'click',
        dismissOnOutsidePress: () => outsidePress(),
        dismissOnFocusOutside: () => outsidePress(),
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

      const unform = closeOnDialogForm(
        el,
        form => layerOf(form) === own,
        (event, returnValue) => setOpen(false, 'close-press', event, { returnValue }),
      );
      // An element, `null` for the default, or `false` to leave focus where it is.
      const first = (): HTMLElement | null | false => {
        const setting = ctx.options().initialFocus;
        if (setting === 'none') return false;
        if (setting === 'content') return el;
        return focusTarget(setting, el) ?? preferredFocus(el);
      };
      const untrap =
        modal !== false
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
          const to = first();
          if (to !== false && !el.contains(doc.activeElement) && opener() !== 'agent') {
            focusInto(el, to ?? initialFocus(el));
          }
          return;
        }
        if (!blocking) return;
        unlock = lockScroll(doc, el);
        const live = [el, backdrop, positioner, ...persistent].filter(focusable);
        inert = inertOutside(live);
        for (const entry of kept) entry.release = inert.keep(entry.el);
      });

      return () => {
        released = true;
        cancelAnimationFrame(frame);
        unlisten();
        untrap?.();
        unform();
        own.remove();
        unreturn();
        if (layer === own) layer = null;
        inert?.();
        unlock?.();
        if (!store.get().open && el.isConnected) onClose();
        // Focus returns after the close, so a content with focus in it and nothing to animate stays
        // until then, and its blur says where focus went (f128ea6e).
        const release = handOver(
          !store.get().open && returnsFocus() && !parentClosed && el.contains(doc.activeElement),
        );
        if (returnsFocus()) returnFocus?.();
        if (!modal) {
          // After `returnNonModal`'s microtask.
          queueMicrotask(release);
          return;
        }
        if (parentClosed || !returnsFocus()) return;
        // Zag `restoreFocus`: after the close settles, only where focus is safe to take over.
        const visible = keyboard;
        setTimeout(() => {
          const active = doc.activeElement;
          const safe =
            !active || active === doc.body || el.contains(active) || insideActiveTrap(active);
          if (!reopened() && safe) returns.restore({ focusVisible: visible });
          release();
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
      ...overlayOpen<DialogReason>(ctx, setOpen, DIALOG_REASONS),
      settled: presence.settled,
      layer: () => layer,
      bindClose: el => {
        closes.add(el);
        return () => closes.delete(el);
      },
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
          // Removed mid-exit, its exit ends now (UI SDK 69d62871).
          stopExit(el);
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
      props: slotProps<TriggerProps>({
        shortcut: 'string',
        disabled: 'boolean',
        focusableWhenDisabled: 'boolean',
      }),
      attrs: (s, view) => ({
        type: 'button',
        id: view.id('trigger'),
        ...disabledTriggerAttrs(view.props),
        'aria-haspopup': 'dialog',
        'aria-expanded': s.open,
        // Only while the content is in the page (O7).
        'aria-controls': s.open || s.mounted ? view.id('content') : undefined,
        'data-state': state(s.open),
        'aria-keyshortcuts': shortcutAttr(view.props.shortcut, s.apple),
      }),
      press: (ctx, event) => {
        if (!ctx.props.disabled) ctx.api.pressTrigger(event);
      },
      bind: (el, ctx) => {
        const unbind = ctx.api.bindTrigger(el);
        // Its keys press it, so they toggle it too; on the page, a modal dialog pauses them.
        const offShortcut = bindSlotShortcut(el, ctx, event => {
          if (!ctx.props.disabled) ctx.api.pressTrigger(event);
        });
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
        style: s.open && s.modal === true ? undefined : { pointerEvents: 'none' },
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
        'aria-modal': s.modal === true,
        // Only while the title / description part is bound: no dangling reference (O7).
        'aria-labelledby': s.labelled ? view.id('title') : undefined,
        'aria-describedby': s.described ? view.id('description') : undefined,
        'data-state': state(s.open),
        style: s.modal === true ? undefined : { pointerEvents: 'auto' },
      }),
      // Escape closes it before its ancestors hear the key (UI SDK f29cbc41).
      on: { keydown: (event, ctx) => escapeLayer(ctx.el, event) },
      bind: (el, ctx) => {
        // After UI SDK cfd026e5: its fields would submit the form around it.
        if (DEV && el.parentElement?.closest('form')) {
          devWarn(
            'WDS-B041',
            '[behaviors] dialog: The content renders inside a form, so its fields belong to that form and Enter in one can submit it. Render it in a Portal to put it elsewhere.',
          );
        }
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
      bind: (el, ctx) => ctx.api.bindClose(el),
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
