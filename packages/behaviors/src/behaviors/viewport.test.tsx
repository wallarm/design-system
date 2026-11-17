// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The `createViewport` and `bindFindable` tests are UI SDK's (packages/core/test/canvas-blocks.test.ts); the rest
// pin what the UI SDK examples measured (Task 5 report): values come from the oracle runs.
import { Profiler } from 'react';
import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createChange } from '../kernel/createChange';
import { definePrimitive } from '../kernel/definePrimitive';
import type { ChangeDetails } from '../kernel/types';
import { createParts } from '../react/createParts';
import { setAnnouncer } from './announce';
import { createViewport, type Viewport, type ViewportReason } from './viewport';

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
  document.body.innerHTML = '';
});

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

// A canvas: a surface 400 by 300 at the page's top left, panned and zoomed.
type CanvasState = { viewport: Viewport };
let surface: HTMLElement;
const canvas = definePrimitive({
  name: 'canvas',
  state: (): CanvasState => ({ viewport: { x: 0, y: 0, zoom: 1 } }),
  api: ctx => ({
    viewport: createViewport<CanvasState>(ctx, { key: 'viewport', surface: () => surface }),
  }),
  slots: {},
});

function mountCanvas(width = 400, height = 300) {
  surface = document.createElement('div');
  surface.getBoundingClientRect = () => rect(0, 0, width, height);
  document.body.append(surface);
  const instance = canvas.create({}, 'c');
  instance.connect();
  cleanups.push(() => instance.disconnect());
  const get = () => instance.store.get().viewport;
  return { instance, surface, get };
}

describe('createViewport', () => {
  test('converts screen points to canvas points and back', () => {
    const { instance } = mountCanvas();
    instance.api.viewport.setViewport({ x: 50, y: 20, zoom: 2 });
    expect(instance.api.viewport.toCanvas(150, 120)).toEqual({ x: 50, y: 50 });
    expect(instance.api.viewport.toScreen({ x: 50, y: 50 })).toEqual({ x: 150, y: 120 });
    expect(instance.api.viewport.visible()).toEqual({
      left: -25,
      top: -10,
      right: 175,
      bottom: 140,
    });
  });

  test('zooms around a point, keeping the canvas under it still, within bounds', () => {
    const { instance } = mountCanvas();
    const before = instance.api.viewport.toCanvas(100, 100);
    instance.api.viewport.zoomTo(2, { x: 100, y: 100 });
    expect(instance.api.viewport.toCanvas(100, 100)).toEqual(before);
    instance.api.viewport.zoomTo(100);
    expect(instance.api.viewport.get().zoom).toBe(4);
  });

  test('fits a box, and reveals one with the least pan', () => {
    const { instance } = mountCanvas();
    instance.api.viewport.fit({ left: 0, top: 0, right: 800, bottom: 600 }, { padding: 0 });
    expect(instance.api.viewport.get()).toEqual({ x: 0, y: 0, zoom: 0.5 });
    instance.api.viewport.setViewport({ x: 0, y: 0, zoom: 1 });
    instance.api.viewport.reveal({ left: 450, top: 10, right: 500, bottom: 40 }, { padding: 0 });
    expect(instance.api.viewport.get()).toEqual({ x: -100, y: 0, zoom: 1 });
  });

  test('the wheel pans, and with Ctrl it zooms at the pointer', () => {
    const { instance, get } = mountCanvas();
    instance.api.viewport.wheel(
      new WheelEvent('wheel', { deltaX: 10, deltaY: 30, cancelable: true }),
    );
    expect(get()).toEqual({ x: -10, y: -30, zoom: 1 });
    instance.api.viewport.wheel(
      new WheelEvent('wheel', {
        deltaY: -20,
        ctrlKey: true,
        clientX: 0,
        clientY: 0,
        cancelable: true,
      }),
    );
    expect(get().zoom).toBeCloseTo(Math.exp(0.2));
  });

  test('+, - and 0 zoom from the keyboard', () => {
    const { instance, get } = mountCanvas();
    const key = (key: string) =>
      instance.api.viewport.keydown(new KeyboardEvent('keydown', { key, cancelable: true }));
    expect(key('+')).toBe(true);
    expect(get().zoom).toBe(1.25);
    key('0');
    expect(get().zoom).toBe(1);
    expect(key('a')).toBe(false);
  });

  test('style is one transform for the world', () => {
    const { instance } = mountCanvas();
    expect(instance.api.viewport.style({ viewport: { x: 5, y: 6, zoom: 2 } })).toContain(
      'transform:translate(5px,6px) scale(2)',
    );
  });

  // Measured on the viewport example (surface 320 × 224).
  test('zoom at pointer keeps point fixed: Ctrl+wheel -30 at (100, 100) zooms to e^0.3', () => {
    const { instance, get } = mountCanvas(320, 224);
    instance.api.viewport.setViewport({ x: 52, y: -9, zoom: 1 });
    const before = instance.api.viewport.toCanvas(100, 100);
    instance.api.viewport.wheel(
      new WheelEvent('wheel', {
        deltaY: -30,
        ctrlKey: true,
        clientX: 100,
        clientY: 100,
        cancelable: true,
      }),
    );
    expect(get().zoom).toBeCloseTo(1.34986, 5);
    expect(get().x).toBeCloseTo(35.2068, 3);
    expect(get().y).toBeCloseTo(-47.1346, 3);
    const after = instance.api.viewport.toCanvas(100, 100);
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });

  test('zoom clamps to min/max: 10%–400% by default, the options when given', () => {
    const { instance, get } = mountCanvas(320, 224);
    const key = (key: string) =>
      instance.api.viewport.keydown(new KeyboardEvent('keydown', { key, cancelable: true }));
    for (let i = 0; i < 8; i++) key('+');
    expect(get().zoom).toBe(4);
    for (let i = 0; i < 20; i++) key('-');
    expect(get().zoom).toBe(0.1);
    // A wheel step is at most 50 units, whatever the device sends.
    instance.api.viewport.setViewport({ x: 0, y: 0, zoom: 1 });
    instance.api.viewport.wheel(
      new WheelEvent('wheel', { deltaY: -500, ctrlKey: true, cancelable: true }),
    );
    expect(get().zoom).toBeCloseTo(Math.exp(0.5));
  });

  test('a modified zoom key is left alone; a key that changes nothing says nothing', () => {
    const { instance, get } = mountCanvas();
    const event = new KeyboardEvent('keydown', { key: '=', ctrlKey: true, cancelable: true });
    expect(instance.api.viewport.keydown(event)).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(get().zoom).toBe(1);
    const said: string[] = [];
    setAnnouncer(text => said.push(text));
    cleanups.push(() => setAnnouncer(undefined));
    expect(instance.api.viewport.keydown(new KeyboardEvent('keydown', { key: '0' }))).toBe(true);
    expect(said).toEqual([]);
  });

  test('a press on the surface pans from the first pixel, as UI SDK (no threshold); right button does not', () => {
    const { instance, surface, get } = mountCanvas(320, 224);
    const pointer = (type: string, x: number, y: number, button = 0) =>
      Object.assign(new MouseEvent(type, { clientX: x, clientY: y, button, cancelable: true }), {
        pointerId: 1,
        pointerType: 'mouse',
      }) as PointerEvent;
    instance.api.viewport.pointerdown(pointer('pointerdown', 260, 40));
    surface.dispatchEvent(pointer('pointermove', 262, 41));
    surface.dispatchEvent(pointer('pointerup', 262, 41));
    expect(get()).toEqual({ x: 2, y: 1, zoom: 1 });
    instance.api.viewport.pointerdown(pointer('pointerdown', 260, 40, 2));
    surface.dispatchEvent(pointer('pointermove', 200, 20, 2));
    expect(get()).toEqual({ x: 2, y: 1, zoom: 1 });
  });

  test('a disconnect mid-drag removes the surface listeners', () => {
    const { instance, surface, get } = mountCanvas();
    const removed = rs.spyOn(surface, 'removeEventListener');
    const pointer = (type: string, x: number) =>
      Object.assign(new MouseEvent(type, { clientX: x, cancelable: true }), {
        pointerId: 1,
        pointerType: 'mouse',
      }) as PointerEvent;
    instance.api.viewport.pointerdown(pointer('pointerdown', 10));
    instance.disconnect();
    expect(removed.mock.calls.map(call => call[0])).toEqual(
      expect.arrayContaining(['pointermove', 'pointerup', 'pointercancel']),
    );
    surface.dispatchEvent(pointer('pointermove', 50));
    expect(get().x).toBe(0);
  });

  test('pointercancel ends the pan', () => {
    const { instance, surface, get } = mountCanvas();
    const pointer = (type: string, x: number) =>
      Object.assign(new MouseEvent(type, { clientX: x, cancelable: true }), {
        pointerId: 1,
        pointerType: 'touch',
      }) as PointerEvent;
    instance.api.viewport.pointerdown(pointer('pointerdown', 10));
    surface.dispatchEvent(pointer('pointermove', 30));
    surface.dispatchEvent(pointer('pointercancel', 30));
    surface.dispatchEvent(pointer('pointermove', 90));
    expect(get().x).toBe(20);
  });

  test('two fingers pinch around their center', () => {
    const { instance, surface, get } = mountCanvas();
    const pointer = (type: string, id: number, x: number, y: number) =>
      Object.assign(new MouseEvent(type, { clientX: x, clientY: y, cancelable: true }), {
        pointerId: id,
        pointerType: 'touch',
      }) as PointerEvent;
    instance.api.viewport.pointerdown(pointer('pointerdown', 1, 100, 100));
    instance.api.viewport.pointerdown(pointer('pointerdown', 2, 200, 100));
    surface.dispatchEvent(pointer('pointermove', 2, 300, 100));
    // Twice as far apart: zoom 2, the canvas point under the first center (150) follows the new one (200).
    expect(get().zoom).toBe(2);
    expect(instance.api.viewport.toCanvas(200, 100)).toEqual({ x: 150, y: 100 });
  });

  // Measured on viewport-fit: Tab to each sight reveals it with 16 px around it.
  test('focus-in brings a node into view with the least pan', () => {
    const { instance, get } = mountCanvas(320, 224);
    instance.api.viewport.setViewport({ x: -300, y: -104, zoom: 1 });
    const sight = (x: number, y: number) => ({ left: x, top: y, right: x + 96, bottom: y + 28 });
    instance.api.viewport.reveal(sight(24, 24), { padding: 16 });
    expect(get()).toEqual({ x: -8, y: -8, zoom: 1 });
    instance.api.viewport.reveal(sight(260, 120), { padding: 16 });
    expect(get()).toEqual({ x: -52, y: -8, zoom: 1 });
    instance.api.viewport.reveal(sight(80, 260), { padding: 16 });
    expect(get()).toEqual({ x: -52, y: -80, zoom: 1 });
    instance.api.viewport.reveal(sight(640, 380), { padding: 16 });
    expect(get()).toEqual({ x: -432, y: -200, zoom: 1 });
  });

  // Measured on viewport-fit: Fit, then the buttons (zoomBy/zoomTo at the center, panBy).
  test('fit with padding 16 and the zoom buttons', () => {
    const { instance, get } = mountCanvas(320, 224);
    instance.api.viewport.fit(
      { left: 24, top: 24, right: 736, bottom: 408 },
      { padding: 16, maxZoom: 1 },
    );
    expect(get().zoom).toBeCloseTo(0.404494, 5);
    expect(get().x).toBeCloseTo(6.29213, 4);
    expect(get().y).toBeCloseTo(24.6292, 4);
    instance.api.viewport.zoomTo(1);
    expect(get()).toEqual({ x: -220, y: -104, zoom: 1 });
  });
});

describe('createViewport announcements', () => {
  test('zoom keys announce "Zoom N%" in a polite live region, after 100 ms', () => {
    rs.useFakeTimers();
    cleanups.push(() => rs.useRealTimers());
    const { instance } = mountCanvas();
    instance.api.viewport.keydown(new KeyboardEvent('keydown', { key: '+' }));
    rs.advanceTimersByTime(100);
    const region = document.querySelector('[role=status]');
    expect(region?.getAttribute('aria-live')).toBe('polite');
    expect(region?.textContent).toBe('Zoom 125%');
    instance.api.viewport.keydown(new KeyboardEvent('keydown', { key: '-' }));
    rs.advanceTimersByTime(100);
    expect(region?.textContent).toBe('Zoom 100%');
  });

  test('`message` words it; a controlled viewport announces the zoom it asked for (UI SDK reads the stale one)', () => {
    const said: string[] = [];
    setAnnouncer(text => said.push(text));
    cleanups.push(() => setAnnouncer(undefined));
    surface = document.createElement('div');
    // Controlled: the store changes only when the parent passes the value back, later.
    const map = definePrimitive({
      name: 'map',
      state: (): CanvasState => ({ viewport: { x: 0, y: 0, zoom: 1 } }),
      api: ctx =>
        createViewport<CanvasState>(ctx, {
          key: 'viewport',
          surface: () => surface,
          set: () => true,
          message: zoom => `Map at ${Math.round(zoom * 100)} percent`,
        }),
      slots: {},
    });
    const instance = map.create({}, 'm');
    instance.api.keydown(new KeyboardEvent('keydown', { key: '+' }));
    expect(said).toEqual(['Map at 125 percent']);
  });
});

describe('createViewport bindFindable', () => {
  // jsdom keeps no scroll position: store what's set, like a browser that can scroll this far.
  const scrollable = (el: HTMLElement) => {
    const at = { left: 0, top: 0 };
    Object.defineProperties(el, {
      scrollLeft: {
        get: () => at.left,
        set: (value: number) => {
          at.left = value;
        },
        configurable: true,
      },
      scrollTop: {
        get: () => at.top,
        set: (value: number) => {
          at.top = value;
        },
        configurable: true,
      },
    });
    return el;
  };
  const scrollTo = (el: HTMLElement, left: number, top: number) => {
    el.scrollLeft = left;
    el.scrollTop = top;
    el.dispatchEvent(new Event('scroll'));
  };
  const state = (instance: ReturnType<typeof mountCanvas>['instance']): CanvasState => ({
    viewport: instance.api.viewport.get(),
  });

  test("rests the surface far from its origin, with the world offset to match, until it's unbound", () => {
    const { instance, surface } = mountCanvas();
    scrollable(surface);
    const unbind = instance.api.viewport.bindFindable(surface);
    const spacer = surface.lastElementChild as HTMLElement;
    expect(spacer.getAttribute('aria-hidden')).toBe('true');
    expect(spacer.style.position).toBe('absolute');
    expect(spacer.style.visibility).toBe('hidden');
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([100000, 100000]);
    expect(instance.api.viewport.style(state(instance))).toContain(
      'transform:translate(100000px,100000px) scale(1)',
    );
    unbind();
    expect(spacer.isConnected).toBe(false);
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([0, 0]);
    expect(instance.api.viewport.style(state(instance))).toContain(
      'transform:translate(0px,0px) scale(1)',
    );
  });

  test('a scroll the browser makes, like to a find in page match, becomes a pan, and the surface goes back to rest', () => {
    const { instance, surface } = mountCanvas();
    scrollable(surface);
    cleanups.push(instance.api.viewport.bindFindable(surface));
    instance.api.viewport.setViewport({ x: 10, y: 20, zoom: 2 });
    // Toward something to the right and above the view.
    scrollTo(surface, 100300, 99880);
    const panned = instance.api.viewport.get();
    expect(panned).toEqual({ x: -290, y: 140, zoom: 2 });
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([100000, 100000]);
    // Its own reset is no pan.
    surface.dispatchEvent(new Event('scroll'));
    expect(instance.api.viewport.get()).toBe(panned);
  });

  // Measured on viewport-find: the browser scrolls East lighthouse (760..888) into the 320 px pane.
  test('find-in-page scrolls to the match', () => {
    const reasons: ViewportReason[] = [];
    surface = scrollable(document.createElement('div'));
    document.body.append(surface);
    const map = definePrimitive({
      name: 'map',
      state: (): CanvasState => ({ viewport: { x: 0, y: 0, zoom: 1 } }),
      api: ctx =>
        createViewport<CanvasState>(ctx, {
          key: 'viewport',
          surface: () => surface,
          set: (value, details) => {
            reasons.push(details.reason);
            ctx.store.set({ viewport: value });
            return true;
          },
        }),
      slots: {},
    });
    const instance = map.create({}, 'm');
    cleanups.push(instance.api.bindFindable(surface));
    scrollTo(surface, 100568, 100000);
    expect(instance.api.get()).toEqual({ x: -568, y: 0, zoom: 1 });
    expect(instance.api.style(instance.store.get())).toContain(
      'transform:translate(99432px,100000px) scale(1)',
    );
    expect(reasons).toEqual(['find-in-page']);
  });

  test('reports a pan as find-in-page, or as focus-in when focus moved into the pane', async () => {
    const seen: string[] = [];
    surface = scrollable(document.createElement('div'));
    document.body.append(surface);
    const board = definePrimitive({
      name: 'board',
      state: (): CanvasState => ({ viewport: { x: 0, y: 0, zoom: 1 } }),
      api: ctx => ({
        viewport: createViewport<CanvasState>(ctx, {
          key: 'viewport',
          surface: () => surface,
          set: (value, details) => {
            seen.push(details.reason);
            ctx.store.set({ viewport: value });
            return true;
          },
        }),
      }),
      slots: {},
    });
    const instance = board.create({}, 'b');
    cleanups.push(instance.api.viewport.bindFindable(surface));
    scrollTo(surface, 99500, 100000);
    expect(seen).toEqual(['find-in-page']);
    expect(instance.api.viewport.get()).toEqual({ x: 500, y: 0, zoom: 1 });
    const node = document.createElement('button');
    surface.append(node);
    node.focus();
    scrollTo(surface, 100200, 100000);
    expect(seen).toEqual(['find-in-page', 'focus-in']);
    await new Promise(resolve => requestAnimationFrame(resolve));
    scrollTo(surface, 100000, 100300);
    expect(seen).toEqual(['find-in-page', 'focus-in', 'find-in-page']);
  });

  test("a pane bound while hidden rests once it shows, and a lost rest doesn't pan", () => {
    // Like a pane in a closed tab: no box, so it can't scroll until it shows.
    let shown = false;
    const at = { left: 0, top: 0 };
    let resized: (() => void) | undefined;
    const original = window.ResizeObserver;
    window.ResizeObserver = class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe() {
        // The test calls `resized` itself.
      }
      disconnect() {
        // Nothing to stop.
      }
      unobserve() {
        // Nothing to stop.
      }
    } as unknown as typeof ResizeObserver;
    cleanups.push(() => {
      window.ResizeObserver = original;
    });
    const { instance, surface } = mountCanvas();
    Object.defineProperties(surface, {
      scrollLeft: {
        get: () => at.left,
        set: (value: number) => {
          if (shown) at.left = value;
        },
        configurable: true,
      },
      scrollTop: {
        get: () => at.top,
        set: (value: number) => {
          if (shown) at.top = value;
        },
        configurable: true,
      },
    });
    cleanups.push(instance.api.viewport.bindFindable(surface));
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([0, 0]);
    // While it can't scroll, the world isn't offset, so nothing is lost if it shows without a resize.
    expect(instance.api.viewport.style(state(instance))).toContain('transform:translate(0px,0px)');
    shown = true;
    resized?.();
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([100000, 100000]);
    expect(instance.api.viewport.style(state(instance))).toContain(
      'transform:translate(100000px,100000px)',
    );
    // Hidden and shown again, the browser forgot the scroll; a scroll event then finds it at the origin.
    at.left = 0;
    at.top = 0;
    surface.dispatchEvent(new Event('scroll'));
    expect(instance.api.viewport.get()).toEqual({ x: 0, y: 0, zoom: 1 });
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([100000, 100000]);
  });

  test('right to left, the pane rests on the negative side, and the world follows', () => {
    const { instance, surface } = mountCanvas();
    const at = { left: 0, top: 0 };
    // Right to left, scrollLeft runs from 0 down; a positive one clamps to 0.
    Object.defineProperties(surface, {
      scrollLeft: {
        get: () => at.left,
        set: (value: number) => {
          at.left = Math.min(0, value);
        },
        configurable: true,
      },
      scrollTop: {
        get: () => at.top,
        set: (value: number) => {
          at.top = value;
        },
        configurable: true,
      },
    });
    const computed = window.getComputedStyle;
    rs.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) =>
      el === surface ? ({ direction: 'rtl' } as CSSStyleDeclaration) : computed(el, pseudo),
    );
    cleanups.push(() => rs.restoreAllMocks());
    cleanups.push(instance.api.viewport.bindFindable(surface));
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([-100000, 100000]);
    expect(instance.api.viewport.style(state(instance))).toContain(
      'transform:translate(-100000px,100000px)',
    );
    // Toward something to the left: further negative.
    scrollTo(surface, -100250, 100000);
    expect(instance.api.viewport.get()).toEqual({ x: 250, y: 0, zoom: 1 });
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([-100000, 100000]);
  });

  test('unbinding before the next frame leaves the pane unbound', async () => {
    const { instance, surface } = mountCanvas();
    scrollable(surface);
    const unbind = instance.api.viewport.bindFindable(surface);
    scrollTo(surface, 100300, 100000);
    unbind();
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(surface.querySelector('[aria-hidden="true"]')).toBeNull();
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([0, 0]);
    expect(instance.api.viewport.style(state(instance))).toContain(
      'transform:translate(-300px,0px)',
    );
  });

  test('a scroll clamped because the spacer went missing puts it back without panning', () => {
    const { instance, surface } = mountCanvas();
    scrollable(surface);
    cleanups.push(instance.api.viewport.bindFindable(surface));
    // Like a framework replacing the surface's children.
    surface.replaceChildren();
    scrollTo(surface, 0, 0);
    expect(instance.api.viewport.get()).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(surface.lastElementChild?.getAttribute('aria-hidden')).toBe('true');
    expect([surface.scrollLeft, surface.scrollTop]).toEqual([100000, 100000]);
  });
});

// A board like the viewport example, on our adapter: the world paints in `bind` (§Live state).
type BoardOptions = {
  viewport?: Viewport;
  onViewportChange?: (viewport: Viewport, details: ChangeDetails<ViewportReason>) => void;
};
const board = definePrimitive({
  name: 'board',
  state: (options: BoardOptions): CanvasState => ({
    viewport: options.viewport ?? { x: 0, y: 0, zoom: 1 },
  }),
  controlled: ['viewport'],
  api: ctx => {
    let root: HTMLElement | null = null;
    const change = createChange(ctx);
    const viewport = createViewport<CanvasState>(ctx, {
      key: 'viewport',
      surface: () => root,
      set: (value, details) => change('viewport', value, details),
    });
    return {
      viewport,
      attach(el: HTMLElement) {
        root = el;
        return () => {
          root = null;
        };
      },
    };
  },
  slots: {
    root: {
      attrs: () => ({ tabIndex: 0 }),
      bind: (el, { api }) => api.attach(el),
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
      on: {
        focus: (_event, { el, api }) => {
          api.viewport.reveal(api.viewport.rectOf(el), { padding: 16 });
        },
      },
    },
  },
});
const Board = createParts(board, { root: 'div', world: 'div', note: 'button' });

function pointer(type: string, x: number, y: number) {
  return Object.assign(
    new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }),
    { pointerId: 1, pointerType: 'mouse' },
  );
}

function renderBoard(props: BoardOptions = {}) {
  const onWorldRender = rs.fn();
  const view = render(
    <Board.Root data-testid='board' {...props}>
      <Profiler id='world' onRender={onWorldRender}>
        <Board.World data-testid='world'>
          <Board.Note value='plan'>Plan</Board.Note>
        </Board.World>
      </Profiler>
    </Board.Root>,
  );
  const root = screen.getByTestId('board');
  root.getBoundingClientRect = () => rect(0, 0, 320, 224);
  return { ...view, root, world: screen.getByTestId('world'), onWorldRender };
}

describe('createViewport on the React adapter', () => {
  test('drag on empty space pans by the pointer delta; a press on an item does not', () => {
    const { root, world } = renderBoard();
    expect(world.style.transform).toBe('translate(0px,0px) scale(1)');
    fireEvent(root, pointer('pointerdown', 260, 40));
    for (const [x, y] of [
      [290, 60],
      [320, 70],
    ] as const)
      fireEvent(root, pointer('pointermove', x, y));
    fireEvent(root, pointer('pointerup', 320, 70));
    expect(world.style.transform).toBe('translate(60px,30px) scale(1)');
    expect(world.style.transformOrigin).toBe('0 0');
    expect(world.style.getPropertyValue('--canvas-zoom')).toBe('1');
    const note = screen.getByText('Plan');
    fireEvent(note, pointer('pointerdown', 10, 10));
    fireEvent(root, pointer('pointermove', 60, 40));
    expect(world.style.transform).toBe('translate(60px,30px) scale(1)');
  });

  test('0 renders while panning: N pointermoves repaint the world without rendering it', () => {
    const { root, world, onWorldRender } = renderBoard();
    onWorldRender.mockClear();
    fireEvent(root, pointer('pointerdown', 100, 100));
    for (let i = 1; i <= 10; i++) fireEvent(root, pointer('pointermove', 100 + i * 5, 100));
    fireEvent(root, pointer('pointerup', 150, 100));
    expect(world.style.transform).toBe('translate(50px,0px) scale(1)');
    expect(onWorldRender).not.toHaveBeenCalled();
  });

  test('a controlled viewport reports each pan with its reason and paints what the parent passes back', () => {
    const onViewportChange = rs.fn();
    const { root, world, rerender } = renderBoard({
      viewport: { x: 0, y: 0, zoom: 1 },
      onViewportChange,
    });
    fireEvent(root, pointer('pointerdown', 100, 100));
    fireEvent(root, pointer('pointermove', 110, 100));
    expect(onViewportChange).toHaveBeenCalledWith(
      { x: 10, y: 0, zoom: 1 },
      expect.objectContaining({ reason: 'drag' }),
    );
    expect(world.style.transform).toBe('translate(0px,0px) scale(1)');
    rerender(
      <Board.Root
        data-testid='board'
        viewport={{ x: 10, y: 0, zoom: 1 }}
        onViewportChange={onViewportChange}
      >
        <Board.World data-testid='world' />
      </Board.Root>,
    );
    expect(screen.getByTestId('world').style.transform).toBe('translate(10px,0px) scale(1)');
  });

  test('focus-in brings a node into view: a focused item off screen pans in with 16 px around it', () => {
    const { root, world } = renderBoard();
    const note = screen.getByText('Plan');
    // The item sits at canvas (640, 380), 96 × 28, wherever the viewport puts it on screen.
    note.getBoundingClientRect = () => {
      const transform = world.style.transform.match(/-?[\d.]+/g)?.map(Number) ?? [0, 0, 1];
      const [x = 0, y = 0] = transform;
      return rect(640 + x, 380 + y, 96, 28);
    };
    act(() => note.focus());
    expect(world.style.transform).toBe('translate(-432px,-200px) scale(1)');
    expect(root).toBeInTheDocument();
  });
});
