import {
  accessibleName,
  announce,
  type ChangeDetails,
  createChange,
  createDragSession,
  createRovingFocus,
  definePrimitive,
  dragThreshold,
  slotProps,
} from '@wallarm-org/behaviors';

export type SortableListReason = 'keyboard' | 'drag' | 'imperative';

export interface SortableListChangeDetails extends ChangeDetails<SortableListReason> {
  /** The item that moved. */
  item?: string;
}

export interface SortableListOptions {
  /** Item values in their order. */
  value?: string[] | undefined;
  defaultValue?: string[] | undefined;
  disabled?: boolean | undefined;
  onValueChange?: ((value: string[], details: SortableListChangeDetails) => void) | undefined;
}

type Side = 'before' | 'after';

export interface SortableListState {
  value: string[];
  /** The item holding the tab stop. */
  stop: string | null;
  disabled: boolean;
  /** The item being dragged. */
  dragging: string | null;
  /** Where a drag would drop: next to `dropKey`, on `dropSide`. */
  dropKey: string | null;
  dropSide: Side | null;
}

const moveItem = (order: string[], key: string, to: number) => {
  const next = order.filter(item => item !== key);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, key);
  return next;
};

/** A list people reorder: a listbox of options, moved with Alt+arrows or by their handle. */
export const sortableList = definePrimitive({
  name: 'sortable-list',
  state: (options: SortableListOptions): SortableListState => {
    const value = options.value ?? options.defaultValue ?? [];
    return { value, stop: null, disabled: false, dragging: null, dropKey: null, dropSide: null };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'list', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'vertical',
      preferred: state => state.value[0] ?? null,
    });
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    // React moves a reordered node out of the document and back, which drops its focus.
    let refocus: string | null = null;

    const itemEl = (key: string) =>
      [...ctx.parts()].find(part => part.slot === 'item' && part.key === key)?.el;

    ctx.onConnect(() =>
      ctx.onChange((key, value, details) => {
        const item = (details as SortableListChangeDetails).item;
        if (key !== 'value' || !item) return;
        const order = value as string[];
        const el = itemEl(item);
        const label = el ? accessibleName(el) : item;
        announce(`${label}, position ${order.indexOf(item) + 1} of ${order.length}`);
      }),
    );

    const moveTo = (key: string, to: number, reason: SortableListReason, event?: Event) => {
      const { value, disabled } = ctx.store.get();
      if (disabled || !value.includes(key)) return false;
      const next = moveItem(value, key, to);
      if (next.every((item, i) => item === value[i])) return false;
      if (reason === 'keyboard') refocus = key;
      const ok = change('value', next, { reason, item: key, ...(event ? { event } : {}) });
      if (!ok) refocus = null;
      return ok;
    };

    const setOrder = (order: string[]) => {
      const { value, disabled } = ctx.store.get();
      const same =
        order.length === value.length &&
        new Set(order).size === order.length &&
        value.every(item => order.includes(item));
      if (disabled || !same) return false;
      return change('value', order, { reason: 'imperative' });
    };

    const startDrag = (handle: HTMLElement, down: PointerEvent) => {
      if (!drags.accepts(down)) return;
      const { disabled } = ctx.store.get();
      const key = [...ctx.parts()].find(
        part => part.slot === 'item' && part.el.contains(handle),
      )?.key;
      if (disabled || !key) return;
      down.preventDefault();
      drags.start(handle, down, {
        threshold: dragThreshold,
        onStart: () => ctx.store.set({ dragging: key }),
        onMove: ({ y }) => {
          const items = [...ctx.parts()].filter(part => part.slot === 'item');
          let drop: { key: string; side: Side } | null = null;
          for (const part of items) {
            const box = part.el.getBoundingClientRect();
            if (y >= box.top && y <= box.bottom) {
              drop = { key: part.key, side: y < box.top + box.height / 2 ? 'before' : 'after' };
              break;
            }
          }
          ctx.store.set({ dropKey: drop?.key ?? null, dropSide: drop?.side ?? null });
        },
        onEnd: (event, canceled) => {
          const { dropKey, dropSide, value } = ctx.store.get();
          ctx.store.set({ dragging: null, dropKey: null, dropSide: null });
          if (canceled || !dropKey || dropKey === key) return;
          const without = value.filter(item => item !== key);
          const at = without.indexOf(dropKey) + (dropSide === 'after' ? 1 : 0);
          moveTo(key, at, 'drag', event);
        },
      });
    };

    return {
      roving,
      moveTo,
      setOrder,
      startDrag,
      /** Moves `key` by `by` places. */
      moveBy: (key: string, by: number, reason: SortableListReason, event?: Event) =>
        moveTo(key, ctx.store.get().value.indexOf(key) + by, reason, event),
      takeRefocus: (key: string) => {
        if (refocus !== key) return false;
        refocus = null;
        return true;
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string[]) => api.setOrder(value),
      move: (api, item: string, position: number) => api.moveTo(item, position - 1, 'imperative'),
    },
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: (state, view) => ({
        'aria-orientation': 'vertical',
        'aria-describedby': view.id('description'),
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-dragging': state.dragging ? '' : undefined,
      }),
    },
    description: {
      attrs: (_state, view) => ({ id: view.id('description'), hidden: true }),
    },
    item: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const drop = state.dropKey === key ? state.dropSide : null;
        return {
          'aria-selected': false,
          'aria-disabled': state.disabled || undefined,
          'aria-keyshortcuts': 'Alt+ArrowUp Alt+ArrowDown',
          tabIndex: view.api.roving.tabIndex(state.stop, key, false),
          'data-disabled': state.disabled ? '' : undefined,
          'data-dragging': state.dragging === key ? '' : undefined,
          'data-drop': drop ?? undefined,
        };
      },
      on: {
        keydown: (event, ctx) => {
          const key = String(ctx.key);
          if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
            event.preventDefault();
            ctx.api.moveBy(key, event.key === 'ArrowUp' ? -1 : 1, 'keyboard', event);
            return;
          }
          ctx.api.roving.keydown(event);
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
      update: (el, ctx) => {
        if (ctx.api.takeRefocus(String(ctx.key)) && el.ownerDocument.activeElement !== el)
          el.focus();
      },
    },
    handle: {
      attrs: state => ({
        'aria-hidden': true,
        'data-disabled': state.disabled ? '' : undefined,
      }),
      on: {
        pointerdown: (event, ctx) => ctx.api.startDrag(ctx.el, event),
      },
    },
  },
});
