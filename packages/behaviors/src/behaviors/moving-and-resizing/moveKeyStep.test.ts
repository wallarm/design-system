// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { afterEach, expect, test } from '@rstest/core';

import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { createMove, type MoveDraft, type MovePoint } from './move';

afterEach(() => {
  document.body.innerHTML = '';
});

type GridState = { positions: Record<string, MovePoint>; moving: MoveDraft | null };

const board = definePrimitive({
  name: 'half-grid',
  state: (options: { defaultPositions: Record<string, MovePoint> }): GridState => ({
    positions: options.defaultPositions,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      move: createMove<GridState>(ctx, {
        key: 'positions',
        draft: 'moving',
        step: () => 0.5,
        set: (value, details) => change('positions', value, details),
      }),
    };
  },
  slots: {},
});

test('Alt with an arrow nudges by a step below 1 and lands on that grid', () => {
  const instance = board.create({ defaultPositions: { a: { x: 4.5, y: 0 } } }, 'b');
  instance.connect();
  const el = document.createElement('div');
  document.body.append(el);
  el.addEventListener('keydown', event => instance.api.move.keydown(event, 'a'));
  const press = (key: string) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key, altKey: true, bubbles: true }));
  press('ArrowRight');
  press('ArrowRight');
  press('ArrowDown');
  expect(instance.store.get().positions.a).toEqual({ x: 5.5, y: 0.5 });
});
