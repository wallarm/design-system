import {
  createRovingFocus,
  type RovingDatum,
  type RovingFocus,
} from '../../behaviors/focus-and-keys/rovingFocus';
import {
  createListPaging,
  type ListPaging,
  type ListPagingOptions,
} from '../../behaviors/lists/listPaging';
import type { ListStatus } from '../../behaviors/lists/loadMore';
import {
  createSelection,
  type Selection,
  type SelectionReason,
} from '../../behaviors/selection/selection';
import {
  createListboxEngine,
  type Listbox,
  type ListEntry,
  noFiltering,
} from '../../collections/listboxEngine';
import type { ListData } from '../../collections/listData';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, ListHighlightDetails } from '../../kernel/types';

/** @stable */
export type ListboxReason = SelectionReason;

/**
 * An option as data, for a list whose options mount late (a virtualized window). `label` is what
 * typeahead matches; it defaults to `value`.
 * @stable
 */
export type ListboxItemData = { value: string; label?: string; disabled?: boolean };

interface ListboxCommon extends ListPagingOptions {
  /** Disables every option. */
  disabled?: boolean;
  /** Which arrows move focus, `aria-orientation` and `data-orientation`. Defaults to vertical. */
  orientation?: 'horizontal' | 'vertical';
  /** Whether the arrows wrap at the ends. Defaults to `false` (APG listbox). */
  loop?: boolean;
  /**
   * Every option in order, for a list that renders only some (a virtualized window). While it is
   * given, the keys, typeahead, Shift ranges and Ctrl+A run over it, not over the mounted options,
   * and a move to an option that isn't mounted focuses it once it mounts. Pass the same array
   * while the options are the same.
   */
  items?: readonly ListboxItemData[];
  /** A move by keyboard (or to the stop), mounted or not: scroll the window to `details.index`. */
  onHighlight?: (value: string, details: ListHighlightDetails) => void;
}

/**
 * `multiple` absent: one selected option or none; `multiple`: any set, with Shift ranges and Ctrl+A.
 * @experimental
 */
export type ListboxOptions = ListboxCommon &
  (
    | {
        /**
         * Any set of options can be selected: a click or Space toggles one, with Shift ranges and
         * Ctrl+A. Default false.
         */
        multiple?: false;
        /** The selected option; `null` selects none. */
        value?: string | null;
        /** The selected option at first, uncontrolled. */
        defaultValue?: string | null;
        /** Called before the change; `details.cancel()` keeps the current value. */
        onValueChange?: (value: string | null, details: ChangeDetails<ListboxReason>) => void;
        /** Whether pressing the selected option clears it. Defaults to `false`. */
        deselectable?: boolean;
      }
    | {
        multiple: true;
        value?: string[];
        defaultValue?: string[];
        onValueChange?: (value: string[], details: ChangeDetails<ListboxReason>) => void;
        deselectable?: never;
      }
  );

/** @experimental */
export interface ListboxState {
  value: string | null | string[];
  /** The option holding the tab stop; seeded from the value so the first render has one. */
  stop: string | null;
  disabled: boolean;
  orientation: 'horizontal' | 'vertical';
  multiple: boolean;
  /** Groups whose GroupLabel is mounted, so the group may reference it. */
  labelled: string[];
  /** @internal The `status` option, so the root's `aria-busy` renders again when it changes. */
  listStatus: ListStatus | undefined;
}

/** What the listbox's slots call. @internal */
export interface ListboxApi {
  roving: RovingFocus;
  selection: Selection;
  paging: ListPaging;
  size(): number | undefined;
  /** The `items` option: an agent reads them while none are rendered. */
  data(): readonly ListboxItemData[] | undefined;
}

/**
 * The api with the listbox engine behind its roving focus (R348, R351).
 * @internal
 */
export interface ListboxInternals extends ListboxApi {
  /** @internal */
  listbox: Listbox;
}

type ItemProps = {
  value: string;
  disabled?: boolean;
  /** The option's place in `items`: sets `aria-posinset` and `aria-setsize`. */
  index?: number;
};
const itemProps = slotProps<ItemProps>({ value: true, disabled: true, index: 'number' });
// An option's text, description and indicator take its `value` when they leave it out (R301).
const insideItem = slotProps<Omit<ItemProps, 'value'> & { value?: string }>({
  value: { kind: 'string', from: 'item' },
  disabled: true,
  index: 'number',
});
const indicatorProps = slotProps<Omit<ItemProps, 'value'> & { value?: string; hidden?: boolean }>({
  value: { kind: 'string', from: 'item' },
  disabled: true,
  index: 'number',
  hidden: true,
});

const present = (flag: unknown) => (flag ? '' : undefined);
const keysOf = (value: ListboxState['value']) =>
  Array.isArray(value) ? value : value === null ? [] : [value];
const isOff = (state: ListboxState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
const isOn = (state: ListboxState, key: string) => keysOf(state.value).includes(key);
// What an option's text, description and indicator repeat of it (as Ark's item parts).
const look = (state: ListboxState, key: string, props: { disabled?: boolean }) => ({
  'data-state': isOn(state, key) ? 'checked' : 'unchecked',
  'data-disabled': present(isOff(state, props)),
});
const isRangeKey = (key: string) => key.startsWith('Arrow') || key === 'Home' || key === 'End';

/**
 * Listbox (APG): `role="option"`s in a named `role="listbox"`, one tab stop with arrows and
 * typeahead (no `aria-activedescendant`), single or multiple selection with Shift ranges. In a
 * multiple list, Space and Enter both toggle the focused option. `ListboxItemIndicator` carries
 * `data-state`; a single list hides it on an unselected option unless it gets `hidden={false}`
 * (then fade it out with `data-[state=unchecked]:opacity-0`). `ComponentProps<typeof ListboxRoot>` is a union of the
 * single and the multiple list, which `Omit` collapses: narrow it first,
 * `Omit<Extract<ComponentProps<typeof ListboxRoot>, { multiple: true }>, 'value' | …>`.
 * @experimental
 */
export const listbox = definePrimitive({
  name: 'listbox',
  state: (options: ListboxOptions): ListboxState => {
    const value = options.value ?? options.defaultValue ?? (options.multiple ? [] : null);
    return {
      value,
      stop: keysOf(value)[0] ?? null,
      disabled: false,
      orientation: 'vertical',
      multiple: false,
      labelled: [],
      listStatus: options.status,
    };
  },
  sync: options => ({
    disabled: options.disabled ?? false,
    orientation: options.orientation ?? 'vertical',
    multiple: options.multiple ?? false,
    listStatus: options.status,
  }),
  options: {
    multiple: 'boolean',
    deselectable: 'boolean',
    loop: 'boolean',
    orientation: 'string',
    items: 'value',
    onHighlight: 'callback',
    onLoadMore: 'callback',
    status: 'string',
    value: 'value',
  },
  api: (ctx): ListboxInternals => {
    // R334/R348: the engine knows the options (order, labels, disabled); roving focus keeps the
    // tab stop, so the engine never writes, focuses or scrolls.
    // The `items` option with a label on each, as the engine reads it: one without a label is
    // named by its value, as roving names it. Rebuilt only for a new array, so the memo holds.
    let given: readonly ListboxItemData[] | undefined;
    let labeled: ListData | undefined;
    const engineItems = () => {
      const { items } = ctx.options();
      if (items !== given) {
        given = items;
        labeled = items?.map(item => ({ ...item, label: item.label ?? item.value }));
      }
      return labeled;
    };
    const listbox = createListboxEngine(
      {
        store: { get: () => ({ highlighted: ctx.store.get().stop }), set: () => undefined },
        focus: 'virtual',
        items: engineItems,
        toKey: String,
        filter: () => false,
        query: () => '',
        loop: () => ctx.options().loop ?? false,
        active: () => false,
        keepInView: () => false,
      },
      noFiltering,
    );
    // The engine's entries as the roving data, rebuilt only when they or the Root's `disabled`
    // change. Ours: none while nothing is known, so a stop seeded from the value survives (SSR).
    let data: { from: ListEntry[]; off: boolean; to: RovingDatum[] } | undefined;
    const items = () => {
      const from = listbox.entries();
      if (!from.length && !ctx.options().items) return;
      const off = ctx.store.get().disabled;
      if (data?.from !== from || data.off !== off) {
        data = {
          from,
          off,
          to: from.map(entry => ({
            key: entry.key,
            // Read live, as roving read a mounted option's text: a changed text keeps the entries
            // array. `items` without a label match their value, as before.
            get label() {
              return listbox.labelOf(entry.key) ?? entry.key;
            },
            // Read live too: an option's own `disabled` changes without a new entries array.
            get disabled() {
              return off || entry.disabled;
            },
          })),
        };
      }
      return data.to;
    };
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => ctx.store.get().orientation,
      loop: () => ctx.options().loop ?? false,
      // The first key of the value (as ToggleGroup): what the server render can know.
      preferred: state => keysOf(state.value)[0] ?? null,
      // APG listbox: focus comes back to the selected option, not to the one focused last.
      remember: false,
      typeahead: () => true,
      items,
      // UI SDK `listbox-keyboard.ts` PAGE (R85).
      page: 10,
      reveal: (key, details) => {
        ctx.options().onHighlight?.(key, details);
        paging.reach(key);
      },
      clamped: key => paging.reach(key),
    });
    // R100: the options in order (`items`, else the mounted ones) page; a disabled last row passes
    // it to the last enabled one, as on Select.
    const paging: ListPaging = createListPaging(ctx, {
      count: () => roving.keys().length,
      last: () => roving.keys().at(-1),
    });
    const selection = createSelection(ctx, {
      key: 'value',
      mode: () => (ctx.options().multiple ? 'multiple' : 'single'),
      deselect: () => ctx.options().deselectable ?? false,
      // Ranges and select-all run over the options the keyboard reaches, so disabled ones are out.
      order: () => roving.keys(),
    });
    return {
      listbox,
      roving,
      selection,
      paging,
      size: () => ctx.options().items?.length,
      data: () => ctx.options().items,
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string | string[] | null) =>
        api.selection.set(value === null ? [] : [value].flat()),
    },
    closed: true,
    items: api => api.data()?.map(item => ({ ...item, label: item.label ?? item.value })),
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: state => ({
        'aria-orientation': state.orientation,
        'aria-multiselectable': state.multiple || undefined,
        'aria-disabled': state.disabled || undefined,
        'data-orientation': state.orientation,
        'data-disabled': present(state.disabled),
        'aria-busy': state.listStatus === 'loading' ? 'true' : undefined,
      }),
      bind: (el, ctx) => ctx.api.paging.bind(el),
      update: (_el, ctx) => ctx.api.paging.update(),
    },
    item: {
      role: 'option',
      focus: 'roving',
      props: itemProps,
      attrs: (state, view) => {
        const key = String(view.key);
        const off = isOff(state, view.props);
        return {
          ...look(state, key, view.props),
          'aria-selected': isOn(state, key),
          'aria-posinset': view.props.index === undefined ? undefined : view.props.index + 1,
          'aria-setsize': view.props.index === undefined ? undefined : view.api.size(),
          tabIndex: view.api.roving.tabIndex(state.stop, key, off),
          // A div takes no `disabled`: the adapter turns it into `aria-disabled`.
          disabled: off || undefined,
        };
      },
      reads: (state, { api, key, props }) => {
        const own = String(key);
        return [
          state.disabled,
          isOn(state, own),
          api.roving.tabIndex(state.stop, own, isOff(state, props)),
          props.index === undefined ? '' : api.size(),
        ].join();
      },
      press: (ctx, event) => {
        if (isOff(ctx.store.get(), ctx.props)) return;
        ctx.api.selection.press(String(ctx.key), event, {
          shift: Boolean(event?.shiftKey),
          meta: Boolean(event?.metaKey || event?.ctrlKey),
        });
      },
      on: {
        keydown: (event, ctx) => {
          const { multiple } = ctx.store.get();
          // A disabled option can still hold focus (a click): arrows move on from it.
          const off = isOff(ctx.store.get(), ctx.props);
          if (
            !off &&
            multiple &&
            (event.ctrlKey || event.metaKey) &&
            event.key.toLowerCase() === 'a'
          ) {
            event.preventDefault();
            ctx.api.selection.selectAll(ctx.api.roving.keys(), event);
            return;
          }
          const from = String(ctx.key);
          const moved = ctx.api.roving.keydown(event);
          // Shift+arrow (multiple): focus moves and the range from the anchor follows it (APG optional).
          if (moved !== undefined && multiple && event.shiftKey && isRangeKey(event.key)) {
            ctx.api.selection.press(moved, event, { shift: true, from });
          }
        },
      },
      // The engine first, so roving reads the new entries (R348).
      bind: (el, ctx) => {
        const key = String(ctx.key);
        const leave = ctx.api.listbox.register(key, el, () => ({
          value: key,
          disabled: isOff(ctx.store.get(), ctx.props),
        }));
        const unregister = ctx.api.roving.register(key, el, {
          disabled: isOff(ctx.store.get(), ctx.props),
        });
        return () => {
          leave();
          unregister();
        };
      },
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: isOff(ctx.store.get(), ctx.props) }),
    },
    'item-text': {
      props: insideItem,
      attrs: (state, view) => look(state, String(view.key), view.props),
    },
    'item-description': {
      props: insideItem,
      attrs: (state, view) => look(state, String(view.key), view.props),
    },
    'item-indicator': {
      props: indicatorProps,
      attrs: (state, view) => {
        const on = isOn(state, String(view.key));
        return {
          'aria-hidden': true,
          'data-state': on ? 'checked' : 'unchecked',
          // Shown when selected (a check), always with multiple (a box, checked or not), as Ark; a
          // consumer `hidden={false}` keeps an unselected check mounted to animate it out.
          hidden: view.props.hidden ?? (on || state.multiple ? undefined : true),
        };
      },
    },
    group: {
      role: 'group',
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-labelledby': state.labelled.includes(key) ? view.id('group-label', key) : undefined,
        };
      },
    },
    'group-label': {
      attrs: (_state, view) => ({ id: view.id('group-label', String(view.key)) }),
      bind: (_el, ctx) => {
        const key = String(ctx.key);
        const { store } = ctx;
        store.set({ labelled: [...store.get().labelled, key] });
        return () => store.set({ labelled: store.get().labelled.filter(item => item !== key) });
      },
    },
  },
});
