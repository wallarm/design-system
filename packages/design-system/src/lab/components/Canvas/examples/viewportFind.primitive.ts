// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { createViewport, definePrimitive, slotProps, type Viewport } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { place, surfaceHolder } from './surface';

export interface FindMapState {
  viewport: Viewport;
}

const home: Viewport = { x: 0, y: 0, zoom: 1 };

/**
 * UI SDK's `viewport-find` example map: a findable pane (`bindFindable`) rests scrolled far from its
 * origin, so the browser's find in page (and focus, and links to an id) can scroll to anything on
 * the canvas, and each such scroll becomes a pan.
 */
export const findMap = definePrimitive({
  name: 'map',
  state: (): FindMapState => ({ viewport: home }),
  api: ctx => {
    const surface = surfaceHolder();
    const viewport = createViewport<FindMapState>(ctx, { key: 'viewport', surface: surface.get });
    return { viewport, surface };
  },
  slots: {
    root: {
      attrs: () => ({ tabIndex: 0, 'aria-roledescription': 'map' }),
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
    pane: { bind: (el, { api }) => api.viewport.bindFindable(el) },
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
  Root: FindMap,
  Pane: FindMapPane,
  World: FindMapWorld,
  Note: FindMapNote,
  Reset: FindMapReset,
} = createParts(findMap, { root: 'div', pane: 'div', world: 'div', note: 'div', reset: 'button' });
