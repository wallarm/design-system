// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Order, enabled steps and typeahead come from the shared listbox engine (L1-18, R334); the
// menu's own `highlight` stays the only writer. `modal`, `tab`, `onAction` with its pending item,
// the trigger payload and the `window-blur` / `anchor-hidden` closes are from UI SDK c0159a7b
// (`components/menu/menu.ts`, `foundation/popups/popup-behavior.ts`).

import {
  type ActionDetails,
  announcePending,
  isPromise,
  runAction,
} from '../../behaviors/core/action';
import { createReturnFocus } from '../../behaviors/focus-and-keys/returnFocus';
import { initialApple } from '../../behaviors/focus-and-keys/shortcut';
import {
  bindSlotShortcut,
  partPropsChanged,
  shortcutAttr,
} from '../../behaviors/focus-and-keys/shortcuts';
import { focusInto } from '../../behaviors/focus-and-keys/tabbable';
import { scrollToItem } from '../../behaviors/lists/scrollToItem';
import { bindHold } from '../../behaviors/moving-and-resizing/hold';
import {
  escapeLayer,
  type Layer,
  type LayerDismissReason,
  pushLayer,
} from '../../behaviors/popups-and-layers/layers';
import { inertOutside, lockScroll } from '../../behaviors/popups-and-layers/modal';
import {
  autoPosition,
  type PositionOptions,
  type VirtualReference,
} from '../../behaviors/popups-and-layers/position';
import { createSafeArea } from '../../behaviors/popups-and-layers/safeArea';
import { createListboxEngine, type Listbox, noFiltering } from '../../collections/listboxEngine';
import { changeDetails } from '../../kernel/changeDetails';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { isComposing } from '../../kernel/events';
import { slotId } from '../../kernel/ids';
import { viewOf } from '../../kernel/narrow';
import type { EventOf } from '../../kernel/reasons';
import { clickForKey, withCause } from '../../kernel/source';
import type { ChangeDetails, SlotDefinition, SlotProps } from '../../kernel/types';
import { reportChange } from '../../kernel/watchers';
import { isTypeaheadKey } from '../../text/typeahead';
import {
  type CloseOptions,
  closeOnWindowBlur,
  contentUpdate,
  holdExit,
  isActiveTrigger,
  keepsFocus,
  type OnPayloadChange,
  type OpenOptions,
  type OpenResult,
  type OverlayState,
  openedBy,
  overlayOpen,
  overlayTriggers,
  stopExit,
  trackPresence,
  whileOpen,
  whileOpenFor,
} from '../overlay/overlay';
import {
  initialFocus,
  isContextPress,
  restoresFocus,
  tabbables,
} from '../popover/popoverPrimitive';

/**
 * UI SDK's words: a context trigger's open, and arrow keys that open, are `trigger-press`; ArrowLeft
 * closing a submenu is `escape-key`.
 * @stable
 */
export type MenuReason =
  | 'trigger-press'
  | 'item-press'
  | 'escape-key'
  /** Android's back gesture. */
  | 'back'
  | 'outside-press'
  | 'focus-out'
  | 'trigger-hover'
  | 'submenu-switch'
  | 'parent-close'
  /** The window lost focus, like a click into an iframe; a root menu closes. */
  | 'window-blur'
  /** Its trigger stopped rendering while it was open. */
  | 'anchor-hidden'
  | 'imperative';

// Every reason an open can close with, so `open()` resolves with one of them.
const MENU_REASONS = {
  'trigger-press': 0,
  'item-press': 0,
  'escape-key': 0,
  back: 0,
  'outside-press': 0,
  'focus-out': 0,
  'trigger-hover': 0,
  'submenu-switch': 0,
  'parent-close': 0,
  'window-blur': 0,
  'anchor-hidden': 0,
  imperative: 0,
} satisfies Record<MenuReason, 0>;

/**
 * `item-hover` and `list-navigation` (arrows and typeahead) as UI SDK's; ours: `close`, the menu
 * closed, so the highlight went with it.
 * @stable
 */
export type MenuHighlightReason = 'item-hover' | 'list-navigation' | 'close' | 'imperative';

/** @experimental */
export interface MenuOptions {
  /** Whether it is open; pass it with `onOpenChange` to control it. */
  open?: boolean;
  /** Whether it starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called once the content has finished animating in (`true`), or out and unmounted (`false`). */
  onOpenChangeComplete?: (open: boolean) => void;
  /** Called before it opens or closes; `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: ChangeDetails<MenuReason>) => void;
  /** Where the content sits; `autoPosition`'s defaults when not given. */
  positioning?: PositionOptions;
  /**
   * A point to open at instead of the trigger. `positioning.gutter` still applies there, as in Ark
   * (measured: the DS gutter 4 puts the content 4 px below the point).
   */
  anchorPoint?: MenuPoint | null;
  /**
   * What the content is placed against instead of the trigger: an element or a virtual rect (Zag's
   * `getAnchorRect`, a FilterInput chip). A point (`anchorPoint`, a context press) still wins.
   */
  anchor?: Element | VirtualReference | null;
  /** The highlighted item; pass it with `onHighlightChange` to control it. */
  highlightedValue?: string | null;
  /** The item highlighted first, uncontrolled. */
  defaultHighlightedValue?: string | null;
  /** Called before the highlight moves; `details.cancel()` keeps it. */
  onHighlightChange?: (value: string | null, details: ChangeDetails<MenuHighlightReason>) => void;
  /**
   * Default true; covers plain items only. An item's own `closeOnSelect` wins, and checkbox and
   * radio items stay open unless theirs says otherwise (measured on the DS).
   */
  closeOnSelect?: boolean;
  /** Default true; covers outside press and focus outside. */
  closeOnInteractOutside?: boolean;
  /**
   * Focus on a close that gives it back; default: the trigger, else what had focus before. Opened
   * at a point (a context trigger, `anchorPoint`), a close gives focus back only when this is given.
   */
  finalFocus?: () => HTMLElement | null;
  /** Whether arrows wrap past either end. Default false, as in Ark. */
  loop?: boolean;
  /**
   * An item was selected; `details.cancel()` keeps the menu open. Returning a Promise (as an
   * item's own `onSelect` may) keeps it open with the item pending until it settles, as `onAction`.
   */
  onSelect?: (value: string, details: ChangeDetails<'item-press'>) => unknown;
  /**
   * Runs for every plain item, in submenus too, with its value (UI SDK's). Return a Promise to mark
   * the item pending until it settles: `data-pending`, `aria-busy` and `aria-disabled`, the menu
   * stays open and choosing it again waits. It closes once the Promise resolves; a rejection keeps
   * it open with the reason in the state's `errors[value]` until the next try.
   */
  onAction?: (value: string, details: { event?: Event } & ActionDetails) => unknown;
  /**
   * What screen readers hear once an item has been pending for a second. Set it in the page's
   * language; `''` says nothing. Default `'Loading'`.
   */
  pendingAnnouncement?: string;
  /**
   * How it holds the page (UI SDK's). Default `'pointer'`: an outside press only closes it, and
   * never reaches what it hit. `true`: also makes the rest of the page inert, locks scroll and keeps
   * Tab inside. `false`: an outside press closes it and reaches what it hit, as Ark's.
   */
  modal?: boolean | 'pointer';
  /**
   * What Tab does (UI SDK's). Default `'close'`: it closes the menu and focus moves on from the
   * trigger, as a native menu. `'trap'`: Tab stays in the content, as Ark's; a `modal: true` menu traps.
   */
  tab?: 'close' | 'trap';
  /**
   * Called when the payload the content shows changes: a trigger with its `payload` opens it, or
   * takes the open menu over (no `onOpenChange` then), or `open({ payload })` replaces it.
   * `details.cancel()` keeps the previous one. A submenu has none of its own.
   */
  onPayloadChange?: OnPayloadChange;
  /**
   * The menu this one is a submenu of. A Root inside a menu's Content gets it from
   * `MenuParentContext`; its layer then nests in the parent's, and its TriggerItem is the parent's item.
   * @internal Only a menu's own api fits here; never set it by hand.
   */
  parent?: MenuInternals | null;
}

/** @experimental */
export type MenuPoint = { x: number; y: number };

/** @experimental */
export interface MenuState extends OverlayState {
  highlighted: string | null;
  /** Where a ContextTrigger opened it, until it closes. */
  contextPoint: MenuPoint | null;
  /**
   * @internal Uncontrolled checkbox and radio-group values, kept here since the content unmounts
   * on close.
   */
  kept: Record<string, boolean | string>;
  /** @internal Keys of the groups whose label is mounted. */
  labelled: string[];
  /** Whether `aria-keyshortcuts` names Apple keys: the client's, once a part with keys binds. */
  apple: boolean;
  /** The key (`value`) of the trigger it is open for; null for a keyless one. */
  trigger: string | null;
  /** The items whose `onSelect` or `onAction` Promise is running. */
  pending: string[];
  /** Why each item's last action failed, until it runs again. */
  errors: Record<string, unknown>;
}

/** @experimental */
export interface MenuApi {
  /**
   * Resolves once the content's enter or exit animation has finished; at once when nothing animates.
   * @experimental
   */
  settled(): Promise<void>;
  /** Opens or closes it through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: MenuReason, event?: Event, close?: CloseOptions): boolean;
  /**
   * Opens it with `imperative` and resolves at the next close with its reason, source and
   * `returnValue`; `payload` is `payload()` until then.
   * @experimental
   */
  open(options?: OpenOptions): Promise<OpenResult<MenuReason>>;
  /** The payload of the `open()` that opened it, until the close. @experimental */
  payload(): unknown;
  highlight(value: string | null, reason?: MenuHighlightReason): void;
  /** The open menu's layer: the logical parent of a popup opened from inside it. */
  layer(): Layer | null;
  /** Closes this menu and every ancestor; used by item selection. */
  closeChain(reason: MenuReason, event?: Event): void;
}

/** What the parts reach besides `MenuApi`; not published from the root. */
export interface MenuInternals extends MenuApi {
  /** The listbox engine behind the keys' order, steps and typeahead (R334). @internal */
  listbox: Listbox;
  select(value: string, event?: MouseEvent | KeyboardEvent): void;
  /**
   * An agent's change to a mounted checkbox or radio item: its `onCheckedChange`, without
   * `onSelect` and without closing. Reason `item-press`, the item's own (R255). Throws for a key
   * that is no option on the page; false when disabled or canceled.
   */
  setChecked(value: string, checked: boolean): boolean;
  /** Opens from the keyboard with the first or last item highlighted; `from` is a trigger's. */
  openOn(at: 'first' | 'last', event?: EventOf<'trigger-press'>, from?: MenuTriggerFrom): void;
  /** A press on a trigger: opens for it, closes when open for it, or takes the open menu over. */
  pressTrigger(event?: EventOf<'trigger-press'>, from?: MenuTriggerFrom): void;
  /** The options of the root menu: a submenu's items run its `onAction`. */
  rootOptions(): MenuOptions;
  /** Focuses the root menu's trigger, or its context trigger; a Tab that closes moves on from it. */
  focusTrigger(): void;
  keydown(event: KeyboardEvent, content: HTMLElement): void;
  bindTrigger(el: HTMLElement, key?: string): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
  bindContextTrigger(el: HTMLElement): () => void;
  /** A `contextmenu` event on the context trigger: opens with its corner at the pointer. */
  contextMenu(event: MouseEvent): void;
  /** A key on the context trigger: Shift+F10 or the menu key opens it under `area`, first item highlighted. */
  contextKey(event: KeyboardEvent, area: HTMLElement): void;
  registerItem(key: string, el: HTMLElement, props: () => Registered): () => void;
  keep: (key: string, value: boolean | string) => void;
  /** This menu's key among its parent's items: its TriggerItem's value. */
  readonly key: string;
  isOpen(): boolean;
  /** Its parent opened or closed: Escape is its own again (UI SDK 16bca200). */
  forgetEscape(): void;
  /** The id of this menu's item `key`, which its `aria-activedescendant` names. */
  itemId(key: string): string;
  /** A submenu's TriggerItem id, which is its parent's item id. */
  triggerItemId(): string | undefined;
  /** Registers a submenu; the returned cleanup removes it. */
  adopt(child: MenuInternals): () => void;
  /** The open submenu, except the one keyed `except`. */
  openChild(except?: string): MenuInternals | undefined;
  /**
   * A pointer move on item `value`. An open submenu whose safe area holds the pointer keeps it (false);
   * otherwise it closes at once and the item takes the highlight (true). `onRest` runs if it rests.
   */
  hoverItem(value: string, event: PointerEvent, onRest?: () => void): boolean;
  /** Whether this submenu's safe area holds the pointer. */
  holds(point: MenuPoint, onRest: () => void): boolean;
  /** Runs `fn` now and on each store change; the returned cleanup stops it. */
  watch(fn: (state: MenuState) => void): () => void;
  focusContent(): void;
  bindTriggerItem(el: HTMLElement, props: () => TriggerItemProps): () => void;
  hoverTrigger(event: PointerEvent): void;
  leaveTrigger(event: PointerEvent): void;
  enterContent(): void;
}

type ItemProps = {
  value: string;
  disabled?: boolean;
  /** What typeahead matches; the item's text when not given. */
  valueText?: string;
  /** Default true for a plain item (or the root's); false for a checkbox or radio item, as in the DS. */
  closeOnSelect?: boolean;
  onSelect?: (details: ChangeDetails<'item-press'>) => void;
  /** Keys that select it, like `"mod+d"`, while its menu is open; also its `aria-keyshortcuts`. */
  shortcut?: string;
};
const itemKeys = {
  value: true,
  disabled: true,
  valueText: true,
  closeOnSelect: true,
  onSelect: true,
  shortcut: 'string',
} as const;
/** A checkbox or radio item: the parent owns `checked`; selecting asks `onCheckedChange`. */
type OptionProps = ItemProps & {
  checked: boolean;
  /**
   * Its own details, not the ones `onSelect` gets: the parent owns `checked`, so `cancel()` here
   * vetoes nothing and must not keep the menu open.
   */
  onCheckedChange?: (checked: boolean, details: ChangeDetails<'item-press'>) => void;
};
type OptionType = 'checkbox' | 'radio';
type TriggerItemProps = { disabled?: boolean; valueText?: string };
type Registered = ItemProps &
  Partial<OptionProps> & {
    type?: OptionType;
    /** The submenu a TriggerItem opens. */
    submenu?: MenuInternals;
  };
type ContentProps = { parentLayer?: () => Layer | null };
type TriggerProps = {
  /** Keys that open it on its first item, like `"mod+m"`, or close it; also its `aria-keyshortcuts`. */
  shortcut?: string;
  /** Its key among the menu's triggers, like a table row's id. */
  value?: string;
  /** What the content shows while this trigger has it open (`api.payload()`). */
  payload?: unknown;
};

/**
 * A trigger part's key and payload, which the menu's trigger handlers take.
 * @experimental
 */
export interface MenuTriggerFrom {
  key?: string;
  payload?: unknown;
}
const triggerFrom = (ctx: { key: string | undefined; props: TriggerProps }): MenuTriggerFrom => ({
  key: ctx.key,
  payload: ctx.props.payload,
});

const present = (flag: unknown) => (flag ? '' : undefined);

// Zag's `waitForLongPress`: a touch or pen held this long opens a context menu (`bindHold`).
const LONG_PRESS = 700;
// Zag's `waitForOpenDelay` and `waitForCloseDelay` for a submenu's trigger item (measured).
const OPEN_DELAY = 200;
const CLOSE_DELAY = 100;
const within = (el: Element | null, event: Event) =>
  Boolean(el && event.target instanceof Node && el.contains(event.target));

// Keys an editable field in the content keeps for typing and its caret; ArrowUp/Down still move.
const FIELD_KEYS = new Set([' ', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);
const MENU_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'Enter',
  ' ',
]);
const isField = (el: EventTarget | null) =>
  el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;

type MenuSlot<P> = SlotDefinition<MenuState, MenuInternals, unknown, P>;

// The item slots typed by their own props, so each part takes only its own. An option's `checked`
// is required, which the shared slot's props can't say: it keeps the option's own list.
const plainItemSlot = (props: SlotProps<ItemProps>): MenuSlot<ItemProps> =>
  itemSlot('menuitem', props);
const optionSlot = (
  role: 'menuitemcheckbox' | 'menuitemradio',
  props: SlotProps<OptionProps>,
  type: OptionType,
): MenuSlot<OptionProps> => ({ ...itemSlot(role, props, type), props });

/** A plain item, or with `type` a checkbox or radio one: `aria-checked` and `data-state` from `checked`. */
function itemSlot(
  role: 'menuitem' | 'menuitemcheckbox' | 'menuitemradio',
  props: SlotProps<Registered>,
  type?: OptionType,
): MenuSlot<Registered> {
  // Plain, checkbox and radio items share it, so their props read through the widest shape.
  const own = (view: { props: Registered }) => view.props;
  return {
    role,
    focus: 'active-descendant',
    props,
    attrs: (state, view) => {
      const { value, disabled, checked } = own(view);
      const pending = state.pending.includes(value);
      return {
        id: view.id('item', value),
        'aria-disabled': disabled || pending ? 'true' : undefined,
        'aria-busy': pending ? 'true' : undefined,
        'data-pending': present(pending),
        'aria-checked': type ? Boolean(checked) : undefined,
        'data-state': type ? (checked ? 'checked' : 'unchecked') : undefined,
        'data-disabled': present(disabled),
        'data-highlighted': present(state.highlighted === value),
        'data-value': value,
        'aria-keyshortcuts': shortcutAttr(own(view).shortcut, state.apple),
      };
    },
    reads: (state, view) =>
      `${state.highlighted === own(view).value},${state.apple},${state.pending.includes(own(view).value)}`,
    on: {
      pointermove: (event, ctx) => {
        const { value, disabled } = own(ctx);
        if (event.pointerType !== 'mouse' || disabled) return;
        ctx.api.hoverItem(value, event);
      },
      // Leaving an item clears the highlight; the next item's move takes it, as in Zag.
      pointerleave: (event, ctx) => {
        const { value, disabled } = own(ctx);
        if (event.pointerType !== 'mouse' || disabled) return;
        if (ctx.store.get().highlighted === value) ctx.api.highlight(null, 'item-hover');
      },
      click: (event, ctx) => ctx.api.select(own(ctx).value, event),
    },
    bind: (el, ctx) => {
      const unregister = ctx.api.registerItem(own(ctx).value, el, () => ({ ...own(ctx), type }));
      // Its keys select it while its menu is open: the item's layer is the menu's content.
      const offShortcut = bindSlotShortcut(el, ctx, event => ctx.api.select(own(ctx).value, event));
      return () => {
        offShortcut();
        unregister();
      };
    },
    update: partPropsChanged,
  };
}

/**
 * Menu: a menu button's popup. Focus stays on the content and `aria-activedescendant` names the
 * highlighted item, as in Ark (Zag); dismissed like the popover; not modal, but Tab is kept inside.
 * A `ContextTrigger` area opens it at the pointer on a right click or long press, and under the area
 * on Shift+F10 or the menu key. It has no role or tab stop of its own, as Ark's: give it a `role`
 * and `tabIndex={0}`, or keys reach it only from a focusable element inside. Focus returns on close
 * only to `finalFocus`.
 * @experimental
 */
export const menu = definePrimitive({
  name: 'menu',
  state: (options: MenuOptions): MenuState => {
    const open = options.open ?? options.defaultOpen ?? false;
    const highlighted = options.highlightedValue ?? options.defaultHighlightedValue ?? null;
    return {
      open,
      mounted: open,
      highlighted,
      contextPoint: null,
      kept: {},
      labelled: [],
      apple: initialApple(),
      trigger: null,
      pending: [],
      errors: {},
    };
  },
  sync: options =>
    options.highlightedValue === undefined ? {} : { highlighted: options.highlightedValue },
  controlled: ['open'],
  options: {
    onOpenChangeComplete: 'callback',
    positioning: 'value',
    anchorPoint: 'value',
    anchor: 'value',
    highlightedValue: 'string',
    defaultHighlightedValue: 'string',
    onHighlightChange: 'callback',
    closeOnSelect: 'boolean',
    closeOnInteractOutside: 'boolean',
    finalFocus: 'action',
    loop: 'boolean',
    onSelect: 'callback',
    onAction: 'action',
    pendingAnnouncement: 'string',
    modal: 'value',
    tab: 'string',
    onPayloadChange: 'callback',
    parent: 'value',
    open: 'boolean',
  },
  api: (ctx): MenuInternals => {
    const presence = trackPresence(ctx);
    const change = createChange(ctx);
    const { store, options } = ctx;
    const triggers = overlayTriggers(store);
    const trigger = triggers.active;
    let content: HTMLElement | null = null;
    let layer: Layer | null = null;
    const items = new Map<string, { el: HTMLElement; props: () => Registered }>();
    // Whether the close under way gives focus back to the trigger.
    let restore = true;
    const opener = openedBy(ctx);
    const handOver = holdExit(store);
    const returns = createReturnFocus({
      trigger,
      content: () => content,
      finalFocus: () => options().finalFocus?.(),
    });
    // The item a keyboard open highlights once the items are in the page.
    let pending: 'first' | 'last' | null = null;
    // While a context trigger opens it, so the open keeps the point it set.
    let contextOpening = false;
    // A `modal: true` root menu's inert page, while open.
    let inert: ReturnType<typeof inertOutside> | null = null;
    const isModal = () => !parentMenu() && options().modal === true;
    let contextTrigger: HTMLElement | null = null;
    // Submenus: this one's TriggerItem in its parent, its open and close timers and its safe area.
    let triggerItem: HTMLElement | null = null;
    let triggerProps: (() => TriggerItemProps) | undefined;
    let openTimer: ReturnType<typeof setTimeout> | undefined;
    let closeTimer: ReturnType<typeof setTimeout> | undefined;
    const safeArea = createSafeArea();
    const children = new Set<MenuInternals>();
    const parentMenu = () => options().parent;
    // Accepted a close by Escape and stayed open, like a controlled submenu, since it or its
    // parent last opened or closed. Its parent then takes the next Escape (UI SDK 16bca200).
    let escapeAsked = false;
    // The reading direction of what it opens from, computed as the kernel reads it elsewhere. The
    // positioner carries it into the portal as `dir`, so the content and its submenus read it too.
    // With no trigger (`anchorPoint` alone) it reads where the positioner sits.
    const direction = (positioner: HTMLElement): 'ltr' | 'rtl' => {
      const from =
        triggerItem ??
        (store.get().contextPoint ? contextTrigger : trigger()) ??
        trigger() ??
        contextTrigger ??
        positioner.parentElement ??
        document.documentElement;
      return getComputedStyle(from).direction === 'rtl' ? 'rtl' : 'ltr';
    };
    const openChild = (except?: string) =>
      [...children].find(child => child.key !== except && child.isOpen());

    // R334: the engine orders the items and finds the keys' targets; it never writes, focuses or
    // scrolls (its store write is a no-op), so `highlight` below stays the only writer.
    // Where the keys start from. Zag 1.43.3 `getElements` lists only `:not([data-disabled])` items,
    // so a highlight on one that turned disabled counts as none: the arrows start from either end
    // and typeahead from the top.
    const from = () => {
      const { highlighted } = store.get();
      return highlighted !== null && items.get(highlighted)?.props().disabled ? null : highlighted;
    };
    const listbox = createListboxEngine(
      {
        store: {
          get: () => ({ highlighted: from() }),
          set: () => {
            // R334: `highlight` writes the menu's own state.
          },
        },
        focus: 'virtual',
        items: () => undefined,
        toKey: String,
        filter: () => false,
        query: () => '',
        loop: () => options().loop ?? false,
        skipDisabled: true,
        active: () => false,
        keepInView: () => false,
        // R349: Zag's measured typeahead window.
        typeaheadTimeout: 350,
      },
      noFiltering,
    );
    // Whether the content shows. Items the page hides, like one shown only in some states, are
    // out of the keys' reach; a popup that isn't showing yet hides them all, so they stay (UI SDK
    // f52f0494). Ours: read in each item's meta as disabled, so the engine skips them.
    const shown = () => !!content && rendered(content);

    // R98: a key move reveals the item; a pointer is already on it.
    const reveal = (value: string | null) => {
      const el = items.get(value ?? '')?.el;
      if (store.get().open && el?.isConnected && content) scrollToItem(el, content);
    };
    // The value a pointer last asked a controlled highlight for, so its synced prop does not scroll.
    let pointed: string | null | undefined;

    const highlight = (value: string | null, reason: MenuHighlightReason = 'imperative') => {
      if (store.get().highlighted === value) return;
      const details = changeDetails(reason);
      pointed = reason === 'item-hover' ? value : undefined;
      options().onHighlightChange?.(value, details);
      if (!details.canceled && options().highlightedValue === undefined) {
        store.set({ highlighted: value });
        if (reason !== 'item-hover') reveal(value);
      }
    };

    // A controlled highlight the parent accepts reveals itself once the synced prop lands, as the
    // select does, unless a pointer asked for it.
    ctx.onConnect(() => {
      let last = store.get().highlighted;
      return store.subscribe(() => {
        const key = store.get().highlighted;
        if (key === last) return;
        last = key;
        const asked = pointed;
        pointed = undefined;
        if (options().highlightedValue === undefined || asked === key) return;
        reveal(key);
      });
    });

    const setOpen = (
      open: boolean,
      reason: MenuReason = 'imperative',
      event?: Event,
      close?: CloseOptions,
    ) => {
      // For the state it has or is changing to, like a view writing `open` back, nothing else moves.
      if (open === change.to('open')) return change('open', open, { reason, event, ...close });
      // A keyboard or context open the parent ignored must not carry into a later open.
      // ponytail: an open that arrives by the prop alone, after a request the parent ignored, still
      // applies that request's `pending` highlight and `contextPoint`; tag requests if that bites.
      pending = null;
      const parent = parentMenu();
      // Opening a submenu closes an open sibling first; one that refuses stays the open one.
      const sibling = open ? parent?.openChild(ctx.id) : undefined;
      if (sibling && !sibling.setOpen(false, 'submenu-switch', event)) return false;
      // A safe area left from an earlier hover must not hold the pointer for this open.
      if (open && reason !== 'trigger-hover') safeArea.stop();
      if (open && !contextOpening && store.get().contextPoint) {
        store.set({ contextPoint: null });
      }
      // A trigger click that closes focuses the trigger, as Zag `focusTrigger`: Safari and macOS
      // Firefox focus no button on press, so focus would fall to the body.
      // UI SDK: a close by the window's blur or a hidden trigger moves no focus.
      restore =
        open ||
        ((reason === 'trigger-press' || restoresFocus(reason, event)) &&
          reason !== 'window-blur' &&
          reason !== 'anchor-hidden' &&
          !keepsFocus(content, reason, event, opener()));
      const done = change('open', open, { reason, event, ...close });
      if (!done) restore = true;
      escapeAsked ||= done && !open && reason === 'escape-key' && store.get().open;
      // Closing one level by key hands the highlight back to its trigger item.
      if (done && !open && reason === 'escape-key') {
        parent?.highlight(ctx.id, 'list-navigation');
      }
      return done;
    };

    const closeChain = (reason: MenuReason, event?: Event) => {
      setOpen(false, reason, event);
      options().parent?.closeChain(reason, event);
    };

    // A checkbox or radio item asked to turn `checked`, with its own details (see OptionProps).
    const check = (
      item: Registered,
      value: string,
      checked: boolean,
      details: ChangeDetails<'item-press'>,
    ) => {
      const checkedDetails = changeDetails('item-press', details.event, details.source);
      item.onCheckedChange?.(checked, checkedDetails);
      // A checkbox item's change has no `createChange`: report it as the menu's `checked`.
      if (item.type === 'checkbox' && !checkedDetails.canceled) {
        reportChange(ctx, 'checked', { value, checked }, checkedDetails, {
          value,
          checked: !checked,
        });
      }
      return !checkedDetails.canceled;
    };

    // Each open, so an action that settles after a close and a reopen leaves the new one open.
    let opens = 0;
    const setPending = (value: string, on: boolean) => {
      const pending = store.get().pending.filter(key => key !== value);
      store.set({ pending: on ? [...pending, value] : pending });
    };
    const silences = new Map<string, () => void>();
    const select = (value: string, event?: MouseEvent | KeyboardEvent) => {
      const item = items.get(value)?.props();
      // Choosing a pending item again waits for the first run.
      if (!item || item.disabled || store.get().pending.includes(value)) return;
      const details = changeDetails('item-press' as const, event);
      const close = item.closeOnSelect ?? (item.type ? false : (options().closeOnSelect ?? true));
      const session = opens;
      if (value in store.get().errors) {
        const { [value]: _, ...errors } = store.get().errors;
        store.set({ errors });
      }
      // Item props, not root options, so not `dispatch`: one source for all three callbacks, and
      // the item's and the root's `onSelect` share one details object, so either can cancel. A
      // Promise from either, or from the root's `onAction` (plain items only), keeps it pending.
      runAction(
        ({ source }) =>
          withCause(source, () => {
            if (item.type) check(item, value, item.type === 'radio' || !item.checked, details);
            const waits = [
              item.onSelect?.(details),
              options().onSelect?.(value, details),
              item.type ? undefined : self.rootOptions().onAction?.(value, { event, source }),
            ].filter(isPromise);
            return waits.length ? Promise.all(waits) : undefined;
          }),
        details.source,
        {
          pending: on => {
            setPending(value, on);
            silences.get(value)?.();
            silences.delete(value);
            const text = self.rootOptions().pendingAnnouncement;
            if (on && text !== '') silences.set(value, announcePending(text));
          },
          done: () => {
            if (!details.canceled && close && session === opens && store.get().open) {
              closeChain('item-press', event);
            }
          },
          failed: error => store.set({ errors: { ...store.get().errors, [value]: error } }),
        },
      );
    };

    // Enter or Space: a trigger item opens its submenu on the first item; any other item is clicked
    // a microtask later, so its `onClick` and document click capture run and the click selects
    // (Zag `clickHighlightedItem`).
    const activate = (event: KeyboardEvent) => {
      const item = items.get(store.get().highlighted ?? '');
      const props = item?.props();
      if (!item || !props || props.disabled) return;
      if (props.submenu) return props.submenu.openOn('first', event);
      clickForKey(item.el, event, true);
    };

    // Ported from UI SDK's `onKeyDown` (menu-api.ts), on an active descendant instead of item focus.
    const keydown = (event: KeyboardEvent, el: HTMLElement) => {
      if (isComposing(event)) return;
      const { target } = event;
      // Keys from a submenu bubble through its parent's content. Only the owner handles them.
      if (
        target !== el &&
        !(target instanceof viewOf(el).Element && target.closest('[role="menu"]') === el)
      ) {
        return;
      }
      if (event.key === 'Tab') {
        // UI SDK `tab: 'close'`: the whole menu closes and focus moves on from the root's trigger,
        // whose Tab the browser then takes. A modal one always traps.
        const root = self.rootOptions();
        if ((root.tab ?? 'close') === 'close' && root.modal !== true) {
          closeChain('focus-out', event);
          self.focusTrigger();
          return;
        }
        // Zag's `isValidTabEvent`: Tab moves between tabbables, but never out of the content.
        const stops = tabbables(el);
        const active = el.ownerDocument.activeElement;
        if (!stops.length || active === stops[event.shiftKey ? 0 : stops.length - 1]) {
          event.preventDefault();
        }
        return;
      }
      if (isField(target) && FIELD_KEYS.has(event.key)) return;
      // Zag stops the keys it maps at the content; Escape and Tab bubble on.
      if (MENU_KEYS.has(event.key)) event.stopPropagation();
      const rtl = getComputedStyle(el).direction === 'rtl';
      const move = (step: 1 | -1 | 'first' | 'last') => {
        event.preventDefault();
        const key = listbox.stepKey(step);
        if (key !== undefined) highlight(key, 'list-navigation');
      };
      switch (event.key) {
        case 'ArrowDown':
          return move(1);
        case 'ArrowUp':
          return move(-1);
        case 'Home':
          return move('first');
        case 'End':
          return move('last');
        case 'Enter':
          event.preventDefault();
          return activate(event);
        // Right to left swaps the two, as Zag `getEventKey` does.
        case rtl ? 'ArrowLeft' : 'ArrowRight': {
          const submenu = items.get(store.get().highlighted ?? '')?.props().submenu;
          if (!submenu) return;
          event.preventDefault();
          return submenu.openOn('first', event);
        }
        // The other arrow closes a submenu only: one level, back to its trigger item.
        case rtl ? 'ArrowRight' : 'ArrowLeft':
          if (!parentMenu()) return;
          event.preventDefault();
          setOpen(false, 'escape-key', event);
          return;
        default:
          break;
      }
      if (isField(target) || !isTypeaheadKey(event)) return;
      // Space continues a search under way; otherwise it activates, as Enter.
      if (event.key === ' ' && !listbox.typing()) {
        event.preventDefault();
        return activate(event);
      }
      event.preventDefault();
      // Labels read live, as Zag's: an item's text or valueText may change while open.
      for (const key of items.keys()) listbox.labelOf(key);
      const found = listbox.search(event.key, from())?.key;
      if (found !== undefined) highlight(found, 'list-navigation');
    };

    const openAt = (point: MenuPoint, event: Event) => {
      const before = store.get().contextPoint;
      store.set({ contextPoint: point });
      contextOpening = true;
      try {
        if (!setOpen(true, 'trigger-press', event)) store.set({ contextPoint: before });
      } finally {
        contextOpening = false;
      }
    };

    ctx.onConnect(() => {
      let { open } = store.get();
      // UI SDK: the window losing focus closes a root menu; its submenus close with it.
      const unblur = parentMenu()
        ? () => undefined
        : closeOnWindowBlur(store, event => setOpen(false, 'window-blur', event));
      const unsubscribe = store.subscribe(() => {
        const state = store.get();
        if (state.open === open) return;
        open = state.open;
        escapeAsked = false;
        for (const child of children) child.forgetEscape();
        if (open) opens++;
        if (open) returns.opened();
        if (open && !state.mounted) store.set({ mounted: true });
        clearTimeout(openTimer);
        openTimer = undefined;
        clearTimeout(closeTimer);
        let back = restore;
        restore = true;
        // Opened at a point, or at an `anchor` with no trigger, nothing takes focus back on close,
        // as in Zag (`focusTrigger` finds no trigger); ours: but a `finalFocus` given.
        const pointed =
          state.contextPoint || options().anchorPoint || (options().anchor && !trigger());
        if (pointed && !options().finalFocus) back = false;
        let release = (): void => undefined;
        if (!open) {
          pending = null;
          listbox.resetTyping();
          highlight(null, 'close');
          if (state.contextPoint) store.set({ contextPoint: null });
          for (const child of children) if (child.isOpen()) child.setOpen(false, 'parent-close');
          // After its submenus, so what opens next returns where the root would.
          returns.closed();
          // Focus goes back after the close, so a content with focus in it and nothing to animate
          // stays until then, and its blur says where focus went (f128ea6e).
          const inside = !!content?.contains(document.activeElement);
          // A root gives focus back in a microtask, as Zag `focusTrigger`.
          if (!parentMenu() && back) {
            release = handOver(inside);
            queueMicrotask(() => {
              if (!store.get().open) returns.restore();
              release();
            });
          } else release = handOver(!!parentMenu() && inside);
        }
        // A frame later, once the content and its items are in the page, as in Ark.
        requestAnimationFrame(() => {
          if (store.get().open !== open) return;
          if (!open) {
            const parent = parentMenu();
            // A submenu closing on its own leaves focus on its parent's content, not on the body.
            const active = document.activeElement;
            if (parent?.isOpen() && (active === document.body || content?.contains(active))) {
              parent.focusContent();
            }
            release();
            return;
          }
          // Zag `focusMenu`: the first tabbable (a search input), else the content; never away
          // from focus already inside. Items take no tab stop, so they are never picked.
          // Not when an agent opened it: the person's focus stays where it was (R265).
          if (content && !content.contains(document.activeElement) && opener() !== 'agent') {
            focusInto(content, initialFocus(content));
          }
          const first = pending ? listbox.stepKey(pending) : undefined;
          pending = null;
          if (first) highlight(first, 'list-navigation');
        });
      });
      // Zag runs `focusMenu` on entering its initial `open` state too: a menu mounted open (a
      // FilterInput step menu that appears with its `open` already true) takes focus a frame later.
      // A root only: a submenu opens through its parent.
      const mountFocus = open
        ? requestAnimationFrame(() => {
            if (!store.get().open || parentMenu() || opener() === 'agent') return;
            if (content && !content.contains(document.activeElement)) {
              focusInto(content, initialFocus(content));
            }
          })
        : 0;
      return () => {
        cancelAnimationFrame(mountFocus);
        unblur();
        unsubscribe();
      };
    });

    ctx.onConnect(() => {
      const leave = parentMenu()?.adopt(self);
      return () => {
        leave?.();
        clearTimeout(openTimer);
        clearTimeout(closeTimer);
        safeArea.stop();
      };
    });

    const hoverItem = (
      value: string,
      event: PointerEvent,
      onRest: () => void = () => {
        hoverItem(value, event);
      },
    ): boolean => {
      // A rest timer may outlive the menu, as after a select.
      if (!store.get().open) return false;
      const child = openChild(value);
      if (child) {
        if (child.holds({ x: event.clientX, y: event.clientY }, onRest)) return false;
        if (!child.setOpen(false, 'submenu-switch', event)) return false;
      }
      highlight(value, 'item-hover');
      return true;
    };

    const hoverTrigger = (event: PointerEvent) => {
      const parent = parentMenu();
      if (!parent || event.pointerType !== 'mouse' || triggerProps?.().disabled) return;
      if (!parent.hoverItem(ctx.id, event, () => hoverTrigger(event))) return;
      clearTimeout(closeTimer);
      safeArea.stop();
      if (store.get().open || openTimer !== undefined) return;
      openTimer = setTimeout(() => {
        openTimer = undefined;
        if (!triggerProps?.().disabled) setOpen(true, 'trigger-hover', event);
      }, OPEN_DELAY);
    };

    const { take, ...opensApi } = overlayOpen<MenuReason>(ctx, setOpen, MENU_REASONS);
    const self: MenuInternals = {
      listbox,
      key: ctx.id,
      isOpen: () => store.get().open,
      forgetEscape: () => {
        escapeAsked = false;
      },
      itemId: key => slotId(ctx.id, options(), 'item', key),
      triggerItemId: () => parentMenu()?.itemId(ctx.id),
      adopt: child => {
        children.add(child);
        return () => {
          children.delete(child);
        };
      },
      openChild,
      hoverItem,
      holds: (point, onRest) => safeArea.contains(point, onRest),
      watch: fn => {
        fn(store.get());
        return store.subscribe(() => fn(store.get()));
      },
      focusContent: () => content?.focus({ preventScroll: true }),
      bindTriggerItem: (el, props) => {
        triggerItem = el;
        triggerProps = props;
        const parent = parentMenu();
        const unregister = parent?.registerItem(ctx.id, el, () => ({
          ...props(),
          value: ctx.id,
          submenu: self,
        }));
        // The highlight is the parent's state, so it is written here rather than rendered.
        const unwatch = parent?.watch(state =>
          el.toggleAttribute('data-highlighted', state.highlighted === ctx.id),
        );
        return () => {
          unregister?.();
          unwatch?.();
          if (triggerItem === el) triggerItem = null;
        };
      },
      hoverTrigger,
      leaveTrigger: event => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(openTimer);
        openTimer = undefined;
        if (!store.get().open || !content) return;
        // Zag's intent polygon: from the pointer, 5 px back toward the parent, to the submenu.
        const toRight = content.getBoundingClientRect().left >= event.clientX;
        safeArea.start({ x: event.clientX + (toRight ? -5 : 5), y: event.clientY }, content, 'x');
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => setOpen(false, 'trigger-hover', event), CLOSE_DELAY);
      },
      enterContent: () => {
        clearTimeout(closeTimer);
        safeArea.stop();
      },
      setOpen,
      ...opensApi,
      highlight,
      settled: presence.settled,
      layer: () => layer,
      closeChain,
      select,
      setChecked(value, checked) {
        const item = items.get(value)?.props();
        if (!item?.type) {
          throw new Error(
            `No checkbox or radio item "${value}" in the open menu. Open it first, then name one of its items.`,
          );
        }
        if (item.disabled || (item.type === 'radio' && !checked)) return false;
        const details = changeDetails('item-press' as const);
        return withCause(details.source, () => check(item, value, checked, details));
      },
      keydown,
      openOn: (at, event, from) => {
        // Set after: the open subscriber reads it a frame later, and `setOpen` clears it.
        const show = () => setOpen(true, 'trigger-press', event);
        if (take(from?.key ?? null, from?.payload, 'trigger-press', event, show)) pending = at;
      },
      pressTrigger: (event, from) => {
        const state = store.get();
        if (state.open && isActiveTrigger(state, from?.key)) {
          setOpen(false, 'trigger-press', event);
          return;
        }
        // Closed, it opens for this trigger; open for another, this one takes it over.
        take(from?.key ?? null, from?.payload, 'trigger-press', event, () =>
          setOpen(true, 'trigger-press', event),
        );
      },
      rootOptions: () => parentMenu()?.rootOptions() ?? options(),
      focusTrigger: () => {
        const parent = parentMenu();
        if (parent) return parent.focusTrigger();
        (trigger() ?? contextTrigger)?.focus({ preventScroll: true });
      },
      bindTrigger: (el, key) => triggers.bind(el, key),
      bindPositioner: el => {
        // Read once: the dir set below must not count as given on the next open.
        const given = el.getAttribute('dir');
        return whileOpenFor(store, () => {
          const point = options().anchorPoint ?? store.get().contextPoint;
          const reference = point
            ? {
                getBoundingClientRect: () => ({
                  x: point.x,
                  y: point.y,
                  left: point.x,
                  top: point.y,
                  right: point.x,
                  bottom: point.y,
                  width: 0,
                  height: 0,
                }),
                contextElement: contextTrigger ?? trigger() ?? undefined,
              }
            : (options().anchor ?? trigger() ?? triggerItem);
          // A `dir` given on the positioner wins; else it is read again on every open (the
          // positioner outlives a close while it animates out).
          el.dir = given ?? direction(el);
          const dir = el.dir === 'rtl' ? 'rtl' : 'ltr';
          // A submenu always opens right-start (left-start right to left) with no gutter: Zag
          // overrides both (`setSubmenuPlacement`), so the DS gutter 4 never reaches Ark's submenu.
          const placement = dir === 'rtl' ? ('left-start' as const) : ('right-start' as const);
          // A root opens bottom-start by default, as Zag's menu, so a point is its corner.
          const place = parentMenu()
            ? { ...options().positioning, placement, gutter: 0 }
            : { placement: 'bottom-start' as const, ...options().positioning };
          const hidden = () => setOpen(false, 'anchor-hidden');
          return reference
            ? autoPosition(reference, el, { ...place, onAnchorHidden: hidden })
            : () => undefined;
        });
      },
      bindContent: (el, parent) => {
        presence.see(el);
        content = el;
        const stop = whileOpen(store, () => {
          returns.opened();
          const own = pushLayer({
            preset: 'popover',
            owner: 'menu',
            element: el,
            parent: () => parentMenu()?.layer() ?? parent(),
            inside: () => [...triggers.all(), triggerItem].filter(el => el !== null),
            // `modal: true` is a wall; the layers above it (its submenus) stay live.
            modal: () => isModal(),
            // A submenu held open after an Escape declines the next one, and its parent takes it.
            // One whose menu is closed declines it too, as upstream: it passes to the layer beneath.
            takesEscape: () => {
              const parent = parentMenu();
              return !parent || (!escapeAsked && parent.isOpen());
            },
            keep: node => inert?.keep(node) ?? (() => undefined),
            dismissOnOutsidePress: () => options().closeOnInteractOutside ?? true,
            dismissOnFocusOutside: () => options().closeOnInteractOutside ?? true,
            onDismiss: (reason: LayerDismissReason, event) => {
              // A right press on the context trigger keeps it open, as in Zag (`onPointerDownOutside`).
              if (
                reason === 'outside-press' &&
                event &&
                isContextPress(event) &&
                within(contextTrigger, event)
              ) {
                return;
              }
              setOpen(false, reason, event);
            },
          });
          layer = own;
          // Children that bound first in this commit find their parent only now.
          own.sync();
          const unreturn = returns.bind(own);
          const root = !parentMenu();
          const modal = root ? (options().modal ?? 'pointer') : false;
          const unconsume =
            modal === 'pointer'
              ? consumeOutsidePress(el.ownerDocument, node =>
                  Boolean(own.contains(node) || contextTrigger?.contains(node)),
                )
              : () => undefined;
          let unlock: () => void = () => undefined;
          if (modal === true) {
            const kept = [el.parentElement ?? el, trigger()].filter(node => node !== null);
            inert = inertOutside(kept);
            unlock = lockScroll(el.ownerDocument, el);
          }
          return () => {
            unconsume();
            inert?.();
            inert = null;
            unlock();
            own.remove();
            unreturn();
            if (layer === own) layer = null;
          };
        });
        return () => {
          stop();
          stopExit(el);
          if (content === el) content = null;
        };
      },
      keep: (key, value) => store.set({ kept: { ...store.get().kept, [key]: value } }),
      bindContextTrigger: el => {
        contextTrigger = el;
        // No text selection under a long press, as Ark's; `bindHold` turns off the iOS callout.
        el.style.userSelect = 'none';
        // A touch or pen held opens at the pointer; a mouse has its right press. `tolerance: 0`
        // keeps Zag's cancel on any move (UI SDK allows 10px); the click after a held lift is
        // swallowed (UI SDK, new). `keys: []` leaves Space and Enter to the area.
        const unhold = bindHold(el, {
          delay: LONG_PRESS,
          tolerance: 0,
          keys: [],
          onPress: ({ input }) => (input === 'mouse' ? false : undefined),
          onHold: ({ event }) => {
            // `keys: []`: only a pointer holds it.
            if (!('clientX' in event)) return false;
            const { clientX: x, clientY: y } = event;
            // Android may have opened it already at its own long-press `contextmenu`.
            if (!store.get().open) openAt({ x, y }, event);
            return false;
          },
        });
        return () => {
          unhold();
          el.style.removeProperty('user-select');
          if (contextTrigger === el) contextTrigger = null;
        };
      },
      contextMenu: event => {
        event.preventDefault();
        // Measured: a second right press while open leaves the menu where it is.
        if (store.get().open) return;
        openAt({ x: event.clientX, y: event.clientY }, event);
      },
      contextKey: (event, area) => {
        if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
        // Ours: Zag opens on `contextmenu` alone, which macOS never sends for a key. The browsers
        // that do send it afterwards find the menu open and leave it.
        event.preventDefault();
        if (store.get().open) return;
        const box = area.getBoundingClientRect();
        const rtl = getComputedStyle(area).direction === 'rtl';
        openAt({ x: rtl ? box.right : box.left, y: box.bottom }, event);
        if (store.get().open) pending = 'first';
      },
      registerItem: (key, el, props) => {
        const entry = { el, props };
        items.set(key, entry);
        const leave = listbox.register(key, el, () => ({
          value: key,
          label: props().valueText,
          disabled: props().disabled || (shown() && !rendered(el)),
        }));
        return () => {
          leave();
          if (items.get(key) === entry) items.delete(key);
        };
      },
    };
    return self;
  },
  agent: {
    actions: {
      setOpen: (api, open: boolean) => api.setOpen(open, 'imperative'),
      setChecked: (api, value: string, checked: boolean) => api.setChecked(value, checked),
    },
  },
  slots: {
    root: {},
    trigger: {
      props: slotProps<TriggerProps>({ shortcut: 'string', value: true, payload: true }),
      attrs: (state, view) => {
        // With several triggers, only the one it is open for shows it open.
        const mine = isActiveTrigger(state, view.key);
        return {
          type: 'button',
          id: view.id('trigger', view.key),
          'aria-haspopup': 'menu',
          'aria-expanded': state.open && mine,
          // Only while the content is in the page, as Ark's trigger.
          'aria-controls': (state.open || state.mounted) && mine ? view.id('content') : undefined,
          'data-state': state.open && mine ? 'open' : 'closed',
          'aria-keyshortcuts': shortcutAttr(view.props.shortcut, state.apple),
        };
      },
      press: (ctx, event) => ctx.api.pressTrigger(event, triggerFrom(ctx)),
      on: {
        // Enter, Space and ArrowDown open on the first item, ArrowUp on the last, as in Ark.
        keydown: (event, ctx) => {
          const at = event.key === 'ArrowUp' ? 'last' : 'first';
          if (isComposing(event) || !['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
            return;
          }
          event.preventDefault();
          ctx.api.openOn(at, event, triggerFrom(ctx));
        },
      },
      bind: (el, ctx) => {
        const unbind = ctx.api.bindTrigger(el, ctx.key);
        // Opens on the first item, as a key on the trigger does, or closes it (upstream's).
        const offShortcut = bindSlotShortcut(el, ctx, event => {
          if (ctx.store.get().open) ctx.api.setOpen(false, 'trigger-press', event);
          else ctx.api.openOn('first', event, triggerFrom(ctx));
        });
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
      role: 'menu',
      props: slotProps<ContentProps>({ parentLayer: true }),
      present: state => state.open || state.mounted,
      attrs: (state, view) => ({
        id: view.id('content'),
        tabIndex: -1,
        'aria-labelledby': state.contextPoint
          ? view.id('context-trigger')
          : (view.api.triggerItemId() ?? view.id('trigger', state.trigger ?? undefined)),
        'aria-activedescendant':
          state.highlighted === null ? undefined : view.id('item', state.highlighted),
        'data-state': state.open ? 'open' : 'closed',
        'data-floating-content': '',
      }),
      on: {
        keydown: (event, ctx) => {
          ctx.api.keydown(event, ctx.el);
          // Escape closes it before its ancestors hear the key (UI SDK f29cbc41).
          escapeLayer(ctx.el, event);
        },
        // Reaching a submenu ends its parent's close timer and safe area.
        pointerenter: (_event, ctx) => ctx.api.enterContent(),
      },
      bind: (el, ctx) => ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null),
      update: contentUpdate,
    },
    item: plainItemSlot(slotProps<ItemProps>(itemKeys)),
    'checkbox-item': optionSlot(
      'menuitemcheckbox',
      slotProps<OptionProps>({ ...itemKeys, checked: true, onCheckedChange: true }),
      'checkbox',
    ),
    'radio-item': optionSlot(
      'menuitemradio',
      slotProps<OptionProps>({ ...itemKeys, checked: true, onCheckedChange: true }),
      'radio',
    ),
    // The item in the parent menu that opens this one: the first part inside a nested Root.
    'trigger-item': {
      role: 'menuitem',
      focus: 'active-descendant',
      props: slotProps<TriggerItemProps>({ disabled: true, valueText: true }),
      attrs: (state, view) => ({
        id: view.api.triggerItemId(),
        'aria-haspopup': 'menu',
        'aria-expanded': state.open,
        'aria-controls': state.open || state.mounted ? view.id('content') : undefined,
        'aria-disabled': view.props.disabled ? 'true' : undefined,
        'data-disabled': present(view.props.disabled),
        'data-state': state.open ? 'open' : 'closed',
      }),
      on: {
        pointermove: (event, ctx) => ctx.api.hoverTrigger(event),
        pointerleave: (event, ctx) => ctx.api.leaveTrigger(event),
        click: (event, ctx) => {
          if (!ctx.props.disabled) ctx.api.setOpen(true, 'trigger-press', event);
        },
      },
      bind: (el, ctx) => ctx.api.bindTriggerItem(el, () => ctx.props),
    },
    // Ark's: `hidden` while its item is unchecked; its item's highlight and disabled state too.
    'item-indicator': {
      // A consumer `hidden={false}` keeps an unchecked indicator mounted (to animate it out), as Ark.
      props: slotProps<{ checked: boolean; item: string; disabled?: boolean; hidden?: boolean }>({
        checked: true,
        item: true,
        disabled: true,
        hidden: true,
      }),
      attrs: (state, { props }) => ({
        hidden: props.hidden ?? !props.checked,
        'data-state': props.checked ? 'checked' : 'unchecked',
        'data-highlighted': present(state.highlighted === props.item),
        'data-disabled': present(props.disabled),
      }),
    },
    // UI SDK's `shortcut`: the keys of its item's `shortcut`, shown inside the item. The item
    // already names them in `aria-keyshortcuts`, so screen readers skip this text.
    'item-shortcut': {
      attrs: () => ({ 'aria-hidden': 'true' }),
    },
    // An area whose right press or touch long-press opens the menu at the pointer. No
    // aria-haspopup or aria-expanded, as Ark's (measured).
    'context-trigger': {
      attrs: (state, view) => ({
        id: view.id('context-trigger'),
        'data-state': state.open ? 'open' : 'closed',
      }),
      on: {
        contextmenu: (event, ctx) => ctx.api.contextMenu(event),
        keydown: (event, ctx) => ctx.api.contextKey(event, ctx.el),
      },
      bind: (el, ctx) => ctx.api.bindContextTrigger(el),
    },
    'item-group': {
      role: 'group',
      attrs: (state, view) => ({
        'aria-labelledby': state.labelled.includes(String(view.key))
          ? view.id('item-group-label', view.key)
          : undefined,
      }),
    },
    'item-group-label': {
      attrs: (_state, view) => ({ id: view.id('item-group-label', view.key) }),
      bind: (_el, ctx) => {
        const key = String(ctx.key);
        const { store } = ctx;
        store.set({ labelled: [...store.get().labelled, key] });
        return () => store.set({ labelled: store.get().labelled.filter(item => item !== key) });
      },
    },
    separator: {
      role: 'separator',
    },
  },
});

/**
 * UI SDK's `modal: 'pointer'`: a press outside `inside` only closes the menu. Its `pointerdown` is
 * prevented and its click swallowed, so what it hit never hears it; the swallow is forgotten at the
 * next press, for a press that never clicks. Returns a cleanup.
 */
function consumeOutsidePress(doc: Document, inside: (node: Node) => boolean) {
  const onDown = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Node) || inside(target)) return;
    event.preventDefault();
    const swallow = (click: Event) => {
      click.preventDefault();
      click.stopPropagation();
    };
    doc.addEventListener('click', swallow, { capture: true, once: true });
    // Added while this press dispatches, so only the next one runs it.
    const forget = () => doc.removeEventListener('click', swallow, true);
    doc.addEventListener('pointerdown', forget, { capture: true, once: true });
  };
  doc.addEventListener('pointerdown', onDown, true);
  return () => doc.removeEventListener('pointerdown', onDown, true);
}

const rendered = (el: HTMLElement) =>
  !el.closest('[inert]') &&
  (el.checkVisibility?.({ visibilityProperty: true }) ?? !el.closest('[hidden]'));
