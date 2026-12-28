// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import {
  createChange,
  createMove,
  createRovingFocus,
  definePrimitive,
  type MoveDraft,
  type MovePoint,
  type SnapGuide,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { bindDraftBox, bindMoveItem } from './surface';

type Edges = { left: number; top: number; right: number; bottom: number };

export interface WidgetsState {
  positions: Record<string, MovePoint>;
  focused: string | null;
  moving: MoveDraft | null;
}

const stage = { width: 272, height: 176 };

const sizes: Record<string, { width: number; height: number }> = {
  Requests: { width: 104, height: 56 },
  Attacks: { width: 80, height: 56 },
  Hosts: { width: 104, height: 40 },
};

const sizeOf = (key: string) => sizes[key] ?? { width: 0, height: 0 };

// How near, in pixels, a line pulls the widget onto it.
const reach = 6;

const edgesOf = (key: string, at: MovePoint): Edges => ({
  left: at.x,
  top: at.y,
  right: at.x + sizeOf(key).width,
  bottom: at.y + sizeOf(key).height,
});

function nearest(box: Edges, others: Edges[], axis: 'x' | 'y') {
  const lines = (edges: Edges) =>
    axis === 'x'
      ? [edges.left, (edges.left + edges.right) / 2, edges.right]
      : [edges.top, (edges.top + edges.bottom) / 2, edges.bottom];
  let best: { shift: number; at: number; other: Edges } | undefined;
  for (const other of others) {
    for (const mine of lines(box)) {
      for (const theirs of lines(other)) {
        const shift = theirs - mine;
        if (Math.abs(shift) <= reach && (!best || Math.abs(shift) < Math.abs(best.shift))) {
          best = { shift, at: theirs, other };
        }
      }
    }
  }
  return best;
}

/**
 * UI SDK's `move-snap` example: widgets that snap to each other's edges and middles while dragged,
 * with a guide along the line that holds; Alt places freely.
 */
export const widgets = definePrimitive({
  name: 'widgets',
  state: (options: { defaultPositions: Record<string, MovePoint> }): WidgetsState => ({
    positions: options.defaultPositions,
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      move: createMove<WidgetsState>(ctx, {
        key: 'positions',
        draft: 'moving',
        set: (value, details) => change('positions', value, details),
        bounds: key => ({
          minX: 0,
          minY: 0,
          maxX: stage.width - sizeOf(key).width,
          maxY: stage.height - sizeOf(key).height,
        }),
        snap: ({ dx, dy }, { keys: [key], event }) => {
          const { positions } = ctx.store.get();
          const at = key === undefined ? undefined : positions[key];
          if (event.altKey || key === undefined || !at) return { dx, dy };
          const box = edgesOf(key, { x: at.x + dx, y: at.y + dy });
          const others = Object.entries(positions)
            .filter(([other]) => other !== key)
            .map(([other, point]) => edgesOf(other, point));
          const x = nearest(box, others, 'x');
          const y = nearest(box, others, 'y');
          const guides: SnapGuide[] = [];
          if (x) {
            guides.push({
              x1: x.at,
              x2: x.at,
              y1: Math.min(box.top, x.other.top),
              y2: Math.max(box.bottom, x.other.bottom),
            });
          }
          if (y) {
            guides.push({
              y1: y.at,
              y2: y.at,
              x1: Math.min(box.left, y.other.left),
              x2: Math.max(box.right, y.other.right),
            });
          }
          return { dx: dx + (x?.shift ?? 0), dy: dy + (y?.shift ?? 0), guides };
        },
      }),
    };
  },
  slots: {
    root: { role: 'group' },
    widget: {
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, props }) => ({
        tabIndex: api.roving.tabIndex(state.focused, props.value),
      }),
      on: {
        keydown: (event, { api, props }) => {
          if (!api.move.keydown(event, props.value)) api.roving.keydown(event);
        },
        pointerdown: (event, { el, api, props }) => api.move.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props, store }) => {
        el.style.width = `${sizeOf(props.value).width}px`;
        el.style.height = `${sizeOf(props.value).height}px`;
        const unregister = api.roving.register(props.value, el, { disabled: false });
        const unpaint = bindMoveItem(el, props.value, store, api.move);
        return () => {
          unregister();
          unpaint();
        };
      },
    },
    guide: {
      props: slotProps<{ axis: 'x' | 'y' }>({ axis: true }),
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { props, store }) =>
        bindDraftBox(el, store, state => {
          const guide = state.moving?.guides?.find(line =>
            props.axis === 'x' ? line.x1 === line.x2 : line.y1 === line.y2,
          );
          return (
            guide && {
              x: guide.x1,
              y: guide.y1,
              width: guide.x2 - guide.x1,
              height: guide.y2 - guide.y1,
            }
          );
        }),
    },
  },
});

export const {
  Root: Widgets,
  Widget: WidgetsItem,
  Guide: WidgetsGuide,
} = createParts(widgets, { root: 'div', widget: 'div', guide: 'div' });
