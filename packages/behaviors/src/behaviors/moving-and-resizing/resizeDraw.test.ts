// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { afterEach, expect, rs, test } from '@rstest/core';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { createResize, type ResizeBox, type ResizeDraft, type ResizeOptions } from './resize';

afterEach(async () => {
  // A drag's release arms a click swallower until the next task: let it go before the next test.
  await new Promise(resolve => setTimeout(resolve));
  document.body.innerHTML = '';
});

type SheetState = { boxes: Record<string, ResizeBox>; draft: ResizeDraft | null };

// jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
const pointer = (type: string, x: number, y: number, shiftKey = false) =>
  Object.assign(
    new MouseEvent(type, {
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      clientX: x,
      clientY: y,
      shiftKey,
      bubbles: true,
    }),
    { pointerId: 1, pointerType: 'mouse', isPrimary: true },
  ) as PointerEvent;

function sheet(
  options: Pick<
    ResizeOptions<SheetState>,
    'snap' | 'onDraftChange' | 'min' | 'bounds' | 'disabled'
  > = {},
) {
  const primitive = definePrimitive({
    name: 'draw-sheet',
    state: (): SheetState => ({
      boxes: { first: { x: 0, y: 0, width: 40, height: 40 } },
      draft: null,
    }),
    api: ctx => {
      const change = createChange(ctx);
      return {
        resize: createResize<SheetState>(ctx, {
          boxes: state => state.boxes,
          draft: 'draft',
          set: (value, details) => change('boxes', value, details),
          ...options,
        }),
      };
    },
    slots: {},
  });
  const instance = primitive.create({}, 'sheet');
  instance.connect();
  const { resize } = instance.api;
  const surface = document.createElement('div');
  const box = document.createElement('div');
  document.body.append(surface, box);
  surface.addEventListener('pointerdown', event =>
    resize.surfacePointerdown(event, 'drawn', { x: event.clientX, y: event.clientY }, surface),
  );
  box.addEventListener('pointerdown', event => resize.pointerdown(event, 'first', 'se', box));
  return { get: instance.store.get, surface, box };
}

test('a drag on empty space draws a new box from the press to the pointer', () => {
  const { get, surface } = sheet();
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  document.dispatchEvent(pointer('pointermove', 160, 130));
  document.dispatchEvent(pointer('pointerup', 160, 130));
  expect(get().boxes.drawn).toEqual({ x: 100, y: 100, width: 60, height: 30 });
});

test('a box drawn up and to the left grows from the press that way', () => {
  const { get, surface } = sheet();
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  document.dispatchEvent(pointer('pointermove', 70, 60));
  document.dispatchEvent(pointer('pointerup', 70, 60));
  expect(get().boxes.drawn).toEqual({ x: 70, y: 60, width: 30, height: 40 });
});

test('Shift keeps a drawn box square, and bounds keep it inside', () => {
  const { get, surface } = sheet({
    bounds: () => ({ left: 0, top: 0, right: 150, bottom: 400 }),
  });
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  document.dispatchEvent(pointer('pointermove', 180, 120, true));
  document.dispatchEvent(pointer('pointerup', 180, 120, true));
  expect(get().boxes.drawn).toEqual({ x: 100, y: 100, width: 50, height: 50 });
});

test('Shift follows the longer side of a drawn box', () => {
  const { get, surface } = sheet();
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  document.dispatchEvent(pointer('pointermove', 120, 180, true));
  document.dispatchEvent(pointer('pointerup', 120, 180, true));
  expect(get().boxes.drawn).toEqual({ x: 100, y: 100, width: 80, height: 80 });
  surface.dispatchEvent(pointer('pointerdown', 200, 200));
  document.dispatchEvent(pointer('pointermove', 260, 200, true));
  document.dispatchEvent(pointer('pointerup', 260, 200, true));
  expect(get().boxes.drawn).toEqual({ x: 200, y: 200, width: 60, height: 60 });
});

test('a disabled key draws nothing', () => {
  const { get, surface } = sheet({ disabled: () => true });
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  document.dispatchEvent(pointer('pointermove', 160, 140));
  document.dispatchEvent(pointer('pointerup', 160, 140));
  expect(Object.keys(get().boxes)).toEqual(['first']);
});

test("a press that doesn't move draws nothing", () => {
  const { get, surface } = sheet();
  surface.dispatchEvent(pointer('pointerdown', 100, 100));
  document.dispatchEvent(pointer('pointerup', 100, 100));
  expect(Object.keys(get().boxes)).toEqual(['first']);
});

test('a resize uses the box snap returns', () => {
  const { get, box } = sheet({
    snap: next => (Math.abs(next.width - 100) < 8 ? { ...next, width: 100 } : next),
  });
  box.dispatchEvent(pointer('pointerdown', 40, 40));
  document.dispatchEvent(pointer('pointermove', 96, 50));
  document.dispatchEvent(pointer('pointerup', 96, 50));
  expect(get().boxes.first).toEqual({ x: 0, y: 0, width: 100, height: 50 });
});

test('onDraftChange hears a resize start, each step, then null before the drop commits', () => {
  const onDraftChange = rs.fn();
  const { box } = sheet({ onDraftChange });
  box.dispatchEvent(pointer('pointerdown', 40, 40));
  document.dispatchEvent(pointer('pointermove', 60, 60));
  document.dispatchEvent(pointer('pointerup', 60, 60));
  expect(onDraftChange.mock.calls.map(([draft]) => draft?.box.width ?? null)).toEqual([
    40,
    60,
    null,
  ]);
});
