// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  type ChangeDetails,
  createChange,
  createLasso,
  definePrimitive,
  type LassoDraft,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { place } from './surface';

export interface ShapesState {
  selected: string[];
  lasso: LassoDraft | null;
}

export interface ShapesOptions {
  onSelectedChange?: (selected: string[], details: ChangeDetails<'lasso'>) => void;
}

/**
 * UI SDK's `lasso` example: drag on empty space to draw a rectangle; every shape it touches is
 * selected when the pointer lifts, Shift adds, Escape lets go. The rectangle and the touched flags
 * are painted in `bind`, so drawing renders nothing.
 */
export const shapes = definePrimitive({
  name: 'shapes',
  state: (_options: ShapesOptions): ShapesState => ({ selected: [], lasso: null }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      lasso: createLasso<ShapesState>(ctx, {
        draft: 'lasso',
        selected: () => ctx.store.get().selected,
        set: (keys, details) => change('selected', keys, details),
      }),
    };
  },
  slots: {
    root: {
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.lasso.pointerdown(event, el);
        },
      },
    },
    shape: {
      props: slotProps<{ value: string; x: number; y: number }>({ value: true, x: true, y: true }),
      attrs: (state, { props }) => ({
        'data-selected': state.selected.includes(props.value) ? '' : undefined,
      }),
      // UI SDK places the shape with a `style` prop and paints `data-lassoed` in its `live`.
      bind: (el, view) => {
        place(el, view);
        return view.api.lasso.bindItem(el, view.props.value);
      },
      update: place,
    },
    lasso: {
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { api }) => api.lasso.bindStyle(el),
    },
  },
});

export const {
  Root: Shapes,
  Shape: ShapesItem,
  Lasso: ShapesLasso,
} = createParts(shapes, { root: 'div', shape: 'div', lasso: 'div' });
