// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { createViewport, definePrimitive, slotProps, type Viewport } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { place, surfaceHolder } from './surface';

export interface BoardState {
  viewport: Viewport;
}

const home: Viewport = { x: 0, y: 0, zoom: 1 };

/** UI SDK's `viewport` example board: wheel, drag on empty space and `+`/`-`/`0` pan and zoom one world. */
export const board = definePrimitive({
  name: 'board',
  state: (): BoardState => ({ viewport: home }),
  api: ctx => {
    const surface = surfaceHolder();
    const viewport = createViewport<BoardState>(ctx, { key: 'viewport', surface: surface.get });
    return { viewport, surface };
  },
  slots: {
    root: {
      attrs: () => ({ tabIndex: 0, 'aria-roledescription': 'board' }),
      bind: (el, { api }) => api.surface.bind(el, api.viewport.wheel),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.viewport.pointerdown(event);
        },
        keydown: (event, { api }) => {
          api.viewport.keydown(event);
        },
      },
    },
    world: { bind: (el, { api }) => api.viewport.bindStyle(el) },
    note: {
      props: slotProps<{ value: string; x: number; y: number }>({ value: true, x: true, y: true }),
      bind: place,
      update: place,
    },
    reset: {
      attrs: () => ({ type: 'button' }),
      press: ({ api }, event) => {
        api.viewport.setViewport(home, { reason: 'imperative', event });
      },
    },
  },
});

export const {
  Root: Board,
  World: BoardWorld,
  Note: BoardNote,
  Reset: BoardReset,
} = createParts(board, { root: 'div', world: 'div', note: 'div', reset: 'button' });
