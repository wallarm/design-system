import { bindIndicator } from '../../behaviors/indicator';
import type { layoutBox } from '../../behaviors/layout';
import { bindFindable, hiddenAttrs } from '../../behaviors/panel';
import { createRovingFocus } from '../../behaviors/rovingFocus';
import { createSelection } from '../../behaviors/selection';
import { bindTabStop } from '../../behaviors/tabbable';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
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
   * tabs whose selected tab unmounts select the first enabled one with reason `item-removed`.
   */
  onValueChange?: (
    value: string,
    details: ChangeDetails<'item-press' | 'list-navigation' | 'find-in-page' | 'item-removed'>,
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
}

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
}

const present = (flag: unknown) => (flag ? '' : undefined);
const rovingItem = (ctx: { props: { disabled?: boolean }; store: { get(): TabsState } }) => ({
  disabled: Boolean(ctx.props.disabled),
  focusable: ctx.store.get().focusable,
});

// A modified or middle click on a link tab opens the page elsewhere: the browser's, not a selection.
const opensElsewhere = (el: HTMLElement, event: Event | undefined) =>
  el.matches('a[href]') &&
  event instanceof MouseEvent &&
  (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0);

// The names Ark's Tabs.Indicator writes, so the DS indicator recipe (`left-(--left) w-(--width)`)
// works unchanged. Hidden without a selected tab to cover.
const INDICATOR_VARS = [
  ['--left', 'left'],
  ['--top', 'top'],
  ['--width', 'width'],
  ['--height', 'height'],
] as const;

function writeIndicator(el: HTMLElement, box: ReturnType<typeof layoutBox> | undefined) {
  for (const [name, side] of INDICATOR_VARS) {
    if (box) el.style.setProperty(name, `${box[side]}px`);
    else el.style.removeProperty(name);
  }
  el.hidden = !box;
}

/**
 * Tabs (APG): a tablist of tabs with one tab stop, each showing its tabpanel when selected.
 * As UI SDK: disabled tabs stay focusable, uncontrolled tabs always select one (the first enabled
 * at mount, `item-removed` when it leaves), and a panel is a tab stop only while nothing inside it
 * takes focus. Ours: `focusableWhenDisabled: false` keeps Ark's natively disabled tabs; the
 * selected tab holds the stop even while disabled (Ark).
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
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { value } = ctx.store.get();
        if (value === previous) return;
        previous = value;
        if (value !== standIn) awaited = null;
      }),
    );
    const check = () => {
      queued = false;
      if (ctx.options().value !== undefined) {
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
      attrs: state => ({ 'data-orientation': state.orientation }),
    },
    list: {
      role: 'tablist',
      attrs: state => ({
        'aria-orientation': state.orientation,
        'data-orientation': state.orientation,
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
          'aria-controls': view.id('content', key),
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
          const root = ctx.el.getRootNode() as Document | ShadowRoot;
          const link = root.getElementById?.(ctx.id('trigger', moved));
          if (ctx.api.automatic() && link?.matches('a[href]') && !ctx.api.disabled(moved))
            link.click();
          else ctx.api.selection.focusMoved(moved, event);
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
      attrs: state => ({ 'aria-hidden': 'true', 'data-orientation': state.orientation }),
      bind: (el, ctx) =>
        bindIndicator({
          list: () => el.parentElement,
          active: () => {
            const { value } = ctx.store.get();
            const root = el.getRootNode() as Document | ShadowRoot;
            return value === null ? undefined : root.getElementById?.(ctx.id('trigger', value));
          },
          itemSelector: '[role="tab"]',
          subscribe: listener => ctx.store.subscribe(listener),
          followHover: () => Boolean(ctx.props.followHover),
          write: box => writeIndicator(el, box),
        }),
    },
    content: {
      role: 'tabpanel',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const selected = state.value === key;
        return {
          id: view.id('content', key),
          'aria-labelledby': view.id('trigger', key),
          ...hiddenAttrs(selected, state.findable),
          'data-orientation': state.orientation,
          'data-selected': present(selected),
          'data-state': selected ? 'open' : 'closed',
        };
      },
      bind: (el, ctx) => {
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
        };
      },
    },
  },
});
