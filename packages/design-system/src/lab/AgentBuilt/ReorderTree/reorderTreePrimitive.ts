import {
  type ChangeDetails,
  createChange,
  createDisclosure,
  createRovingFocus,
  createTreeNavigation,
  createTreeReorder,
  type DisclosureReason,
  definePrimitive,
  slotProps,
  type TreePlace,
  type TreeReorderDraft,
  type TreeReorderReason,
  type TreeReorderRow,
} from '@wallarm-org/behaviors';
import {
  allNodes,
  isFolder,
  type ReorderTreeNode,
  type ReorderTreeRow,
  shownRows,
  toRows,
  toTree,
} from './treeOps';

/** Why the tree changed: a pointer drag, a keyboard move (Space, arrows, Space), or code. */
export type ReorderTreeReason = TreeReorderReason;

/** What moved, besides the new tree: its key, the folder it landed in and its place there. */
export type ReorderTreeMove = { key: string } & TreePlace;

/** Where an agent's `move` puts a row: before or after `target`, or last inside it. */
export type DropPosition = 'before' | 'after' | 'inside';

export interface ReorderTreeOptions {
  value?: ReorderTreeNode[] | undefined;
  defaultValue?: ReorderTreeNode[] | undefined;
  onValueChange?:
    | ((
        value: ReorderTreeNode[],
        details: ChangeDetails<ReorderTreeReason> & ReorderTreeMove,
      ) => void)
    | undefined;
  expanded?: string[] | undefined;
  defaultExpanded?: string[] | undefined;
  onExpandedChange?:
    | ((expanded: string[], details: ChangeDetails<DisclosureReason>) => void)
    | undefined;
}

export interface ReorderTreeState {
  value: ReorderTreeNode[];
  expanded: string[];
  /** Every node in reading order with its depth: what `createTreeReorder` moves. */
  flat: TreeReorderRow[];
  /** The row being moved and the rows as they show while it moves. */
  moving: TreeReorderDraft | null;
  /** Every node, by id. */
  nodes: Record<string, ReorderTreeNode>;
  /** The rows that show, in the draft's order while a row moves. */
  rows: ReorderTreeRow[];
  /** Each row that shows, by id. */
  byId: Record<string, ReorderTreeRow>;
  stop: string | null;
}

const shown = (
  flat: TreeReorderRow[],
  nodes: Record<string, ReorderTreeNode>,
  expanded: string[],
  moving: TreeReorderDraft | null,
) => {
  // A dropped draft (no keys) waits for the owner's rows; its row no longer moves.
  const rows = shownRows(
    moving?.rows ?? flat,
    nodes,
    expanded,
    moving?.keys.length ? moving.key : undefined,
  );
  return { rows, byId: Object.fromEntries(rows.map(row => [row.item.value, row])) };
};

const fromValue = (value: ReorderTreeNode[]) => ({
  flat: toRows(value),
  nodes: Object.fromEntries(allNodes(value).map(node => [node.value, node])),
});

// A focused row that leaves hands focus to its parent, else a neighbor.
const rovingItem = ({ rows, byId }: ReorderTreeState, key: string) => {
  const at = rows.findIndex(row => row.item.value === key);
  const fallback = byId[key]?.parent ?? (rows[at + 1] ?? rows[at - 1])?.item.value;
  return fallback ? { disabled: false, fallback } : { disabled: false };
};

// Where `id` lands for an agent's `move`, as `createTreeReorder.move` takes it.
const agentPlace = (rows: TreeReorderRow[], id: string, target: string, position: DropPosition) => {
  const end = (list: TreeReorderRow[], at: number) => {
    let next = at + 1;
    while ((list[next]?.depth ?? -1) > (list[at]?.depth ?? 0)) next++;
    return next;
  };
  const from = rows.findIndex(row => row.key === id);
  if (from < 0) return undefined;
  const block = new Set(rows.slice(from, end(rows, from)).map(row => row.key));
  const rest = rows.filter(row => !block.has(row.key));
  const at = rest.findIndex(row => row.key === target);
  const row = rest[at];
  if (!row) return undefined;
  const before = position === 'before' ? target : (rest[end(rest, at)]?.key ?? null);
  return { before, depth: row.depth + (position === 'inside' ? 1 : 0) };
};

/**
 * A tree of folders and rules reordered and reparented with `createTreeReorder`: drag a row's
 * handle, or press Space or Enter on the focused row, move it with the arrows and drop it with
 * Space or Enter. The tree is the value.
 */
export const reorderTree = definePrimitive({
  name: 'reorder-tree',
  controlled: ['value', 'expanded'],
  state: (options: ReorderTreeOptions): ReorderTreeState => {
    const value = options.value ?? options.defaultValue ?? [];
    const expanded = options.expanded ?? options.defaultExpanded ?? [];
    const { flat, nodes } = fromValue(value);
    return {
      value,
      expanded,
      flat,
      nodes,
      moving: null,
      ...shown(flat, nodes, expanded, null),
      stop: null,
    };
  },
  options: { value: 'value', expanded: 'list' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, { key: 'stop', typeahead: () => true });
    const expanded = createDisclosure(ctx, {
      key: 'expanded',
      multiple: () => true,
      collapsible: () => true,
    });
    const nav = createTreeNavigation({ roving, expanded, rows: () => ctx.store.get().rows });

    // The flat rows follow the value, and the rows that show follow the rows, the draft and
    // what's open. Subscribed before `createTreeReorder`, so its draft rebases on fresh rows.
    let seen = ctx.store.get();
    ctx.store.subscribe(() => {
      const state = ctx.store.get();
      if (state.value !== seen.value) {
        seen = state;
        ctx.store.set(fromValue(state.value));
        return;
      }
      if (
        state.flat === seen.flat &&
        state.moving === seen.moving &&
        state.expanded === seen.expanded &&
        state.nodes === seen.nodes
      )
        return;
      seen = state;
      ctx.store.set(shown(state.flat, state.nodes, state.expanded, state.moving));
    });

    const tree = createTreeReorder<ReorderTreeState>(ctx, {
      key: 'flat',
      draft: 'moving',
      set: (rows, details) => {
        if (!change('value', toTree(rows, ctx.store.get().nodes), details)) return false;
        if (details.parent) expanded.open(details.parent, undefined, 'imperative');
        return true;
      },
      indent: () => 20,
      label: key => ctx.store.get().nodes[key]?.label,
      preview: true,
    });

    return {
      roving,
      expanded,
      nav,
      tree,
      /** Moves `id` before or after `target`, or last inside it, as an agent asks. */
      move: (id: string, target: string, position: DropPosition) => {
        const place = agentPlace(ctx.store.get().flat, id, target, position);
        return !!place && tree.move(id, place.before, place.depth);
      },
    };
  },
  agent: {
    actions: {
      move: (api, id: string, target: string, position: DropPosition) =>
        api.move(id, target, position),
      setExpanded: (api, keys: string[]) => api.expanded.set(keys),
    },
    items: (_api, state) =>
      allNodes(state.value).map(node => ({ value: node.value, label: node.label })),
  },
  slots: {
    root: {
      role: 'tree',
      attrs: (state, view) => ({
        'aria-describedby': view.id('hint'),
        'data-moving': state.moving?.keys.length ? '' : undefined,
      }),
    },
    hint: {
      attrs: (_state, view) => ({ id: view.id('hint'), hidden: true }),
    },
    item: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const row = state.byId[key];
        const folder = row ? isFolder(row.item) : false;
        return {
          'aria-level': row?.level,
          'aria-setsize': row?.size,
          'aria-posinset': row ? row.index + 1 : undefined,
          'aria-expanded': folder ? state.expanded.includes(key) : undefined,
          tabIndex: view.api.roving.tabIndex(state.stop, key),
          style: { '--reorder-tree-level': String((row?.level ?? 1) - 1) },
          'data-folder': folder ? '' : undefined,
          'data-moving': view.api.tree.moving(state, key) ? '' : undefined,
          'data-dragging': view.api.tree.dragging(state, key) ? '' : undefined,
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (event.target !== ctx.el) return;
          if (!ctx.api.tree.keydown(event, String(ctx.key))) ctx.api.nav.keydown(event);
        },
      },
      bind: (el, ctx) => {
        const key = String(ctx.key);
        const cleanups = [
          ctx.api.roving.register(key, el, rovingItem(ctx.store.get(), key)),
          ctx.api.tree.bind(el, key),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), rovingItem(ctx.store.get(), String(ctx.key))),
    },
    toggle: {
      props: slotProps<{ value?: string }>({ value: { kind: 'key', from: 'item' } }),
      attrs: (state, view) => {
        const row = state.byId[String(view.key)];
        const folder = row ? isFolder(row.item) : false;
        return {
          'aria-hidden': true,
          // Not `data-state`: the ghost button recipe would fill an open folder's chevron.
          'data-open': folder && state.expanded.includes(String(view.key)) ? '' : undefined,
          'data-leaf': folder ? undefined : '',
        };
      },
      press: (ctx, event) => {
        const row = ctx.store.get().byId[String(ctx.key)];
        if (row && isFolder(row.item)) ctx.api.expanded.toggle(String(ctx.key), event);
      },
    },
    handle: {
      props: slotProps<{ value?: string }>({ value: { kind: 'key', from: 'item' } }),
      attrs: () => ({ 'aria-hidden': true }),
      on: {
        pointerdown: (event, ctx) => ctx.api.tree.pointerdown(event, String(ctx.key)),
      },
    },
  },
});
