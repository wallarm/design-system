// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// UI SDK has no unit test for resize: these pin what its resize, resize-ratio and resize-windows
// examples measured on the oracle (Task 7 report). Values come from the oracle runs.
import { Profiler } from 'react';
import { afterEach, beforeEach, describe, expect, rs, test } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, PrimitiveContext } from '../../kernel/types';
import { createParts } from '../../react/createParts';
import { setAnnouncer } from '../platform/announce';
import {
  createResize,
  type ResizeBox,
  type ResizeDraft,
  type ResizeHandle,
  type ResizeOptions,
  type ResizeReason,
  resizeBox,
} from './resize';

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

const frameLimits = {
  bounds: { left: 0, top: 0, right: 272, bottom: 176 },
  min: { width: 60, height: 40 },
};

describe('resizeBox', () => {
  const from = { x: 68, y: 40, width: 136, height: 96 };

  test('each of 8 handles moves its own edges, and move the whole box', () => {
    const by = (handle: ResizeHandle) => resizeBox(from, handle, 10, 10, frameLimits);
    expect(by('n')).toEqual({ x: 68, y: 50, width: 136, height: 86 });
    expect(by('s')).toEqual({ x: 68, y: 40, width: 136, height: 106 });
    expect(by('e')).toEqual({ x: 68, y: 40, width: 146, height: 96 });
    expect(by('w')).toEqual({ x: 78, y: 40, width: 126, height: 96 });
    expect(by('ne')).toEqual({ x: 68, y: 50, width: 146, height: 86 });
    expect(by('nw')).toEqual({ x: 78, y: 50, width: 126, height: 86 });
    expect(by('se')).toEqual({ x: 68, y: 40, width: 146, height: 106 });
    expect(by('sw')).toEqual({ x: 78, y: 40, width: 126, height: 106 });
    expect(by('move')).toEqual({ x: 78, y: 50, width: 136, height: 96 });
  });

  test('min/max limits: min holds the far edge, max caps, bounds stop at the area (resize measured)', () => {
    // w to the min: 72, 48, 160 × 120 dragged 400 right → 172, 48, 60 × 120.
    const box = { x: 72, y: 48, width: 160, height: 120 };
    expect(resizeBox(box, 'w', 400, 0, frameLimits)).toEqual({
      x: 172,
      y: 48,
      width: 60,
      height: 120,
    });
    expect(resizeBox(box, 'n', 0, 400, frameLimits)).toEqual({
      x: 72,
      y: 128,
      width: 160,
      height: 40,
    });
    // nw past the bounds → 0, 0, 232 × 168.
    expect(resizeBox(box, 'nw', -200, -200, frameLimits)).toEqual({
      x: 0,
      y: 0,
      width: 232,
      height: 168,
    });
    // A move past the bounds stops at them.
    expect(resizeBox(box, 'move', 500, -500, frameLimits)).toEqual({
      x: 112,
      y: 0,
      width: 160,
      height: 120,
    });
    expect(resizeBox(box, 'se', 300, 300, { max: { width: 200, height: 130 } })).toEqual({
      x: 72,
      y: 48,
      width: 200,
      height: 130,
    });
    // Without limits a box stays at least 1 by 1.
    expect(resizeBox(box, 'se', -500, -500)).toEqual({ x: 72, y: 48, width: 1, height: 1 });
  });

  test('ratio lock: a corner follows the edge that moved further, an edge grows about the middle (resize-ratio measured)', () => {
    const video = {
      aspect: 16 / 9,
      min: { width: 96, height: 54 },
      max: { width: 256, height: 144 },
      bounds: { left: 0, top: 0, right: 272, bottom: 176 },
    };
    const start = { x: 56, y: 43, width: 160, height: 90 };
    expect(resizeBox(start, 'se', 30, 5, video)).toEqual({
      x: 56,
      y: 43,
      width: 190,
      height: 106.875,
    });
    // se past max: the bounds win first (216 of room to the right).
    expect(resizeBox({ ...start, width: 190, height: 107 }, 'se', 200, 200, video)).toEqual({
      x: 56,
      y: 43,
      width: 216,
      height: 121.5,
    });
    // nw to the min.
    expect(resizeBox({ x: 56, y: 43, width: 216, height: 122 }, 'nw', 300, 300, video)).toEqual({
      x: 176,
      y: 111,
      width: 96,
      height: 54,
    });
    // w edge: the height grows about the middle.
    const w = resizeBox({ x: 176, y: 111, width: 96, height: 54 }, 'w', -21, 9, video);
    expect(w).toEqual({
      x: 155,
      y: 111 + (54 - 117 / (16 / 9)) / 2,
      width: 117,
      height: 117 / (16 / 9),
    });
    // sw: the vertical move is larger, so the height leads, until the bottom stops it.
    const sw = resizeBox({ x: 155, y: 105, width: 117, height: 66 }, 'sw', 2, 30, video);
    expect(sw.height).toBe(71);
    expect(sw.width).toBeCloseTo(126.22, 2);
    expect(sw.x).toBeCloseTo(145.78, 2);
    expect(sw.y).toBe(105);
  });
});

// A frame (resize example): one box, step 4, min 60 × 40, bounds 272 × 176.
type FrameState = { boxes: Record<string, ResizeBox>; draft: ResizeDraft | null; zoom: number };
type FrameOptions = {
  defaultBox: ResizeBox;
  onBoxesChange?: (value: Record<string, ResizeBox>, details: ChangeDetails<ResizeReason>) => void;
};
type Extra = (
  ctx: PrimitiveContext<FrameOptions, FrameState>,
) => Partial<ResizeOptions<FrameState>>;

const frame: Extra = () => ({
  min: () => ({ width: 60, height: 40 }),
  bounds: () => frameLimits.bounds,
  step: () => 4,
});

function setup(extra: Extra = frame, defaultBox = { x: 68, y: 40, width: 136, height: 96 }) {
  const onBoxesChange = rs.fn();
  const instance = definePrimitive({
    name: 'frame',
    state: (options: FrameOptions): FrameState => ({
      boxes: { frame: options.defaultBox },
      draft: null,
      zoom: 1,
    }),
    api: ctx => {
      const change = createChange(ctx);
      return {
        resize: createResize<FrameState>(ctx, {
          boxes: state => state.boxes,
          draft: 'draft',
          set: (value, details) => change('boxes', value, details),
          ...extra(ctx),
        }),
      };
    },
    slots: {},
  }).create({ defaultBox, onBoxesChange }, 'f');
  instance.connect();
  cleanups.push(() => instance.disconnect());
  const el = document.createElement('div');
  const handle = document.createElement('button');
  handle.setAttribute('data-resize-handle', 'se');
  el.append(handle);
  document.body.append(el);
  const get = () => instance.store.get();
  return { instance, api: instance.api, el, handle, get, onBoxesChange };
}

function pointer(type: string, x: number, y: number, init: { shift?: boolean } = {}) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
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

/** Drags `handle` of the frame from 100, 100 by dx, dy, and releases unless `hold`. */
async function drag(
  ctx: ReturnType<typeof setup>,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  init: { shift?: boolean; hold?: boolean } = {},
) {
  ctx.api.resize.pointerdown(pointer('pointerdown', 100, 100), 'frame', handle, ctx.el);
  document.dispatchEvent(pointer('pointermove', 100 + dx, 100 + dy, init));
  await frameOf();
  if (!init.hold) document.dispatchEvent(pointer('pointerup', 100 + dx, 100 + dy, init));
}

const key = (init: KeyboardEventInit, target: HTMLElement = document.body) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

describe('createResize, as the UI SDK examples measured', () => {
  test('a drag paints a draft unrounded and commits once on the step grid (se 30, 21 → 166 × 117 → 168 × 116)', async () => {
    const ctx = setup();
    await drag(ctx, 'se', 30, 21, { hold: true });
    expect(ctx.get().draft).toEqual({
      key: 'frame',
      handle: 'se',
      box: { x: 68, y: 40, width: 166, height: 117 },
    });
    expect(ctx.api.resize.dragging(ctx.get(), 'frame')).toBe('se');
    expect(ctx.api.resize.box(ctx.get(), 'frame')).toEqual({
      x: 68,
      y: 40,
      width: 166,
      height: 117,
    });
    expect(ctx.api.resize.style(ctx.get(), 'frame')).toBe(
      '--resize-x:68px;--resize-y:40px;--resize-width:166px;--resize-height:117px',
    );
    expect(ctx.onBoxesChange).not.toHaveBeenCalled();
    document.dispatchEvent(pointer('pointerup', 130, 121));
    expect(ctx.get().draft).toBeNull();
    expect(ctx.get().boxes.frame).toEqual({ x: 68, y: 40, width: 168, height: 116 });
    expect(ctx.onBoxesChange).toHaveBeenCalledTimes(1);
    expect(ctx.onBoxesChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'drag' });
  });

  test('the measured drag series: each handle, bounds, min, move', async () => {
    const ctx = setup();
    const steps: [ResizeHandle, number, number, ResizeBox][] = [
      ['se', 30, 21, { x: 68, y: 40, width: 168, height: 116 }],
      ['n', 0, 10, { x: 68, y: 52, width: 168, height: 108 }],
      ['ne', 9, -6, { x: 68, y: 48, width: 176, height: 116 }],
      ['e', -15, 30, { x: 68, y: 48, width: 160, height: 116 }],
      ['s', 20, -7, { x: 68, y: 48, width: 160, height: 108 }],
      ['sw', -10, 10, { x: 60, y: 48, width: 172, height: 120 }],
      ['w', 13, 5, { x: 72, y: 48, width: 160, height: 120 }],
      ['nw', -200, -200, { x: 0, y: 0, width: 232, height: 168 }],
      ['w', 400, 0, { x: 172, y: 0, width: 60, height: 168 }],
      ['n', 0, 400, { x: 172, y: 128, width: 60, height: 40 }],
      ['se', 400, 400, { x: 172, y: 128, width: 100, height: 48 }],
      ['move', -43, -13, { x: 128, y: 116, width: 100, height: 48 }],
    ];
    for (const [handle, dx, dy, box] of steps) {
      await drag(ctx, handle, dx, dy);
      expect([handle, ctx.get().boxes.frame]).toEqual([handle, box]);
    }
  });

  test('Shift on a corner keeps the ratio the box had when the drag started (100 × 48 → 84 × 40)', async () => {
    const ctx = setup(frame, { x: 128, y: 116, width: 100, height: 48 });
    await drag(ctx, 'se', -30, -5, { shift: true, hold: true });
    expect(ctx.get().draft?.box.height).toBe(40);
    expect(ctx.get().draft?.box.width).toBeCloseTo(83.33, 2);
    document.dispatchEvent(pointer('pointerup', 70, 95, { shift: true }));
    expect(ctx.get().boxes.frame).toEqual({ x: 128, y: 116, width: 84, height: 40 });
  });

  test('at zoom 2 a handle follows the pointer by delta/2; at 0.75 by delta/0.75 (resize-windows)', async () => {
    const ctx = setup(c => ({ scale: () => c.store.get().zoom }), {
      x: 20,
      y: 20,
      width: 160,
      height: 100,
    });
    ctx.instance.store.set({ zoom: 2 });
    await drag(ctx, 'se', 40, 20, { hold: true });
    expect(ctx.get().draft?.box).toEqual({ x: 20, y: 20, width: 180, height: 110 });
    document.dispatchEvent(pointer('pointerup', 140, 120));
    expect(ctx.get().boxes.frame).toEqual({ x: 20, y: 20, width: 180, height: 110 });
    await drag(ctx, 'move', 30, -10);
    expect(ctx.get().boxes.frame).toEqual({ x: 35, y: 15, width: 180, height: 110 });
    // resize-windows: 0.75, corner 12, 6 on screen → 176 × 108.
    ctx.instance.store.set({ zoom: 0.75 });
    ctx.api.resize.resizeTo('frame', { x: 20, y: 20, width: 160, height: 100 });
    await drag(ctx, 'se', 12, 6);
    expect(ctx.get().boxes.frame).toEqual({ x: 20, y: 20, width: 176, height: 108 });
  });

  test('a press that moves under the threshold stays a click: nothing changes, the click goes through', () => {
    const ctx = setup();
    const onClick = rs.fn();
    ctx.el.addEventListener('click', onClick);
    ctx.api.resize.pointerdown(pointer('pointerdown', 100, 100), 'frame', 'se', ctx.el);
    document.dispatchEvent(pointer('pointermove', 102, 101));
    document.dispatchEvent(pointer('pointerup', 102, 101));
    ctx.el.dispatchEvent(
      Object.assign(new MouseEvent('click', { bubbles: true, cancelable: true }), { pointerId: 1 }),
    );
    expect(ctx.get().draft).toBeNull();
    expect(ctx.onBoxesChange).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('Escape mid-drag puts the box back, and the release commits nothing', async () => {
    const ctx = setup();
    await drag(ctx, 'se', -40, -30, { hold: true });
    expect(ctx.get().draft).not.toBeNull();
    const pressed = key({ key: 'Escape' });
    expect(pressed.defaultPrevented).toBe(true);
    expect(ctx.get().draft).toBeNull();
    document.dispatchEvent(pointer('pointerup', 60, 70));
    expect(ctx.get().boxes.frame).toEqual({ x: 68, y: 40, width: 136, height: 96 });
    expect(ctx.onBoxesChange).not.toHaveBeenCalled();
  });

  test('pointercancel puts the box back; a disconnect mid-drag ends it too', async () => {
    const ctx = setup();
    await drag(ctx, 'e', 20, 0, { hold: true });
    document.dispatchEvent(pointer('pointercancel', 120, 100));
    expect(ctx.get().draft).toBeNull();
    await drag(ctx, 'e', 20, 0, { hold: true });
    ctx.instance.disconnect();
    expect(ctx.get().draft).toBeNull();
    document.dispatchEvent(pointer('pointermove', 160, 100));
    document.dispatchEvent(pointer('pointerup', 160, 100));
    expect(ctx.onBoxesChange).not.toHaveBeenCalled();
  });

  test('a press inside a handle is not also a move of the box', () => {
    const ctx = setup();
    const down = pointer('pointerdown', 100, 100);
    ctx.handle.dispatchEvent(down);
    ctx.api.resize.pointerdown(down, 'frame', 'move', ctx.el);
    document.dispatchEvent(pointer('pointermove', 140, 140));
    document.dispatchEvent(pointer('pointerup', 140, 140));
    expect(ctx.onBoxesChange).not.toHaveBeenCalled();
  });

  test('a disabled box neither drags nor resizes by key', async () => {
    const ctx = setup(() => ({ disabled: () => true }));
    await drag(ctx, 'se', 40, 40);
    expect(ctx.api.resize.keydown(key({ key: 'ArrowRight' }), 'frame', 'e')).toBe(true);
    expect(ctx.api.resize.resizeBy('frame', 'se', 40, 40)).toBe(false);
    expect(ctx.get().boxes.frame).toEqual({ x: 68, y: 40, width: 136, height: 96 });
  });
});

describe('createResize bindHandle', () => {
  test('paints the handle’s cursor and touch-action none, as UI SDK’s handleAttrs style; cleanup clears them', () => {
    const ctx = setup();
    const unbind = ctx.api.resize.bindHandle(ctx.handle, 'se');
    expect(ctx.handle.style.cursor).toBe('nwse-resize');
    expect(ctx.handle.style.touchAction).toBe('none');
    unbind();
    expect(ctx.handle.style.cursor).toBe('');
    expect(ctx.handle.style.touchAction).toBe('');
    ctx.api.resize.bindHandle(ctx.handle, 'n');
    expect(ctx.handle.style.cursor).toBe('ns-resize');
  });
});

describe('createResize keys', () => {
  test('resize keys: an arrow moves the handle’s edge a step, Shift ten steps; off-axis and modified keys are not handled', () => {
    const ctx = setup(frame, { x: 128, y: 116, width: 84, height: 40 });
    const press = (handle: ResizeHandle, init: KeyboardEventInit) => {
      const event = new KeyboardEvent('keydown', { cancelable: true, ...init });
      return [ctx.api.resize.keydown(event, 'frame', handle), event.defaultPrevented];
    };
    expect(press('e', { key: 'ArrowRight' })).toEqual([true, true]);
    expect(ctx.get().boxes.frame).toEqual({ x: 128, y: 116, width: 88, height: 40 });
    expect(ctx.onBoxesChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'resize-key' });
    expect(press('e', { key: 'ArrowLeft', shiftKey: true })).toEqual([true, true]);
    expect(ctx.get().boxes.frame).toEqual({ x: 128, y: 116, width: 60, height: 40 });
    expect(press('e', { key: 'ArrowUp' })).toEqual([false, false]);
    expect(press('n', { key: 'ArrowLeft' })).toEqual([false, false]);
    expect(press('e', { key: 'ArrowRight', altKey: true })).toEqual([false, false]);
    expect(press('e', { key: 'ArrowRight', ctrlKey: true })).toEqual([false, false]);
    expect(press('e', { key: 'ArrowRight', metaKey: true })).toEqual([false, false]);
    expect(press('e', { key: 'Enter' })).toEqual([false, false]);
    // nw: ArrowUp lifts the top edge 4 (60 × 44 at 128, 112).
    press('nw', { key: 'ArrowUp' });
    expect(ctx.get().boxes.frame).toEqual({ x: 128, y: 112, width: 60, height: 44 });
    // move: arrows move the box.
    press('move', { key: 'ArrowDown' });
    expect(ctx.get().boxes.frame).toEqual({ x: 128, y: 116, width: 60, height: 44 });
  });

  test('keys are not rounded, and largeStep sets the Shift step (resize-ratio: 126.22 → 110.22 × 62)', () => {
    const ctx = setup(
      () => ({
        aspect: () => 16 / 9,
        min: () => ({ width: 96, height: 54 }),
        max: () => ({ width: 256, height: 144 }),
        bounds: () => frameLimits.bounds,
        largeStep: () => 16,
      }),
      { x: 0, y: 105, width: 126, height: 71 },
    );
    ctx.api.resize.keydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 'frame', 'e');
    const after = ctx.get().boxes.frame;
    expect(after?.width).toBeCloseTo(126.22, 2);
    expect(after?.height).toBe(71);
    ctx.api.resize.keydown(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true }),
      'frame',
      'e',
    );
    expect(ctx.get().boxes.frame?.width).toBeCloseTo(110.22, 2);
    expect(ctx.get().boxes.frame?.height).toBeCloseTo(62, 5);
    expect(ctx.get().boxes.frame?.y).toBeCloseTo(109.5, 5);
  });

  test('a key on a handle inside the box is not also the box’s', () => {
    const ctx = setup();
    const event = key({ key: 'ArrowRight' }, ctx.handle);
    expect(ctx.api.resize.keydown(event, 'frame', 'move')).toBe(false);
  });
});

describe('createResize announcements', () => {
  test('announcement text: "<label> resized to w by h." or "moved to x, y." assertively; the label defaults to the key', () => {
    setAnnouncer(undefined);
    rs.useFakeTimers();
    cleanups.push(() => {
      rs.runAllTimers();
      rs.useRealTimers();
    });
    const { api } = setup();
    api.resize.resizeTo('frame', { x: 128, y: 116, width: 84, height: 40 });
    rs.advanceTimersByTime(100);
    const region = document.querySelector('[role=alert]');
    expect(region?.getAttribute('aria-live')).toBe('assertive');
    expect(region?.textContent).toBe('frame resized to 84 by 40.');
    api.resize.resizeTo(
      'frame',
      { x: 0, y: 0, width: 84, height: 40 },
      { reason: 'imperative' },
      'move',
    );
    rs.advanceTimersByTime(100);
    expect(region?.textContent).toBe('frame moved to 0, 0.');
  });

  test('`label` and `message` word it (resize-windows: "Mail moved.", "Mail is 360 by 220.")', async () => {
    const ctx = setup(() => ({
      label: k => ({ frame: 'Mail' })[k],
      message: ({ label, handle, box }) =>
        handle === 'move' ? `${label} moved.` : `${label} is ${box.width} by ${box.height}.`,
    }));
    await drag(ctx, 'move', 20, 10);
    ctx.api.resize.resizeTo('frame', { x: 0, y: 0, width: 360, height: 220 });
    ctx.api.resize.resizeBy('frame', 'se', 40, 40);
    expect(said).toEqual(['Mail moved.', 'Mail is 360 by 220.', 'Mail is 400 by 260.']);
  });

  test('a change that changes nothing announces nothing and reports no change', () => {
    const ctx = setup();
    expect(ctx.api.resize.resizeTo('frame', { x: 68, y: 40, width: 136, height: 96 })).toBe(false);
    expect(ctx.api.resize.resizeBy('frame', 'w', -1000, 0)).toBe(true);
    said = [];
    expect(ctx.api.resize.resizeBy('frame', 'w', -10, 0)).toBe(false);
    expect(said).toEqual([]);
  });
});

// The React adapter: the box painted from the store in `bind`, like the lab examples.
type BoardState = { boxes: Record<string, ResizeBox>; draft: ResizeDraft | null };
const board = definePrimitive({
  name: 'board',
  state: (): BoardState => ({
    boxes: { a: { x: 68, y: 40, width: 136, height: 96 } },
    draft: null,
  }),
  api: ctx => ({
    resize: createResize<BoardState>(ctx, {
      boxes: state => state.boxes,
      draft: 'draft',
      set: value => {
        ctx.store.set({ boxes: value });
        return true;
      },
      step: () => 4,
    }),
  }),
  slots: {
    root: {},
    box: {
      props: slotProps<{ value: string }>({ value: true }),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, props.value, 'se', el),
      },
      bind: (el, { api, props }) => api.resize.bindStyle(el, props.value),
    },
  },
});
const Board = createParts(board, { root: 'div', box: 'div' });

describe('createResize on the React adapter', () => {
  test('0 renders while dragging: N pointermoves repaint the box without rendering it', () => {
    const onRender = rs.fn();
    render(
      <Board.Root>
        <Profiler id='box' onRender={onRender}>
          <Board.Box value='a' data-testid='a' />
        </Profiler>
      </Board.Root>,
    );
    const el = screen.getByTestId('a');
    expect(el.style.position).toBe('absolute');
    expect(el.style.width).toBe('var(--resize-width, 136px)');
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
    expect(el.style.getPropertyValue('--resize-width')).toBe('176px');
    expect(el.style.getPropertyValue('--resize-height')).toBe('126px');
    expect(onRender).not.toHaveBeenCalled();
    fireEvent(el, pointer('pointerup', 60, 50));
    expect(el.style.getPropertyValue('--resize-width')).toBe('');
    expect(el.style.width).toBe('var(--resize-width, 176px)');
    expect(el.style.height).toBe('var(--resize-height, 128px)');
  });
});
