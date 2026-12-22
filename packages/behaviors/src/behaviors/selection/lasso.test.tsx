// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// UI SDK has no unit test for lasso: these pin what its lasso and lasso-photos examples measured on
// the oracle (Task 8 report). The shapes sit where the lasso example puts them, 56 × 56, on a
// 320 × 208 surface; the surface sits at 40, 100 on the page, so every rectangle is surface-relative.
import { Profiler } from 'react';
import { afterEach, beforeEach, describe, expect, rs, test } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, PrimitiveContext } from '../../kernel/types';
import { createParts } from '../../react/createParts';
import { setAnnouncer } from '../platform/announce';
import { createLasso, type LassoDraft, type LassoOptions } from './lasso';

let cleanups: (() => void)[] = [];
let said: string[] = [];
beforeEach(() => {
  said = [];
  setAnnouncer(text => said.push(text));
});
afterEach(async () => {
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
  // A drag's release arms a click swallower until the next task: let it go before the next test.
  await new Promise(resolve => setTimeout(resolve));
  setAnnouncer(undefined);
  document.body.innerHTML = '';
});

const page = { x: 40, y: 100 };
const shapes = [
  { key: 'Circle', x: 24, y: 24 },
  { key: 'Square', x: 134, y: 36 },
  { key: 'Dot', x: 70, y: 130 },
  { key: 'Tile', x: 206, y: 116 },
];

/** Gives `el` a page box, as jsdom lays nothing out. */
function placeAt(el: HTMLElement, x: number, y: number, width: number, height: number) {
  el.getBoundingClientRect = () => new DOMRect(x, y, width, height);
}

type ShapesState = { selected: string[]; lasso: LassoDraft | null };
type ShapesOptions = {
  onSelectedChange?: (value: string[], details: ChangeDetails<'lasso'>) => void;
};
type Extra = (
  ctx: PrimitiveContext<ShapesOptions, ShapesState>,
) => Partial<LassoOptions<ShapesState>>;

/** The lasso example: four shapes; `zoom` scales them on screen, as a zoomed canvas would. */
function setup(extra: Extra = () => ({}), zoom = 1) {
  const onSelectedChange = rs.fn();
  const instance = definePrimitive({
    name: 'shapes',
    state: (_options: ShapesOptions): ShapesState => ({ selected: [], lasso: null }),
    api: ctx => {
      const change = createChange(ctx);
      return {
        lasso: createLasso<ShapesState>(ctx, {
          draft: 'lasso',
          selected: () => ctx.store.get().selected,
          set: (keys, details) => change('selected', keys, details),
          ...extra(ctx),
        }),
      };
    },
    slots: {},
  }).create({ onSelectedChange }, 's');
  instance.connect();
  cleanups.push(() => instance.disconnect());
  const surface = document.createElement('div');
  placeAt(surface, page.x, page.y, 320, 208);
  const items: Record<string, HTMLElement> = {};
  for (const shape of shapes) {
    const el = document.createElement('div');
    placeAt(el, page.x + shape.x * zoom, page.y + shape.y * zoom, 56 * zoom, 56 * zoom);
    surface.append(el);
    items[shape.key] = el;
    cleanups.push(instance.api.lasso.bindItem(el, shape.key));
  }
  document.body.append(surface);
  const get = () => instance.store.get();
  return { instance, api: instance.api, surface, items, get, onSelectedChange };
}

function pointer(type: string, x: number, y: number, init: { shift?: boolean } = {}) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: page.x + x,
    clientY: page.y + y,
    button: 0,
    buttons: type === 'pointerup' ? 0 : 1,
    shiftKey: init.shift ?? false,
  });
  // jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
  return Object.assign(event, {
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
  }) as PointerEvent;
}

const frameOf = () => new Promise(resolve => requestAnimationFrame(resolve));

/** Draws from x0, y0 to x1, y1 on the surface (surface coordinates), and lifts unless `hold`. */
async function draw(
  ctx: ReturnType<typeof setup>,
  [x0, y0, x1, y1]: [number, number, number, number],
  init: { shift?: boolean; hold?: boolean } = {},
) {
  ctx.api.lasso.pointerdown(pointer('pointerdown', x0, y0, init), ctx.surface);
  document.dispatchEvent(pointer('pointermove', x1, y1, init));
  await frameOf();
  if (!init.hold) document.dispatchEvent(pointer('pointerup', x1, y1, init));
}

const lassoed = (ctx: ReturnType<typeof setup>) =>
  Object.keys(ctx.items).filter(key => ctx.items[key]?.hasAttribute('data-lassoed'));

describe('createLasso, as the UI SDK examples measured', () => {
  test('selects touched items on lift only: the rectangle and what it touches live in the draft', async () => {
    const ctx = setup();
    await draw(ctx, [10, 10, 150, 50], { hold: true });
    expect(ctx.get().lasso).toEqual({
      left: 10,
      top: 10,
      right: 150,
      bottom: 50,
      keys: ['Circle', 'Square'],
    });
    expect(ctx.api.lasso.touches(ctx.get(), 'Square')).toBe(true);
    expect(ctx.api.lasso.touches(ctx.get(), 'Dot')).toBe(false);
    expect(lassoed(ctx)).toEqual(['Circle', 'Square']);
    expect(ctx.api.lasso.style(ctx.get())).toBe(
      'position:absolute;pointer-events:none;left:10px;top:10px;width:140px;height:40px',
    );
    expect(ctx.get().selected).toEqual([]);
    expect(ctx.onSelectedChange).not.toHaveBeenCalled();
    document.dispatchEvent(pointer('pointerup', 150, 50));
    expect(ctx.get().lasso).toBeNull();
    expect(ctx.api.lasso.style(ctx.get())).toBe('display:none');
    expect(lassoed(ctx)).toEqual([]);
    expect(ctx.get().selected).toEqual(['Circle', 'Square']);
    expect(ctx.onSelectedChange).toHaveBeenCalledTimes(1);
    expect(ctx.onSelectedChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'lasso' });
    expect(said).toEqual(['2 items selected.']);
  });

  test('Shift adds to the selection; without it the rectangle replaces it, drawn either way', async () => {
    const ctx = setup();
    await draw(ctx, [10, 10, 150, 50]);
    await draw(ctx, [60, 200, 90, 150], { shift: true });
    expect(ctx.get().selected).toEqual(['Circle', 'Square', 'Dot']);
    // Up and to the left, from bottom right.
    await draw(ctx, [300, 200, 250, 150]);
    expect(ctx.get().selected).toEqual(['Tile']);
    expect(said).toEqual(['2 items selected.', '3 items selected.', '1 item selected.']);
  });

  test('Escape cancels without selecting, and the release after it commits nothing', async () => {
    const ctx = setup();
    await draw(ctx, [10, 10, 300, 200], { hold: true });
    expect(ctx.get().lasso?.keys).toEqual(['Circle', 'Square', 'Dot', 'Tile']);
    const pressed = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(pressed);
    expect(pressed.defaultPrevented).toBe(true);
    expect(ctx.get().lasso).toBeNull();
    expect(lassoed(ctx)).toEqual([]);
    document.dispatchEvent(pointer('pointerup', 300, 200));
    expect(ctx.get().selected).toEqual([]);
    expect(ctx.onSelectedChange).not.toHaveBeenCalled();
    expect(said).toEqual([]);
  });

  test('under threshold is a click: no rectangle, and the selection stays (UI SDK clears nothing)', async () => {
    const ctx = setup();
    await draw(ctx, [10, 10, 150, 50]);
    ctx.onSelectedChange.mockClear();
    const onClick = rs.fn();
    ctx.surface.addEventListener('click', onClick);
    ctx.api.lasso.pointerdown(pointer('pointerdown', 300, 190), ctx.surface);
    document.dispatchEvent(pointer('pointermove', 302, 191));
    await frameOf();
    expect(ctx.get().lasso).toBeNull();
    document.dispatchEvent(pointer('pointerup', 302, 191));
    await new Promise(resolve => setTimeout(resolve));
    ctx.surface.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(ctx.get().selected).toEqual(['Circle', 'Square']);
    expect(ctx.onSelectedChange).not.toHaveBeenCalled();
  });

  test('touching counts, sharing an edge does not (Circle starts at 24)', async () => {
    const ctx = setup();
    await draw(ctx, [5, 5, 25, 25], { hold: true });
    expect(ctx.get().lasso?.keys).toEqual(['Circle']);
    document.dispatchEvent(pointer('pointermove', 24, 24));
    await frameOf();
    expect(ctx.get().lasso?.keys).toEqual([]);
  });

  test('a drag on nothing clears the selection once; again changes and announces nothing', async () => {
    const ctx = setup();
    await draw(ctx, [10, 10, 150, 50]);
    await draw(ctx, [250, 10, 310, 30]);
    expect(ctx.get().selected).toEqual([]);
    expect(said).toEqual(['2 items selected.', '0 items selected.']);
    await draw(ctx, [250, 10, 310, 30]);
    expect(ctx.onSelectedChange).toHaveBeenCalledTimes(2);
    expect(said).toEqual(['2 items selected.', '0 items selected.']);
  });

  test('the rectangle follows the pointer past the surface, unclamped', async () => {
    const ctx = setup();
    await draw(ctx, [300, 100, -40, -40], { hold: true });
    expect(ctx.get().lasso).toEqual({
      left: -40,
      top: -40,
      right: 300,
      bottom: 100,
      keys: ['Circle', 'Square'],
    });
  });

  test('selectable skips items and message words it (lasso-photos: "4 photos selected")', async () => {
    const locked = ['Square', 'Dot'];
    const ctx = setup(() => ({
      selectable: key => !locked.includes(key),
      message: count => `${count} ${count === 1 ? 'photo' : 'photos'} selected`,
    }));
    await draw(ctx, [0, 0, 320, 208]);
    expect(ctx.get().selected).toEqual(['Circle', 'Tile']);
    await draw(ctx, [120, 20, 200, 60]);
    expect(ctx.get().selected).toEqual([]);
    expect(said).toEqual(['2 photos selected', '0 photos selected']);
  });

  test('at zoom 2 the rectangle selects what it touches on screen (Circle 48..160)', async () => {
    const ctx = setup(undefined, 2);
    await draw(ctx, [10, 10, 47, 47], { hold: true });
    expect(ctx.get().lasso?.keys).toEqual([]);
    document.dispatchEvent(pointer('pointermove', 50, 50));
    await frameOf();
    expect(ctx.get().lasso?.keys).toEqual(['Circle']);
    // Square sits at 268, 72 on screen: unzoomed (134) the rectangle would touch it.
    document.dispatchEvent(pointer('pointermove', 200, 100));
    await frameOf();
    expect(ctx.get().lasso?.keys).toEqual(['Circle']);
    document.dispatchEvent(pointer('pointerup', 200, 100));
    expect(ctx.get().selected).toEqual(['Circle']);
  });

  test('pointercancel and a disconnect mid-drag end it without selecting', async () => {
    const ctx = setup();
    await draw(ctx, [10, 10, 150, 50], { hold: true });
    document.dispatchEvent(pointer('pointercancel', 150, 50));
    expect(ctx.get().lasso).toBeNull();
    await draw(ctx, [10, 10, 150, 50], { hold: true });
    ctx.instance.disconnect();
    expect(ctx.get().lasso).toBeNull();
    document.dispatchEvent(pointer('pointermove', 160, 60));
    document.dispatchEvent(pointer('pointerup', 160, 60));
    expect(ctx.onSelectedChange).not.toHaveBeenCalled();
  });
});

// The React adapter: the rectangle and the lassoed flags painted from the store in `bind`.
type BoardState = { selected: string[]; lasso: LassoDraft | null };
const board = definePrimitive({
  name: 'board',
  state: (): BoardState => ({ selected: [], lasso: null }),
  api: ctx => ({
    lasso: createLasso<BoardState>(ctx, {
      draft: 'lasso',
      selected: () => ctx.store.get().selected,
      set: keys => {
        ctx.store.set({ selected: keys });
        return true;
      },
    }),
  }),
  slots: {
    root: {
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.lasso.pointerdown(event, el);
        },
      },
    },
    shape: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props }) => ({
        'data-selected': state.selected.includes(props.value) ? '' : undefined,
      }),
      bind: (el, { api, props }) => api.lasso.bindItem(el, props.value),
    },
    lasso: {
      bind: (el, { api }) => api.lasso.bindStyle(el),
    },
  },
});
const Board = createParts(board, { root: 'div', shape: 'div', lasso: 'div' });

describe('createLasso on the React adapter', () => {
  test('0 renders while drawing: N pointermoves repaint the rectangle and flags without rendering', () => {
    const onRender = rs.fn();
    render(
      <Board.Root data-testid='surface'>
        <Profiler id='parts' onRender={onRender}>
          <Board.Shape value='Circle' data-testid='circle' />
          <Board.Lasso data-testid='lasso' />
        </Profiler>
      </Board.Root>,
    );
    const surface = screen.getByTestId('surface');
    const rect = screen.getByTestId('lasso');
    const circle = screen.getByTestId('circle');
    placeAt(surface, page.x, page.y, 320, 208);
    placeAt(circle, page.x + 24, page.y + 24, 56, 56);
    expect(rect.style.display).toBe('none');
    onRender.mockClear();
    rs.useFakeTimers();
    cleanups.push(() => {
      rs.runAllTimers();
      rs.useRealTimers();
    });
    fireEvent(surface, pointer('pointerdown', 4, 4));
    for (let i = 1; i <= 10; i++) {
      fireEvent(surface, pointer('pointermove', 4 + i * 4, 4 + i * 3));
      act(() => rs.advanceTimersByTime(20));
    }
    expect(rect.style.display).toBe('');
    expect(rect.style.position).toBe('absolute');
    expect(rect.style.pointerEvents).toBe('none');
    expect([rect.style.left, rect.style.top, rect.style.width, rect.style.height]).toEqual([
      '4px',
      '4px',
      '40px',
      '30px',
    ]);
    expect(circle.hasAttribute('data-lassoed')).toBe(true);
    expect(onRender).not.toHaveBeenCalled();
    fireEvent(surface, pointer('pointerup', 44, 34));
    expect(rect.style.display).toBe('none');
    expect(rect.style.left).toBe('');
    expect(circle.hasAttribute('data-lassoed')).toBe(false);
    expect(circle.hasAttribute('data-selected')).toBe(true);
  });
});
