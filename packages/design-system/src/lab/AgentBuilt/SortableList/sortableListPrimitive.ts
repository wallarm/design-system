import {
  type ChangeDetails,
  createChange,
  createReorder,
  createRovingFocus,
  definePrimitive,
  type ReorderDraft,
  type ReorderReason,
  slotProps,
} from '@wallarm-org/behaviors';

/** Why the order changed: a pointer drag, a keyboard drop, or a call from code or an agent. */
export type SortableListReason = ReorderReason;

export type SortableListChangeDetails = ChangeDetails<SortableListReason> & {
  /** The item that moved; unset for a whole new order. */
  item?: string;
};

export interface SortableListOptions {
  /** Item values in their order. */
  value?: string[] | undefined;
  defaultValue?: string[] | undefined;
  disabled?: boolean | undefined;
  /**
   * Drags a copy of the row above the page while the row stays as the slot it would drop into, and
   * scrolls a scrolling list near its edges. Off, the row itself follows the pointer.
   */
  preview?: boolean | undefined;
  onValueChange?: ((value: string[], details: SortableListChangeDetails) => void) | undefined;
}

export interface SortableListState {
  value: string[];
  /** The item holding the tab stop. */
  stop: string | null;
  disabled: boolean;
  preview: boolean;
  /** The item picked up and the order it's in now, until it drops or goes back. */
  draft: ReorderDraft | null;
}

/**
 * A list people reorder: a listbox of options. Space or Enter picks the focused item up, arrows,
 * Home and End move it, Space or Enter drops it and Escape puts it back; a press anywhere on an
 * item drags it, as UI SDK's sortable lists do, and a handle is the grip a finger drags by.
 */
export const sortableList = definePrimitive({
  name: 'sortable-list',
  state: (options: SortableListOptions): SortableListState => {
    const value = options.value ?? options.defaultValue ?? [];
    return { value, stop: null, disabled: false, preview: false, draft: null };
  },
  sync: options => ({ disabled: options.disabled ?? false, preview: options.preview ?? false }),
  options: { value: 'list', disabled: 'boolean', preview: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'vertical',
      preferred: state => state.value[0] ?? null,
    });
    const reorder = createReorder<SortableListState>(ctx, {
      slot: 'item',
      key: 'value',
      draft: 'draft',
      // Read on each drag, so the option can change between drags.
      get preview() {
        return ctx.store.get().preview;
      },
      disabled: () => ctx.store.get().disabled,
      set: (value, details) =>
        change('value', value, { ...details, item: ctx.store.get().draft?.key ?? moved }),
    });
    // The item `move` moves, which has no draft to name it.
    let moved: string | undefined;
    const move = (item: string, index: number) => {
      moved = item;
      try {
        return reorder.move(item, index);
      } finally {
        moved = undefined;
      }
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

    return { roving, reorder, setOrder, move };
  },
  agent: {
    actions: {
      setValue: (api, value: string[]) => api.setOrder(value),
      move: (api, item: string, position: number) => api.move(item, position - 1),
    },
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: (state, view) => ({
        'aria-orientation': 'vertical',
        'aria-roledescription': 'sortable list',
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-dragging': state.draft?.pointer ? '' : undefined,
        'data-preview': state.preview ? '' : undefined,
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
        return {
          'aria-roledescription': 'sortable item',
          'aria-describedby': view.id('description'),
          // The picked-up item reads as selected, as UI SDK's sortable lists do.
          'aria-selected': view.api.reorder.moving(state, key),
          'aria-disabled': state.disabled || undefined,
          tabIndex: view.api.roving.tabIndex(state.stop, key, false),
          'data-disabled': state.disabled ? '' : undefined,
          'data-moving': view.api.reorder.moving(state, key) ? '' : undefined,
          'data-dragging': view.api.reorder.dragging(state, key) ? '' : undefined,
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    handle: {
      attrs: state => ({
        'aria-hidden': true,
        'data-disabled': state.disabled ? '' : undefined,
      }),
    },
  },
});
