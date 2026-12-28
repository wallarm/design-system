// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { createViewport, definePrimitive, slotProps, type Viewport } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { surfaceHolder } from './surface';

export interface Sight {
  value: string;
  label: string;
  x: number;
  y: number;
}

export interface MapState {
  viewport: Viewport;
  sights: Sight[];
}

const pin = { width: 96, height: 28 };

export const sights: Sight[] = [
  { value: 'museum', label: 'Museum', x: 24, y: 24 },
  { value: 'park', label: 'Park', x: 260, y: 120 },
  { value: 'market', label: 'Market', x: 80, y: 260 },
  { value: 'tower', label: 'Tower', x: 520, y: 60 },
  { value: 'harbor', label: 'Harbor', x: 640, y: 380 },
];

/**
 * UI SDK's `viewport-fit` example map: Fit shows every sight, the buttons zoom at the center and
 * pan by 80 px, a focused sight scrolls into view, zoom stays within 25%–200%.
 */
export const map = definePrimitive({
  name: 'map',
  state: (): MapState => ({ viewport: { x: 0, y: 0, zoom: 1 }, sights }),
  api: ctx => {
    const { store } = ctx;
    const surface = surfaceHolder();
    const viewport = createViewport<MapState>(ctx, {
      key: 'viewport',
      surface: surface.get,
      minZoom: () => 0.25,
      maxZoom: () => 2,
      message: zoom => `Map at ${Math.round(zoom * 100)} percent`,
    });
    const bounds = () => {
      const all = store.get().sights;
      return {
        left: Math.min(...all.map(sight => sight.x)),
        top: Math.min(...all.map(sight => sight.y)),
        right: Math.max(...all.map(sight => sight.x + pin.width)),
        bottom: Math.max(...all.map(sight => sight.y + pin.height)),
      };
    };
    return {
      viewport,
      surface,
      act(action: string | undefined) {
        if (action === 'fit') viewport.fit(bounds(), { padding: 16, maxZoom: 1 });
        else if (action === 'in') viewport.zoomBy(1.25);
        else if (action === 'out') viewport.zoomBy(1 / 1.25);
        else if (action === 'reset') viewport.zoomTo(1);
        else if (action === 'left') viewport.panBy(80, 0);
        else if (action === 'right') viewport.panBy(-80, 0);
      },
    };
  },
  slots: {
    root: {},
    frame: {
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
    world: { bind: (el, { api }) => api.viewport.bindStyle(el) },
    sight: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ type: 'button' }),
      bind: (el, { key, store }) => {
        const sight = store.get().sights.find(other => other.value === key);
        el.style.left = `${sight?.x ?? 0}px`;
        el.style.top = `${sight?.y ?? 0}px`;
      },
      on: {
        focus: (_event, { el, api }) => {
          api.viewport.reveal(api.viewport.rectOf(el), { padding: 16 });
        },
      },
    },
    zoom: {
      attrs: state => ({ 'data-zoom': `${Math.round(state.viewport.zoom * 100)}%` }),
    },
    action: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ type: 'button' }),
      press: ({ api, key }) => api.act(key),
    },
  },
});

export const {
  Root: SightsMap,
  Frame: SightsMapFrame,
  World: SightsMapWorld,
  Sight: SightsMapSight,
  Zoom: SightsMapZoom,
  Action: SightsMapAction,
} = createParts(map, {
  root: 'div',
  frame: 'div',
  world: 'div',
  sight: 'button',
  zoom: 'span',
  action: 'button',
});
