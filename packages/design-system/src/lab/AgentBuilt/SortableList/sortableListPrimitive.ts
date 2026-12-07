import {
  accessibleName,
  announce,
  type ChangeDetails,
  createAutoScroll,
  createChange,
  createDragPreview,
  createDragSession,
  createFlip,
  createRovingFocus,
  definePrimitive,
  dragThreshold,
  slotProps,
} from '@wallarm-org/behaviors';
import { sortableListPreviewClasses } from './classes';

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

export interface SortableListState {
  value: string[];
  /** The item holding the tab stop. */
  stop: string | null;
  disabled: boolean;
  /** The item being dragged, until its preview lands. */
  dragging: string | null;
  /** The order while a drag runs, with the dragged item where it would drop. */
  draft: string[] | null;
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
    return { value, stop: null, disabled: false, dragging: null, draft: null };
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
    const preview = createDragPreview({ className: sortableListPreviewClasses });
    ctx.onConnect(() => preview.stop);
    const flip = createFlip();
    // Which drop is the latest: an older one landing late leaves a new drag alone.
    let drops = 0;
    // React moves a reordered node out of the document and back, which drops its focus.
    let refocus: string | null = null;

    const itemEl = (key: string) =>
      [...ctx.parts()].find(part => part.slot === 'item' && part.key === key)?.el;
    const items = () =>
      [...ctx.parts()]
        .filter(part => part.slot === 'item')
        .map(part => [part.key, part.el] as const);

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
      flip.snapshot(items());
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

    /** Moves the dragged item in the draft past the items whose middle the pointer crossed. */
    const place = (key: string, y: number) => {
      const { draft } = ctx.store.get();
      if (!draft) return;
      const from = draft.indexOf(key);
      let to = from;
      draft.forEach((item, i) => {
        const box = i === from ? undefined : itemEl(item)?.getBoundingClientRect();
        if (!box) return;
        const middle = box.top + box.height / 2;
        if (i > from && y > middle) to = Math.max(to, i);
        if (i < from && y < middle) to = Math.min(to, i);
      });
      if (to === from) return;
      flip.snapshot(items());
      ctx.store.set({ draft: moveItem(draft, key, to) });
    };

    const startDrag = (handle: HTMLElement, down: PointerEvent) => {
      if (!drags.accepts(down)) return;
      const { disabled } = ctx.store.get();
      const key = [...ctx.parts()].find(
        part => part.slot === 'item' && part.el.contains(handle),
      )?.key;
      if (disabled || !key) return;
      down.preventDefault();
      let started = false;
      let lastY = down.clientY;
      const scroll = createAutoScroll({ onScroll: () => place(key, lastY) });
      drags.start(handle, down, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          const el = itemEl(key);
          if (el) preview.start(el, down.clientX, down.clientY);
          started = true;
          drops++;
          ctx.store.set({ dragging: key, draft: ctx.store.get().value });
        },
        onMove: ({ x, y }) => {
          lastY = y;
          preview.move(x, y);
          scroll.update(x, y);
          place(key, y);
        },
        onEnd: (event, canceled) => {
          scroll.stop();
          if (!started) return;
          const { draft } = ctx.store.get();
          flip.snapshot(items());
          if (!canceled && draft) moveTo(key, draft.indexOf(key), 'drag', event);
          ctx.store.set({ draft: null });
          const drop = ++drops;
          preview
            .drop(() => itemEl(key))
            .then(() => {
              if (drop === drops) ctx.store.set({ dragging: null });
            });
        },
      });
    };

    return {
      roving,
      flip,
      items,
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
      // Items render in the draft's order: once it commits, the moved ones slide into place.
      track: state => state.draft ?? state.value,
      update: (_el, ctx) => ctx.api.flip.play(ctx.api.items()),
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
          'aria-selected': false,
          'aria-disabled': state.disabled || undefined,
          'aria-keyshortcuts': 'Alt+ArrowUp Alt+ArrowDown',
          tabIndex: view.api.roving.tabIndex(state.stop, key, false),
          'data-disabled': state.disabled ? '' : undefined,
          'data-dragging': state.dragging === key ? '' : undefined,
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
