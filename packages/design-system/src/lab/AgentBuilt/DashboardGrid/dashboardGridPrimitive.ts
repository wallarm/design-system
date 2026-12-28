import {
  announce,
  bindDragPreview,
  type ChangeDetails,
  createAutoScroll,
  createChange,
  createDragSession,
  createFlip,
  type DragPreview,
  definePrimitive,
  dragThreshold,
  settleDraft,
  slotProps,
} from '@wallarm-org/behaviors';

import { clampBox, type DashboardLayout, placeWidget, sameLayout, type WidgetBox } from './layout';

/** Why the layout changed: a pointer drag, a keyboard drop, or a call from code (an agent). */
export type DashboardGridReason = 'drag' | 'move-key' | 'imperative';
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
  /**
   * Drags a copy of the widget above the page while the widget itself shows where it would land, and
   * scrolls a scroller the pointer nears the edge of, as `createReorder`'s `preview` does. Without it
   * the widget itself rides the pointer, which a scroller would grow under, so nothing auto-scrolls.
   * @defaultValue false
   */
  preview?: boolean | undefined;
}

/** The widget picked up: what it does, and whether a pointer drags it rather than the keyboard. */
export interface DashboardGridActive {
  id: string;
  action: DashboardGridAction;
  pointer: boolean;
}

export interface DashboardGridState {
  value: DashboardLayout;
  /** The layout while a widget is picked up: where every widget would land. Only a drop commits it. */
  draft: DashboardLayout | null;
  active: DashboardGridActive | null;
  columns: number;
  disabled: boolean;
  preview: boolean;
}

const KEYS: Record<string, [number, number]> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
};

const isRtl = (el: Element) => getComputedStyle(el).direction === 'rtl';
const px = (value: string) => Number.parseFloat(value) || 0;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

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

type Step = 'grab' | 'move' | 'drop' | 'cancel';

// What screen readers hear, in the words of `createReorder`'s messages.
const message = (type: Step, label: string, action: DashboardGridAction, box: WidgetBox) => {
  const at =
    action === 'move'
      ? `column ${box.x + 1}, row ${box.y + 1}`
      : `${plural(box.w, 'column')} by ${plural(box.h, 'row')}`;
  if (type === 'grab') {
    return action === 'move' ? `Picked up ${label}, ${at}.` : `Resizing ${label}, ${at}.`;
  }
  if (type === 'move') return `${label}, ${at}.`;
  if (type === 'drop') {
    return action === 'move' ? `Dropped ${label} at ${at}.` : `Resized ${label} to ${at}.`;
  }
  return action === 'move' ? `Moved ${label} back to ${at}.` : `${label} back to ${at}.`;
};

/**
 * Widgets on a column grid, moved by a handle and resized by a corner, the way UI SDK's
 * `createReorder` moves items: Space or Enter picks a widget up, the arrows move it (or resize it) a
 * cell at a time through a draft layout, Space or Enter drops it, and Escape or Tab puts it back. A
 * pointer drag keeps the widget under the pointer (`--drag-x`, `--drag-y`) while the draft shows
 * where it lands. Widgets in the way move down. Only the drop commits, as one change.
 */
export const dashboardGrid = definePrimitive({
  name: 'dashboard-grid',
  state: (options: DashboardGridOptions): DashboardGridState => ({
    value: options.value ?? options.defaultValue ?? {},
    draft: null,
    active: null,
    columns: options.columns ?? 12,
    disabled: options.disabled ?? false,
    preview: options.preview ?? false,
  }),
  sync: options => ({
    columns: options.columns ?? 12,
    disabled: options.disabled ?? false,
    preview: options.preview ?? false,
  }),
  options: { value: 'value', columns: 'number', disabled: 'boolean', preview: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const flip = createFlip();
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    // Re-places the dragged widget under the pointer once the grid rendered the draft around it.
    let follow: (() => void) | undefined;

    const widgets = () =>
      [...ctx.parts()]
        .filter(part => part.slot === 'widget')
        .map(part => [String(part.key), part.el] as const);
    const widgetEl = (id: string) => widgets().find(([key]) => key === id)?.[1];
    const rootEl = () => [...ctx.parts()].find(part => part.slot === 'root')?.el;
    const labelOf = (id: string) => widgetEl(id)?.getAttribute('aria-label') || id;
    // The widgets that slide to their new cells: all but one a pointer holds, which follows it.
    const sliding = () => {
      const { active } = ctx.store.get();
      return widgets().filter(([id]) => !(active?.pointer && active.id === id));
    };
    // `box` is always there for a widget of the layout; a missing one says nothing.
    const say = (type: Step, id: string, action: DashboardGridAction, box?: WidgetBox) => {
      if (box) announce(message(type, labelOf(id), action, box), { priority: 'assertive' });
    };

    const grab = (id: string, action: DashboardGridAction, pointer: boolean) => {
      const { value, disabled, active } = ctx.store.get();
      const box = value[id];
      if (disabled || active || !box) return false;
      ctx.store.set({ active: { id, action, pointer }, draft: value });
      say('grab', id, action, box);
      return true;
    };

    // Puts the picked-up widget at `box` in the draft; the others make room around it.
    const place = (box: WidgetBox) => {
      const { value, draft, active, columns } = ctx.store.get();
      const from = value[active?.id ?? ''];
      if (!active || !draft || !from) return;
      // The draft never grows the grid past the widget's own height below the layout, so a drag near
      // a scroller's bottom edge doesn't scroll on forever into rows it keeps adding.
      const bottom = (skip?: string) =>
        Math.max(0, ...Object.entries(value).map(([id, b]) => (id === skip ? 0 : b.y + b.h)));
      const fit = clampBox(box, columns);
      if (active.action === 'move') fit.y = Math.min(fit.y, bottom(active.id));
      else fit.h = Math.max(1, Math.min(fit.h, bottom() + from.h - fit.y));
      const next = placeWidget(value, active.id, fit);
      if (sameLayout(next, draft)) return;
      flip.snapshot(sliding());
      ctx.store.set({ draft: next });
      say('move', active.id, active.action, next[active.id]);
    };

    const clear = () => ctx.store.set({ draft: null, active: null });

    const cancel = () => {
      const { active, value } = ctx.store.get();
      if (!active) return;
      flip.snapshot(widgets());
      clear();
      const box = value[active.id];
      if (box) say('cancel', active.id, active.action, box);
    };

    const drop = (reason: DashboardGridReason, event?: Event) => {
      const { active, draft, value } = ctx.store.get();
      if (!active || !draft) return;
      const { id, action } = active;
      flip.snapshot(widgets());
      if (sameLayout(draft, value)) {
        clear();
        say('drop', id, action, value[id]);
        return;
      }
      if (!change('value', draft, { reason, event, widget: id, action })) {
        clear();
        say('cancel', id, action, value[id]);
        return;
      }
      say('drop', id, action, draft[id]);
      // A controlled grid keeps showing the draft until its parent's new layout arrives.
      settleDraft(
        ctx.store,
        () => ctx.store.get().value,
        value,
        () => {
          if (ctx.store.get().active === active) clear();
        },
      );
    };

    // A parent that changes the layout mid-move: the draft starts again from it, the widget kept where
    // it was put, or ends when the widget is gone.
    let lastValue = ctx.store.get().value;
    ctx.store.subscribe(() => {
      const { value, draft, active, columns } = ctx.store.get();
      if (value === lastValue) return;
      lastValue = value;
      if (!active || !draft) return;
      const box = draft[active.id];
      if (!value[active.id] || !box) return clear();
      const next = placeWidget(value, active.id, clampBox(box, columns));
      if (!sameLayout(next, draft)) ctx.store.set({ draft: next });
    });

    /**
     * Space or Enter picks the widget up; while it's up, arrows move it (or resize it) a cell, Space
     * or Enter drops it, Escape puts it back and Tab puts it back and moves on. Arrows do nothing
     * until the widget is up.
     */
    const keydown = (event: KeyboardEvent, id: string, action: DashboardGridAction) => {
      const { active, draft, columns } = ctx.store.get();
      if (event.defaultPrevented || active?.pointer) return;
      const modified = event.altKey || event.ctrlKey || event.metaKey;
      if (!active) {
        if (!modified && (event.key === ' ' || event.key === 'Enter') && grab(id, action, false)) {
          event.preventDefault();
        }
        return;
      }
      if (event.key === 'Tab') return cancel();
      const delta = modified ? undefined : KEYS[event.key];
      const box = draft?.[active.id];
      if (delta && box) {
        event.preventDefault();
        const el = event.target instanceof Element ? event.target : rootEl();
        const dx = el && isRtl(el) ? -delta[0] : delta[0];
        place(nudge(box, active.action, dx, delta[1], columns));
      } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        drop('move-key', event);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        // A popup around the grid would close on the same press.
        event.stopPropagation();
        cancel();
      }
    };

    const pointerdown = (
      down: PointerEvent,
      handle: HTMLElement,
      id: string,
      action: DashboardGridAction,
    ) => {
      if (!drags.accepts(down)) return;
      const { value, disabled, active, preview } = ctx.store.get();
      const from = value[id];
      const root = rootEl();
      const el = widgetEl(id);
      if (disabled || active || !from || !root || !el) return;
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
      const start = { left: el.offsetLeft, top: el.offsetTop };
      let last = { x: down.clientX, y: down.clientY };
      let started = false;
      let lastMove: PointerEvent | undefined;
      let copy: DragPreview | undefined;

      const track = () => {
        const now = at(last.x, last.y);
        const dx = Math.round((now.x - origin.x) / column) * (rtl ? -1 : 1);
        const dy = Math.round((now.y - origin.y) / row);
        place(nudge(from, action, dx, dy, ctx.store.get().columns));
      };
      // How far to translate the widget so it stays under the pointer as the grid moves its cell.
      // Layout offsets ignore transforms, so the translate doesn't count itself.
      const stick = () => {
        const target = widgetEl(id);
        if (!target) return;
        const now = at(last.x, last.y);
        target.style.setProperty(
          '--drag-x',
          `${now.x - origin.x - (target.offsetLeft - start.left)}px`,
        );
        target.style.setProperty(
          '--drag-y',
          `${now.y - origin.y - (target.offsetTop - start.top)}px`,
        );
      };
      const unstick = () => {
        follow = undefined;
        const target = widgetEl(id);
        target?.style.removeProperty('--drag-x');
        target?.style.removeProperty('--drag-y');
      };
      // Only with a preview: a widget that rides the pointer would grow the scroller as it scrolls.
      const scroll = preview ? createAutoScroll({ onScroll: track }) : undefined;

      drags.start(handle, down, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          if (!grab(id, action, true)) return false;
          started = true;
          if (action !== 'move') return;
          if (!preview) {
            follow = stick;
            return;
          }
          copy = bindDragPreview(el, { x: down.clientX, y: down.clientY });
          // The copy is the widget in flight, not the slot it would land in, and no test finds it twice.
          copy.el.removeAttribute('data-moving');
          copy.el.removeAttribute('data-dragging');
          for (const node of [copy.el, ...copy.el.querySelectorAll('[data-testid]')]) {
            node.removeAttribute('data-testid');
          }
        },
        onMove: ({ x, y, event }) => {
          event.preventDefault();
          lastMove = event;
          last = { x, y };
          copy?.move(x, y);
          scroll?.update(x, y);
          track();
          follow?.();
        },
        onEnd: (event, canceled) => {
          scroll?.stop();
          copy?.remove();
          if (!started) return;
          // Measured while the widget is still under the pointer, so it slides from there to its cell.
          if (canceled) cancel();
          else drop('drag', lastMove ?? event);
          unstick();
        },
      });
    };

    // An agent's move or resize lands at once, as one change.
    const commit = (id: string, box: WidgetBox, action: DashboardGridAction) => {
      const { value, columns, disabled, active } = ctx.store.get();
      if (disabled || active || !value[id]) return false;
      const next = placeWidget(value, id, clampBox(box, columns));
      if (sameLayout(next, value)) return false;
      flip.snapshot(widgets());
      const ok = change('value', next, { reason: 'imperative', widget: id, action });
      if (ok) say('drop', id, action, next[id]);
      return ok;
    };

    const setLayout = (layout: DashboardLayout) => {
      const { value, columns, disabled } = ctx.store.get();
      const ids = Object.keys(value);
      if (disabled || ids.length !== Object.keys(layout).length || !ids.every(id => layout[id])) {
        return false;
      }
      // An agent's layout lands as given only when every box fits and none overlaps another.
      const next: DashboardLayout = {};
      for (const id of ids) {
        const box = layout[id];
        if (box) next[id] = clampBox(box, columns);
      }
      const fits = ids.every(id => {
        const box = next[id];
        return !!box && sameLayout(placeWidget(next, id, box), next);
      });
      if (!fits) return false;
      flip.snapshot(widgets());
      return change('value', next, { reason: 'imperative' });
    };

    return {
      keydown,
      pointerdown,
      setLayout,
      /** Puts back a widget the keyboard picked up when focus leaves its control. */
      blur: (id: string) => {
        const { active } = ctx.store.get();
        if (active && !active.pointer && active.id === id) cancel();
      },
      /**
       * After each render of a new layout: bring a widget the keyboard moves into view, so its focused
       * control stays visible, then slide the widgets and keep a dragged one under the pointer.
       */
      rendered: () => {
        const { active } = ctx.store.get();
        const moved = active && !active.pointer ? widgetEl(active.id) : undefined;
        // Scrolled to its cell, not to where a slide still running from the last key shows it, and
        // before the next slide measures where each widget lands on screen.
        for (const slide of moved?.getAnimations?.() ?? []) slide.cancel();
        moved?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        flip.play(sliding());
        follow?.();
      },
      move: (id: string, x: number, y: number) => {
        const box = ctx.store.get().value[id];
        return !!box && commit(id, { ...box, x, y }, 'move');
      },
      resize: (id: string, w: number, h: number) => {
        const { value, columns } = ctx.store.get();
        const box = value[id];
        return !!box && commit(id, { ...box, w: Math.min(w, columns - box.x), h }, 'resize');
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
      attrs: state => {
        const { active, draft } = state;
        // The cell a pointer-dragged widget would land in, drawn by the grid as a dashed slot.
        const slot =
          active?.pointer && active.action === 'move' && !state.preview
            ? draft?.[active.id]
            : undefined;
        return {
          style: {
            '--dashboard-columns': String(state.columns),
            ...(slot && {
              '--dashboard-drop-column': `${slot.x + 1} / span ${slot.w}`,
              '--dashboard-drop-row': `${slot.y + 1} / span ${slot.h}`,
            }),
          },
          'data-disabled': state.disabled ? '' : undefined,
          'data-dragging': active?.pointer ? '' : undefined,
          'data-dropping': slot ? '' : undefined,
          'data-preview': state.preview ? '' : undefined,
        };
      },
      track: state => state.draft ?? state.value,
      update: (_el, { api }) => api.rendered(),
    },
    widget: {
      role: 'group',
      props: slotProps<{ value: string; label: string }>({ value: 'key', label: 'string' }),
      attrs: (state, view) => {
        const box = (state.draft ?? state.value)[view.props.value];
        const active = state.active?.id === view.props.value ? state.active : undefined;
        return {
          'aria-label': view.props.label,
          style: box
            ? {
                '--dashboard-column': `${box.x + 1} / span ${box.w}`,
                '--dashboard-row': `${box.y + 1} / span ${box.h}`,
              }
            : undefined,
          // Picked up to move, by either the keyboard or a pointer; `data-dragging` is a pointer's.
          'data-moving': active?.action === 'move' ? '' : undefined,
          'data-dragging': active?.action === 'move' && active.pointer ? '' : undefined,
          'data-resizing': active?.action === 'resize' ? '' : undefined,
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
        keydown: (event, { api, props }) => api.keydown(event, String(props.value), 'move'),
        pointerdown: (event, { api, el, props }) =>
          api.pointerdown(event, el, String(props.value), 'move'),
        blur: (_event, { api, props }) => api.blur(String(props.value)),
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
        keydown: (event, { api, props }) => api.keydown(event, String(props.value), 'resize'),
        pointerdown: (event, { api, el, props }) =>
          api.pointerdown(event, el, String(props.value), 'resize'),
        blur: (_event, { api, props }) => api.blur(String(props.value)),
      },
    },
    hint: {
      props: slotProps<{ kind: DashboardGridAction }>({ kind: 'string' }),
      attrs: (_state, view) => ({ id: view.id('hint', view.props.kind) }),
    },
  },
});
