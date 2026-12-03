// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The `nearestInDirection` and `spatialMove and createMove` tests are UI SDK's
// (packages/core/test/experiment-blocks.test.ts); the rest pin what the UI SDK move examples
// measured (Task 6 report): values come from the oracle runs.
import { Profiler } from 'react';
import { afterEach, beforeEach, describe, expect, rs, test } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createChange } from '../kernel/createChange';
import { definePrimitive, slotProps } from '../kernel/definePrimitive';
import type { ChangeDetails, PrimitiveContext } from '../kernel/types';
import { createParts } from '../react/createParts';
import { setAnnouncer } from './announce';
import {
  createMove,
  type MoveDraft,
  type MoveOptions,
  type MovePoint,
  type MoveReason,
} from './move';
import { createRovingFocus } from './rovingFocus';
import { nearestInDirection, spatialMove } from './spatial';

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

const box = (left: number, top: number, size = 10) => ({
  left,
  top,
  right: left + size,
  bottom: top + size,
});

describe('nearestInDirection', () => {
  const cards = [
    { key: 'right', rect: box(100, 0) },
    { key: 'far-right-aligned', rect: box(300, 0) },
    { key: 'down-right', rect: box(60, 80) },
    { key: 'left', rect: box(-100, 0) },
  ];

  test('goes to the nearest box straight ahead', () => {
    expect(nearestInDirection(box(0, 0), cards, [1, 0])).toBe('right');
    expect(nearestInDirection(box(0, 0), cards, [-1, 0])).toBe('left');
  });

  test('prefers the cone ahead over a closer box off to the side', () => {
    expect(nearestInDirection(box(0, 0), cards, [0, 1])).toBe('down-right');
    expect(
      nearestInDirection(
        box(0, 0),
        [
          { key: 'a', rect: box(40, 60) },
          { key: 'b', rect: box(5, 120) },
        ],
        [0, 1],
      ),
    ).toBe('b');
  });

  test('returns undefined when nothing lies that way', () => {
    expect(nearestInDirection(box(0, 0), cards, [0, -1])).toBeUndefined();
  });
});

// A board: items placed in 2D, spatial arrows, Alt nudges.
type BoardState = {
  positions: Record<string, MovePoint>;
  focused: string | null;
  moving: MoveDraft | null;
  selected: string[];
  zoom: number;
};
type BoardOptions = {
  defaultPositions: Record<string, MovePoint>;
  onPositionsChange?: (
    value: Record<string, MovePoint>,
    details: ChangeDetails<MoveReason>,
  ) => void;
};
type Extra = (ctx: PrimitiveContext<BoardOptions, BoardState>) => Partial<MoveOptions<BoardState>>;

function makeBoard(extra: Extra = () => ({ step: () => 10, largeStep: () => 50 })) {
  return definePrimitive({
    name: 'board',
    state: (options: BoardOptions): BoardState => ({
      positions: options.defaultPositions,
      focused: null,
      moving: null,
      selected: [],
      zoom: 1,
    }),
    api: ctx => {
      const change = createChange(ctx);
      const roving = createRovingFocus(ctx, { key: 'focused', move: spatialMove() });
      const move = createMove<BoardState>(ctx, {
        key: 'positions',
        draft: 'moving',
        set: (value, details) => change('positions', value, details),
        ...extra(ctx),
      });
      return { roving, move };
    },
    slots: {},
  });
}

function pointer(type: string, x: number, y: number, init: { id?: number; touch?: boolean } = {}) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === 'pointerup' ? 0 : 1,
  });
  // jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
  return Object.assign(event, {
    pointerId: init.id ?? 1,
    pointerType: init.touch ? 'touch' : 'mouse',
    isPrimary: (init.id ?? 1) === 1,
  }) as PointerEvent;
}

const positions = () => ({
  a: { x: 0, y: 0 },
  b: { x: 200, y: 0 },
  c: { x: 20, y: 150 },
});

function setup(extra?: Extra, defaultPositions = positions()) {
  const onPositionsChange = rs.fn();
  const instance = makeBoard(extra).create({ defaultPositions, onPositionsChange }, 'b');
  instance.connect();
  cleanups.push(() => instance.disconnect());
  const { api } = instance;
  const els = Object.fromEntries(
    Object.keys(positions()).map(key => {
      const el = document.createElement('div');
      el.tabIndex = -1;
      el.getBoundingClientRect = () => {
        const at = instance.store.get().positions[key] ?? { x: 0, y: 0 };
        return { ...box(at.x, at.y, 50), x: at.x, y: at.y, width: 50, height: 50 } as DOMRect;
      };
      el.addEventListener('keydown', event => {
        if (!api.move.keydown(event, key)) api.roving.keydown(event);
      });
      document.body.append(el);
      cleanups.push(api.roving.register(key, el, { disabled: false }));
      return [key, el];
    }),
  ) as unknown as Record<'a' | 'b' | 'c', HTMLElement>;
  const get = () => instance.store.get();
  return { instance, api, els, get, onPositionsChange };
}

// The click a mouse release sends carries its pointer (jsdom's `click()` says pointer 0).
const click = (el: HTMLElement) =>
  el.dispatchEvent(
    Object.assign(new MouseEvent('click', { bubbles: true, cancelable: true }), { pointerId: 1 }),
  );

const key = (el: HTMLElement, init: KeyboardEventInit) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));

describe('spatialMove and createMove', () => {
  test('arrows go to the nearest card on screen', () => {
    const { els } = setup();
    els.a.focus();
    key(els.a, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(els.c);
    key(els.c, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(els.b);
  });

  test('Alt with an arrow nudges the card a step, Shift a large step, in one change each', () => {
    const { els, get, onPositionsChange } = setup();
    key(els.a, { key: 'ArrowRight', altKey: true });
    expect(get().positions.a).toEqual({ x: 10, y: 0 });
    key(els.a, { key: 'ArrowDown', altKey: true, shiftKey: true });
    expect(get().positions.a).toEqual({ x: 10, y: 50 });
    expect(onPositionsChange).toHaveBeenCalledTimes(2);
    expect(onPositionsChange.mock.calls[0]?.[1].reason).toBe('move-key');
  });

  test('moveBy moves a group and reports imperative', () => {
    const { api, get, onPositionsChange } = setup();
    api.move.moveBy(['a', 'c'], 5, -5);
    expect(get().positions).toMatchObject({
      a: { x: 5, y: -5 },
      c: { x: 25, y: 145 },
      b: { x: 200, y: 0 },
    });
    expect(onPositionsChange.mock.calls[0]?.[1].reason).toBe('imperative');
  });

  test('a drag follows the pointer from the press, threshold included, and commits once', () => {
    const { api, els, get, onPositionsChange } = setup();
    api.move.pointerdown(pointer('pointerdown', 10, 10), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 60, 30));
    document.dispatchEvent(pointer('pointerup', 60, 30));
    expect(get().positions.a).toEqual({ x: 50, y: 20 });
    expect(onPositionsChange).toHaveBeenCalledTimes(1);
    expect(onPositionsChange.mock.calls[0]?.[1].reason).toBe('drag');
  });

  test('a second finger pressing another card mid-drag leaves the first card following the first finger', async () => {
    const { api, els, get, onPositionsChange } = setup();
    const touch = (type: string, x: number, y: number, id: number) =>
      pointer(type, x, y, { id, touch: true });
    api.move.pointerdown(touch('pointerdown', 10, 10, 1), 'a', els.a);
    document.dispatchEvent(touch('pointermove', 40, 10, 1));
    await new Promise(resolve => requestAnimationFrame(resolve));
    api.move.pointerdown(touch('pointerdown', 210, 10, 2), 'b', els.b);
    document.dispatchEvent(touch('pointerup', 210, 10, 2));
    expect(onPositionsChange).not.toHaveBeenCalled();
    document.dispatchEvent(touch('pointermove', 60, 30, 1));
    document.dispatchEvent(touch('pointerup', 60, 30, 1));
    expect(get().positions.a).toEqual({ x: 50, y: 20 });
    expect(get().moving).toBeNull();
    expect(onPositionsChange).toHaveBeenCalledTimes(1);
  });

  test('a second finger landing before the first has moved past the threshold leaves the card to the first finger', async () => {
    const { api, els, get } = setup();
    const touch = (type: string, x: number, y: number, id: number) =>
      pointer(type, x, y, { id, touch: true });
    api.move.pointerdown(touch('pointerdown', 10, 10, 1), 'a', els.a);
    api.move.pointerdown(touch('pointerdown', 210, 10, 2), 'b', els.b);
    document.dispatchEvent(touch('pointermove', 40, 10, 1));
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(get().moving).toEqual({ keys: ['a'], dx: 30, dy: 0 });
    document.dispatchEvent(touch('pointerup', 40, 10, 1));
  });

  test('style gives dragged items their offset', () => {
    const { api, get } = setup();
    const state = { ...get(), moving: { keys: ['a'], dx: 4, dy: 6 } };
    expect(api.move.style(state, 'a')).toContain('translate:4px 6px');
    expect(api.move.style(state, 'b')).toBeUndefined();
  });
});

// Measured on the oracle (UI SDK's move, move-zoom and move-group examples).
const stickers: Extra = () => ({
  step: () => 4,
  bounds: () => ({ minX: 0, minY: 0, maxX: 216, maxY: 120 }),
});

describe('createMove, as the UI SDK examples measured', () => {
  test('drag moves by delta: the draft follows the pointer unrounded, the drop lands on the step grid', async () => {
    const { api, els, get, onPositionsChange } = setup(stickers);
    // move: Cactus at 24, 28 dragged 41, 30 → draft translate 41px 30px → drop at 64, 60.
    api.move.moveTo('a', { x: 24, y: 28 });
    onPositionsChange.mockClear();
    api.move.pointerdown(pointer('pointerdown', 20, 20), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 61, 50));
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(get().moving).toEqual({ keys: ['a'], dx: 41, dy: 30 });
    expect(api.move.dragging(get(), 'a')).toBe(true);
    expect(api.move.style(get(), 'a')).toBe('translate:41px 30px;--move-x:41px;--move-y:30px');
    document.dispatchEvent(pointer('pointerup', 61, 50));
    expect(get().moving).toBeNull();
    expect(get().positions.a).toEqual({ x: 64, y: 60 });
    expect(onPositionsChange).toHaveBeenCalledTimes(1);
  });

  test('at zoom 2 moves by delta/2; at 0.5 by delta*2 (move-zoom measured 30, 20 → 60, 40)', async () => {
    const { api, els, get, instance } = setup(ctx => ({ scale: () => ctx.store.get().zoom }));
    instance.store.set({ zoom: 2 });
    api.move.pointerdown(pointer('pointerdown', 10, 10), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 70, 30));
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(get().moving).toEqual({ keys: ['a'], dx: 30, dy: 10 });
    document.dispatchEvent(pointer('pointerup', 70, 30));
    expect(get().positions.a).toEqual({ x: 30, y: 10 });
    instance.store.set({ zoom: 0.5 });
    api.move.pointerdown(pointer('pointerdown', 10, 10), 'c', els.c);
    document.dispatchEvent(pointer('pointermove', 40, 30));
    document.dispatchEvent(pointer('pointerup', 40, 30));
    expect(get().positions.c).toEqual({ x: 80, y: 190 });
  });

  test('a press that moves under the threshold stays a click: nothing moves, the click goes through', () => {
    const { api, els, get, onPositionsChange } = setup(stickers);
    const onClick = rs.fn();
    els.a.addEventListener('click', onClick);
    api.move.pointerdown(pointer('pointerdown', 20, 20), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 22, 21));
    document.dispatchEvent(pointer('pointerup', 22, 21));
    click(els.a);
    expect(get().moving).toBeNull();
    expect(get().positions.a).toEqual({ x: 0, y: 0 });
    expect(onPositionsChange).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('a drag swallows the click its release sends', () => {
    const { api, els } = setup(stickers);
    const onClick = rs.fn();
    els.a.addEventListener('click', onClick);
    api.move.pointerdown(pointer('pointerdown', 20, 20), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 60, 40));
    document.dispatchEvent(pointer('pointerup', 60, 40));
    click(els.a);
    expect(onClick).not.toHaveBeenCalled();
  });

  test('arrow keys move by the measured step: Alt 4, Alt+Shift ten steps, clamped to the bounds', () => {
    const { els, get } = setup(stickers);
    key(els.a, { key: 'ArrowRight', altKey: true });
    expect(get().positions.a).toEqual({ x: 4, y: 0 });
    key(els.a, { key: 'ArrowDown', altKey: true, shiftKey: true });
    expect(get().positions.a).toEqual({ x: 4, y: 40 });
    for (let i = 0; i < 20; i++) key(els.a, { key: 'ArrowDown', altKey: true, shiftKey: true });
    expect(get().positions.a).toEqual({ x: 4, y: 120 });
    // A plain arrow is the roving focus's, not a move.
    key(els.a, { key: 'ArrowLeft' });
    expect(get().positions.a).toEqual({ x: 4, y: 120 });
  });

  test('without step a key nudges 1 and Alt+Shift 10, and keys are not rounded (move-zoom)', () => {
    const { els, get, api } = setup(() => ({}));
    api.move.moveTo('b', { x: 128, y: 64 });
    key(els.b, { key: 'ArrowLeft', altKey: true });
    key(els.b, { key: 'ArrowUp', altKey: true, shiftKey: true });
    expect(get().positions.b).toEqual({ x: 127, y: 54 });
  });

  test('a drag past the bounds lands on them', () => {
    const { api, els, get } = setup(stickers);
    api.move.pointerdown(pointer('pointerdown', 20, 20), 'b', els.b);
    document.dispatchEvent(pointer('pointermove', 200, 300));
    document.dispatchEvent(pointer('pointerup', 200, 300));
    expect(get().positions.b).toEqual({ x: 216, y: 120 });
  });

  test('group moves together: the pressed key brings its group, rounded to the step; a disabled member stays', async () => {
    // move-group: Plan 20, 20 and Draft 100, 60 selected, dragged 25, 12 with step 20 → 40, 40 and 120, 80.
    const { api, els, get, instance } = setup(ctx => ({
      group: k => (ctx.store.get().selected.includes(k) ? ctx.store.get().selected : [k]),
      step: () => 20,
      bounds: () => ({ minX: 0, minY: 0, maxX: 180, maxY: 140 }),
      disabled: k => k === 'c',
    }));
    instance.store.set({
      positions: { a: { x: 20, y: 20 }, b: { x: 100, y: 60 }, c: { x: 180, y: 120 } },
      selected: ['a', 'b', 'c'],
    });
    api.move.pointerdown(pointer('pointerdown', 10, 10), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 35, 22));
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(get().moving).toEqual({ keys: ['a', 'b'], dx: 25, dy: 12 });
    expect(api.move.style(get(), 'b')).toContain('translate:25px 12px');
    expect(api.move.dragging(get(), 'c')).toBe(false);
    document.dispatchEvent(pointer('pointerup', 35, 22));
    expect(get().positions).toEqual({
      a: { x: 40, y: 40 },
      b: { x: 120, y: 80 },
      c: { x: 180, y: 120 },
    });
    // Alt+Shift+arrow moves the group ten steps, each clamped: 40 + 200 → 140, 80 + 200 → 140.
    key(els.b, { key: 'ArrowDown', altKey: true, shiftKey: true });
    expect(get().positions.a).toEqual({ x: 40, y: 140 });
    expect(get().positions.b).toEqual({ x: 120, y: 140 });
  });

  test('a disabled item neither drags nor nudges', () => {
    const { api, els, get, onPositionsChange } = setup(() => ({ disabled: k => k === 'c' }));
    api.move.pointerdown(pointer('pointerdown', 10, 10), 'c', els.c);
    document.dispatchEvent(pointer('pointermove', 60, 60));
    document.dispatchEvent(pointer('pointerup', 60, 60));
    expect(key(els.c, { key: 'ArrowUp', altKey: true })).toBe(true);
    expect(get().positions.c).toEqual({ x: 20, y: 150 });
    expect(onPositionsChange).not.toHaveBeenCalled();
  });

  test('Escape mid-drag puts the group back, swallows the key and the release click, and commits nothing', async () => {
    const { api, els, get, instance, onPositionsChange } = setup(ctx => ({
      group: () => ctx.store.get().selected,
    }));
    instance.store.set({ selected: ['a', 'c'] });
    const onClick = rs.fn();
    const onKey = rs.fn();
    els.a.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    cleanups.push(() => document.removeEventListener('keydown', onKey));
    api.move.pointerdown(pointer('pointerdown', 10, 10), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 50, 30));
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(get().moving).toEqual({ keys: ['a', 'c'], dx: 40, dy: 20 });
    els.a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(get().moving).toBeNull();
    expect(onKey).not.toHaveBeenCalled();
    document.dispatchEvent(pointer('pointerup', 50, 30));
    click(els.a);
    expect(onClick).not.toHaveBeenCalled();
    expect(get().positions).toEqual(positions());
    expect(onPositionsChange).not.toHaveBeenCalled();
  });

  test('pointercancel puts the items back; disconnecting mid-drag ends it and leaves no listener', () => {
    const { api, els, get, instance, onPositionsChange } = setup();
    api.move.pointerdown(pointer('pointerdown', 10, 10), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 50, 30));
    document.dispatchEvent(pointer('pointercancel', 50, 30));
    expect(get().moving).toBeNull();
    api.move.pointerdown(pointer('pointerdown', 10, 10), 'a', els.a);
    document.dispatchEvent(pointer('pointermove', 50, 30));
    const remove = rs.spyOn(document, 'removeEventListener');
    instance.disconnect();
    expect(get().moving).toBeNull();
    expect(remove.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(['pointermove', 'pointerup', 'pointercancel']),
    );
    remove.mockRestore();
    document.dispatchEvent(pointer('pointermove', 90, 90));
    document.dispatchEvent(pointer('pointerup', 90, 90));
    expect(get().positions.a).toEqual({ x: 0, y: 0 });
    expect(onPositionsChange).not.toHaveBeenCalled();
  });

  test('a vetoed change keeps the positions and announces nothing', () => {
    const { api } = setup(() => ({ set: () => false }));
    expect(api.move.moveBy(['a'], 5, 5)).toBe(false);
    expect(said).toEqual([]);
  });
});

// UI SDK's packages/core/test/move-key-step.test.ts (7053eddd), on this file's board.
describe('createMove key step', () => {
  test('Alt with an arrow nudges by a step below 1 and lands on that grid', () => {
    const { els, get } = setup(() => ({ step: () => 0.5 }), {
      ...positions(),
      a: { x: 4.5, y: 0 },
    });
    key(els.a, { key: 'ArrowRight', altKey: true });
    key(els.a, { key: 'ArrowRight', altKey: true });
    key(els.a, { key: 'ArrowDown', altKey: true });
    expect(get().positions.a).toEqual({ x: 5.5, y: 0.5 });
  });
});

describe('createMove announcements', () => {
  test('a move announces "<label> moved to x, y." assertively; the label defaults to the key', () => {
    setAnnouncer(undefined);
    rs.useFakeTimers();
    cleanups.push(() => {
      rs.runAllTimers();
      rs.useRealTimers();
    });
    const { api } = setup(stickers);
    api.move.moveTo('a', { x: 64, y: 60 });
    rs.advanceTimersByTime(100);
    const region = document.querySelector('[role=alert]');
    expect(region?.getAttribute('aria-live')).toBe('assertive');
    expect(region?.textContent).toBe('a moved to 64, 60.');
  });

  test('several keys announce "N items moved to …"; `label` and `message` word it (move-group)', () => {
    setup(() => ({})).api.move.moveBy(['a', 'b'], 1, 1);
    expect(said).toEqual(['2 items moved to 1, 1.']);
    said = [];
    setAnnouncer(text => said.push(text));
    const { api } = setup(() => ({
      label: k => ({ a: 'Plan', b: 'Draft' })[k],
      message: ({ keys, label, at }) =>
        keys.length > 1 ? `Moved ${keys.length} notes.` : `${label} is at ${at.x}, ${at.y}.`,
    }));
    api.move.moveBy(['a', 'b'], 20, 20);
    api.move.moveTo('b', { x: 80, y: 120 });
    expect(said).toEqual(['Moved 2 notes.', 'Draft is at 80, 120.']);
  });

  test('a move that changes nothing announces nothing and reports no change', () => {
    const { api, onPositionsChange } = setup(stickers);
    expect(api.move.moveBy(['a'], 0, -10)).toBe(false);
    expect(said).toEqual([]);
    expect(onPositionsChange).not.toHaveBeenCalled();
  });
});

// The React adapter: items painted from the store in `bind`, like the lab examples.
type StickersState = { positions: Record<string, MovePoint>; moving: MoveDraft | null };
const stickerBoard = definePrimitive({
  name: 'stickers',
  state: (): StickersState => ({ positions: { a: { x: 24, y: 28 } }, moving: null }),
  api: ctx => ({
    move: createMove<StickersState>(ctx, {
      key: 'positions',
      draft: 'moving',
      set: value => {
        ctx.store.set({ positions: value });
        return true;
      },
      step: () => 4,
    }),
  }),
  slots: {
    root: {},
    sticker: {
      props: slotProps<{ value: string }>({ value: true }),
      on: {
        pointerdown: (event, { el, api, props }) => api.move.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props }) => api.move.bindStyle(el, props.value),
    },
  },
});
const Stickers = createParts(stickerBoard, { root: 'div', sticker: 'div' });

describe('createMove on the React adapter', () => {
  test('0 renders while dragging: N pointermoves repaint the item without rendering it', () => {
    const onRender = rs.fn();
    render(
      <Stickers.Root>
        <Profiler id='sticker' onRender={onRender}>
          <Stickers.Sticker value='a' data-testid='a' />
        </Profiler>
      </Stickers.Root>,
    );
    const el = screen.getByTestId('a');
    onRender.mockClear();
    rs.useFakeTimers();
    cleanups.push(() => {
      rs.runAllTimers();
      rs.useRealTimers();
    });
    fireEvent(el, pointer('pointerdown', 20, 20));
    for (let i = 1; i <= 10; i++) {
      fireEvent(el, pointer('pointermove', 20 + i * 4, 20 + i * 3));
      act(() => rs.advanceTimersByTime(20));
    }
    expect(el.style.translate).toBe('40px 30px');
    expect(el.style.getPropertyValue('--move-x')).toBe('40px');
    expect(onRender).not.toHaveBeenCalled();
    fireEvent(el, pointer('pointerup', 60, 50));
    expect(el.style.translate).toBe('');
    expect(el.style.getPropertyValue('--move-x')).toBe('');
  });
});
