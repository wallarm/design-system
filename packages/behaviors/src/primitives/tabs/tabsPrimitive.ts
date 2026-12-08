import { bindIndicator } from '../../behaviors/indicator';
import type { layoutBox } from '../../behaviors/layout';
import { bindFindable, hiddenAttrs } from '../../behaviors/panel';
import { createRovingFocus } from '../../behaviors/rovingFocus';
import { createSelection } from '../../behaviors/selection';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';

/** @experimental */
export interface TabsOptions {
  /** The selected tab, the one tab stop; `null` selects none (the first enabled tab then takes Tab). */
  value?: string | null;
  /** The selected tab at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called before another tab is selected; `details.cancel()` keeps the current one. */
  onValueChange?: (
    value: string,
    details: ChangeDetails<'item-press' | 'list-navigation' | 'find-in-page'>,
  ) => void;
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
}

const present = (flag: unknown) => (flag ? '' : undefined);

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
 * @experimental
 */
export const tabs = definePrimitive({
  name: 'tabs',
  state: (options: TabsOptions): TabsState => {
    const value = options.value ?? options.defaultValue ?? null;
    return { value, focused: null, stop: value, orientation: 'horizontal', findable: false };
  },
  sync: options => ({
    orientation: options.orientation ?? 'horizontal',
    findable: options.findable ?? false,
  }),
  options: {
    orientation: 'string',
    activationMode: 'string',
    loop: 'boolean',
    findable: 'boolean',
    value: 'string',
  },
  api: ctx => {
    const change = createChange(ctx);
    const automatic = () => (ctx.options().activationMode ?? 'automatic') === 'automatic';
    return {
      /** Whether focus moving to a tab selects it. */
      automatic,
      roving: createRovingFocus(ctx, {
        key: 'stop',
        orientation: () => ctx.store.get().orientation,
        loop: () => ctx.options().loop ?? true,
        preferred: state => state.value,
        remember: false,
      }),
      // Automatic tabs select the tab focus moves to; manual ones only on press.
      selection: createSelection(ctx, {
        key: 'value',
        mode: () => 'single',
        followFocus: automatic,
      }),
      /** Find in page matched text in a closed panel: selects its tab, unless it's disabled. */
      found: (key: string, event: Event) => {
        for (const part of ctx.parts()) {
          if (part.slot === 'trigger' && part.key === key && part.props.disabled) return;
        }
        change('value', key, { reason: 'find-in-page', event });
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
          disabled: view.props.disabled ? true : undefined,
          'data-orientation': state.orientation,
          'data-selected': present(selected),
          'data-disabled': present(view.props.disabled),
          'data-focus': present(state.focused === key),
        };
      },
      press: (ctx, event) => {
        if (ctx.props.disabled || opensElsewhere(ctx.el, event)) return;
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
          if (ctx.api.automatic() && link?.matches('a[href]')) link.click();
          else ctx.api.selection.focusMoved(moved, event);
        },
        focus: (_event, ctx) => ctx.store.set({ focused: String(ctx.key) }),
        blur: (_event, ctx) => ctx.store.set({ focused: null }),
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, { disabled: Boolean(ctx.props.disabled) }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: Boolean(ctx.props.disabled) }),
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
          // A findable closed panel still has a box, which Tab would stop at.
          tabIndex: selected || !state.findable ? 0 : undefined,
          'data-orientation': state.orientation,
          'data-selected': present(selected),
          'data-state': selected ? 'open' : 'closed',
        };
      },
      bind: (el, ctx) =>
        bindFindable(el, {
          shown: () => ctx.store.get().value === ctx.key,
          findable: () => ctx.store.get().findable,
          reveal: event => ctx.api.found(String(ctx.key), event),
        }),
    },
  },
});
