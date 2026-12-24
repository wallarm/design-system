// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A search field over a list (UI SDK `components/command`): focus stays in the field, the arrows
// move a highlight named by `aria-activedescendant`, and Enter clicks the highlighted item.
// The highlight runs on the shared listbox engine (L1-18), as upstream's does.
// Re-synced at c0159a7b: the controlled highlight (`value` / `onValueChange` with `index`), item
// `index`, `status` / `onLoadMore` and the result announcements, and the `status` part (UI SDK
// `statusPart`).
// ponytail: keyboard, ARIA, highlight, query and paging only. UI SDK's filter/ranking (ours is
// `filter: false`: DS filters in the consumer), data `items`, pages, pending commands and the
// controller are skipped; add each when a consumer needs it.

import { runsShortcut, shortcuts } from '../../behaviors/focus-and-keys/shortcuts';
import {
  createListPaging,
  type ListPaging,
  type ListPagingOptions,
} from '../../behaviors/lists/listPaging';
import type { ListStatus } from '../../behaviors/lists/loadMore';
import { createListboxEngine, type Listbox, noFiltering } from '../../collections/listboxEngine';
import { announceResults, type ListAnnouncement } from '../../collections/listboxSearch';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { isComposing } from '../../kernel/events';
import { viewOf } from '../../kernel/narrow';
import { clickForKey } from '../../kernel/source';
import type { ChangeDetails } from '../../kernel/types';

/** @experimental */
export type CommandReason =
  | 'input-change'
  /** Not sent by the parts: for a clear button of yours that calls `setQuery('', 'clear-press')`. */
  | 'clear-press'
  | 'item-press'
  | 'imperative';

/**
 * Why the highlighted item changed: the arrows, the pointer, typing (the first match is
 * highlighted again), the highlighted item leaving, or `highlight()`. UI SDK's, minus pages.
 * @experimental
 */
export type CommandValueReason =
  | 'list-navigation'
  | 'item-hover'
  | 'input-change'
  | 'item-removed'
  | 'imperative';

/**
 * What `onValueChange` receives besides the value: where the highlighted item is.
 * @experimental
 */
export type CommandValueChangeDetails = ChangeDetails<CommandValueReason> & {
  /** Its index among the mounted items, for a virtualized list to scroll to; -1 for none. */
  index: number;
};

/** @stable */
export interface CommandOptions extends ListPagingOptions {
  /** The search text. */
  query?: string;
  /** The search text at first, uncontrolled. */
  defaultQuery?: string;
  /** Called before the change; `details.cancel()` keeps the current query. */
  onQueryChange?: (query: string, details: ChangeDetails<CommandReason>) => void;
  /** Highlight the first enabled item whenever the list or the query changes. Defaults to `true`. */
  autoHighlight?: boolean;
  /** Whether the arrows wrap at the ends. Defaults to `true`. */
  loop?: boolean;
  /** The highlighted item's value; pass it to control the highlight. `null` highlights none. */
  value?: string | null;
  /** The item highlighted at first, uncontrolled. Without it, the first one is (`autoHighlight`). */
  defaultValue?: string | null;
  /**
   * Called when the highlight moves: the arrows, the pointer, typing or `highlight()`.
   * `details.index` says where the item is. The first item `autoHighlight` picks is a default,
   * not a change. UI SDK's.
   */
  onValueChange?: (value: string | null, details: CommandValueChangeDetails) => void;
  /**
   * How many results there are in all, when only some render (a virtualized list): the
   * `aria-setsize` of items given an `index` and the announced result count. Defaults to the
   * mounted items. Ours.
   */
  count?: number;
  /**
   * What screen readers hear after typing pauses: the result count. Return `null` to say nothing.
   * Defaults to "3 results", "No results" or "Loading". UI SDK's; ours says "No results" with an
   * `Empty` too, which is no live region. A mounted `Status` part says it instead: nothing is
   * announced here then.
   */
  announcement?: (change: ListAnnouncement) => string | null | undefined;
}

/** @experimental */
export type CommandState = {
  query: string;
  /** The highlighted item's key, or `null`. */
  highlighted: string | null;
  /** The `value`: the highlight as `onValueChange` reports it. */
  value: string | null;
  /** @internal The `status` option, so the list's `aria-busy` renders again. */
  listStatus: ListStatus | undefined;
  /** @internal The `count` option. */
  total: number | undefined;
  /** @internal Groups whose GroupLabel is mounted, so the group may reference it. */
  labelled: string[];
  /**
   * @internal Whether the list is in the page, so the field can point at it. `null` until the
   * field binds, like on a server, where the list renders after it.
   */
  listed: boolean | null;
};

/** @experimental */
export interface CommandApi {
  /** Changes the query (through `onQueryChange`); returns whether it is now in effect. */
  setQuery(query: string, reason?: CommandReason, event?: Event): boolean;
  /** Highlights the item with this key (`null` for none). */
  highlight(key: string | null): void;
  /** The highlighted item's key. */
  highlighted(): string | null;
  /**
   * Clicks the item with this key, else the highlighted one, as Enter does; returns whether there
   * was one on the page. @experimental
   */
  run(value?: string): boolean;
  /** @internal */
  register(key: string, el: HTMLElement, disabled: boolean): () => void;
  /** @internal */
  setDisabled(key: string, disabled: boolean): void;
  /** @internal */
  keydown(event: KeyboardEvent): void;
  /** @internal The pointer moved onto an item. */
  hover(key: string, event: Event): void;
  /** @internal `aria-setsize` of an item given an `index`. */
  size(): number;
  /** @internal A `status` part is mounted: it is the live region, the announcer keeps quiet. */
  bindStatus(): () => void;
}

/**
 * The api with the listbox engine behind its highlight.
 * @internal
 */
export interface CommandInternals extends CommandApi {
  /** @internal */
  listbox: Listbox;
  /** @internal */
  paging: ListPaging;
}

type ItemProps = {
  value?: string;
  disabled?: boolean;
  /**
   * The item's place among all results, for a virtualized list that renders only some: sets
   * `aria-posinset` and `aria-setsize` (the root's `count`).
   */
  index?: number;
};

const present = (flag: unknown) => (flag ? '' : undefined);

// UI SDK `holdFocus`: a press on an item takes no focus, so typing goes on in the field. A press on
// a field inside the item still focuses it. Firefox moves focus on mousedown even when pointerdown
// was canceled, so both are held.
const fields = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
function holdFocus(event: Event, el: HTMLElement) {
  const { target } = event;
  const field = target instanceof viewOf(el).Element ? target.closest(fields) : null;
  if (field && !field.contains(el)) return;
  event.preventDefault();
}

/**
 * Command (APG combobox with an always-open listbox): a `role="combobox"` field that keeps focus
 * while ArrowUp/ArrowDown move a highlight over the mounted, enabled `role="option"`s (wrapping
 * with `loop`) and Enter `.click()`s it, so links and consumer handlers run. Every other key stays
 * with the field: Escape is left to a dialog around it.
 * @experimental
 */
export const command = definePrimitive({
  name: 'command',
  state: (options: CommandOptions): CommandState => {
    const value = options.value ?? options.defaultValue ?? null;
    return {
      query: options.query ?? options.defaultQuery ?? '',
      highlighted: value,
      value,
      listStatus: options.status,
      total: options.count,
      labelled: [],
      listed: null,
    };
  },
  sync: options => ({
    listStatus: options.status,
    total: options.count,
    // A controlled highlight follows its option.
    ...(options.value === undefined ? {} : { highlighted: options.value }),
  }),
  controlled: ['query', 'value'],
  options: {
    autoHighlight: 'boolean',
    loop: 'boolean',
    query: 'string',
    value: 'value',
    count: 'value',
    status: 'string',
    onLoadMore: 'callback',
    announcement: 'callback',
  },
  api: (ctx): CommandInternals => {
    const { store } = ctx;
    const change = createChange(ctx);
    // Ours: each item's own disabled flag, read live by the engine; upstream reads its props.
    const off = new Map<string, boolean>();
    // UI SDK `highlight(key, why)`: the engine's highlight goes through `onValueChange` with the
    // cause set around the engine call; one with no cause is a default, written uncontrolled only.
    type Why = { reason: CommandValueReason; event?: Event };
    let why: Why | null = null;
    const caused = (cause: Why | null, run: () => void) => {
      why = cause;
      try {
        run();
      } finally {
        why = null;
      }
    };
    const indexOf = (key: string | null) =>
      key === null ? -1 : listbox.entries().findIndex(entry => entry.key === key);
    const request = (key: string | null) => {
      const cause = why;
      why = null;
      const uncontrolled = ctx.options().value === undefined;
      if (!cause) {
        if (uncontrolled) store.set({ value: key, highlighted: key });
        return;
      }
      if (key === store.get().value && key === store.get().highlighted) return;
      const accepted = change('value', key, { ...cause, index: indexOf(key) });
      if (accepted && uncontrolled) store.set({ highlighted: key });
      if (accepted && key !== null) paging.reach(key);
    };
    const listbox = createListboxEngine(
      {
        store: { get: store.get, set: patch => request(patch.highlighted ?? null) },
        focus: 'virtual',
        items: () => undefined,
        toKey: String,
        filter: () => false,
        query: () => '',
        loop: () => ctx.options().loop ?? true,
        skipDisabled: true,
        active: () => true,
        // Ours: only a keyboard move scrolls, below; a pointer highlight never does (SM-B13).
        keepInView: () => false,
      },
      noFiltering,
    );
    const highlight = (key: string | null, cause: Why | null) => {
      if (store.get().highlighted !== key) caused(cause, () => listbox.highlight(key));
    };
    const present = (key: string | null) =>
      key !== null && listbox.entries().some(e => e.key === key && !e.disabled);
    // R108-style paging over the mounted items: the highlight on the last enabled one asks.
    const paging = createListPaging(ctx, {
      count: () => listbox.entries().length,
      last: () => [...listbox.entries()].reverse().find(entry => !entry.disabled)?.key,
    });
    // A `value` or `defaultValue` given at first keeps its item at the first settle.
    let initial = store.get().value !== null;
    // After the list or the query changed: the first enabled item, or (without autoHighlight) the
    // current one while it is still there. One pass per tick, after the commit's binds.
    let settling = false;
    let settleCause: Why | null = null;
    const settle = (cause: Why | null = null) => {
      settleCause = cause ?? settleCause;
      if (settling) return;
      settling = true;
      queueMicrotask(() => {
        settling = false;
        const why = settleCause;
        settleCause = null;
        const current = store.get().highlighted;
        const keep = initial && !why && present(current);
        initial = false;
        if (keep) return;
        if (ctx.options().autoHighlight ?? true) highlight(listbox.firstEnabled() ?? null, why);
        else if (current !== null && !present(current)) highlight(null, why);
      });
    };
    const setQuery = (query: string, reason: CommandReason = 'imperative', event?: Event) => {
      const accepted = change('query', query, { reason, event });
      if (accepted) {
        settle(reason === 'input-change' ? { reason, event } : { reason: 'imperative' });
      }
      return accepted;
    };
    // UI SDK: result counts are said once typing pauses, unless a status part (a live region of
    // its own) is mounted. Ours: `Empty` is no live region (as components/Command's), so
    // "No results" is said too.
    let statuses = 0;
    ctx.onConnect(() =>
      announceResults({
        store,
        query: () => store.get().query,
        count: () => store.get().total ?? listbox.entries().length,
        loading: () => store.get().listStatus === 'loading',
        shown: () => store.get().listed !== false,
        silent: () => statuses > 0,
        empty: () => false,
        announcement: () => ctx.options().announcement,
      }),
    );
    return {
      listbox,
      paging,
      setQuery,
      highlight: key =>
        highlight(key === null || listbox.element(key) ? key : null, { reason: 'imperative' }),
      hover: (key, event) => highlight(key, { reason: 'item-hover', event }),
      size: () => store.get().total ?? listbox.entries().length,
      bindStatus() {
        statuses++;
        return () => {
          statuses--;
        };
      },
      highlighted: () => store.get().highlighted,
      // After UI SDK cf6c86f4: a plain click, so the agent's own click marks its source.
      run(value) {
        const el = listbox.element(value ?? store.get().highlighted ?? '');
        el?.click();
        return !!el;
      },
      register(key, el, disabled) {
        off.set(key, disabled);
        const leave = listbox.register(key, el, () => ({
          value: key,
          disabled: off.get(key) ?? false,
        }));
        settle();
        return () => {
          if (listbox.element(key) !== el) return;
          leave();
          off.delete(key);
          const removed: Why = { reason: 'item-removed' };
          if (store.get().highlighted === key) highlight(null, removed);
          settle(store.get().highlighted === null ? removed : null);
        };
      },
      setDisabled(key, disabled) {
        if (!listbox.element(key) || off.get(key) === disabled) return;
        off.set(key, disabled);
        settle();
      },
      keydown(event) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          // Cmd/Ctrl/Alt+Arrow stay with the caret.
          if (event.metaKey || event.ctrlKey || event.altKey) return;
          event.preventDefault();
          caused({ reason: 'list-navigation', event }, () =>
            listbox.move(event.key === 'ArrowDown' ? 1 : -1, event),
          );
          const key = store.get().highlighted;
          if (key !== null) listbox.element(key)?.scrollIntoView?.({ block: 'nearest' });
        } else if (event.key === 'Enter' && !isComposing(event)) {
          // A modified Enter that a shortcut claims is left to it. Otherwise it runs the item.
          // Ours: the item's `.click()` carries no modifiers (upstream's `onSelect` reads them).
          if ((event.ctrlKey || event.metaKey || event.altKey) && runsShortcut(shortcuts, event)) {
            return;
          }
          const key = store.get().highlighted;
          const el = key === null ? undefined : listbox.element(key);
          if (!el) return;
          event.preventDefault();
          clickForKey(el, event);
        }
      },
    };
  },
  agent: {
    actions: {
      run: (api, item: string) => api.run(item),
      // UI SDK c0159a7b's `setValue`: the highlight.
      setValue: (api, item: string | null) => api.highlight(item),
      setQuery: (api, query: string) => api.setQuery(query, 'imperative'),
    },
  },
  slots: {
    root: {},
    input: {
      role: 'combobox',
      focus: 'native',
      attrs: (state, view) => ({
        id: view.id('input'),
        value: state.query,
        'aria-expanded': true,
        'aria-autocomplete': 'list',
        // After UI SDK c6d8fea2: only while the list is in the page.
        'aria-controls': state.listed === false ? undefined : view.id('list'),
        'aria-activedescendant':
          state.highlighted === null ? undefined : view.id('item', state.highlighted),
      }),
      on: {
        change: (event, ctx) => {
          const { target } = event;
          if (target && 'value' in target && typeof target.value === 'string') {
            ctx.api.setQuery(target.value, 'input-change', event);
          }
        },
        keydown: (event, ctx) => ctx.api.keydown(event),
      },
      // A list that hasn't bound a microtask after the field isn't there.
      bind: (_el, { store }) => {
        queueMicrotask(() => {
          if (store.get().listed === null) store.set({ listed: false });
        });
      },
    },
    list: {
      role: 'listbox',
      attrs: (state, view) => ({
        id: view.id('list'),
        'aria-labelledby': view.id('input'),
        'aria-busy': state.listStatus === 'loading' ? 'true' : undefined,
      }),
      bind: (el, { store, api }) => {
        store.set({ listed: true });
        const unpaging = api.paging.bind(el);
        return () => {
          unpaging();
          store.set({ listed: false });
        };
      },
      update: (_el, { api }) => api.paging.update(),
    },
    item: {
      role: 'option',
      focus: 'active-descendant',
      props: slotProps<ItemProps>({ value: true, disabled: true, index: true }),
      attrs: (state, view) => {
        const on = state.highlighted === view.key;
        const { index } = view.props;
        return {
          id: view.id('item', view.key),
          tabIndex: -1,
          'aria-posinset': index === undefined ? undefined : index + 1,
          'aria-setsize': index === undefined ? undefined : view.api.size(),
          'aria-selected': on,
          'data-highlighted': present(on),
          'aria-disabled': view.props.disabled ? 'true' : undefined,
          'data-disabled': present(view.props.disabled),
        };
      },
      reads: (state, view) =>
        `${state.highlighted === view.key},${view.props.index === undefined ? '' : view.api.size()}`,
      on: {
        pointerdown: (event, ctx) => holdFocus(event, ctx.el),
        mousedown: (event, ctx) => holdFocus(event, ctx.el),
        // Not pointerenter: a list mounting or scrolling under a resting pointer keeps the
        // highlight (SM-B2). A pointer highlight never scrolls (SM-B13).
        pointermove: (event, ctx) => {
          if (!ctx.props.disabled && ctx.key !== undefined) ctx.api.hover(String(ctx.key), event);
        },
        // A disabled link does not navigate (SM-B8).
        click: (event, ctx) => {
          if (ctx.props.disabled) event.preventDefault();
        },
      },
      bind: (el, ctx) => ctx.api.register(String(ctx.key), el, Boolean(ctx.props.disabled)),
      update: (_el, ctx) => ctx.api.setDisabled(String(ctx.key), Boolean(ctx.props.disabled)),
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
    empty: {},
    // UI SDK `statusPart`: a polite live region for loading and result counts; its content is
    // yours. While it is mounted the root announces nothing, so nothing is read twice.
    status: {
      role: 'status',
      attrs: state => ({
        'aria-live': 'polite',
        'aria-atomic': 'true',
        'data-loading': present(state.listStatus === 'loading'),
      }),
      bind: (_el, { api }) => api.bindStatus(),
    },
  },
});
