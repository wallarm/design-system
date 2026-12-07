import {
  announce,
  type ChangeDetails,
  createAutoScroll,
  createChange,
  createDragPreview,
  createDragSession,
  createFlip,
  definePrimitive,
  dragThreshold,
  slotProps,
} from '@wallarm-org/behaviors';
import { previewClasses } from './classes';
import { clampBox, type DashboardLayout, placeWidget, sameLayout, type WidgetBox } from './layout';

export type DashboardGridReason = 'drag' | 'step-key' | 'imperative';
export type DashboardGridAction = 'move' | 'resize';

export type DashboardGridChangeDetails = ChangeDetails<DashboardGridReason> & {
  /** The widget a person moved or resized; none when an agent set the whole layout. */
  widget?: string | undefined;
  action?: DashboardGridAction | undefined;
};

export interface DashboardGridOptions {
  value?: DashboardLayout | undefined;
  defaultValue?: DashboardLayout | undefined;
  onValueChange?:
    | ((value: DashboardLayout, details: DashboardGridChangeDetails) => void)
    | undefined;
  /** @defaultValue 12 */
  columns?: number | undefined;
  disabled?: boolean | undefined;
}

export interface DashboardGridState {
  value: DashboardLayout;
  /** The layout while a pointer drags: where every widget would land. */
  draft: DashboardLayout | null;
  active: { id: string; action: DashboardGridAction } | null;
  columns: number;
  disabled: boolean;
}

const KEYS: Record<string, [number, number]> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
};

const isRtl = (el: Element) => getComputedStyle(el).direction === 'rtl';
const px = (value: string) => Number.parseFloat(value) || 0;

const nudge = (
  box: WidgetBox,
  action: DashboardGridAction,
  dx: number,
  dy: number,
  columns: number,
) =>
  action === 'move'
    ? { ...box, x: box.x + dx, y: box.y + dy }
    : { ...box, w: Math.min(box.w + dx, columns - box.x), h: box.h + dy };

const message = (label: string, action: DashboardGridAction, box: WidgetBox) =>
  action === 'move'
    ? `${label} moved to column ${box.x + 1}, row ${box.y + 1}`
    : `${label} resized to ${box.w} columns by ${box.h} rows`;

/**
 * Widgets on a column grid: a handle drags one to another cell, a corner resizes it, and arrows on
 * either do the same a cell at a time. Widgets in the way move down.
 */
export const dashboardGrid = definePrimitive({
  name: 'dashboard-grid',
  state: (options: DashboardGridOptions): DashboardGridState => ({
    value: options.value ?? options.defaultValue ?? {},
    draft: null,
    active: null,
    columns: options.columns ?? 12,
    disabled: options.disabled ?? false,
  }),
  sync: options => ({ columns: options.columns ?? 12, disabled: options.disabled ?? false }),
  options: { value: 'value', columns: 'number', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const flip = createFlip();
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const preview = createDragPreview({ className: previewClasses });
    ctx.onConnect(() => preview.stop);

    const widgets = () =>
      [...ctx.parts()]
        .filter(part => part.slot === 'widget')
        .map(part => [String(part.key), part.el] as const);
    const widgetEl = (id: string) => widgets().find(([key]) => key === id)?.[1];
    const rootEl = () => [...ctx.parts()].find(part => part.slot === 'root')?.el;
    const labelOf = (id: string) => widgetEl(id)?.getAttribute('aria-label') || id;

    const commit = (
      id: string,
      box: WidgetBox,
      action: DashboardGridAction,
      reason: DashboardGridReason,
      event?: Event,
    ) => {
      const { value, columns, disabled } = ctx.store.get();
      if (disabled || !value[id]) return false;
      const next = placeWidget(value, id, clampBox(box, columns));
      if (sameLayout(next, value)) return false;
      flip.snapshot(widgets());
      const ok = change('value', next, { reason, event, widget: id, action });
      if (ok) announce(message(labelOf(id), action, next[id]!));
      return ok;
    };

    const keydown = (
      event: KeyboardEvent,
      el: HTMLElement,
      id: string,
      action: DashboardGridAction,
    ) => {
      const delta = KEYS[event.key];
      const { value, columns } = ctx.store.get();
      const box = value[id];
      if (!delta || !box || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const dx = isRtl(el) ? -delta[0] : delta[0];
      commit(id, nudge(box, action, dx, delta[1], columns), action, 'step-key', event);
    };

    const pointerdown = (
      down: PointerEvent,
      handle: HTMLElement,
      id: string,
      action: DashboardGridAction,
    ) => {
      const { value, disabled } = ctx.store.get();
      const from = value[id];
      const root = rootEl();
      const el = widgetEl(id);
      if (disabled || !from || !root || !el || !drags.accepts(down)) return;
      // One cell's pitch, read from the widget's own box so any row height or gap works.
      const style = getComputedStyle(root);
      const rect = el.getBoundingClientRect();
      const column = (rect.width + px(style.columnGap)) / from.w;
      const row = (rect.height + px(style.rowGap)) / from.h;
      if (!column || !row) return;
      const rtl = isRtl(root);
      // Measured against the grid, so a scroll mid-drag counts as a move.
      const at = (x: number, y: number) => {
        const box = root.getBoundingClientRect();
        return { x: x - box.left, y: y - box.top };
      };
      const origin = at(down.clientX, down.clientY);
      let last = { x: down.clientX, y: down.clientY };
      let started = false;

      const place = () => {
        const { value, columns, draft } = ctx.store.get();
        const now = at(last.x, last.y);
        const dx = Math.round((now.x - origin.x) / column) * (rtl ? -1 : 1);
        const dy = Math.round((now.y - origin.y) / row);
        const next = placeWidget(
          value,
          id,
          clampBox(nudge(from, action, dx, dy, columns), columns),
        );
        if (draft && sameLayout(next, draft)) return;
        flip.snapshot(widgets());
        ctx.store.set({ draft: next });
      };
      const scroll = createAutoScroll({ onScroll: place });

      drags.start(handle, down, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          if (action === 'move') preview.start(el, down.clientX, down.clientY);
          started = true;
          ctx.store.set({ active: { id, action }, draft: ctx.store.get().value });
        },
        onMove: ({ x, y }) => {
          last = { x, y };
          if (action === 'move') preview.move(x, y);
          scroll.update(x, y);
          place();
        },
        onEnd: (event, canceled) => {
          scroll.stop();
          if (!started) return;
          const landed = ctx.store.get().draft?.[id];
          flip.snapshot(widgets());
          if (!canceled && landed) commit(id, landed, action, 'drag', event);
          ctx.store.set({ draft: null });
          if (action === 'move')
            preview.drop(() => widgetEl(id)).then(() => ctx.store.set({ active: null }));
          else ctx.store.set({ active: null });
        },
      });
    };

    const setLayout = (layout: DashboardLayout) => {
      const { value, columns, disabled } = ctx.store.get();
      const ids = Object.keys(value);
      if (disabled || ids.length !== Object.keys(layout).length || !ids.every(id => layout[id]))
        return false;
      // An agent's layout lands as given only when every box fits and none overlaps another.
      const next = Object.fromEntries(ids.map(id => [id, clampBox(layout[id]!, columns)]));
      const fits = ids.every(id => sameLayout(placeWidget(next, id, next[id]!), next));
      if (!fits) return false;
      flip.snapshot(widgets());
      return change('value', next, { reason: 'imperative' });
    };

    return {
      flip,
      widgets,
      keydown,
      pointerdown,
      setLayout,
      move: (id: string, x: number, y: number) => {
        const box = ctx.store.get().value[id];
        return !!box && commit(id, { ...box, x, y }, 'move', 'imperative');
      },
      resize: (id: string, w: number, h: number) => {
        const { value, columns } = ctx.store.get();
        const box = value[id];
        return (
          !!box &&
          commit(id, { ...box, w: Math.min(w, columns - box.x), h }, 'resize', 'imperative')
        );
      },
      items: () => widgets().map(([id]) => ({ value: id, label: labelOf(id) })),
    };
  },
  agent: {
    actions: {
      setValue: (api, value: DashboardLayout) => api.setLayout(value),
      move: (api, id: string, x: number, y: number) => api.move(id, x, y),
      resize: (api, id: string, w: number, h: number) => api.resize(id, w, h),
    },
    items: api => api.items(),
  },
  slots: {
    root: {
      role: 'group',
      attrs: state => ({
        style: { '--dashboard-columns': String(state.columns) },
        'data-disabled': state.disabled ? '' : undefined,
        'data-dragging': state.active ? '' : undefined,
      }),
      track: state => state.draft ?? state.value,
      update: (_el, { api }) => api.flip.play(api.widgets()),
    },
    widget: {
      role: 'group',
      props: slotProps<{ value: string; label: string }>({ value: 'key', label: 'string' }),
      attrs: (state, view) => {
        const box = (state.draft ?? state.value)[view.props.value];
        const active = state.active?.id === view.props.value ? state.active.action : undefined;
        return {
          'aria-label': view.props.label,
          style: box
            ? {
                '--dashboard-column': `${box.x + 1} / span ${box.w}`,
                '--dashboard-row': `${box.y + 1} / span ${box.h}`,
              }
            : undefined,
          'data-dragging': active === 'move' ? '' : undefined,
          'data-resizing': active === 'resize' ? '' : undefined,
        };
      },
    },
    handle: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value?: string; label?: string }>({
        value: { kind: 'key', from: 'widget' },
        label: { kind: 'string', from: 'widget' },
      }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'aria-label': `Move ${view.props.label ?? ''}`.trim(),
        'aria-describedby': view.id('hint', 'move'),
      }),
      on: {
        keydown: (event, { api, el, props }) => api.keydown(event, el, String(props.value), 'move'),
        pointerdown: (event, { api, el, props }) =>
          api.pointerdown(event, el, String(props.value), 'move'),
      },
    },
    resize: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value?: string; label?: string }>({
        value: { kind: 'key', from: 'widget' },
        label: { kind: 'string', from: 'widget' },
      }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'aria-label': `Resize ${view.props.label ?? ''}`.trim(),
        'aria-describedby': view.id('hint', 'resize'),
      }),
      on: {
        keydown: (event, { api, el, props }) =>
          api.keydown(event, el, String(props.value), 'resize'),
        pointerdown: (event, { api, el, props }) =>
          api.pointerdown(event, el, String(props.value), 'resize'),
      },
    },
    hint: {
      props: slotProps<{ kind: DashboardGridAction }>({ kind: 'string' }),
      attrs: (_state, view) => ({ id: view.id('hint', view.props.kind) }),
    },
  },
});
