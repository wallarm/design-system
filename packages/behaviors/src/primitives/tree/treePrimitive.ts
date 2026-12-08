import { DEV, devWarn } from '#dev';
import { createDisclosure, type DisclosureReason } from '../../behaviors/disclosure';
import { createListPaging, type ListPagingOptions } from '../../behaviors/listPaging';
import type { ListStatus } from '../../behaviors/loadMore';
import { createRovingFocus, type RovingDatum } from '../../behaviors/rovingFocus';
import { createSelection } from '../../behaviors/selection';
import { createTreeNavigation } from '../../behaviors/treeNavigation';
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
import type { ChangeDetails, ListHighlightDetails } from '../../kernel/types';

/** @stable */
export type TreeSelectReason = 'item-press' | 'imperative';
/** @stable */
export type TreeCheckReason = 'item-press' | 'imperative';

/** @experimental */
export type TreeExpandReason = DisclosureReason;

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
  !isOff(state, props) && (state.selectable ? props.selectable !== false : Boolean(props.branch));
/** Flat mode with Checkboxes: an APG checkbox tree, checked on the treeitem by Space. */
const flatChecks = (state: TreeState) => Boolean(state.items) && state.boxes > 0;
const dataChecked = (checked: TreeCheckedState) =>
  checked === 'indeterminate' ? 'indeterminate' : checked ? 'checked' : 'unchecked';
// Document order: parents before children (a branch's group is inside its treeitem).
const before = (a: HTMLElement, b: HTMLElement) =>
  a === b ? 0 : a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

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
 * tree (one tab stop, arrows, `checkPattern(el, 'tree')`), use flat mode (`items`). Optional single
 * or multiple selection and tri-state checks.
 * @experimental
 */
export const tree = definePrimitive({
  name: 'tree-view',
  state: (options: TreeOptions): TreeState => {
    const value = options.value ?? options.defaultValue ?? (options.multiple ? [] : null);
    return {
      value,
      expanded: options.expanded ?? options.defaultExpanded ?? [],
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
    };
  },
  sync: options => ({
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
    status: 'string',
    value: 'value',
    expanded: 'list',
    checked: 'list',
  },
  api: ctx => {
    const { store } = ctx;
    // The mounted rows, for checks (the tree's shape, nested mode) and presses.
    const rows = new Map<string, TreeRowData>();
    const ordered = () => [...rows].sort(([, a], [, b]) => before(a.el, b.el));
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
      if (!store.get().items) return undefined;
      const list = visible().rows;
      const off = store.get().disabled;
      if (datums?.rows !== list || datums.off !== off)
        datums = {
          rows: list,
          off,
          to: list.map(row => ({
            key: row.item.value,
            label: row.item.label,
            disabled: off || Boolean(row.item.disabled),
          })),
        };
      return datums.to;
    };
    const expanded = createDisclosure(ctx, {
      key: 'expanded',
      multiple: () => true,
      collapsible: () => true,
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
      preferred: state => keysOf(state.value)[0] ?? null,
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
    const navigation = createTreeNavigation({ roving, rows: () => visible().rows, expanded });
    // A focused row that leaves the rows that show hands focus to its parent.
    const rovingItem = (
      items: readonly TreeItemData[],
      key: string,
      row: Omit<TreeRowData, 'el'>,
    ) => ({ disabled: row.disabled, fallback: dataOf(items).tree.parent(key) ?? undefined });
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
      if (offKey(key)) return;
      const row = rows.get(key);
      const { selectable, items } = store.get();
      if (selectable) {
        // No Shift ranges: in components/TreeView a press toggles one row whatever the modifiers.
        if (row?.selectable !== false) selection.press(key, event);
      } else if (items ? dataOf(items).tree.isBranch(key) : row?.branch)
        expanded.toggle(key, event);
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
      )
        cached = {
          state,
          read: treeCheckedStates(collection(state.items), state.checked, state.strategy),
        };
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
        const flat = store.get().items;
        // Flat mode: the shape is the data's, so a mount changes nothing but late focus.
        const unroving = flat ? roving.register(key, el, rovingItem(flat, key, data)) : reshape();
        return () => {
          unroving?.();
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
        else if (moved) reshape();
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
        const own = {
          tabIndex: isActive(state, props) ? 0 : -1,
          'aria-expanded': props.branch ? state.expanded.includes(key) : undefined,
          'aria-selected': canSelect(state, props) ? isOn(state, key) : undefined,
          // A div takes no `disabled`: the adapter turns it into `aria-disabled`.
          disabled: isOff(state, props) || undefined,
        };
        if (!state.items) return own;
        // Flat mode: one tab stop, and the place in the tree from the data (no nested groups).
        const shape = view.api.collection(state.items);
        const { index, size } = shape.position(key);
        return {
          ...own,
          'aria-checked': flatChecks(state)
            ? ariaChecked(view.api.checkedOf(state, key))
            : undefined,
          tabIndex: view.api.roving.tabIndex(state.stop, key, isOff(state, props)),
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
        ].join();
      },
      on: {
        click: (event, ctx) => {
          // Clicks in the subtree bubble here; only one on this item's own row presses it.
          const row = (event.target as Element | null)?.closest?.('[data-slot$="-row"]');
          if (row?.closest('[role="treeitem"]') !== ctx.el) return;
          const state = ctx.store.get();
          if (isActive(state, ctx.api.flags(state, String(ctx.key), ctx.props)))
            ctx.api.activate(String(ctx.key), event);
        },
        keydown: (event, ctx) => {
          if (ctx.store.get().items) {
            ctx.api.keydownFlat(String(ctx.key), event);
            return;
          }
          // As components/TreeView: a row that doesn't take the key (a leaf, a disabled row, Right on
          // an open branch) lets it bubble to the rows around it, which take it for themselves. A
          // taken key is prevented, so the rows further out skip it. Focus stays where it is.
          const state = ctx.store.get();
          if (!isActive(state, ctx.props)) return;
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
        'aria-hidden': state.items ? true : undefined,
        disabled: isOff(state, view.api.flags(state, String(view.key), view.props)) || undefined,
      }),
      press: (ctx, event) => {
        // Handled here: the row around it must not press too.
        event?.preventDefault();
        if (ctx.api.offKey(String(ctx.key), ctx.props)) return;
        ctx.api.expanded.toggle(String(ctx.key), event);
        // Flat mode: focus leaves the hidden button for its row.
        if (ctx.store.get().items) ctx.el.closest<HTMLElement>('[role="treeitem"]')?.focus();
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
      focus: state => (state.items ? { none: 'flat mode checks on the treeitem' } : 'tab-stop'),
      props: partProps,
      attrs: (state, view) => {
        const checked = view.api.checkedOf(state, String(view.key));
        const off = isOff(state, view.api.flags(state, String(view.key), view.props));
        return {
          // Flat mode: not focusable, so a click focuses its treeitem.
          tabIndex: state.items ? undefined : off ? -1 : 0,
          'aria-hidden': state.items ? true : undefined,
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
