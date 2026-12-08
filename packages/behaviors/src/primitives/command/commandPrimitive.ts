// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A search field over a list (UI SDK `components/command`): focus stays in the field, the arrows
// move a highlight named by `aria-activedescendant`, and Enter clicks the highlighted item.
// The highlight runs on the shared listbox engine (L1-18), as upstream's does.
// ponytail: keyboard, ARIA, highlight and query only. UI SDK's filter/ranking, data `items`,
// pages, pending commands and the controller are skipped (DS filters in the consumer); add each
// when a consumer needs it.
import { runsShortcut, shortcuts } from '../../behaviors/shortcuts';
import { createListboxEngine, type Listbox, noFiltering } from '../../collections/listboxEngine';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { isComposing } from '../../kernel/events';
import { clickForKey } from '../../kernel/source';
import type { ChangeDetails } from '../../kernel/types';

/** @experimental */
export type CommandReason =
  | 'input-change'
  /** Not sent by the parts: for a clear button of yours that calls `setQuery('', 'clear-press')`. */
  | 'clear-press'
  | 'item-press'
  | 'keyboard'
  | 'pointer'
  | 'imperative';

/** @stable */
export interface CommandOptions {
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
}

/** @experimental */
export type CommandState = {
  query: string;
  /** The highlighted item's key, or `null`. */
  highlighted: string | null;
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
}

/**
 * The api with the listbox engine behind its highlight.
 * @internal
 */
export interface CommandInternals extends CommandApi {
  /** @internal */
  listbox: Listbox;
}

type ItemProps = { value?: string; disabled?: boolean };

const present = (flag: unknown) => (flag ? '' : undefined);

// UI SDK `holdFocus`: a press on an item takes no focus, so typing goes on in the field. A press on
// a field inside the item still focuses it. Firefox moves focus on mousedown even when pointerdown
// was canceled, so both are held.
const fields = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
function holdFocus(event: Event, el: HTMLElement) {
  const field = (event.target as Element).closest(fields);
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
  state: (options: CommandOptions): CommandState => ({
    query: options.query ?? options.defaultQuery ?? '',
    highlighted: null,
    labelled: [],
    listed: null,
  }),
  controlled: ['query'],
  options: { autoHighlight: 'boolean', loop: 'boolean', query: 'string' },
  api: (ctx): CommandInternals => {
    const { store } = ctx;
    const change = createChange(ctx);
    // Ours: each item's own disabled flag, read live by the engine; upstream reads its props.
    const off = new Map<string, boolean>();
    const listbox = createListboxEngine(
      {
        store,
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
    const highlight = (key: string | null) => {
      if (store.get().highlighted !== key) listbox.highlight(key);
    };
    // After the list or the query changed: the first enabled item, or (without autoHighlight) the
    // current one while it is still there. One pass per tick, after the commit's binds.
    let settling = false;
    const settle = () => {
      if (settling) return;
      settling = true;
      queueMicrotask(() => {
        settling = false;
        const current = store.get().highlighted;
        if (ctx.options().autoHighlight ?? true) highlight(listbox.firstEnabled() ?? null);
        else if (current !== null && !listbox.entries().some(e => e.key === current && !e.disabled))
          highlight(null);
      });
    };
    const setQuery = (query: string, reason: CommandReason = 'imperative', event?: Event) => {
      const accepted = change('query', query, { reason, event });
      if (accepted) settle();
      return accepted;
    };
    return {
      listbox,
      setQuery,
      highlight: key => highlight(key === null || listbox.element(key) ? key : null),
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
          if (store.get().highlighted === key) highlight(null);
          settle();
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
          listbox.move(event.key === 'ArrowDown' ? 1 : -1, event);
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
        change: (event, ctx) =>
          ctx.api.setQuery((event.target as HTMLInputElement).value, 'input-change', event),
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
      attrs: (_state, view) => ({
        id: view.id('list'),
        'aria-labelledby': view.id('input'),
      }),
      bind: (_el, { store }) => {
        store.set({ listed: true });
        return () => store.set({ listed: false });
      },
    },
    item: {
      role: 'option',
      focus: 'active-descendant',
      props: slotProps<ItemProps>({ value: true, disabled: true }),
      attrs: (state, view) => {
        const on = state.highlighted === view.key;
        return {
          id: view.id('item', view.key),
          tabIndex: -1,
          'aria-selected': on,
          'data-highlighted': present(on),
          'aria-disabled': view.props.disabled ? 'true' : undefined,
          'data-disabled': present(view.props.disabled),
        };
      },
      reads: (state, view) => String(state.highlighted === view.key),
      on: {
        pointerdown: (event, ctx) => holdFocus(event, ctx.el),
        mousedown: (event, ctx) => holdFocus(event, ctx.el),
        // Not pointerenter: a list mounting or scrolling under a resting pointer keeps the
        // highlight (SM-B2). A pointer highlight never scrolls (SM-B13).
        pointermove: (_event, ctx) => {
          if (!ctx.props.disabled && ctx.key !== undefined) ctx.api.highlight(ctx.key);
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
  },
});
