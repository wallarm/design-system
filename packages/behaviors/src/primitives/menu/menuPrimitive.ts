// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type DismissReason, type Layer, pushLayer } from '../../behaviors/layers';
import { autoPosition, type PositionOptions } from '../../behaviors/position';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';
import { createTypeahead, isTypeaheadKey, labelOf } from '../../text/typeahead';
import { contentUpdate, type OverlayState, stopExit, whileOpen } from '../overlay';
import { restoresFocus, tabbables } from '../popover/popoverPrimitive';

export type MenuReason =
  | 'trigger-press'
  | 'trigger-key'
  | 'context-menu'
  | 'item-select'
  | 'escape'
  | 'outside-press'
  | 'focus-outside'
  | 'trigger-hover'
  | 'pointer-leave'
  | 'submenu-switch'
  | 'arrow-left'
  | 'parent-close'
  | 'imperative';

export type MenuHighlightReason = 'pointer' | 'keyboard' | 'typeahead' | 'imperative';

export interface MenuOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<MenuReason>) => void;
  /** Where the content sits; `autoPosition`'s defaults when not given. */
  positioning?: PositionOptions;
  /** A point to open at instead of the trigger, like a context menu's pointer. */
  anchorPoint?: { x: number; y: number } | null;
  highlightedValue?: string | null;
  defaultHighlightedValue?: string | null;
  onHighlightChange?: (value: string | null, details: ChangeDetails<MenuHighlightReason>) => void;
  /** Default true. An item's own `closeOnSelect` wins. */
  closeOnSelect?: boolean;
  /** Default true; covers outside press and focus outside. */
  closeOnInteractOutside?: boolean;
  /** Whether arrows wrap past either end. Default false, as in Ark. */
  loop?: boolean;
  /** An item was selected; `details.cancel()` keeps the menu open. */
  onSelect?: (value: string, details: ChangeDetails<'item-select'>) => void;
  /** Set by a nested Root from MenuParentContext; Task 5. */
  parent?: MenuApi | null;
}

export interface MenuState extends OverlayState {
  highlighted: string | null;
}

export interface MenuApi {
  /** Opens or closes it through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: MenuReason, event?: Event): boolean;
  highlight(value: string | null, reason?: MenuHighlightReason): void;
  /** The open menu's layer: the logical parent of a popup opened from inside it. */
  layer(): Layer | null;
  /** Closes this menu and every ancestor; used by item selection. */
  closeChain(reason: MenuReason, event?: Event): void;
}

/** What the parts reach besides `MenuApi`; not published from the root. */
export interface MenuInternals extends MenuApi {
  select(value: string, event?: Event): void;
  /** Opens from the keyboard with the first or last item highlighted. */
  openOn(at: 'first' | 'last', event: Event): void;
  keydown(event: KeyboardEvent, content: HTMLElement): void;
  bindTrigger(el: HTMLElement): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
  registerItem(key: string, el: HTMLElement, props: () => ItemProps): () => void;
}

type ItemProps = {
  value: string;
  disabled?: boolean;
  /** What typeahead matches; the item's text when not given. */
  valueText?: string;
  closeOnSelect?: boolean;
  onSelect?: (details: ChangeDetails<'item-select'>) => void;
};
const itemProps = slotProps<ItemProps>({
  value: true,
  disabled: true,
  valueText: true,
  closeOnSelect: true,
  onSelect: true,
});
type ContentProps = { parentLayer?: () => Layer | null };

const present = (flag: unknown) => (flag ? '' : undefined);

function changeDetails<R extends string>(reason: R, event?: Event): ChangeDetails<R> {
  let canceled = false;
  return {
    reason,
    event,
    cancel() {
      canceled = true;
    },
    get canceled() {
      return canceled;
    },
  };
}

// Keys an editable field in the content keeps for typing and its caret; ArrowUp/Down still move.
const FIELD_KEYS = new Set([' ', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);
const isField = (el: EventTarget | null) =>
  el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;

/**
 * Menu: a menu button's popup. Focus stays on the content and `aria-activedescendant` names the
 * highlighted item, as in Ark (Zag); dismissed like the popover; not modal, but Tab is kept inside.
 */
export const menu = definePrimitive({
  name: 'menu',
  state: (options: MenuOptions): MenuState => {
    const open = options.open ?? options.defaultOpen ?? false;
    const highlighted = options.highlightedValue ?? options.defaultHighlightedValue ?? null;
    return { open, mounted: open, highlighted };
  },
  sync: options =>
    options.highlightedValue === undefined ? {} : { highlighted: options.highlightedValue },
  controlled: ['open'],
  options: [
    'positioning',
    'anchorPoint',
    'highlightedValue',
    'defaultHighlightedValue',
    'onHighlightChange',
    'closeOnSelect',
    'closeOnInteractOutside',
    'loop',
    'onSelect',
    'parent',
  ],
  api: (ctx): MenuInternals => {
    const change = createChange(ctx);
    const { store, options } = ctx;
    let trigger: HTMLElement | null = null;
    let content: HTMLElement | null = null;
    let layer: Layer | null = null;
    const items = new Map<string, { el: HTMLElement; props: () => ItemProps }>();
    const typeahead = createTypeahead(350);
    // Whether the close under way gives focus back to the trigger.
    let restore = true;
    // The item a keyboard open highlights once the items are in the page.
    let pending: 'first' | 'last' | null = null;

    // Enabled items in document order, as `rovingFocus` orders them.
    const enabled = () =>
      [...items]
        .filter(([, item]) => item.el.isConnected && !item.props().disabled)
        .sort(([, { el: a }], [, { el: b }]) =>
          a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
        );

    const highlight = (value: string | null, reason: MenuHighlightReason = 'imperative') => {
      if (store.get().highlighted === value) return;
      const details = changeDetails(reason);
      options().onHighlightChange?.(value, details);
      if (!details.canceled && options().highlightedValue === undefined) {
        store.set({ highlighted: value });
      }
    };

    const setOpen = (open: boolean, reason: MenuReason = 'imperative', event?: Event) => {
      restore = open || restoresFocus(reason, event);
      const done = change('open', open, { reason, event });
      if (!done) restore = true;
      return done;
    };

    const closeChain = (reason: MenuReason, event?: Event) => {
      setOpen(false, reason, event);
      options().parent?.closeChain(reason, event);
    };

    const select = (value: string, event?: Event) => {
      const item = items.get(value)?.props();
      if (!item || item.disabled) return;
      const details = changeDetails('item-select' as const, event);
      item.onSelect?.(details);
      options().onSelect?.(value, details);
      if (!details.canceled && (item.closeOnSelect ?? options().closeOnSelect ?? true)) {
        closeChain('item-select', event);
      }
    };

    // Ported from UI SDK's `onKeyDown` (menu-api.ts), on an active descendant instead of item focus.
    const keydown = (event: KeyboardEvent, el: HTMLElement) => {
      const target = event.target as HTMLElement;
      // Keys from a submenu bubble through its parent's content. Only the owner handles them.
      if (target !== el && target.closest('[role="menu"]') !== el) return;
      if (event.key === 'Tab') {
        // Zag's `isValidTabEvent`: Tab moves between tabbables, but never out of the content.
        const stops = tabbables(el);
        const active = el.ownerDocument.activeElement;
        if (!stops.length || active === stops[event.shiftKey ? 0 : stops.length - 1]) {
          event.preventDefault();
        }
        return;
      }
      if (isField(target) && FIELD_KEYS.has(event.key)) return;
      const list = enabled();
      const index = list.findIndex(([key]) => key === store.get().highlighted);
      const move = (next: number) => {
        event.preventDefault();
        if (!list.length) return;
        const at = options().loop
          ? (next + list.length) % list.length
          : Math.max(0, Math.min(list.length - 1, next));
        highlight(list[at]?.[0] ?? null, 'keyboard');
      };
      switch (event.key) {
        case 'ArrowDown':
          return move(index === -1 ? 0 : index + 1);
        case 'ArrowUp':
          return move(index === -1 ? list.length - 1 : index - 1);
        case 'Home':
          return move(0);
        case 'End':
          return move(list.length - 1);
        case 'Enter':
          event.preventDefault();
          return select(store.get().highlighted ?? '', event);
        default:
          break;
      }
      if (isField(target) || !isTypeaheadKey(event)) return;
      // Space continues a search under way; otherwise it activates, as Enter.
      if (event.key === ' ' && !typeahead.active()) {
        event.preventDefault();
        return select(store.get().highlighted ?? '', event);
      }
      event.preventDefault();
      const labels = list.map(([, item]) => item.props().valueText ?? labelOf(item.el));
      const found = typeahead(event.key, labels, index);
      if (found !== -1) highlight(list[found]?.[0] ?? null, 'typeahead');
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
        if (!open) {
          pending = null;
          typeahead.reset();
          highlight(null);
        }
        // A frame later, once the content and its items are in the page, as in Ark.
        requestAnimationFrame(() => {
          if (store.get().open !== open) return;
          if (!open) {
            if (back) trigger?.focus({ preventScroll: true });
            return;
          }
          content?.focus({ preventScroll: true });
          const list = enabled();
          const first = pending === 'first' ? list[0] : pending === 'last' ? list.at(-1) : null;
          pending = null;
          if (first) highlight(first[0], 'keyboard');
        });
      });
    });

    return {
      setOpen,
      highlight,
      layer: () => layer,
      closeChain,
      select,
      keydown,
      openOn: (at, event) => {
        pending = at;
        if (!setOpen(true, 'trigger-key', event)) pending = null;
      },
      bindTrigger: el => {
        trigger = el;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindPositioner: el =>
        whileOpen(store, () => {
          const point = options().anchorPoint;
          const reference = point
            ? {
                getBoundingClientRect: () => ({
                  ...{ x: point.x, y: point.y, left: point.x, top: point.y },
                  ...{ right: point.x, bottom: point.y, width: 0, height: 0 },
                }),
                contextElement: trigger ?? undefined,
              }
            : trigger;
          return reference ? autoPosition(reference, el, options().positioning) : () => undefined;
        }),
      bindContent: (el, parent) => {
        content = el;
        const stop = whileOpen(store, () => {
          const own = pushLayer({
            preset: 'popover',
            element: el,
            parent: parent(),
            inside: () => (trigger ? [trigger] : []),
            dismissOnOutsidePress: () => options().closeOnInteractOutside ?? true,
            dismissOnFocusOutside: () => options().closeOnInteractOutside ?? true,
            onDismiss: (reason: DismissReason, event) => setOpen(false, reason, event),
          });
          layer = own;
          return () => {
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
      registerItem: (key, el, props) => {
        const entry = { el, props };
        items.set(key, entry);
        return () => {
          if (items.get(key) === entry) items.delete(key);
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
        'aria-haspopup': 'menu',
        'aria-expanded': state.open,
        // Only while the content is in the page, as Ark's trigger.
        'aria-controls': state.open || state.mounted ? view.id('content') : undefined,
        'data-state': state.open ? 'open' : 'closed',
      }),
      press: (ctx, event) => {
        ctx.api.setOpen(!ctx.store.get().open, 'trigger-press', event);
      },
      on: {
        // Enter, Space and ArrowDown open on the first item, ArrowUp on the last, as in Ark.
        keydown: (event, ctx) => {
          const at = event.key === 'ArrowUp' ? 'last' : 'first';
          if (!['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) return;
          event.preventDefault();
          ctx.api.openOn(at, event);
        },
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    positioner: {
      present: state => state.open || state.mounted,
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    content: {
      role: 'menu',
      props: slotProps<ContentProps>({ parentLayer: true }),
      present: state => state.open || state.mounted,
      attrs: (state, view) => ({
        id: view.id('content'),
        tabIndex: -1,
        'aria-labelledby': view.id('trigger'),
        'aria-activedescendant':
          state.highlighted === null ? undefined : view.id('item', state.highlighted),
        'data-state': state.open ? 'open' : 'closed',
        'data-floating-content': '',
      }),
      on: {
        keydown: (event, ctx) => ctx.api.keydown(event, ctx.el),
      },
      bind: (el, ctx) => ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null),
      update: contentUpdate,
    },
    item: {
      role: 'menuitem',
      focus: 'active-descendant',
      props: itemProps,
      attrs: (state, view) => ({
        id: view.id('item', view.props.value),
        'aria-disabled': view.props.disabled ? 'true' : undefined,
        'data-disabled': present(view.props.disabled),
        'data-highlighted': present(state.highlighted === view.props.value),
        'data-value': view.props.value,
      }),
      on: {
        pointermove: (event, ctx) => {
          const { value, disabled } = ctx.props;
          if (event.pointerType !== 'mouse' || disabled) return;
          ctx.api.highlight(value, 'pointer');
        },
        // Leaving an item clears the highlight; the next item's move takes it, as in Zag.
        pointerleave: (event, ctx) => {
          if (event.pointerType !== 'mouse' || ctx.props.disabled) return;
          if (ctx.store.get().highlighted === ctx.props.value) ctx.api.highlight(null, 'pointer');
        },
        click: (event, ctx) => ctx.api.select(ctx.props.value, event),
      },
      bind: (el, ctx) => ctx.api.registerItem(ctx.props.value, el, () => ctx.props),
    },
    'item-group': {
      role: 'group',
      // ponytail: always names its label, mounted or not; track mounted labels as Listbox does if a group goes unlabelled.
      attrs: (_state, view) => ({ 'aria-labelledby': view.id('item-group-label', view.key) }),
    },
    'item-group-label': {
      attrs: (_state, view) => ({ id: view.id('item-group-label', view.key) }),
    },
    separator: {
      role: 'separator',
    },
  },
});
