// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { afterEach, expect, rs, test } from '@rstest/core';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { createMove, type MoveDraft, type MoveOptions, type MovePoint } from './move';

afterEach(async () => {
  // A drag's release arms a click swallower until the next task: let it go before the next test.
  await new Promise(resolve => setTimeout(resolve));
  document.body.innerHTML = '';
});

type BoardState = { positions: Record<string, MovePoint>; moving: MoveDraft | null };

// jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
const pointer = (type: string, x: number, y: number, init: MouseEventInit = {}) =>
  Object.assign(
    new MouseEvent(type, {
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      clientX: x,
      clientY: y,
      bubbles: true,
      ...init,
    }),
    { pointerId: 1, pointerType: 'mouse', isPrimary: true },
  ) as PointerEvent;

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

function board(options: Pick<MoveOptions<BoardState>, 'snap' | 'onDraftChange' | 'step'>) {
  const primitive = definePrimitive({
    name: 'snap-board',
    state: (): BoardState => ({ positions: { a: { x: 0, y: 0 } }, moving: null }),
    api: ctx => {
      const change = createChange(ctx);
      return {
        move: createMove<BoardState>(ctx, {
          key: 'positions',
          draft: 'moving',
          set: (value, details) => change('positions', value, details),
          ...options,
        }),
      };
    },
    slots: {},
  });
  const instance = primitive.create({}, 'board');
  instance.connect();
  const el = document.createElement('div');
  document.body.append(el);
  el.addEventListener('pointerdown', event => instance.api.move.pointerdown(event, 'a', el));
  return { instance, el, get: instance.store.get };
}

test('a drag moves by the offset snap returns, and its draft carries the guides', async () => {
  const guide = { x1: 100, y1: 0, x2: 100, y2: 50 };
  const { get, el } = board({
    snap: ({ dx, dy }) => (Math.abs(dx - 100) < 8 ? { dx: 100, dy, guides: [guide] } : { dx, dy }),
  });
  el.dispatchEvent(pointer('pointerdown', 0, 0));
  document.dispatchEvent(pointer('pointermove', 95, 20));
  await frame();
  expect(get().moving).toEqual({ keys: ['a'], dx: 100, dy: 20, guides: [guide] });
  document.dispatchEvent(pointer('pointerup', 95, 20));
  expect(get().positions.a).toEqual({ x: 100, y: 20 });
});

test('snap gets the pointer move, so a held key can turn it off', () => {
  const { get, el } = board({
    snap: ({ dx, dy }, { event }) =>
      event.altKey ? { dx, dy } : { dx: Math.round(dx / 50) * 50, dy },
  });
  el.dispatchEvent(pointer('pointerdown', 0, 0));
  document.dispatchEvent(pointer('pointermove', 95, 0, { altKey: true }));
  document.dispatchEvent(pointer('pointerup', 95, 0));
  expect(get().positions.a).toEqual({ x: 95, y: 0 });
});

test('onDraftChange hears a drag start, every step, then null before the drop commits', async () => {
  const heard: string[] = [];
  const { get, el } = board({
    onDraftChange: draft => {
      const at = get().positions.a;
      heard.push(draft ? `${draft.dx},${draft.dy}` : `end at ${at?.x},${at?.y}`);
    },
  });
  el.dispatchEvent(pointer('pointerdown', 0, 0));
  document.dispatchEvent(pointer('pointermove', 10, 0));
  await frame();
  document.dispatchEvent(pointer('pointermove', 30, 5));
  document.dispatchEvent(pointer('pointerup', 30, 5));
  expect(heard).toEqual(['0,0', '10,0', '30,5', 'end at 0,0']);
  expect(get().positions.a).toEqual({ x: 30, y: 5 });
});

test('onDraftChange hears null when Escape puts the items back', async () => {
  const onDraftChange = rs.fn();
  const { get, el } = board({ onDraftChange });
  el.dispatchEvent(pointer('pointerdown', 0, 0));
  document.dispatchEvent(pointer('pointermove', 40, 0));
  await frame();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(onDraftChange).toHaveBeenLastCalledWith(null, { event: expect.any(Event) });
  expect(get().positions.a).toEqual({ x: 0, y: 0 });
});
