import { type DismissReason, type Layer, pushLayer } from '../../behaviors/layers';
import { autoPosition, type PositionOptions } from '../../behaviors/position';
import { whenExitEnds } from '../../behaviors/presence';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, SlotEventContext, Store } from '../../kernel/types';

export type PopoverReason =
  | 'trigger-press'
  | 'close-press'
  | 'escape'
  | 'outside-press'
  | 'focus-outside'
  | 'imperative';

export interface PopoverOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<PopoverReason>) => void;
  /** Where the content sits; `autoPosition`'s defaults when not given. */
  positioning?: PositionOptions;
  /** Default true. When false, Escape is still taken, so no layer below closes, as in Ark. */
  closeOnEscape?: boolean;
  /** Default true. Covers focus moving outside too, as Ark's `closeOnInteractOutside` does. */
  closeOnOutsidePress?: boolean;
}

export interface PopoverState {
  open: boolean;
  /** The content is in the page: while open, and after a close until its exit animation ends. */
  mounted: boolean;
}

// Zag's (dom-query's) focusable elements; a tabbable one also has no negative tabindex.
const FOCUSABLE =
  "input:not([type='hidden']):not([disabled]), select:not([disabled]), textarea:not([disabled]), " +
  'a[href], button:not([disabled]), [tabindex], iframe, object, embed, area[href], ' +
  "audio[controls], video[controls], [contenteditable]:not([contenteditable='false']), " +
  'details > summary:first-of-type';
const isFocusable = (el: Element): el is HTMLElement =>
  el instanceof HTMLElement &&
  el.matches(FOCUSABLE) &&
  !el.closest('[inert], [hidden]') &&
  (typeof el.checkVisibility !== 'function' || el.checkVisibility());
// ponytail: no roving radio-group rule (one tab stop per radio group); add it when a popover holds one.
const tabbables = (root: ParentNode) =>
  [...root.querySelectorAll(FOCUSABLE)].filter(
    (el): el is HTMLElement => isFocusable(el) && el.tabIndex >= 0,
  );

// Ark's initial focus: an `[autofocus]`/`[data-autofocus]` element, else the first tabbable one, else the content.
const initialFocus = (content: HTMLElement) =>
  content.querySelector<HTMLElement>('[data-autofocus],[autofocus]') ??
  tabbables(content).find(el => !el.hasAttribute('data-no-autofocus')) ??
  content;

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

// Ark gives focus back to the trigger on close, unless the press that closed it was a right
// press or landed on something focusable, or focus itself moved out.
function restoresFocus(reason: PopoverReason, event?: Event) {
  if (reason === 'focus-outside' || reason === 'trigger-press') return false;
  if (reason !== 'outside-press' || !(event instanceof MouseEvent)) return true;
  if (event.button === 2 || (event.ctrlKey && event.button === 0 && /Mac/.test(navigator.platform)))
    return false;
  for (let node = event.target as Node | null; node; node = node.parentNode) {
    if (node instanceof Element && isFocusable(node)) return false;
  }
  return true;
}

export interface PopoverApi {
  /** Opens or closes it through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: PopoverReason, event?: Event): boolean;
  /** The open popover's layer: the logical parent of a popover or tooltip opened from inside it. */
  layer(): Layer | null;
  /** For the parts: each binds its element, and the returned cleanup unbinds it. */
  bindTrigger(el: HTMLElement): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
}

/** Runs `start` while the popover is open; the returned cleanup stops it and listening. */
function whileOpen(store: Store<PopoverState>, start: () => () => void) {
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

/** The pending exit of each leaving content: its cancel. */
const exits = new WeakMap<HTMLElement, () => void>();
const stopExit = (el: HTMLElement) => {
  exits.get(el)?.();
  exits.delete(el);
};

/**
 * After each render, a content that shows `data-state="closed"` stays until its exit animation
 * ends. Read from the DOM: with `open` controlled, the store catches up only after this runs.
 */
function contentUpdate(el: HTMLElement, ctx: SlotEventContext<PopoverState, PopoverApi>) {
  if (el.getAttribute('data-state') !== 'closed') stopExit(el);
  else if (!exits.has(el)) {
    // With nothing animating, `done` runs inside `whenExitEnds`: nothing is left pending.
    let ended = false;
    const cancel = whenExitEnds(el, () => {
      ended = true;
      exits.delete(el);
      ctx.store.set({ mounted: false });
    });
    if (!ended) exits.set(el, cancel);
  }
}

type ContentProps = { parentLayer?: () => Layer | null };

/** Popover: a non-modal dialog that a trigger toggles, dismissed like Ark's (Zag's) popover. */
export const popover = definePrimitive({
  name: 'popover',
  state: (options: PopoverOptions): PopoverState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return { open, mounted: open };
  },
  options: ['positioning', 'closeOnEscape', 'closeOnOutsidePress'],
  api: (ctx): PopoverApi => {
    const change = createChange(ctx);
    const { store } = ctx;
    let trigger: HTMLElement | null = null;
    let content: HTMLElement | null = null;
    let layer: Layer | null = null;
    // Whether the close under way gives focus back to the trigger.
    let restore = true;
    const setOpen = (open: boolean, reason: PopoverReason = 'imperative', event?: Event) => {
      restore = open || restoresFocus(reason, event);
      const done = change('open', open, { reason, event });
      if (!done) restore = true;
      return done;
    };
    ctx.onConnect(() => {
      let { open } = store.get();
      return store.subscribe(() => {
        const state = store.get();
        if (state.open === open) return;
        open = state.open;
        if (open && !state.mounted) store.set({ mounted: true });
        const back = restore;
        restore = true;
        // A frame later, once the content is in the page or the focus that closed it has moved, as in Ark.
        requestAnimationFrame(() => {
          if (store.get().open !== open) return;
          if (open && content) initialFocus(content).focus({ preventScroll: true });
          if (!open && back) trigger?.focus({ preventScroll: true });
        });
      });
    });
    return {
      setOpen,
      layer: () => layer,
      bindTrigger: el => {
        trigger = el;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindPositioner: el =>
        whileOpen(store, () =>
          trigger ? autoPosition(trigger, el, ctx.options().positioning) : () => undefined,
        ),
      bindContent: (el, parent) => {
        content = el;
        const stop = whileOpen(store, () => {
          const own = pushLayer({
            preset: 'popover',
            element: el,
            parent: parent(),
            inside: () => (trigger ? [trigger] : []),
            dismissOnEscape: () => ctx.options().closeOnEscape ?? true,
            dismissOnOutsidePress: () => ctx.options().closeOnOutsidePress ?? true,
            dismissOnFocusOutside: () => ctx.options().closeOnOutsidePress ?? true,
            onDismiss: (reason: DismissReason, event) => setOpen(false, reason, event),
          });
          layer = own;
          const unproxy = proxyTab(el, () => trigger);
          return () => {
            own.remove();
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
  slots: {
    root: {},
    trigger: {
      attrs: (state, view) => ({
        type: 'button',
        id: view.id('trigger'),
        'aria-haspopup': 'dialog',
        'aria-expanded': state.open,
        // Only while the content is in the page, as Ark's trigger.
        'aria-controls': state.open || state.mounted ? view.id('content') : undefined,
        'data-state': state.open ? 'open' : 'closed',
      }),
      press: (ctx, event) => {
        ctx.api.setOpen(!ctx.store.get().open, 'trigger-press', event);
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el),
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
      bind: (el, ctx) => ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null),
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
