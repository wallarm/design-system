// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  createChange,
  createMove,
  definePrimitive,
  type MoveDraft,
  type MovePoint,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { bindMoveItem } from './surface';

export interface CanvasState {
  positions: Record<string, MovePoint>;
  zoom: number;
  moving: MoveDraft | null;
}

export interface CanvasOptions {
  zoom?: number;
  onPositionsChange?: (positions: Record<string, MovePoint>) => void;
}

/**
 * UI SDK's `move-zoom` example: a scaled surface whose shapes follow the pointer at any zoom
 * (`scale`), with Center and Nudge calling `moveTo` and `moveBy`.
 */
export const canvas = definePrimitive({
  name: 'canvas',
  state: (options: CanvasOptions): CanvasState => ({
    positions: { circle: { x: 40, y: 40 }, square: { x: 168, y: 88 } },
    zoom: options.zoom ?? 1,
    moving: null,
  }),
  sync: (options: CanvasOptions) => ({ zoom: options.zoom ?? 1 }),
  api: ctx => {
    const change = createChange(ctx);
    const move = createMove<CanvasState>(ctx, {
      key: 'positions',
      draft: 'moving',
      set: (value, details) => change('positions', value, details),
      scale: () => ctx.store.get().zoom,
      bounds: () => ({ minX: 0, minY: 0, maxX: 224, maxY: 128 }),
    });
    return {
      move,
      act(action: string) {
        if (action === 'center') move.moveTo('circle', { x: 112, y: 64 });
        else if (action === 'nudge') move.moveBy(['circle'], 10, 0);
      },
    };
  },
  slots: {
    root: { role: 'group' },
    // UI SDK sets the scale in `attrs().style`; our attrs carry no style, so it is painted here.
    surface: {
      bind: (el, { store }) => {
        const paint = () => {
          el.style.transform = `scale(${store.get().zoom})`;
        };
        paint();
        return store.subscribe(paint);
      },
    },
    shape: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ tabIndex: 0 }),
      on: {
        keydown: (event, { api, props }) => {
          api.move.keydown(event, props.value);
        },
        pointerdown: (event, { el, api, props }) => api.move.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props, store }) => bindMoveItem(el, props.value, store, api.move, false),
    },
    action: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ type: 'button' }),
      press: ({ api, props }) => api.act(props.value),
    },
  },
});

export const {
  Root: Canvas,
  Surface: CanvasSurface,
  Shape: CanvasShape,
  Action: CanvasAction,
} = createParts(canvas, { root: 'div', surface: 'div', shape: 'div', action: 'button' });
