// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  type ChangeDetails,
  createChange,
  createViewport,
  definePrimitive,
  slotProps,
  type Viewport,
  type ViewportReason,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import { place, surfaceHolder } from './surface';

export interface Point {
  x: number;
  y: number;
}

export interface DotsState {
  viewport: Viewport;
  dots: Point[];
}

export interface DotsOptions {
  viewport?: Viewport;
  onViewportChange?: (viewport: Viewport, details: ChangeDetails<ViewportReason>) => void;
  /** UI SDK keeps the dots in state and renders them from its root's state; our parts render no state, so they are an option. */
  dots?: Point[];
  onDotsChange?: (dots: Point[], details: ChangeDetails) => void;
}

const round = (point: Point) => `${Math.round(point.x)}, ${Math.round(point.y)}`;

/**
 * UI SDK's `viewport-points` example: a controlled viewport; a double-click drops a dot at its
 * canvas point, and a label follows the last one on screen. The label and the "in view" readout
 * paint in `bind`, after the surface is there (UI SDK reads them before it, so its readout starts
 * at "0, 0 to 0, 0").
 */
export const dots = definePrimitive({
  name: 'dots',
  state: (options: DotsOptions): DotsState => ({
    viewport: options.viewport ?? { x: 0, y: 0, zoom: 1 },
    dots: options.dots ?? [],
  }),
  controlled: ['viewport', 'dots'],
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const surface = surfaceHolder();
    const viewport = createViewport<DotsState>(ctx, {
      key: 'viewport',
      surface: surface.get,
      set: (value, details) => change('viewport', value, details),
    });
    // What paints from the surface's box, again once the surface is bound.
    const painters = new Set<() => void>();
    return {
      viewport,
      bindSurface(el: HTMLElement) {
        const unbind = surface.bind(el, viewport.wheel);
        for (const paint of painters) paint();
        return unbind;
      },
      paint(run: () => void) {
        painters.add(run);
        run();
        const unsubscribe = store.subscribe(run);
        return () => {
          painters.delete(run);
          unsubscribe();
        };
      },
      drop(event: MouseEvent) {
        const next = [...store.get().dots, viewport.toCanvas(event.clientX, event.clientY)];
        change('dots', next, { reason: 'imperative', event });
      },
      labelAt(state: DotsState) {
        const el = surface.get();
        const dot = state.dots.at(-1);
        if (!el || !dot) return undefined;
        const box = el.getBoundingClientRect();
        const at = viewport.toScreen(dot);
        return { x: at.x - box.left, y: at.y - box.top };
      },
      inView() {
        const { left, top, right, bottom } = viewport.visible();
        return `${round({ x: left, y: top })} to ${round({ x: right, y: bottom })}`;
      },
    };
  },
  slots: {
    root: {
      attrs: () => ({ tabIndex: 0, 'aria-roledescription': 'board' }),
      bind: (el, { api }) => api.bindSurface(el),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.viewport.pointerdown(event);
        },
        keydown: (event, { api }) => {
          api.viewport.keydown(event);
        },
        dblclick: (event, { el, api }) => {
          if (event.target === el) api.drop(event);
        },
      },
    },
    world: { bind: (el, { api }) => api.viewport.bindStyle(el) },
    dot: {
      props: slotProps<{ x: number; y: number }>({ x: true, y: true }),
      bind: place,
      update: place,
    },
    label: {
      bind: (el, { api, store }) =>
        api.paint(() => {
          const state = store.get();
          const at = api.labelAt(state);
          const dot = state.dots.at(-1);
          el.hidden = !at || !dot;
          if (!at || !dot) return;
          el.dataset.at = round(dot);
          el.style.left = `${at.x}px`;
          el.style.top = `${at.y}px`;
        }),
    },
    view: {
      bind: (el, { api }) =>
        api.paint(() => {
          el.dataset.view = api.inView();
        }),
    },
  },
});

export const {
  Root: Dots,
  World: DotsWorld,
  Dot: DotsDot,
  Label: DotsLabel,
  View: DotsView,
} = createParts(dots, { root: 'div', world: 'div', dot: 'span', label: 'span', view: 'span' });
