// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { createViewport, definePrimitive, slotProps, type Viewport } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { place, surfaceHolder } from './surface';

export interface JourneyState {
  viewport: Viewport;
  selected: string | null;
}

const card = { width: 104, height: 36 };

// Room for the toolbar over the canvas.
const padding = { top: 16, right: 16, bottom: 64, left: 16 };

export const steps = [
  { value: 'alert', label: 'Alert raised', x: 24, y: 24 },
  { value: 'check', label: 'Check source', x: 200, y: 96 },
  { value: 'block', label: 'Block IP', x: 376, y: 24 },
  { value: 'ignore', label: 'Mark as false', x: 376, y: 168 },
];

/**
 * UI SDK's `viewport-pan` example: the middle button, or any press while Space is held, pans from a
 * step too; a click on empty space clears the selection, and a pan doesn't click. Fit and focus keep
 * steps clear of the toolbar.
 */
export const journey = definePrimitive({
  name: 'journey',
  state: (): JourneyState => ({ viewport: { x: 0, y: 0, zoom: 1 }, selected: null }),
  api: ctx => {
    const surface = surfaceHolder();
    const viewport = createViewport<JourneyState>(ctx, {
      key: 'viewport',
      surface: surface.get,
      minZoom: () => 0.25,
      maxZoom: () => 2,
    });
    return {
      viewport,
      surface,
      select: (selected: string | null) => ctx.store.set({ selected }),
      fit: () =>
        viewport.fit(
          {
            left: Math.min(...steps.map(step => step.x)),
            top: Math.min(...steps.map(step => step.y)),
            right: Math.max(...steps.map(step => step.x + card.width)),
            bottom: Math.max(...steps.map(step => step.y + card.height)),
          },
          { padding },
        ),
    };
  },
  slots: {
    root: {},
    frame: {
      attrs: () => ({ tabIndex: 0, 'aria-roledescription': 'canvas' }),
      bind: (el, { api }) => {
        const unbind = api.surface.bind(el, api.viewport.wheel);
        const unpan = api.viewport.bindPan(el);
        return () => {
          unpan();
          unbind();
        };
      },
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.viewport.pointerdown(event);
        },
        click: (event, { el, api }) => {
          if (event.target === el) api.select(null);
        },
        keydown: (event, { api }) => {
          api.viewport.keydown(event);
        },
      },
    },
    world: { bind: (el, { api }) => api.viewport.bindStyle(el) },
    step: {
      props: slotProps<{ value: string; x: number; y: number }>({ value: true, x: true, y: true }),
      attrs: (state, { props }) => ({
        type: 'button',
        'aria-pressed': state.selected === props.value ? 'true' : 'false',
      }),
      press: ({ api, props }) => api.select(props.value),
      bind: place,
      update: place,
      on: {
        focus: (_event, { el, api }) => {
          api.viewport.reveal(api.viewport.rectOf(el), { padding });
        },
      },
    },
    fit: {
      attrs: () => ({ type: 'button' }),
      press: ({ api }) => {
        api.fit();
      },
    },
  },
});

export const {
  Root: Journey,
  Frame: JourneyFrame,
  World: JourneyWorld,
  Step: JourneyStep,
  Fit: JourneyFit,
} = createParts(journey, {
  root: 'div',
  frame: 'div',
  world: 'div',
  step: 'button',
  fit: 'button',
});
