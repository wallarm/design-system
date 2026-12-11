// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A point on a surface: UI SDK's `createArea` cases from `rebuilt-blocks.test.ts` and
// `drag-session.test.ts`.
import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { definePrimitive } from '../../kernel/definePrimitive';
import { type AreaReason, type AreaValue, createArea } from './area';

let cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.forEach(cleanup => cleanup());
  cleanups = [];
  document.body.innerHTML = '';
});

const key = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init });

const pointer = (type: string, clientX: number, clientY: number) =>
  new PointerEvent(type, {
    clientX,
    clientY,
    button: 0,
    isPrimary: true,
    bubbles: true,
    cancelable: true,
  });

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

// An element at a fixed place, as jsdom has no layout.
function rectBox(left: number, top: number, width: number, height: number) {
  const el = document.createElement('div');
  el.getBoundingClientRect = () =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
    }) as DOMRect;
  document.body.append(el);
  return el;
}

describe('createArea', () => {
  type PadState = { value: AreaValue };
  const pad = definePrimitive({
    name: 'pad',
    state: (_options: {}): PadState => ({ value: { x: 0.5, y: 0.5 } }),
    api: context => {
      const changes: AreaReason[] = [];
      const commits: AreaReason[] = [];
      const area = createArea<PadState>(context, {
        value: state => state.value,
        set: (value, { reason }) => {
          changes.push(reason);
          context.store.set({ value });
          return true;
        },
        onCommit: (_value, { reason }) => commits.push(reason),
        x: () => ({ step: 0.1, label: 'Saturation' }),
        y: () => ({ step: 0.1, label: 'Brightness' }),
      });
      return { area, changes, commits };
    },
    slots: {},
  });
  // Ours: `create` and `connect` in place of UI SDK's calling the primitive.
  const mount = () => {
    const instance = pad.create({}, 'p');
    instance.connect();
    cleanups.push(() => instance.disconnect());
    return { ...instance, get: () => instance.store.get() };
  };

  test('arrows step each axis without float noise, Shift ten steps, clamped', () => {
    const instance = mount();
    const { area } = instance.api;
    area.keydown(key('ArrowRight'));
    area.keydown(key('ArrowUp'));
    area.keydown(key('ArrowUp'));
    expect(instance.get().value).toEqual({ x: 0.6, y: 0.7 });
    area.keydown(key('ArrowDown', { shiftKey: true }));
    expect(instance.get().value.y).toBe(0);
    area.keydown(key('End'));
    expect(instance.get().value.x).toBe(1);
  });

  test('a press jumps to the point, with y from the bottom, and the thumb names both axes', () => {
    const instance = mount();
    const surface = rectBox(0, 0, 200, 100);
    instance.api.area.pointerdown(
      new PointerEvent('pointerdown', { clientX: 50, clientY: 20, button: 0 }),
      surface,
    );
    expect(instance.get().value).toEqual({ x: 0.3, y: 0.8 });
    expect(instance.api.area.thumbAttrs(instance.get())).toMatchObject({
      role: 'slider',
      'aria-valuetext': 'Saturation 30%, Brightness 80%',
    });
    expect(instance.api.area.thumbStyle(instance.get())).toContain('top:20');
  });

  test('reports a press as track-press, a drag as drag and a key as step-key, like a slider', async () => {
    const instance = mount();
    const surface = rectBox(0, 0, 200, 100);
    const { area, changes, commits } = instance.api;
    area.pointerdown(pointer('pointerdown', 50, 20), surface);
    document.dispatchEvent(pointer('pointerup', 50, 20));
    area.pointerdown(pointer('pointerdown', 50, 20), surface);
    document.dispatchEvent(pointer('pointermove', 150, 80));
    await frame();
    document.dispatchEvent(pointer('pointerup', 150, 80));
    area.keydown(key('ArrowRight'));
    expect(changes).toEqual(['track-press', 'drag', 'step-key']);
    expect(commits).toEqual(['track-press', 'drag', 'step-key']);
  });
});

// From `drag-session.test.ts`.
describe('createArea mid-drag', () => {
  type BoardOptions = { disabled?: boolean };
  type BoardState = { value: AreaValue; disabled: boolean };
  const onCommit = rs.fn();
  const board = definePrimitive({
    name: 'board',
    state: (options: BoardOptions): BoardState => ({
      value: { x: 0, y: 0 },
      disabled: !!options.disabled,
    }),
    sync: options => ({ disabled: !!options.disabled }),
    api: context => ({
      area: createArea<BoardState>(context, {
        value: state => state.value,
        set: value => {
          context.store.set({ value });
          return true;
        },
        onCommit,
        disabled: () => context.store.get().disabled,
      }),
    }),
    slots: {},
  });
  const mount = () => {
    onCommit.mockClear();
    const instance = board.create({}, 'b');
    instance.connect();
    cleanups.push(() => instance.disconnect());
    return instance;
  };

  test('an area that leaves the page mid-drag commits nothing', async () => {
    const instance = mount();
    const el = rectBox(0, 0, 100, 100);
    instance.api.area.pointerdown(pointer('pointerdown', 10, 10), el);
    document.dispatchEvent(pointer('pointermove', 60, 60));
    await frame();
    expect(instance.store.get().value.x).toBeCloseTo(0.6);
    instance.disconnect();
    expect(onCommit).not.toHaveBeenCalled();
  });

  test('an area disabled mid-drag stops following the pointer, and commits where it was', async () => {
    const instance = mount();
    const el = rectBox(0, 0, 100, 100);
    instance.api.area.pointerdown(pointer('pointerdown', 10, 10), el);
    document.dispatchEvent(pointer('pointermove', 60, 60));
    await frame();
    instance.setOptions({ disabled: true });
    expect(onCommit).toHaveBeenCalledTimes(1);
    document.dispatchEvent(pointer('pointermove', 90, 90));
    await frame();
    document.dispatchEvent(pointer('pointerup', 90, 90));
    expect(instance.store.get().value.x).toBeCloseTo(0.6);
    expect(onCommit).toHaveBeenCalledTimes(1);
  });
});
