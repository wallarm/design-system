import { DEV, devWarn } from '#dev';
import { createDismissal, type DismissOptions } from '../../behaviors/dismissal';
import { type DismissReason, type Layer, pushLayer } from '../../behaviors/layers';
import { autoPosition, type PositionOptions } from '../../behaviors/position';
import { createReturnFocus } from '../../behaviors/returnFocus';
import { initialApple } from '../../behaviors/shortcut';
import { bindSlotShortcut, partPropsChanged, shortcutAttr } from '../../behaviors/shortcuts';
import { focusInto, initialFocus, isFocusable, tabbables } from '../../behaviors/tabbable';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';
import type { MenuReason } from '../menu/menuPrimitive';
import {
  type CloseOptions,
  contentUpdate,
  keepsFocus,
  type OpenOptions,
  type OpenResult,
  type OverlayState,
  openedBy,
  overlayOpen,
  stopExit,
  trackPresence,
  whileOpen,
} from '../overlay';
import type { SelectReason } from '../select/selectPrimitive';

/**
 * Why it opens or closes. `item-press` / `action-press`: a pick or an action inside closed it (a date picker).
 * @stable
 */
export type PopoverReason =
  | 'trigger-press'
  | 'close-press'
  | 'item-press'
  | 'action-press'
  | 'escape'
  | 'outside-press'
  | 'focus-outside'
  | 'parent-close'
  | 'imperative';

/** @stable */
export interface PopoverOptions extends DismissOptions {
  /** Whether it is open; pass it with `onOpenChange` to control it. */
  open?: boolean;
  /** Whether it starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called once the content has finished animating in (`true`), or out and unmounted (`false`). */
  onOpenChangeComplete?: (open: boolean) => void;
  /** Called before it opens or closes; `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: ChangeDetails<PopoverReason>) => void;
  /** Where the content sits; `autoPosition`'s defaults when not given. */
  positioning?: PositionOptions;
  /** What the content is placed against, instead of the trigger (Zag date picker's control). */
  anchor?: Element | null;
  /** Default true. When false, Escape is still taken, so no layer below closes, as in Ark. */
  closeOnEscape?: boolean;
  /** Default true. Covers focus moving outside too, as Ark's `closeOnInteractOutside` does. */
  closeOnOutsidePress?: boolean;
  /** Focus on a close that gives it back; default: the trigger, else what had focus before. */
  finalFocus?: () => HTMLElement | null;
}

/** @stable */
export type PopoverState = OverlayState & {
  /** Whether a trigger's `aria-keyshortcuts` names Apple keys: the client's, once one binds. */
  apple: boolean;
};

// Moved to `behaviors/tabbable.ts`; re-exported for the menu and select.
export { initialFocus, isFocusable, tabbables };

// The first tabbable element after the trigger that is not in the content.
function afterTrigger(content: HTMLElement, trigger: HTMLElement) {
  const all = tabbables(trigger.ownerDocument.body);
  const index = all.indexOf(trigger);
  if (index === -1) return undefined;
  return all.slice(index + 1).find(el => !content.contains(el));
}

/**
 * A portaled content sits at the end of the page, so Tab moves as if it sat right after its
 * trigger, as Ark's `proxyTabFocus` does: Tab on the trigger goes in, Tab past the last element
 * goes on to what follows the trigger, and Shift+Tab before the first one back to the trigger.
 */
function proxyTab(content: HTMLElement, trigger: () => HTMLElement | null) {
  const doc = content.ownerDocument;
  const onKeyDown = (event: KeyboardEvent) => {
    const from = trigger();
    if (event.key !== 'Tab' || !from) return;
    const stops = tabbables(content);
    const active = doc.activeElement;
    const [first, last] = [stops[0], stops.at(-1)];
    let to: HTMLElement | undefined;
    if (event.shiftKey && (!first || active === first)) to = from;
    else if (!event.shiftKey && active === from) to = first;
    else if (!event.shiftKey && (!last || active === last)) to = afterTrigger(content, from);
    else if (event.shiftKey && active === afterTrigger(content, from)) to = last;
    if (!to) return;
    event.preventDefault();
    to.focus({ preventScroll: true });
  };
  doc.addEventListener('keydown', onKeyDown, true);
  return () => doc.removeEventListener('keydown', onKeyDown, true);
}

/** Zag's `isContextMenuEvent`: a right press, or Control+press on a Mac. */
export const isContextPress = (event: Event) =>
  event instanceof MouseEvent &&
  (event.button === 2 || (event.ctrlKey && event.button === 0 && /Mac/.test(navigator.platform)));

// Ark gives focus back to the trigger on close, unless the press that closed it was a right
// press or landed on something focusable, or focus itself moved out. The menu shares it.

export function restoresFocus(reason: PopoverReason | MenuReason | SelectReason, event?: Event) {
  // A parent closing takes focus with it; the trigger may be leaving too.
  if (reason === 'focus-outside' || reason === 'trigger-press' || reason === 'parent-close') {
    return false;
  }
  if (reason !== 'outside-press' || !(event instanceof MouseEvent)) return true;
  if (isContextPress(event)) return false;
  for (let node = event.target as Node | null; node; node = node.parentNode) {
    if (node instanceof Element && isFocusable(node)) return false;
  }
  return true;
}

/** @stable */
export interface PopoverApi {
  /**
   * Resolves once the content's enter or exit animation has finished; at once when nothing animates.
   * @experimental
   */
  settled(): Promise<void>;
  /** Opens or closes it through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: PopoverReason, event?: Event, close?: CloseOptions): boolean;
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
  open(options?: OpenOptions): Promise<OpenResult<PopoverReason>>;
  /** The payload of the `open()` that opened it, until the close. @experimental */
  payload(): unknown;
  /** The open popover's layer: the logical parent of a popover or tooltip opened from inside it. */
  layer(): Layer | null;
  /** For the parts: each binds its element, and the returned cleanup unbinds it. */
  bindTrigger(el: HTMLElement): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
}

type ContentProps = { parentLayer?: () => Layer | null };
type TriggerProps = {
  /** Keys that press it, like `"mod+k"`, while it's in the page; also its `aria-keyshortcuts`. */
  shortcut?: string;
};

/**
 * Popover: a non-modal dialog that a trigger toggles, dismissed like Ark's (Zag's) popover.
 * @stable
 */
export const popover = definePrimitive({
  name: 'popover',
  state: (options: PopoverOptions): PopoverState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return { open, mounted: open, apple: initialApple() };
  },
  options: {
    onOpenChangeComplete: 'callback',
    positioning: 'value',
    anchor: 'value',
    closeOnEscape: 'boolean',
    closeOnOutsidePress: 'boolean',
    dismissible: 'boolean',
    onDismissAttempt: 'callback',
    finalFocus: 'action',
    open: 'boolean',
  },
  api: (ctx): PopoverApi => {
    const presence = trackPresence(ctx);
    const change = createChange(ctx);
    const { store } = ctx;
    let trigger: HTMLElement | null = null;
    let content: HTMLElement | null = null;
    let layer: Layer | null = null;
    // Whether the close under way gives focus back to the trigger.
    let restore = true;
    const opener = openedBy(ctx);
    const returns = createReturnFocus({
      trigger: () => trigger,
      content: () => content,
      finalFocus: () => ctx.options().finalFocus?.(),
    });
    const setOpen = (
      open: boolean,
      reason: PopoverReason = 'imperative',
      event?: Event,
      close?: CloseOptions,
    ) => {
      // For the state it has or is changing to, like a view writing `open` back, nothing else moves.
      if (open === change.to('open')) return change('open', open, { reason, event, ...close });
      restore =
        open || (restoresFocus(reason, event) && !keepsFocus(content, reason, event, opener()));
      const done = change('open', open, { reason, event, ...close });
      if (!done) restore = true;
      return done;
    };
    const dismissal = createDismissal(ctx.options);
    // A closed one has nothing to refuse. The event stays off the change: an `imperative` one never
    // carries any.
    const dismiss = (event?: Event) =>
      (!store.get().open || dismissal.allows('imperative', event)) && setOpen(false, 'imperative');
    ctx.onConnect(() => {
      let { open } = store.get();
      return store.subscribe(() => {
        const state = store.get();
        if (state.open === open) return;
        open = state.open;
        if (open) returns.opened();
        else returns.closed();
        if (open && !state.mounted) store.set({ mounted: true });
        const back = restore;
        restore = true;
        // A frame later, once the content is in the page or the focus that closed it has moved, as in Ark.
        requestAnimationFrame(() => {
          if (store.get().open !== open) return;
          if (open && content && opener() !== 'agent') {
            focusInto(content, initialFocus(content));
          }
          if (!open && back) returns.restore();
        });
      });
    });
    return {
      setOpen,
      dismiss,
      ...overlayOpen<PopoverReason>(ctx, setOpen),
      settled: presence.settled,
      layer: () => layer,
      bindTrigger: el => {
        trigger = el;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindPositioner: el =>
        whileOpen(store, () => {
          const reference = ctx.options().anchor ?? trigger;
          return reference
            ? autoPosition(reference, el, ctx.options().positioning)
            : () => undefined;
        }),
      bindContent: (el, parent) => {
        presence.see(el);
        content = el;
        const stop = whileOpen(store, () => {
          returns.opened();
          const own = pushLayer({
            preset: 'popover',
            owner: 'popover',
            element: el,
            parent,
            inside: () => (trigger ? [trigger] : []),
            dismissOnEscape: () => ctx.options().closeOnEscape ?? true,
            dismissOnOutsidePress: () => ctx.options().closeOnOutsidePress ?? true,
            dismissOnFocusOutside: () => ctx.options().closeOnOutsidePress ?? true,
            onDismiss: (reason: DismissReason, event) => {
              if (dismissal.allows(reason, event)) setOpen(false, reason, event);
            },
          });
          layer = own;
          // Children that bound first in this commit find their parent only now.
          own.sync();
          const unreturn = returns.bind(own);
          const unproxy = proxyTab(el, () => trigger);
          return () => {
            own.remove();
            unreturn();
            if (layer === own) layer = null;
            unproxy();
          };
        });
        return () => {
          stop();
          stopExit(el);
          if (content === el) content = null;
        };
      },
    };
  },
  agent: {
    actions: { setOpen: (api, open: boolean) => (open ? api.setOpen(true) : api.dismiss()) },
  },
  slots: {
    root: {},
    trigger: {
      props: slotProps<TriggerProps>({ shortcut: 'string' }),
      attrs: (state, view) => ({
        type: 'button',
        id: view.id('trigger'),
        'aria-haspopup': 'dialog',
        'aria-expanded': state.open,
        // Only while the content is in the page, as Ark's trigger.
        'aria-controls': state.open || state.mounted ? view.id('content') : undefined,
        'data-state': state.open ? 'open' : 'closed',
        'aria-keyshortcuts': shortcutAttr(view.props.shortcut, state.apple),
      }),
      press: (ctx, event) => {
        ctx.api.setOpen(!ctx.store.get().open, 'trigger-press', event);
      },
      bind: (el, ctx) => {
        const unbind = ctx.api.bindTrigger(el);
        // Its keys press it, so they toggle it too.
        const offShortcut = bindSlotShortcut(el, ctx, event =>
          ctx.api.setOpen(!ctx.store.get().open, 'trigger-press', event),
        );
        return () => {
          offShortcut();
          unbind();
        };
      },
      update: partPropsChanged,
    },
    positioner: {
      present: state => state.open || state.mounted,
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    content: {
      role: 'dialog',
      props: slotProps<ContentProps>({ parentLayer: true }),
      present: state => state.open || state.mounted,
      attrs: (state, view) => ({
        id: view.id('content'),
        tabIndex: -1,
        'data-state': state.open ? 'open' : 'closed',
        'data-floating-content': '',
      }),
      bind: (el, ctx) => {
        // After UI SDK 349836bd: only a form inside nests. Other fields in a popover belong to the
        // form around it, like any field in place.
        if (DEV && el.querySelector('form') && el.parentElement?.closest('form'))
          devWarn(
            'WDS-B041',
            '[behaviors] popover: The content renders inside a form, which nests forms. Render it in a Portal to put it elsewhere.',
          );
        return ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null);
      },
      update: contentUpdate,
    },
    close: {
      attrs: () => ({ type: 'button' }),
      press: (ctx, event) => {
        ctx.api.setOpen(false, 'close-press', event);
      },
    },
  },
});
