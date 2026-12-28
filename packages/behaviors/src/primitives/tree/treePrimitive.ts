// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Ours keyed like components/TreeView (a tab stop per pressable row); flat mode and
// `navigation: 'apg'` run UI SDK's keys. From UI SDK's tree: `onAction` (pending), `current`
// (aria-current, ancestors expand, the stop first) and `loadChildren` (on our `createLazyChildren`;
// a sync result opens at once) and the `item-press` expand reason. Not ported: `activation`,
// `expandOnPress`, `pendingAnnouncement`, the `announcement` option (ours says English) and the
// expand/collapse announcements.
import { DEV, devWarn } from '#dev';

import { announcePending, isPromise, runAction } from '../../behaviors/core/action';
import { createRovingFocus, type RovingDatum } from '../../behaviors/focus-and-keys/rovingFocus';
import { createListPaging, type ListPagingOptions } from '../../behaviors/lists/listPaging';
import type { ListStatus } from '../../behaviors/lists/loadMore';
import { createDisclosure, type DisclosureReason } from '../../behaviors/motion/disclosure';
import { announce } from '../../behaviors/platform/announce';
import { createSelection } from '../../behaviors/selection/selection';
import { createLazyChildren } from '../../behaviors/trees/lazyChildren';
import { createTreeNavigation } from '../../behaviors/trees/treeNavigation';
import {
  type TreeCheckedState,
  type TreeCheckStrategy,
  toggleTreeChecked,
  treeCheckedStates,
} from '../../collections/treeChecked';
import {
  createTreeCollection,
  type TreeCollection,
  type TreeItemData,
  type TreeRow,
  treeDataNodes,
  visibleTreeRows,
} from '../../collections/treeCollection';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import { createOrder } from '../../kernel/order';
import { changeSource } from '../../kernel/source';
import type { ChangeDetails, ChangeSource, ListHighlightDetails } from '../../kernel/types';
import { labelOf } from '../../text/typeahead';

/** @stable */
export type TreeSelectReason = 'item-press' | 'imperative';
/** @stable */
export type TreeCheckReason = 'item-press' | 'imperative';

/**
 * Why branches open or close: `item-press` for a press on a branch's row (a click, Enter or Space,
 * as UI SDK's), `trigger-press` for its Toggle, `list-navigation` for the arrows and `*`,
 * `imperative` for an api or agent call, `current` revealing its ancestors, and a load finishing.
 * @experimental
 */
export type TreeExpandReason = DisclosureReason | 'item-press';

/**
 * What `onAction` receives besides the item's value.
 * @experimental
 */
export interface TreeActionDetails {
  /** The click or key press that ran it. */
  event?: Event;
  /** How it was chosen, like `"mouse"`, `"keyboard"` or `"agent"`. */
  source: ChangeSource;
}

/**
 * How the keys move between rows in the nested mode. `'rows'` (default, as components/TreeView):
 * every pressable row is a tab stop and there are no Up/Down/Home/End. `'apg'`: the APG tree, as
 * flat mode is: one tab stop, Up/Down/Home/End/Right/Left/`*` and typeahead over the rows that
 * show. Flat mode (`items`) is always `'apg'`. Set it once; it isn't read again after mount.
 * @experimental
 */
export type TreeNavigationMode = 'rows' | 'apg';

/** `onLoadMore` pages the root rows in flat mode (`items`) only; nested mode ignores it. */
interface TreeCommon extends ListPagingOptions {
  /** Rows select on press; otherwise a branch row's press opens or closes it. */
  selectable?: boolean;
  /** Disables every item. */
  disabled?: boolean;
  /** The open branches, by item value. */
  expanded?: string[];
  /** The open branches at first, uncontrolled. */
  defaultExpanded?: string[];
  /** Called before a branch opens or closes; `details.cancel()` keeps the current value. */
  onExpandedChange?: (value: string[], details: ChangeDetails<TreeExpandReason>) => void;
  /** The checked items, as `checkStrategy` reports them (rows with a Checkbox show them). */
  checked?: string[];
  /** The checked items at first, uncontrolled. */
  defaultChecked?: string[];
  /** Called before a check changes; `details.cancel()` keeps the current value. */
  onCheckedChange?: (value: string[], details: ChangeDetails<TreeCheckReason>) => void;
  /** How checks cascade and what `checked` lists. Defaults to `'leaf'`. */
  checkStrategy?: TreeCheckStrategy;
  /**
   * The whole tree as data: flat mode, for a list that renders only some rows (a virtualized
   * window). Render the rows of `visibleTreeRows(items, expanded)` as sibling `TreeItem`s (no
   * `TreeGroup`), reading `expanded` inside the root with `useTreeState(state => state.expanded)`
   * when you don't control it; level, place, branch and `disabled` come from the data. One tab stop, with
   * UI SDK's keys over every row that shows, mounted or not: Up/Down/Home/End, Right/Left, `*`,
   * typeahead, Enter and Space. The check cascade runs over the data. With a `TreeCheckbox` in the
   * rows, Space checks the row and the treeitem carries `aria-checked` (an APG checkbox tree; the
   * Checkbox and Toggle are `aria-hidden`). Pass the same array while the tree is the same.
   */
  items?: readonly TreeItemData[];
  /** Flat mode: a move by keyboard (or to the stop), mounted or not: scroll to `details.index`. */
  onHighlight?: (value: string, details: ListHighlightDetails) => void;
  /**
   * Runs when an item is pressed (a click, Enter or Space), after its selection or branch change,
   * like opening a file. With it every enabled row presses, so in the nested mode every row is a
   * tab stop. Return a Promise to mark the item pending (`data-pending`, `aria-busy`) until it
   * settles; presses on it wait, and after a second "Loading" is announced. UI SDK's.
   */
  onAction?: (value: string, details: TreeActionDetails) => unknown;
  /**
   * The item of the page shown now: it gets `aria-current="page"` and `data-current`, its
   * ancestors expand (at first and whenever it changes, with reason `imperative`), and in the APG
   * keys it takes the tab stop first. UI SDK's. In the nested mode its ancestors expand once its
   * row mounts.
   */
  current?: string | null;
  /**
   * Loads a branch's children the first time it opens with none (`branch` without children, or
   * `children: []` in `items`). The item shows `data-loading` and `aria-busy` and the branch
   * opens once the result settles (a non-Promise opens at once); a rejection or throw marks it
   * `data-failed` and the next open tries again. Opening it again while loading cancels through
   * `signal`. Render the children yourself when it resolves. UI SDK's, on `createLazyChildren`.
   */
  loadChildren?: (value: string, details: { signal: AbortSignal }) => unknown;
  /** The nested mode's keys: `'rows'` (default, every row a tab stop) or `'apg'`. */
  navigation?: TreeNavigationMode;
}

/**
 * `multiple` absent: one selected item or none; `multiple`: any set, each press toggling its row.
 * @experimental
 */
export type TreeOptions = TreeCommon &
  (
    | {
        /** Any set of items can be selected, each press toggling its row. Default false. */
        multiple?: false;
        /** The selected item; `null` selects none. */
        value?: string | null;
        /** The selected item at first, uncontrolled. */
        defaultValue?: string | null;
        /** Called before the change; `details.cancel()` keeps the current value. */
        onValueChange?: (value: string | null, details: ChangeDetails<TreeSelectReason>) => void;
      }
    | {
        multiple: true;
        value?: string[];
        defaultValue?: string[];
        onValueChange?: (value: string[], details: ChangeDetails<TreeSelectReason>) => void;
      }
  );

/** @experimental */
export interface TreeState {
  value: string | null | string[];
  expanded: string[];
  checked: string[];
  disabled: boolean;
  selectable: boolean;
  multiple: boolean;
  strategy: TreeCheckStrategy;
  /** Bumped when rows mount or unmount, so checked states (which read the tree's shape) recompute. */
  shape: number;
  /** Flat mode: the row holding the tab stop. */
  stop: string | null;
  /** @internal This render's `items` option, so attrs read the data of the render they're in. */
  items: readonly TreeItemData[] | undefined;
  /** @internal The `status` option, so the root's `aria-busy` renders again when it changes. */
  listStatus: ListStatus | undefined;
  /** @internal How many Checkboxes are mounted: flat mode checks on the treeitem while any are. */
  boxes: number;
  /** The `current` option: the item of the page shown now, or `null`. */
  current: string | null;
  /** Branches whose children are loading (`loadChildren`). */
  loading: string[];
  /** Branches whose last load failed. */
  failed: string[];
  /** Items whose `onAction` Promise hasn't settled. */
  pending: string[];
  /** The nested mode's keys; flat mode is always `'apg'`. */
  navigation: TreeNavigationMode;
  /** @internal Whether `onAction` is given, so every enabled row presses. */
  actionable: boolean;
}

type ItemProps = {
  value: string;
  parent?: string | null;
  branch?: boolean;
  disabled?: boolean;
  /** `false`: a row a selectable tree can't select (a folder in a file picker). */
  selectable?: boolean;
};
type PartProps = { value: string; branch?: boolean; disabled?: boolean; selectable?: boolean };
const partProps = slotProps<PartProps>({
  value: true,
  branch: true,
  disabled: true,
  selectable: true,
});

/**
 * A mounted row as the tree reads it.
 * @experimental
 */
export interface TreeRowData {
  el: HTMLElement;
  parent: string | null;
  branch: boolean;
  disabled: boolean;
  selectable: boolean;
}

const present = (flag: unknown) => (flag ? '' : undefined);
const keysOf = (value: TreeState['value']) =>
  Array.isArray(value) ? value : value === null ? [] : [value];
const isOff = (state: TreeState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
const isOn = (state: TreeState, key: string) => keysOf(state.value).includes(key);
const canSelect = (state: TreeState, props: { disabled?: boolean; selectable?: boolean }) =>
  state.selectable && props.selectable !== false && !isOff(state, props);
const openState = (state: TreeState, key: string) =>
  state.expanded.includes(key) ? 'open' : 'closed';
const ariaChecked = (checked: TreeCheckedState) =>
  checked === 'indeterminate' ? 'mixed' : String(checked);
/**
 * A row that presses (and so takes Tab, Enter, Space and Right/Left): in a selectable tree a
 * selectable one, else a branch, as components/TreeView. Other rows still take focus on a click.
 */
const isActive = (
  state: TreeState,
  props: { disabled?: boolean; branch?: boolean; selectable?: boolean },
) =>
  !isOff(state, props) &&
  (state.actionable || (state.selectable ? props.selectable !== false : Boolean(props.branch)));
/** The APG keys: flat mode, or the nested mode with `navigation: 'apg'`. */
const apg = (state: TreeState) => Boolean(state.items) || state.navigation === 'apg';
/** APG keys with Checkboxes: an APG checkbox tree, checked on the treeitem by Space. */
const flatChecks = (state: TreeState) => apg(state) && state.boxes > 0;
const without = (list: string[], key: string) => list.filter(other => other !== key);
const dataChecked = (checked: TreeCheckedState) =>
  checked === 'indeterminate' ? 'indeterminate' : checked ? 'checked' : 'unchecked';

// What a row registers with (`bind`) and updates to.
const rowData = (ctx: {
  store: { get(): TreeState };
  props: ItemProps;
}): Omit<TreeRowData, 'el'> => ({
  parent: ctx.props.parent ?? null,
  branch: Boolean(ctx.props.branch),
  disabled: isOff(ctx.store.get(), ctx.props),
  selectable: ctx.props.selectable !== false,
});

/**
 * Tree view, keyed like components/TreeView: nested `role="treeitem"`s in a named `role="tree"`, each
 * branch's children in a `role="group"` inside it (kept mounted, `inert` while closed). Every
 * pressable row is a tab stop; Enter and Space press it, Right opens and Left closes a branch, and a
 * key a row doesn't take goes on to the rows around it. No Up/Down/Home/End between rows: for an APG
 * tree (one tab stop, arrows, `checkPattern(el, 'tree')`), use flat mode (`items`) or
 * `navigation: 'apg'`. Optional single or multiple selection and tri-state checks; UI SDK's
 * `onAction`, `current` and `loadChildren`.
 * @experimental
 */
export const tree = definePrimitive({
  name: 'tree-view',
  state: (options: TreeOptions): TreeState => {
    const value = options.value ?? options.defaultValue ?? (options.multiple ? [] : null);
    const current = options.current ?? null;
    let expanded = options.expanded ?? options.defaultExpanded ?? [];
    // UI SDK: with data, the current item's ancestors start expanded (uncontrolled only).
    if (options.items && current !== null && options.expanded === undefined) {
      const shape = createTreeCollection(treeDataNodes(options.items));
      if (shape.has(current)) expanded = [...new Set([...expanded, ...shape.ancestors(current)])];
    }
    return {
      value,
      expanded,
      checked: options.checked ?? options.defaultChecked ?? [],
      disabled: false,
      selectable: false,
      multiple: false,
      strategy: 'leaf',
      shape: 0,
      stop: null,
      items: undefined,
      listStatus: options.status,
      boxes: 0,
      current,
      loading: [],
      failed: [],
      pending: [],
      navigation: options.navigation ?? 'rows',
      actionable: options.onAction !== undefined,
    };
  },
  sync: options => ({
    current: options.current ?? null,
    navigation: options.navigation ?? 'rows',
    actionable: options.onAction !== undefined,
    disabled: options.disabled ?? false,
    selectable: options.selectable ?? false,
    multiple: options.multiple ?? false,
    strategy: options.checkStrategy ?? 'leaf',
    items: options.items,
    listStatus: options.status,
  }),
  controlled: ['value', 'expanded', 'checked'],
  options: {
    multiple: 'boolean',
    selectable: 'boolean',
    checkStrategy: 'string',
    items: 'value',
    onHighlight: 'callback',
    onLoadMore: 'callback',
    onAction: 'callback',
    loadChildren: 'callback',
    current: 'string',
    navigation: 'string',
    status: 'string',
    value: 'value',
    expanded: 'list',
    checked: 'list',
  },
  api: ctx => {
    const { store } = ctx;
    // The mounted rows, for checks (the tree's shape, nested mode) and presses.
    const rows = new Map<string, TreeRowData>();
    // The same rows in document order, sorted once and kept until one joins, leaves or moves;
    // rows out of the page go last, in registration order.
    const rowOrder = createOrder<{ key: string; el: HTMLElement }>();
    const ordered = (): [string, TreeRowData][] => {
      const list = rowOrder.list();
      const all = list.flatMap(({ key }): [string, TreeRowData][] => {
        const row = rows.get(key);
        return row ? [[key, row]] : [];
      });
      if (list.length < rows.size) {
        for (const entry of rows) if (!entry[1].el.isConnected) all.push(entry);
      }
      return all;
    };
    // Flat mode's data: its collection and items by value, rebuilt when `items` changes.
    let data:
      | { items: readonly TreeItemData[]; tree: TreeCollection; nodes: Map<string, TreeItemData> }
      | undefined;
    const dataOf = (items: readonly TreeItemData[]) => {
      if (data?.items !== items) {
        const nodes = treeDataNodes(items);
        data = {
          items,
          tree: createTreeCollection(nodes),
          nodes: new Map(nodes.map(node => [node.key, node.item])),
        };
      }
      return data;
    };
    // The rows that show, from the committed data and expanded keys.
    let shown:
      | {
          items: readonly TreeItemData[];
          expanded: string[];
          rows: TreeRow[];
          at: Map<string, TreeRow>;
        }
      | undefined;
    const visible = () => {
      const { items = [], expanded } = store.get();
      if (shown?.items !== items || shown.expanded !== expanded) {
        const list = visibleTreeRows(items, expanded);
        shown = {
          items,
          expanded,
          rows: list,
          at: new Map(list.map(row => [row.item.value, row])),
        };
      }
      return shown;
    };
    // The rows that show as roving data, rebuilt when they or the Root's `disabled` change.
    let datums: { rows: TreeRow[]; off: boolean; to: RovingDatum[] } | undefined;
    const rovingData = () => {
      if (!store.get().items) return;
      const list = visible().rows;
      const off = store.get().disabled;
      if (datums?.rows !== list || datums.off !== off) {
        datums = {
          rows: list,
          off,
          to: list.map(row => ({
            key: row.item.value,
            label: row.item.label,
            disabled: off || Boolean(row.item.disabled),
          })),
        };
      }
      return datums.to;
    };
    const expanded = createDisclosure(ctx, {
      key: 'expanded',
      multiple: () => true,
      collapsible: () => true,
      before: (value, reason, event) => beforeExpand(value, reason, event),
    });
    const reshape = () => store.set({ shape: store.get().shape + 1 });
    const offKey = (key: string) => {
      const { disabled, items } = store.get();
      if (disabled || rows.get(key)?.disabled) return true;
      // UI SDK `isDisabled` (tree-api.ts) ORs the row's own prop with the data.
      return Boolean(items && dataOf(items).nodes.get(key)?.disabled);
    };
    // UI SDK's keymap, used in flat mode only: no row registers with it in the nested mode.
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      // UI SDK `focusableWhenDisabled` defaults to true, as `TreeItemData.disabled` says.
      skipDisabled: false,
      // UI SDK: the current page's item, else the first selected.
      preferred: state => state.current ?? keysOf(state.value)[0] ?? null,
      typeahead: () => true,
      items: rovingData,
      reveal: (key, details) => {
        ctx.options().onHighlight?.(key, details);
        paging.reach(key);
      },
    });
    // R100: flat mode pages the root rows; focus on the last row that shows asks for more.
    let warned = false;
    const paging = createListPaging(ctx, {
      count: () => store.get().items?.length ?? 0,
      last: () => visible().rows.at(-1)?.item.value,
      pages: () => {
        const flat = store.get().items !== undefined;
        if (DEV && !flat && !warned && ctx.options().onLoadMore) {
          warned = true;
          devWarn(
            'WDS-B005',
            '[behaviors] tree: `onLoadMore` pages flat mode (`items`) only; it is ignored.',
          );
        }
        return flat;
      },
    });
    // `navigation: 'apg'` in the nested mode: the mounted rows whose branches are all open.
    const mountedRows = (): TreeRow[] => {
      const open = new Set(store.get().expanded);
      const shows = (row: TreeRowData): boolean => {
        if (row.parent === null) return true;
        const parent = rows.get(row.parent);
        return open.has(row.parent) && !!parent && shows(parent);
      };
      return ordered()
        .filter(([, row]) => shows(row))
        .map(([key, row], index) => ({
          // Only `value`, `children` (a branch) and `parent` are read by the navigation.
          item: { value: key, label: key, children: row.branch ? [] : undefined },
          parent: row.parent,
          level: 0,
          index,
        }));
    };
    const navigation = createTreeNavigation({
      roving,
      rows: () => (store.get().items ? visible().rows : mountedRows()),
      expanded,
    });
    // A focused row that leaves the rows that show hands focus to its parent.
    const rovingItem = (
      items: readonly TreeItemData[],
      key: string,
      row: Omit<TreeRowData, 'el'>,
    ) => ({ disabled: row.disabled, fallback: dataOf(items).tree.parent(key) ?? undefined });
    const isBranchKey = (key: string) => {
      const { items } = store.get();
      return items ? dataOf(items).tree.isBranch(key) : Boolean(rows.get(key)?.branch);
    };
    const hasChildren = (key: string) => {
      const { items } = store.get();
      if (items) return dataOf(items).tree.children(key).length > 0;
      for (const row of rows.values()) if (row.parent === key) return true;
      return false;
    };
    const rowLabel = (key: string) => {
      const el = rows.get(key)?.el.querySelector<HTMLElement>('[data-slot$="-row"]');
      return el ? labelOf(el) : key;
    };

    // UI SDK `loadChildren`, on our `createLazyChildren`: why each load's branch opens once it ends.
    const opening = new Map<string, { reason: TreeExpandReason; event?: Event }>();
    const lazy = createLazyChildren<never>({
      load: (key, details) => {
        const result = ctx.options().loadChildren?.(key, details);
        return isPromise(result) ? Promise.resolve(result).then(() => []) : [];
      },
      onChange: (key, status) => {
        const { loading, failed } = store.get();
        store.set({
          loading: status === 'loading' ? [...without(loading, key), key] : without(loading, key),
          failed: status === 'error' ? [...without(failed, key), key] : without(failed, key),
        });
        // ponytail: English like listPaging's; add UI SDK's `announcement` option when localized.
        if (status === 'loading') announce('Loading');
        else if (status === 'error') announce(`Couldn’t load ${rowLabel(key)}.`);
        const why = opening.get(key);
        if (status === 'loading' || !why) return;
        opening.delete(key);
        if (status === 'ready') {
          const next = [...store.get().expanded, key];
          if (beforeExpand(next, why.reason, why.event)) {
            change('expanded', next, { reason: why.reason, event: why.event });
          }
        }
      },
    });
    ctx.onConnect(() => () => {
      lazy.abort();
      opening.clear();
      store.set({ loading: [] });
    });
    const needsLoad = (key: string) =>
      ctx.options().loadChildren !== undefined &&
      lazy.status(key) !== 'ready' &&
      isBranchKey(key) &&
      !hasChildren(key);
    /**
     * Every open goes through here: a branch that needs its children loads them first, and opening
     * it again while it loads cancels. The other keys of the change still open.
     */
    function beforeExpand(value: string[], reason: TreeExpandReason, event?: Event): boolean {
      const { expanded: open } = store.get();
      const lazyKeys = value.filter(key => !open.includes(key) && needsLoad(key));
      if (!lazyKeys.length) return true;
      // The other keys first: a load that settles at once opens its key on top of them.
      const rest = value.filter(key => !lazyKeys.includes(key));
      if (rest.length !== open.length || rest.some(key => !open.includes(key))) {
        change('expanded', rest, { reason, event });
      }
      for (const key of lazyKeys) {
        if (lazy.status(key) === 'loading') {
          lazy.abort(key);
          opening.delete(key);
          store.set({ loading: without(store.get().loading, key) });
        } else {
          opening.set(key, { reason, event });
          lazy.retry(key);
        }
      }
      return false;
    }
    /** A row's own press opening or closing its branch: UI SDK's reason `item-press`. */
    function pressBranch(key: string, event?: Event) {
      const open = store.get().expanded;
      const next = open.includes(key) ? without(open, key) : [...open, key];
      if (beforeExpand(next, 'item-press', event)) {
        change('expanded', next, { reason: 'item-press', event });
      }
    }

    // `current`: its ancestors expand at first (the nested mode once its row mounts) and on change.
    let waiting: string | null = store.get().items ? null : store.get().current;
    function revealCurrent(key: string) {
      const { items, expanded: open } = store.get();
      let path: string[] = [];
      if (items) {
        const shape = dataOf(items).tree;
        if (shape.has(key)) path = shape.ancestors(key);
      } else {
        if (!rows.has(key)) {
          waiting = key;
          return;
        }
        for (let parent = rows.get(key)?.parent; parent; parent = rows.get(parent)?.parent) {
          path.unshift(parent);
        }
      }
      waiting = null;
      const hidden = path.filter(ancestor => !open.includes(ancestor));
      if (hidden.length) expanded.open(hidden, undefined, 'imperative');
    }
    ctx.onConnect(() => {
      let last = store.get().current;
      return store.subscribe(() => {
        const { current } = store.get();
        if (current === last) return;
        last = current;
        waiting = null;
        if (current !== null) revealCurrent(current);
      });
    });

    // UI SDK `act`: an `onAction` Promise marks its item pending until it settles.
    function act(key: string, event?: Event) {
      const action = ctx.options().onAction;
      if (!action) return;
      let quiet: (() => void) | undefined;
      runAction(
        details => action(key, { event, source: details.source }),
        changeSource('item-press', event),
        {
          pending: on => {
            const { pending } = store.get();
            if (on) {
              store.set({ pending: [...without(pending, key), key] });
              quiet = announcePending();
            } else {
              quiet?.();
              store.set({ pending: without(pending, key) });
            }
          },
          // Nothing follows an action, and a failure only ends the wait (as UI SDK's tree).
          done: () => undefined,
          failed: () => undefined,
        },
      );
    }

    const selection = createSelection(ctx, {
      key: 'value',
      mode: () => (ctx.options().multiple ? 'multiple' : 'single'),
      deselect: () => true,
      disabled: key => rows.get(key)?.selectable === false,
    });
    const change = createChange(ctx);

    const collection = (items = store.get().items) =>
      items
        ? dataOf(items).tree
        : createTreeCollection(
            ordered().map(([key, row]) => ({ key, parent: row.parent, branch: row.branch })),
          );
    /** A part's flags: in flat mode `branch` and `disabled` come from the data too. */
    const flags = <P extends { branch?: boolean; disabled?: boolean }>(
      state: TreeState,
      key: string,
      props: P,
    ): P => {
      if (!state.items) return props;
      const { tree: shape, nodes } = dataOf(state.items);
      return {
        ...props,
        branch: shape.isBranch(key),
        disabled: Boolean(props.disabled || nodes.get(key)?.disabled),
      };
    };
    /**
     * A row pressed: selects it when selectable, else opens or closes a branch. In a selectable
     * tree an unselectable row does nothing (its toggle still opens it), as components/TreeView.
     */
    function activate(key: string, event?: Event) {
      if (offKey(key) || store.get().pending.includes(key)) return;
      const row = rows.get(key);
      if (store.get().selectable) {
        // No Shift ranges: in components/TreeView a press toggles one row whatever the modifiers.
        if (row?.selectable !== false) selection.press(key, event);
      } else if (isBranchKey(key)) pressBranch(key, event);
      act(key, event);
    }
    // One pass over the tree per state, shared by every row's attrs.
    let cached: { state: TreeState; read: (key: string) => TreeCheckedState } | undefined;
    const checkedOf = (state: TreeState, key: string) => {
      const last = cached?.state;
      if (
        !cached ||
        last?.checked !== state.checked ||
        last.shape !== state.shape ||
        last.strategy !== state.strategy ||
        last.items !== state.items
      ) {
        cached = {
          state,
          read: treeCheckedStates(collection(state.items), state.checked, state.strategy),
        };
      }
      return cached.read(key);
    };

    function toggleChecked(key: string, event?: Event) {
      if (offKey(key)) return;
      const { checked, strategy } = store.get();
      const next = toggleTreeChecked(collection(), checked, key, {
        strategy,
        checkable: other => !offKey(other),
      });
      change('checked', next, { reason: 'item-press', event });
    }

    return {
      expanded,
      selection,
      checkedOf,
      roving,
      paging,
      flags,
      /** The data's collection (flat mode, else the mounted rows'), for `level` or `position`. */
      collection,
      /** Flat mode: the rows that show, kept while `items` and `expanded` stay the same. */
      rows: (): readonly TreeRow[] => visible().rows,
      /** Flat mode: the row of `key` that shows, if it does. */
      row: (key: string): TreeRow | undefined => visible().at.get(key),
      register(key: string, el: HTMLElement, data: Omit<TreeRowData, 'el'>) {
        const row = { el, ...data };
        rows.set(key, row);
        const unorder = rowOrder.add({ key, el });
        const flat = store.get().items;
        // The nested mode's APG keys: every mounted row joins, falling back to its parent.
        const nestedApg = !flat && store.get().navigation === 'apg';
        const nestedItem = () => ({ disabled: row.disabled, fallback: row.parent ?? undefined });
        // Flat mode: the shape is the data's, so a mount changes nothing but late focus.
        const unroving = flat
          ? roving.register(key, el, rovingItem(flat, key, data))
          : nestedApg
            ? roving.register(key, el, nestedItem())
            : undefined;
        if (!flat) reshape();
        // The current item's ancestors expand once it and they have mounted (a microtask later).
        if (key === waiting) queueMicrotask(() => waiting === key && revealCurrent(key));
        return () => {
          unroving?.();
          unorder();
          if (rows.get(key) !== row) return;
          rows.delete(key);
          if (!flat) reshape();
        };
      },
      update(key: string, data: Omit<TreeRowData, 'el'>) {
        const row = rows.get(key);
        if (!row) return;
        const moved = row.parent !== data.parent || row.branch !== data.branch;
        Object.assign(row, data);
        const flat = store.get().items;
        if (flat) roving.update(key, rovingItem(flat, key, data));
        else {
          if (store.get().navigation === 'apg') {
            roving.update(key, { disabled: row.disabled, fallback: row.parent ?? undefined });
          }
          if (moved) reshape();
        }
      },
      /**
       * Flat mode: a key pressed in a row. Enter presses it, Space too (it checks the row while
       * Checkboxes are mounted); the rest are UI SDK's tree keys.
       */
      keydownFlat(key: string, event: KeyboardEvent) {
        if (event.defaultPrevented) return;
        // UI SDK: Space while typing continues the typeahead query.
        if (event.key === 'Enter' || (event.key === ' ' && !roving.typing())) {
          event.preventDefault();
          if (event.key === ' ' && flatChecks(store.get())) toggleChecked(key, event);
          else activate(key, event);
          return;
        }
        // R104: ArrowDown pressed against the last row asks again (End re-focuses it, so it reveals).
        if (navigation.keydown(event) === undefined && event.key === 'ArrowDown') paging.reach(key);
      },
      activate,
      /** Whether a part's row is disabled, by the Root, its props or (flat mode) the data. */
      offKey: (key: string, props: { disabled?: boolean }) =>
        isOff(store.get(), flags(store.get(), key, props)),
      toggleChecked,
      /** @internal A mounted Checkbox: flat mode checks on the treeitem while any is. */
      box() {
        store.set({ boxes: store.get().boxes + 1 });
        return () => store.set({ boxes: store.get().boxes - 1 });
      },
      /** Checks exactly `value` (an agent's `setChecked`), reason `imperative`; false when canceled. */
      setChecked: (value: string[], event?: Event) =>
        change('checked', value, { reason: 'imperative', event }),
      // After UI SDK a14cbce3.
      /** @internal What the agent bridge reads: whether an item has children to expand. */
      internal: { isBranch: (key: string) => collection().isBranch(key) },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string | string[] | null) =>
        api.selection.set(value === null ? [] : [value].flat()),
      setChecked: (api, value: string[]) => api.setChecked(value),
      setExpanded: (api, value: string[]) => api.expanded.set(value),
    },
    closed: true,
    // Flat mode's data, collapsed branches included; the nested mode's rows are on the page.
    items: (_api, state) => state.items,
  },
  slots: {
    root: {
      role: 'tree',
      attrs: state => ({
        'aria-multiselectable': (state.selectable && state.multiple) || undefined,
        'aria-disabled': state.disabled || undefined,
        'data-disabled': present(state.disabled),
        'aria-busy': state.listStatus === 'loading' ? 'true' : undefined,
      }),
      bind: (el, ctx) => ctx.api.paging.bind(el),
      update: (_el, ctx) => ctx.api.paging.update(),
    },
    item: {
      role: 'treeitem',
      focus: 'tab-stop',
      props: slotProps<ItemProps>({
        value: true,
        parent: true,
        branch: true,
        disabled: true,
        selectable: true,
      }),
      attrs: (state, view) => {
        const key = String(view.key);
        const props = view.api.flags(state, key, view.props);
        const current = state.current === key;
        const loading = state.loading.includes(key);
        const pending = state.pending.includes(key);
        const own = {
          tabIndex: isActive(state, props) ? 0 : -1,
          'aria-expanded': props.branch ? state.expanded.includes(key) : undefined,
          'aria-selected': canSelect(state, props) ? isOn(state, key) : undefined,
          // A div takes no `disabled`: the adapter turns it into `aria-disabled`.
          disabled: isOff(state, props) || undefined,
          'aria-current': current ? ('page' as const) : undefined,
          'aria-busy': loading || pending ? ('true' as const) : undefined,
          'data-current': present(current),
          'data-loading': present(loading),
          'data-failed': present(state.failed.includes(key)),
          'data-pending': present(pending),
        };
        if (!apg(state)) return own;
        // APG keys: one tab stop, and an APG checkbox tree with Checkboxes.
        const keyed = {
          ...own,
          'aria-checked': flatChecks(state)
            ? ariaChecked(view.api.checkedOf(state, key))
            : undefined,
          tabIndex: view.api.roving.tabIndex(state.stop, key, isOff(state, props)),
        };
        if (!state.items) return keyed;
        // Flat mode: the place in the tree from the data (no nested groups).
        const shape = view.api.collection(state.items);
        const { index, size } = shape.position(key);
        return {
          ...keyed,
          'aria-level': shape.level(key),
          'aria-posinset': index,
          'aria-setsize': size,
        };
      },
      reads: (state, view) => {
        const key = String(view.key);
        const { branch, disabled } = view.api.flags(state, key, view.props);
        const shape = state.items && view.api.collection(state.items);
        const place = shape?.position(key);
        return [
          state.disabled,
          state.selectable,
          branch,
          disabled,
          state.expanded.includes(key),
          isOn(state, key),
          view.api.roving.tabIndex(state.stop, key, state.disabled || disabled),
          shape?.level(key),
          place?.index,
          place?.size,
          flatChecks(state) && view.api.checkedOf(state, key),
          state.actionable,
          state.navigation,
          state.current === key,
          state.loading.includes(key),
          state.failed.includes(key),
          state.pending.includes(key),
        ].join();
      },
      on: {
        click: (event, ctx) => {
          // Clicks in the subtree bubble here; only one on this item's own row presses it.
          const { target } = event;
          const row =
            target instanceof viewOf(ctx.el).Element ? target.closest('[data-slot$="-row"]') : null;
          if (row?.closest('[role="treeitem"]') !== ctx.el) return;
          const state = ctx.store.get();
          if (isActive(state, ctx.api.flags(state, String(ctx.key), ctx.props))) {
            ctx.api.activate(String(ctx.key), event);
          }
        },
        keydown: (event, ctx) => {
          if (ctx.store.get().items) {
            ctx.api.keydownFlat(String(ctx.key), event);
            return;
          }
          if (apg(ctx.store.get())) {
            // Nested rows: a key bubbling from a row inside this one is that row's.
            const { target } = event;
            if (
              target instanceof viewOf(ctx.el).Element &&
              target.closest('[role="treeitem"]') === ctx.el
            ) {
              ctx.api.keydownFlat(String(ctx.key), event);
            }
            return;
          }
          // As components/TreeView: a row that doesn't take the key (a leaf, a disabled row, Right on
          // an open branch) lets it bubble to the rows around it, which take it for themselves. A
          // taken key is prevented, so the rows further out skip it. Focus stays where it is.
          const state = ctx.store.get();
          if (!isActive(state, ctx.props) || state.pending.includes(String(ctx.key))) return;
          const key = String(ctx.key);
          const open = state.expanded.includes(key);
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            ctx.api.activate(key, event);
          } else if (ctx.props.branch && event.key === 'ArrowRight' && !open) {
            event.preventDefault();
            ctx.api.expanded.open(key, event, 'list-navigation');
          } else if (ctx.props.branch && event.key === 'ArrowLeft' && open) {
            event.preventDefault();
            ctx.api.expanded.close(key, event, 'list-navigation');
          }
        },
      },
      bind: (el, ctx) => ctx.api.register(String(ctx.key), el, rowData(ctx)),
      update: (_el, ctx) => ctx.api.update(String(ctx.key), rowData(ctx)),
    },
    row: {
      props: partProps,
      attrs: (state, view) => {
        const key = String(view.key);
        const props = view.api.flags(state, key, view.props);
        return {
          'data-state': props.branch ? openState(state, key) : undefined,
          // `"true"` when set, as components/TreeView's row renders them.
          'data-selected': (canSelect(state, props) && isOn(state, key)) || undefined,
          'data-disabled': isOff(state, props) || undefined,
        };
      },
    },
    toggle: {
      props: partProps,
      attrs: (state, view) => ({
        type: 'button',
        // Out of the Tab order, but a click focuses it (as components/TreeView's); keys pressed
        // there bubble to its row. Flat mode is an APG tree, which owns only treeitems: Right and
        // Left open and close, so the button is hidden.
        tabIndex: -1,
        'aria-hidden': apg(state) ? true : undefined,
        disabled: isOff(state, view.api.flags(state, String(view.key), view.props)) || undefined,
      }),
      press: (ctx, event) => {
        // Handled here: the row around it must not press too.
        event?.preventDefault();
        if (ctx.api.offKey(String(ctx.key), ctx.props)) return;
        ctx.api.expanded.toggle(String(ctx.key), event);
        // APG keys: focus leaves the hidden button for its row.
        if (apg(ctx.store.get())) ctx.el.closest<HTMLElement>('[role="treeitem"]')?.focus();
      },
    },
    group: {
      role: 'group',
      props: partProps,
      attrs: (state, view) => {
        const closed = openState(state, String(view.key)) === 'closed';
        return { 'data-state': closed ? 'closed' : 'open', inert: closed || undefined };
      },
    },
    checkbox: {
      // Nested mode: a tab stop of its own, like the Checkbox components/TreeView rows compose.
      // Flat mode: hidden and not focusable; the treeitem is checked (APG checkbox tree).
      role: 'checkbox',
      focus: state => (apg(state) ? { none: 'the APG keys check on the treeitem' } : 'tab-stop'),
      props: partProps,
      attrs: (state, view) => {
        const checked = view.api.checkedOf(state, String(view.key));
        const off = isOff(state, view.api.flags(state, String(view.key), view.props));
        return {
          // APG keys: not focusable, so a click focuses its treeitem.
          tabIndex: apg(state) ? undefined : off ? -1 : 0,
          'aria-hidden': apg(state) ? true : undefined,
          'aria-checked': ariaChecked(checked),
          'data-state': dataChecked(checked),
          // Its row carries aria-disabled; out of the Tab order like a disabled input.
          'data-disabled': present(off),
        };
      },
      on: {
        click: (event, ctx) => {
          // Handled here: the row around it must not press too.
          event.preventDefault();
          ctx.api.toggleChecked(String(ctx.key), event);
        },
        keydown: (event, ctx) => {
          // Space checks it, and stops there (components/TreeView's row takes Space from its
          // Checkbox, so a keyboard can't check a branch: not copied). Enter goes on to the row.
          if (event.key !== ' ') return;
          event.preventDefault();
          ctx.api.toggleChecked(String(ctx.key), event);
        },
      },
      bind: (_el, ctx) => ctx.api.box(),
    },
  },
});
