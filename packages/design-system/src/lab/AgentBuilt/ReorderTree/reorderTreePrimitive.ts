import {
  announce,
  type ChangeDetails,
  createAutoScroll,
  createChange,
  createDisclosure,
  createDragPreview,
  createDragSession,
  createFlip,
  createRovingFocus,
  createTreeNavigation,
  type DisclosureReason,
  definePrimitive,
  dragThreshold,
  slotProps,
} from '@wallarm-org/behaviors';
import { previewClasses } from './classes';
import {
  allNodes,
  type DropPosition,
  isFolder,
  locate,
  moveNode,
  type ReorderTreeNode,
  type ReorderTreeRow,
  visibleRows,
} from './treeOps';

export type ReorderTreeReason = 'drag' | 'keyboard' | 'imperative';

/** What moved, besides the new tree. */
export interface ReorderTreeMove {
  id: string;
  target: string;
  position: DropPosition;
}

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
  rows: ReorderTreeRow[];
  /** Each row that shows, by id. */
  byId: Record<string, ReorderTreeRow>;
  stop: string | null;
  dragging: string | null;
  drop: { target: string; position: DropPosition } | null;
}

const derive = (value: ReorderTreeNode[], expanded: string[]) => {
  const rows = visibleRows(value, expanded);
  return { rows, byId: Object.fromEntries(rows.map(row => [row.item.value, row])) };
};

// A focused row that leaves hands focus to its parent, else a neighbor.
const rovingItem = ({ rows, byId }: ReorderTreeState, key: string) => {
  const at = rows.findIndex(row => row.item.value === key);
  const fallback = byId[key]?.parent ?? (rows[at + 1] ?? rows[at - 1])?.item.value;
  return fallback ? { disabled: false, fallback } : { disabled: false };
};

const ALT_KEYS: Record<string, 'up' | 'down' | 'in' | 'out'> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowRight: 'in',
  ArrowLeft: 'out',
};

/**
 * A tree of folders and rules reordered and reparented by dragging a row's handle, or by
 * Alt+arrows on the focused row (APG tree keys otherwise). The tree is the value.
 */
export const reorderTree = definePrimitive({
  name: 'reorder-tree',
  controlled: ['value', 'expanded'],
  state: (options: ReorderTreeOptions): ReorderTreeState => {
    const value = options.value ?? options.defaultValue ?? [];
    const expanded = options.expanded ?? options.defaultExpanded ?? [];
    return { value, expanded, ...derive(value, expanded), stop: null, dragging: null, drop: null };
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
    const flip = createFlip();
    const preview = createDragPreview({ className: previewClasses });
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    let refocus: string | null = null;

    ctx.onConnect(() => preview.stop);
    ctx.onConnect(() => {
      let from = { value: ctx.store.get().value, expanded: ctx.store.get().expanded };
      return ctx.store.subscribe(() => {
        const { value, expanded: open } = ctx.store.get();
        if (value === from.value && open === from.expanded) return;
        from = { value, expanded: open };
        ctx.store.set(derive(value, open));
      });
    });

    const itemParts = () => [...ctx.parts()].filter(part => part.slot === 'item');
    const itemEl = (id: string) => itemParts().find(part => part.key === id)?.el;
    const items = () => itemParts().map(part => [part.key, part.el] as const);
    const labelOf = (id: string) => locate(ctx.store.get().value, id)?.node.label ?? id;

    const move = (
      id: string,
      target: string,
      position: DropPosition,
      reason: ReorderTreeReason,
      event?: Event,
    ) => {
      const next = moveNode(ctx.store.get().value, id, target, position);
      if (!next) return false;
      flip.snapshot(items());
      if (position === 'inside') {
        if (reason === 'keyboard') expanded.open(target, event, 'trigger-key');
        else expanded.open(target, undefined, 'imperative');
      }
      const done = change('value', next, { reason, event, id, target, position });
      const at = locate(next, id);
      if (done && at) {
        const where = at.parent ? `in ${at.parent.label}` : 'at the top level';
        announce(
          `${at.node.label} moved ${where}, position ${at.index + 1} of ${at.siblings.length}`,
        );
      }
      return done;
    };

    const keyMove = (id: string, direction: 'up' | 'down' | 'in' | 'out', event: KeyboardEvent) => {
      const at = locate(ctx.store.get().value, id);
      if (!at) return;
      const previous = at.siblings[at.index - 1];
      const next = at.siblings[at.index + 1];
      refocus = id;
      if (direction === 'up' && previous) move(id, previous.value, 'before', 'keyboard', event);
      else if (direction === 'down' && next) move(id, next.value, 'after', 'keyboard', event);
      else if (direction === 'in' && previous && isFolder(previous))
        move(id, previous.value, 'inside', 'keyboard', event);
      else if (direction === 'out' && at.parent)
        move(id, at.parent.value, 'after', 'keyboard', event);
      else announce(`${labelOf(id)} can't move further`);
    };

    // Before or after a row by which half the pointer is in; a folder's middle half drops inside.
    const place = (id: string, y: number) => {
      const { rows, value } = ctx.store.get();
      const dragged = locate(value, id)?.node;
      let drop: ReorderTreeState['drop'] = null;
      for (const row of rows) {
        const el = itemEl(row.item.value);
        if (!el || !dragged) continue;
        const box = el.getBoundingClientRect();
        if (y < box.top || y > box.bottom) continue;
        if (allNodes([dragged]).some(node => node.value === row.item.value)) break;
        const at = (y - box.top) / (box.height || 1);
        const position: DropPosition = isFolder(row.item)
          ? at < 0.25
            ? 'before'
            : at > 0.75
              ? 'after'
              : 'inside'
          : at < 0.5
            ? 'before'
            : 'after';
        if (moveNode(value, id, row.item.value, position))
          drop = { target: row.item.value, position };
        break;
      }
      const current = ctx.store.get().drop;
      if (current?.target !== drop?.target || current?.position !== drop?.position)
        ctx.store.set({ drop });
    };

    const startDrag = (handle: HTMLElement, down: PointerEvent, id: string) => {
      if (!drags.accepts(down)) return;
      let started = false;
      let lastY = down.clientY;
      const scroll = createAutoScroll({ onScroll: () => place(id, lastY) });
      drags.start(handle, down, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          const el = itemEl(id);
          if (el) preview.start(el, down.clientX, down.clientY);
          started = true;
          ctx.store.set({ dragging: id, drop: null });
        },
        onMove: ({ x, y }) => {
          lastY = y;
          preview.move(x, y);
          scroll.update(x, y);
          place(id, y);
        },
        onEnd: (event, canceled) => {
          scroll.stop();
          if (!started) return;
          const { drop } = ctx.store.get();
          ctx.store.set({ drop: null });
          if (!canceled && drop) move(id, drop.target, drop.position, 'drag', event);
          preview.drop(() => itemEl(id)).then(() => ctx.store.set({ dragging: null }));
        },
      });
    };

    return {
      roving,
      expanded,
      nav,
      flip,
      items,
      move,
      keyMove,
      startDrag,
      /** After a render: slide what moved, and give focus back to a row a key moved. */
      settle: () => {
        flip.play(items());
        if (refocus) roving.focus(refocus);
        refocus = null;
      },
      setValue: (value: ReorderTreeNode[]) =>
        change('value', value, { reason: 'imperative', id: '', target: '', position: 'inside' }),
    };
  },
  agent: {
    actions: {
      move: (api, id: string, target: string, position: DropPosition) =>
        api.move(id, target, position, 'imperative'),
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
        'data-dragging': state.dragging ? '' : undefined,
      }),
      track: state => state.rows,
      update: (_el, { api }) => api.settle(),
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
        const drop = state.drop?.target === key ? state.drop.position : undefined;
        return {
          'aria-level': row?.level,
          'aria-setsize': row?.size,
          'aria-posinset': row ? row.index + 1 : undefined,
          'aria-expanded': folder ? state.expanded.includes(key) : undefined,
          tabIndex: view.api.roving.tabIndex(state.stop, key),
          style: { '--reorder-tree-level': String((row?.level ?? 1) - 1) },
          'data-folder': folder ? '' : undefined,
          'data-dragging': state.dragging === key ? '' : undefined,
          'data-drop': drop,
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (event.target !== ctx.el) return;
          const direction = event.altKey ? ALT_KEYS[event.key] : undefined;
          if (direction) {
            event.preventDefault();
            const rtl = getComputedStyle(ctx.el).direction === 'rtl';
            const swapped =
              rtl && direction === 'in' ? 'out' : rtl && direction === 'out' ? 'in' : direction;
            ctx.api.keyMove(String(ctx.key), swapped, event);
            return;
          }
          ctx.api.nav.keydown(event);
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, rovingItem(ctx.store.get(), String(ctx.key))),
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
        pointerdown: (event, ctx) => ctx.api.startDrag(ctx.el, event, String(ctx.key)),
      },
    },
  },
});
