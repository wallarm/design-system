import { createRovingFocus } from '../../behaviors/focus-and-keys/rovingFocus';
import { bindTabStop } from '../../behaviors/focus-and-keys/tabbable';
import { directionBetween } from '../../behaviors/lists/indicator';
import { bindSelectionIndicator } from '../../behaviors/lists/selectionIndicator';
import { bindFindable, hiddenAttrs } from '../../behaviors/motion/panel';
import { animateIn, animateOut } from '../../behaviors/motion/presence';
import { createSelection } from '../../behaviors/selection/selection';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { byId, viewOf } from '../../kernel/narrow';
import type { ChangeDetails } from '../../kernel/types';

/** @experimental */
export interface TabsOptions {
  /** The selected tab, the one tab stop; `null` selects none (the first enabled tab then takes Tab). */
  value?: string | null;
  /**
   * The selected tab at first, uncontrolled. Without one (or until its tab renders, as inside
   * Suspense) the first enabled tab is selected once the tabs mount, which calls no
   * `onValueChange` (UI SDK).
   */
  defaultValue?: string | null;
  /**
   * Called before another tab is selected; `details.cancel()` keeps the current one. Uncontrolled
   * tabs whose selected tab unmounts select the first enabled one with reason `item-removed`; a
   * controller, `api` or agent call is `imperative`.
   */
  onValueChange?: (
    value: string,
    details: ChangeDetails<
      'item-press' | 'list-navigation' | 'find-in-page' | 'item-removed' | 'imperative'
    >,
  ) => void;
  /**
   * A disabled tab stays focusable and in the arrows' reach, marked `aria-disabled` (APG, UI SDK).
   * `false` disables it natively, out of the arrows' reach (Ark). Defaults to true.
   */
  focusableWhenDisabled?: boolean;
  /**
   * Which arrows move between tabs, `aria-orientation` and `data-orientation`. Defaults to
   * horizontal.
   */
  orientation?: 'horizontal' | 'vertical';
  /**
   * `automatic` selects a tab as focus reaches it; `manual` waits for Enter or Space. Defaults to
   * automatic.
   */
  activationMode?: 'automatic' | 'manual';
  /** Whether the arrows wrap at the ends. Defaults to true. */
  loop?: boolean;
  /**
   * Closed panels stay findable (`hidden="until-found"`): the browser's find in page matches their
   * text and selects their tab. Padding goes inside the panel, whose own box stays while it's
   * closed. Defaults to false.
   */
  findable?: boolean;
  /**
   * Whether uncontrolled tabs select the first enabled tab at mount, and again when the selected
   * one leaves (UI SDK). `false` selects nothing without a `defaultValue` (Ark). Defaults to true.
   */
  autoSelect?: boolean;
}

/**
 * Which way the selection moved on screen; `none` before the first move.
 * @experimental
 */
export type TabsDirection = 'none' | 'left' | 'right' | 'up' | 'down';

/** @experimental */
export interface TabsState {
  value: string | null;
  focused: string | null;
  /** The trigger holding the tab stop; seeded from the value so the first render has one. */
  stop: string | null;
  /** Synced from the option so the list re-renders when it changes. */
  orientation: 'horizontal' | 'vertical';
  /** Closed panels are `hidden="until-found"`. */
  findable: boolean;
  /** Disabled tabs stay focusable (`focusableWhenDisabled`). */
  focusable: boolean;
  /** Which way the last selection moved (UI SDK `data-activation-direction`). */
  direction: TabsDirection;
  /** Panels in the page, so a tab's `aria-controls` points only at one that is. */
  panels: string[];
  /** Panels the selection left that stay until their exit animation ends. */
  exiting: string[];
  /** Tabs selected since mount, for panels with `keepMounted: 'visited'`. */
  visited: string[];
}

const present = (flag: unknown) => (flag ? '' : undefined);
// The element `id` names in `el`'s tree (a shadow root's too), when it's an HTML element.
const elementById = (el: Element, id: string) => {
  const found = byId(el, id);
  return found instanceof viewOf(el).HTMLElement ? found : null;
};
const rovingItem = (ctx: { props: { disabled?: boolean }; store: { get(): TabsState } }) => ({
  disabled: Boolean(ctx.props.disabled),
  focusable: ctx.store.get().focusable,
});

// A modified or middle click on a link tab opens the page elsewhere: the browser's, not a selection.
const opensElsewhere = (el: HTMLElement, event: Event | undefined) =>
  el.matches('a[href]') &&
  event instanceof MouseEvent &&
  (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0);

const add = (list: string[], key: string) => (list.includes(key) ? list : [...list, key]);
const drop = (list: string[], key: string) =>
  list.includes(key) ? list.filter(item => item !== key) : list;

type PanelProps = { value: string; keepMounted?: boolean | 'visited' };
// A panel is in the page while shown or leaving, findable, or kept (UI SDK; `visited` is ours).
const panelPresent = (state: TabsState, key: string, props: PanelProps) =>
  state.value === key ||
  state.exiting.includes(key) ||
  state.findable ||
  props.keepMounted === true ||
  (props.keepMounted === 'visited' && state.visited.includes(key));

/**
 * Tabs (APG): a tablist of tabs with one tab stop, each showing its tabpanel when selected.
 * As UI SDK: disabled tabs stay focusable, uncontrolled tabs always select one (the first enabled
 * at mount, `item-removed` when it leaves), and a panel is a tab stop only while nothing inside it
 * takes focus. A panel is in the page only while selected (or leaving, findable, `keepMounted`), it
 * plays `data-starting-style` / `data-ending-style` as it enters and leaves, and the root, list,
 * tabs, panels and indicator carry `data-activation-direction`. Ours: `focusableWhenDisabled:
 * false` keeps Ark's natively disabled tabs; the selected tab holds the stop even while disabled
 * (Ark); `autoSelect: false` selects nothing without a default (Ark); a panel's `keepMounted:
 * 'visited'` keeps it from its first selection on (Ark's `unmountOnExit={false}`); the indicator
 * writes Ark's inline style and variable names (`--left`, not `--tabs-indicator-left`), with
 * `data-moving` while the selection moves, so the DS recipes draw it as they are.
 * @experimental
 */
export const tabs = definePrimitive({
  name: 'tabs',
  state: (options: TabsOptions): TabsState => {
    const value = options.value ?? options.defaultValue ?? null;
    return {
      value,
      focused: null,
      stop: value,
      orientation: 'horizontal',
      findable: false,
      focusable: true,
      direction: 'none',
      panels: [],
      exiting: [],
      visited: value === null ? [] : [value],
    };
  },
  sync: options => ({
    orientation: options.orientation ?? 'horizontal',
    findable: options.findable ?? false,
    focusable: options.focusableWhenDisabled ?? true,
  }),
  options: {
    orientation: 'string',
    activationMode: 'string',
    loop: 'boolean',
    findable: 'boolean',
    focusableWhenDisabled: 'boolean',
    autoSelect: 'boolean',
    value: 'string',
  },
  api: ctx => {
    const change = createChange(ctx);
    const automatic = () => (ctx.options().activationMode ?? 'automatic') === 'automatic';
    const disabled = (key: string) => {
      for (const part of ctx.parts()) {
        if (part.slot === 'trigger' && part.key === key) return Boolean(part.props.disabled);
      }
      return false;
    };
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => ctx.store.get().orientation,
      loop: () => ctx.options().loop ?? true,
      preferred: state => state.value,
      remember: false,
    });
    // UI SDK `check`: uncontrolled tabs always select one, so the list never loses its tab stop.
    // The first pick is the default and calls nothing; a selected tab that leaves later is a change.
    let picked = false;
    let queued = false;
    // The default's tab can bind after the others (inside Suspense): the first enabled tab stands
    // in until it does, unless someone picks another (UI SDK `awaited`).
    let awaited = ctx.options().defaultValue ?? null;
    let standIn: string | null = null;
    let previous = ctx.store.get().value;
    // A change after mount, whose panel animates in (never the first paint).
    let changed = false;
    const triggerOf = (key: string | null) => {
      for (const part of ctx.parts()) {
        if (part.slot === 'trigger' && part.key === key) return part.el;
      }
      return;
    };
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const state = ctx.store.get();
        const { value } = state;
        if (value === previous) return;
        const from = previous;
        previous = value;
        changed = true;
        if (value !== standIn) awaited = null;
        // UI SDK `selecting`: the direction the selection moves. The panel it leaves marks itself
        // exiting (its own `bind`), whichever listener runs first.
        ctx.store.set({
          direction: directionBetween(
            triggerOf(from)?.getBoundingClientRect(),
            triggerOf(value)?.getBoundingClientRect(),
            state.orientation,
          ),
          visited: value === null ? state.visited : add(state.visited, value),
        });
      }),
    );
    const check = () => {
      queued = false;
      if (ctx.options().value !== undefined || ctx.options().autoSelect === false) {
        awaited = null;
        return;
      }
      const keys = new Set<string>();
      for (const part of ctx.parts()) if (part.slot === 'trigger') keys.add(String(part.key));
      if (!keys.size) return;
      const initial = !picked;
      picked = true;
      if (awaited !== null && keys.has(awaited)) {
        const target = awaited;
        awaited = standIn = null;
        if (ctx.store.get().value !== target) ctx.store.set({ value: target });
      }
      const { value } = ctx.store.get();
      if (value !== null && keys.has(value)) return;
      const first = roving.keys().find(key => !disabled(key));
      if (first === undefined) return;
      if (initial) {
        standIn = awaited === null ? null : first;
        ctx.store.set({ value: first });
      } else change('value', first, { reason: 'item-removed' });
    };
    return {
      /** Whether focus moving to a tab selects it. */
      automatic,
      /** Whether the tab is disabled. */
      disabled,
      roving,
      // Automatic tabs select the tab focus moves to; manual ones only on press. Disabled tabs never.
      selection: createSelection(ctx, {
        key: 'value',
        mode: () => 'single',
        followFocus: automatic,
        disabled,
      }),
      /** Runs `check` once the tabs that bind or unbind in this commit are in. */
      check: () => {
        if (queued) return;
        queued = true;
        queueMicrotask(check);
      },
      /** Whether a selection changed since mount, so a panel that mounts with it animates in. */
      isChanged: () => changed,
      /** Find in page matched text in a closed panel: selects its tab, unless it's disabled. */
      found: (key: string, event: Event) => {
        if (!disabled(key)) change('value', key, { reason: 'find-in-page', event });
      },
    };
  },
  agent: {
    actions: { setValue: (api, value: string) => api.selection.set([value]) },
    closed: true,
    reveals: true,
  },
  slots: {
    root: {
      attrs: state => ({
        'data-orientation': state.orientation,
        'data-activation-direction': state.direction,
      }),
    },
    list: {
      role: 'tablist',
      attrs: state => ({
        'aria-orientation': state.orientation,
        'data-orientation': state.orientation,
        'data-activation-direction': state.direction,
      }),
    },
    trigger: {
      role: 'tab',
      focus: 'roving',
      // A link tab (`asChild` with a router's link) gets no `type="button"`.
      typeOnButtonHost: true,
      // `tabbable` makes the trigger a tab stop of its own, beside the selected one.
      props: slotProps<{ value: string; disabled?: boolean; tabbable?: boolean }>({
        value: true,
        disabled: true,
        tabbable: true,
      }),
      attrs: (state, view) => {
        const key = String(view.key);
        const selected = state.value === key;
        return {
          id: view.id('trigger', key),
          type: 'button',
          'aria-selected': selected,
          // Only a panel in the page can be pointed at (UI SDK).
          'aria-controls': state.panels.includes(key) ? view.id('content', key) : undefined,
          // As Ark: the selected tab is the one tab stop, even while disabled (Tab then skips the
          // tabs to the panel); with nothing selected the first enabled tab takes it instead. A
          // `tabbable` trigger is a stop of its own (components/Tabs gives every tab tabIndex 0).
          tabIndex: view.props.tabbable
            ? 0
            : state.value === null
              ? view.api.roving.tabIndex(state.stop, key, view.props.disabled)
              : selected
                ? 0
                : -1,
          disabled: view.props.disabled && !state.focusable ? true : undefined,
          'aria-disabled': view.props.disabled ? 'true' : undefined,
          'data-orientation': state.orientation,
          'data-selected': present(selected),
          'data-disabled': present(view.props.disabled),
          'data-focus': present(state.focused === key),
          'data-activation-direction': state.direction,
        };
      },
      press: (ctx, event) => {
        // A disabled link tab must not navigate either.
        if (ctx.props.disabled) return event?.preventDefault();
        if (opensElsewhere(ctx.el, event)) return;
        ctx.api.selection.press(String(ctx.key), event);
      },
      on: {
        keydown: (event, ctx) => {
          const moved = ctx.api.roving.keydown(event);
          if (moved === undefined) return;
          // A link tab the arrows select follows itself, so the router navigates; its click is
          // the one selection (`item-press`), as a mouse press would be.
          const link = elementById(ctx.el, ctx.id('trigger', moved));
          if (ctx.api.automatic() && link?.matches('a[href]') && !ctx.api.disabled(moved)) {
            link.click();
          } else ctx.api.selection.focusMoved(moved, event);
        },
        focus: (_event, ctx) => ctx.store.set({ focused: String(ctx.key) }),
        blur: (_event, ctx) => ctx.store.set({ focused: null }),
      },
      bind: (el, ctx) => {
        const stop = ctx.api.roving.register(String(ctx.key), el, rovingItem(ctx));
        ctx.api.check();
        return () => {
          stop();
          ctx.api.check();
        };
      },
      update: (_el, ctx) => ctx.api.roving.update(String(ctx.key), rovingItem(ctx)),
    },
    // The line or pill under the selected tab: put it inside the list, which positions it.
    indicator: {
      props: slotProps<{ followHover?: boolean }>({ followHover: true }),
      attrs: state => ({
        'aria-hidden': 'true',
        // Until measured, as Ark's (the server render too); the indicator shows itself after.
        hidden: true,
        'data-orientation': state.orientation,
        'data-activation-direction': state.direction,
      }),
      bind: (el, ctx) =>
        bindSelectionIndicator(el, {
          list: () => el.parentElement,
          active: () => {
            const { value } = ctx.store.get();
            return value === null ? undefined : elementById(el, ctx.id('trigger', value));
          },
          itemSelector: '[role="tab"]',
          subscribe: listener => ctx.store.subscribe(listener),
          followHover: () => Boolean(ctx.props.followHover),
          orientation: () => ctx.store.get().orientation,
        }),
    },
    content: {
      role: 'tabpanel',
      // `keepMounted`: `true` keeps the panel in the page from the start, `'visited'` from its
      // first selection on; by default it's there only while selected (UI SDK).
      props: slotProps<PanelProps>({ value: true, keepMounted: true }),
      present: (state, view) => panelPresent(state, String(view.key), view.props),
      attrs: (state, view) => {
        const key = String(view.key);
        const selected = state.value === key;
        const exiting = state.exiting.includes(key);
        return {
          id: view.id('content', key),
          'aria-labelledby': view.id('trigger', key),
          ...hiddenAttrs(selected || exiting, state.findable),
          'data-orientation': state.orientation,
          'data-selected': present(selected),
          'data-state': selected ? 'open' : 'closed',
          'data-activation-direction': state.direction,
        };
      },
      bind: (el, ctx) => {
        const key = String(ctx.key);
        const { store } = ctx;
        store.set({ panels: add(store.get().panels, key) });
        // Enter and exit animations (UI SDK), never on the first paint.
        let selected = store.get().value === key;
        let animation = selected && ctx.api.isChanged() ? animateIn(el) : undefined;
        const animate = store.subscribe(() => {
          const state = store.get();
          if ((state.value === key) === selected) return;
          selected = !selected;
          animation?.();
          animation = undefined;
          if (selected) {
            store.set({ exiting: drop(state.exiting, key) });
            animation = animateIn(el);
          } else {
            store.set({ exiting: add(state.exiting, key) });
            animation = animateOut(el, () => {
              animation = undefined;
              store.set({ exiting: drop(store.get().exiting, key) });
            });
          }
        });
        const shown = () => ctx.store.get().value === ctx.key;
        const stopFinding = bindFindable(el, {
          shown,
          findable: () => ctx.store.get().findable,
          reveal: event => ctx.api.found(String(ctx.key), event),
        });
        // UI SDK: a panel is a tab stop only while nothing inside it takes focus, so a panel that
        // opens with a field adds no stop before it. A closed findable panel keeps its box, which
        // Tab would stop at, so only the shown one is. An authored `tabIndex` stays.
        const tabStop = bindTabStop(el, shown);
        const unsubscribe = ctx.store.subscribe(tabStop.check);
        return () => {
          stopFinding();
          tabStop.stop();
          unsubscribe();
          animate();
          animation?.();
          const state = store.get();
          store.set({ panels: drop(state.panels, key), exiting: drop(state.exiting, key) });
        };
      },
    },
  },
});
