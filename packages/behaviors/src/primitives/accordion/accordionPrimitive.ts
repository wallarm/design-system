import { DEV, devWarn } from '#dev';
import { createRovingFocus } from '../../behaviors/focus-and-keys/rovingFocus';
import { createDisclosure, type DisclosureReason } from '../../behaviors/motion/disclosure';
import { bindFindable, hiddenAttrs } from '../../behaviors/motion/panel';
import { whenExitEnds } from '../../behaviors/motion/presence';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { prop } from '../../kernel/narrow';
import { changeSource, createDetails } from '../../kernel/source';
import type { ChangeDetails, SlotEventContext } from '../../kernel/types';

/** @stable */
export type AccordionHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** @experimental */
export interface AccordionOptions {
  /** The open items. */
  value?: string[];
  /** The items open at first, uncontrolled. */
  defaultValue?: string[];
  /** Called before items open or close; `details.cancel()` keeps the current value. */
  onValueChange?: (value: string[], details: ChangeDetails<DisclosureReason>) => void;
  /** Items open independently; otherwise opening one closes the other. */
  multiple?: boolean;
  /** Single mode: the open item can be closed, leaving none. Multiple items always close. */
  collapsible?: boolean;
  /** Disables every item. Their triggers stay focusable, unless `focusableWhenDisabled` is false. */
  disabled?: boolean;
  /**
   * Whether a disabled item's trigger stays focusable (Tab and the arrows reach it), marked
   * `aria-disabled` (APG, UI SDK). `false` disables it natively (Ark). Defaults to true.
   */
  focusableWhenDisabled?: boolean;
  /**
   * Closed panels stay findable (`hidden="until-found"`): the browser's find in page matches their
   * text and opens them. Padding goes inside the panel, whose own box stays while it's closed.
   * Defaults to false.
   */
  findable?: boolean;
  /** `aria-level` of each Heading. Defaults to 3. */
  headingLevel?: AccordionHeadingLevel;
  /**
   * Whether closed panels stay in the page, hidden; a Content's own `keepMounted` overrides it.
   * Defaults to false (UI SDK): a closed panel leaves once its close animation ends.
   */
  keepMounted?: boolean;
}

/** @experimental */
export interface AccordionState {
  value: string[];
  /** Roving bookkeeping only: every header stays in the tab order (APG accordion). */
  stop: string | null;
  disabled: boolean;
  level: AccordionHeadingLevel;
  /** Single and not collapsible: the open item's header can't close it. */
  locked: boolean;
  /** Closed panels are `hidden="until-found"`. */
  findable: boolean;
  /** Items opened or closed since mount: only their Content shows `data-state`, so a panel open at mount doesn't animate in. */
  changed: string[];
  /** Closed items whose Content stays shown until its close animation ends. */
  leaving: string[];
  /** Disabled triggers stay focusable (`focusableWhenDisabled`). */
  focusable: boolean;
  /** Closed panels stay in the page (`keepMounted`). */
  keepMounted: boolean;
}

const present = (flag: unknown) => (flag ? '' : undefined);
const add = (list: string[], key: string) => (list.includes(key) ? list : [...list, key]);
const remove = (list: string[], key: string) =>
  list.includes(key) ? list.filter(item => item !== key) : list;

type ItemProps = { value: string; disabled?: boolean };
const itemProps = slotProps<ItemProps>({ value: true, disabled: true });
type OwnItemProps = ItemProps & {
  /** Runs before the item opens or closes, before the root's `onValueChange`; `details.cancel()` stops it. */
  onOpenChange?: (open: boolean, details: ChangeDetails<DisclosureReason>) => void;
  /** Runs once the item's panel has finished opening or closing, after any animation. */
  onOpenChangeComplete?: (open: boolean) => void;
};
type ContentProps = ItemProps & { keepMounted?: boolean };
const isOff = (state: AccordionState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
const rovingItem = (state: AccordionState, props: { disabled?: boolean }) => ({
  disabled: isOff(state, props),
  focusable: state.focusable,
});
// A disabled item can't open, so its text isn't offered to find in page.
const isFindable = (state: AccordionState, props: { disabled?: boolean }) =>
  state.findable && !isOff(state, props);
const isShown = (state: AccordionState, key: string) =>
  state.value.includes(key) || state.leaving.includes(key);
const stateOf = (state: AccordionState, key: string) =>
  state.value.includes(key) ? 'open' : 'closed';
const itemAttrs = (state: AccordionState, key: string, props: ItemProps) => ({
  'data-state': stateOf(state, key),
  'data-disabled': present(isOff(state, props)),
  'data-orientation': 'vertical',
});

// The open height for the keyframes (`var(--height)`), as Ark sets it.
const measure = (el: HTMLElement) => {
  if (!el.hidden) el.style.setProperty('--height', `${el.scrollHeight}px`);
};

// What a panel reads of the api (spelled out: the api's own type comes from the primitive).
interface PanelApi {
  internal: {
    registerPanel(key: string): () => void;
    found(key: string, event: Event): boolean;
    pending(key: string): boolean | undefined;
    complete(key: string, open: boolean): void;
  };
}
type ContentContext = SlotEventContext<AccordionState, PanelApi>;

const settle = (ctx: ContentContext) => {
  ctx.store.set({ leaving: remove(ctx.store.get().leaving, String(ctx.key)) });
  ctx.api.internal.complete(String(ctx.key), false);
};

/** The pending open of each opening panel: its cancel. */
const opens = new WeakMap<HTMLElement, () => void>();
/** The pending exit of each closing panel: its cancel. */
const exits = new WeakMap<HTMLElement, () => void>();
const stopExit = (el: HTMLElement) => {
  exits.get(el)?.();
  exits.delete(el);
};

// How long a controlled parent may take to open a panel find in page matched in (UI SDK's
// `createPendingReason`): an opening after that is another change.
const FOUND_MS = 500;

/** Registers the panel (the api marks it changed or leaving) and offers it to find in page. */
function bindContent(el: HTMLElement, ctx: ContentContext) {
  const key = String(ctx.key);
  const { store } = ctx;
  measure(el);
  const unregister = ctx.api.internal.registerPanel(key);
  const stopFinding = bindFindable(el, {
    shown: () => isShown(store.get(), key),
    findable: () => isFindable(store.get(), ctx.props),
    reveal: event => ctx.api.internal.found(key, event),
  });
  contentUpdate(el, ctx);
  return () => {
    stopFinding();
    unregister();
    stopExit(el);
    opens.get(el)?.();
    opens.delete(el);
  };
}

/**
 * After each render: measure, and keep a leaving panel shown until its exit ends. The check runs
 * once the panel shows `data-state="closed"`, as Ark's does, so a panel open at mount animates out.
 */
function contentUpdate(el: HTMLElement, ctx: ContentContext) {
  measure(el);
  const key = String(ctx.key);
  // An opening waits to report itself done (`onOpenChangeComplete`) until its animation ends.
  if (ctx.api.internal.pending(key) !== true) {
    opens.get(el)?.();
    opens.delete(el);
  } else if (!opens.has(el)) {
    let ended = false;
    const cancel = whenExitEnds(el, () => {
      ended = true;
      opens.delete(el);
      ctx.api.internal.complete(key, true);
    });
    if (!ended) opens.set(el, cancel);
  }
  if (!ctx.store.get().leaving.includes(key)) stopExit(el);
  else if (!exits.has(el)) {
    // With nothing animating, `done` runs inside `whenExitEnds`: nothing is left pending.
    let ended = false;
    const cancel = whenExitEnds(el, () => {
      ended = true;
      exits.delete(el);
      settle(ctx);
    });
    if (!ended) exits.set(el, cancel);
  }
}

/**
 * Accordion (APG): header buttons in headings, each showing or hiding its region. As UI SDK, a
 * disabled item's trigger stays focusable with `aria-disabled`; `focusableWhenDisabled: false` is
 * Ark's native disabled. As UI SDK (c0159a7b): closed panels leave the page once their close
 * animation ends, unless `keepMounted` (Ark keeps them: the DS twin passes it); an item's
 * `onOpenChange` hears first and can cancel, `onOpenChangeComplete` after the animation; a
 * controller (`createAccordionController`) also has `toggle`, `openAll` (multiple only) and
 * `closeAll`, reason `imperative`. Ours: the open height is `--height` (Ark's), not
 * `--accordion-panel-height`.
 * @experimental
 */
export const accordion = definePrimitive({
  name: 'accordion',
  state: (options: AccordionOptions): AccordionState => ({
    value: options.value ?? options.defaultValue ?? [],
    stop: null,
    disabled: false,
    level: 3,
    locked: true,
    findable: false,
    changed: [],
    leaving: [],
    focusable: true,
    keepMounted: false,
  }),
  sync: options => ({
    keepMounted: options.keepMounted ?? false,
    disabled: options.disabled ?? false,
    focusable: options.focusableWhenDisabled ?? true,
    level: options.headingLevel ?? 3,
    locked: !options.multiple && !options.collapsible,
    findable: options.findable ?? false,
  }),
  options: {
    multiple: 'boolean',
    collapsible: 'boolean',
    findable: 'boolean',
    focusableWhenDisabled: 'boolean',
    headingLevel: 'number',
    keepMounted: 'boolean',
    value: 'list',
  },
  api: ctx => {
    const itemOf = (key: string) => {
      for (const part of ctx.parts()) if (part.slot === 'item' && part.key === key) return part;
      return undefined;
    };
    // An item's own prop (`OwnItemProps`); parts hold their props untyped.
    const own = (key: string, name: keyof OwnItemProps) => prop(itemOf(key)?.props, name);
    const disabled = (key: string) =>
      isOff(ctx.store.get(), { disabled: Boolean(own(key, 'disabled')) });
    // Every item's own callback hears first, and any of them can stop the change (UI SDK).
    const before = (next: string[], reason: DisclosureReason, event?: Event) => {
      const { value } = ctx.store.get();
      for (const key of new Set([...value, ...next])) {
        const open = next.includes(key);
        const onOpenChange = own(key, 'onOpenChange');
        if (open === value.includes(key) || typeof onOpenChange !== 'function') continue;
        const details = createDetails({ reason, event }, changeSource(reason, event));
        onOpenChange(open, details);
        if (details.canceled) return false;
      }
      return true;
    };
    const disclosure = createDisclosure(ctx, {
      key: 'value',
      multiple: () => ctx.options().multiple ?? false,
      collapsible: () => ctx.options().collapsible ?? false,
      before,
    });
    // Bound panels; when each opened by find in page (shown at once); openings and closings not
    // yet reported to `onOpenChangeComplete`.
    const panels = new Set<string>();
    const found = new Map<string, number>();
    const pending = new Map<string, boolean>();
    const complete = (key: string, open: boolean) => {
      if (pending.get(key) !== open) return;
      pending.delete(key);
      const onComplete = own(key, 'onOpenChangeComplete');
      if (typeof onComplete === 'function') onComplete(open);
    };
    let previous = ctx.store.get().value;
    // Follows the open items: an item opened after mount is marked changed (its panel animates
    // in), unless find in page opened it; a closing panel in the page is marked leaving.
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const state = ctx.store.get();
        const { value } = state;
        if (value === previous) return;
        const from = previous;
        previous = value;
        let { changed, leaving } = state;
        for (const key of value.filter(key => !from.includes(key))) {
          const instant = Date.now() - (found.get(key) ?? 0) < FOUND_MS;
          found.delete(key);
          changed = instant ? remove(changed, key) : add(changed, key);
          leaving = remove(leaving, key);
          pending.set(key, true);
        }
        for (const key of from.filter(key => !value.includes(key))) {
          changed = add(changed, key);
          pending.set(key, false);
          if (panels.has(key)) leaving = add(leaving, key);
          else complete(key, false);
        }
        ctx.store.set({ changed, leaving });
      }),
    );
    const openKeys = () => ctx.store.get().value;
    const enabled = () => {
      const keys: string[] = [];
      for (const part of ctx.parts()) {
        if (part.slot === 'item' && !disabled(part.key)) keys.push(part.key);
      }
      return keys;
    };
    return {
      disclosure,
      // Arrows move between headers (APG optional keys, as Ark); the tab stop is not used.
      roving: createRovingFocus(ctx, {
        key: 'stop',
        orientation: () => 'vertical',
        loop: () => true,
      }),
      /** The open items. */
      getValue: openKeys,
      /** Opens exactly these items (single: the last). Returns false when canceled. */
      setValue: (value: string[]) => disclosure.set(value),
      /** Whether the item is open. */
      isOpen: (key: string) => openKeys().includes(key),
      /** Opens the item. */
      open: (key: string) => disclosure.open(key),
      /** Closes the item (not the one a single, non-collapsible accordion keeps open). */
      close: (key: string) => disclosure.close(key),
      /** Opens or closes the item. */
      toggle: (key: string) =>
        openKeys().includes(key) ? disclosure.close(key) : disclosure.open(key),
      /** Opens every enabled item; only with `multiple` (warns in development otherwise). */
      openAll: () => {
        if (!ctx.options().multiple) {
          if (DEV) devWarn('WDS-B032', '[behaviors] openAll() needs an accordion with `multiple`.');
          return false;
        }
        return disclosure.set([...new Set([...openKeys(), ...enabled()])]);
      },
      /** Closes every item but a disabled one and the one a non-collapsible accordion keeps. */
      closeAll: () => {
        const state = ctx.store.get();
        return disclosure.set(
          state.locked ? state.value : state.value.filter(key => disabled(key)),
        );
      },
      /** @internal The panels' wiring, not for a controller. */
      internal: {
        /** Registers a bound panel; returns its cleanup. */
        registerPanel: (key: string) => {
          panels.add(key);
          return () => panels.delete(key);
        },
        /** Find in page matched text in a closed panel: opens it at once. */
        found: (key: string, event: Event) => {
          found.set(key, Date.now());
          const opened = disclosure.open(key, event, 'find-in-page');
          if (!opened) found.delete(key);
          return opened;
        },
        /** The open state waiting to be reported done, if any. */
        pending: (key: string) => pending.get(key),
        /** Reports the item's opening or closing done. */
        complete,
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string | string[]) =>
        api.disclosure.set(typeof value === 'string' ? [value] : value),
      open: (api, value: string) => api.disclosure.open(value),
      close: (api, value: string) => api.disclosure.close(value),
    },
    closed: true,
    reveals: true,
  },
  slots: {
    root: {
      attrs: () => ({ 'data-orientation': 'vertical' }),
    },
    item: {
      props: slotProps<OwnItemProps>({
        value: true,
        disabled: true,
        onOpenChange: true,
        onOpenChangeComplete: true,
      }),
      attrs: (state, view) => itemAttrs(state, String(view.key), view.props),
    },
    heading: {
      role: 'heading',
      attrs: state => ({ 'aria-level': state.level }),
    },
    trigger: {
      props: itemProps,
      attrs: (state, view) => {
        const key = String(view.key);
        const off = isOff(state, view.props);
        return {
          type: 'button',
          id: view.id('trigger', key),
          // Only a panel in the page can be pointed at (UI SDK); a Content's own `keepMounted`
          // isn't seen here, so it counts as in the page only while open.
          'aria-controls':
            isShown(state, key) || state.keepMounted || state.findable
              ? view.id('content', key)
              : undefined,
          'aria-expanded': state.value.includes(key),
          // APG: the header of a panel that can't be collapsed is aria-disabled (as Radix).
          'aria-disabled':
            (state.locked && state.value.includes(key)) || (off && state.focusable) || undefined,
          disabled: (off && !state.focusable) || undefined,
          // UI SDK's mark; Ark's natively disabled trigger has none.
          'data-disabled': present(off && state.focusable),
          'data-state': stateOf(state, key),
          'data-orientation': 'vertical',
        };
      },
      press: (ctx, event) => {
        // A disabled trigger that keeps focus: a link must not navigate either (UI SDK).
        if (isOff(ctx.store.get(), ctx.props)) return event?.preventDefault();
        ctx.api.disclosure.toggle(String(ctx.key), event);
      },
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, rovingItem(ctx.store.get(), ctx.props)),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), rovingItem(ctx.store.get(), ctx.props)),
    },
    indicator: {
      props: itemProps,
      attrs: (state, view) => ({
        'aria-hidden': true,
        ...itemAttrs(state, String(view.key), view.props),
      }),
    },
    content: {
      role: 'region',
      props: slotProps<ContentProps>({ value: true, disabled: true, keepMounted: true }),
      present: (state, view) => {
        const key = String(view.key);
        return (
          isShown(state, key) ||
          (view.props.keepMounted ?? state.keepMounted) ||
          isFindable(state, view.props)
        );
      },
      attrs: (state, view) => {
        const key = String(view.key);
        const open = state.value.includes(key);
        return {
          ...itemAttrs(state, key, view.props),
          id: view.id('content', key),
          'aria-labelledby': view.id('trigger', key),
          ...hiddenAttrs(isShown(state, key), isFindable(state, view.props)),
          'data-state': open && !state.changed.includes(key) ? undefined : stateOf(state, key),
        };
      },
      bind: (el, ctx) => bindContent(el, ctx),
      update: (el, ctx) => contentUpdate(el, ctx),
    },
  },
});

/**
 * The accordion's api, which a controller drives. Writes report reason `imperative`.
 * @experimental
 */
export type AccordionApi = ReturnType<(typeof accordion)['config']['api']>;

/**
 * A controller from `createAccordionController()`. Pass it as the Root's `controller`.
 * @experimental
 */
export type AccordionController = AccordionApi & ControllerSubscription;

/**
 * Opens and closes an accordion's items from outside it: an "Expand all" button, a shortcut or a
 * test. Pass it as the Root's `controller`.
 * @experimental
 */
export const createAccordionController = (): AccordionController =>
  createController<AccordionApi>();
