// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// UI SDK's packages/core/test/rebuilt-blocks.test.ts, its `createTransfer` cases. Ours: the board
// is defined with our `definePrimitive` (`create`, `connect`, `store`), and a pointer event is a
// `MouseEvent` with the pointer fields set, as jsdom has no `PointerEvent`.
import { afterEach, describe, expect, test, rs as vi } from '@rstest/core';
import { definePrimitive } from '../../kernel/definePrimitive';
import {
  createTransfer,
  type TransferDraft,
  type TransferLists,
  transferMessage,
} from './transfer';

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.splice(0).forEach(cleanup => cleanup());
  document.body.replaceChildren();
});

const key = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init });

const pointer = (type: string, clientX: number, clientY: number) =>
  Object.assign(
    new MouseEvent(type, {
      clientX,
      clientY,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      bubbles: true,
      cancelable: true,
    }),
    { pointerId: 1, isPrimary: true, pointerType: 'mouse' },
  ) as unknown as PointerEvent;

// Pointer moves land once a frame.
const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

// An element at a fixed place, as jsdom has no layout.
function rectBox(
  left: number,
  top: number,
  width: number,
  height: number,
  parent: Element = document.body,
) {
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
  parent.append(el);
  return el;
}

describe('createTransfer', () => {
  type BoardOptions = { lists: TransferLists; limit?: number; saving?: boolean };
  type BoardState = { lists: TransferLists; moving: TransferDraft | null };
  const board = definePrimitive({
    name: 'kanban',
    state: (options: BoardOptions): BoardState => ({
      lists: options.lists,
      moving: null,
    }),
    sync: options => ({ lists: options.lists }),
    api: context => {
      const set = vi.fn((value: TransferLists, _details: object) => {
        if (!context.options().saving) {
          context.store.set({ lists: value });
        }
        return true;
      });
      const transfer = createTransfer<BoardState>(context, {
        key: 'lists',
        draft: 'moving',
        set,
        accepts: (_key, list) => {
          const limit = context.options().limit;
          return limit === undefined || (context.store.get().lists[list]?.length ?? 0) < limit;
        },
      });
      return { transfer, set };
    },
    slots: {},
  });
  // Ours: `create` and `connect` in place of UI SDK's calling the primitive.
  const create = (options: BoardOptions) => {
    const instance = board.create(options, 'k');
    instance.connect();
    cleanups.push(() => instance.disconnect());
    return { ...instance, get: () => instance.store.get() };
  };

  test('Space picks up, arrows move within and across lists, Space drops in one change', () => {
    const instance = create({ lists: { todo: ['a', 'b'], doing: ['c'], done: [] } });
    const { transfer, set } = instance.api;
    transfer.keydown(key(' '), 'a');
    expect(instance.get().moving).toMatchObject({ key: 'a', from: 'todo' });
    transfer.keydown(key('ArrowDown'), 'a');
    expect(transfer.lists(instance.get()).todo).toEqual(['b', 'a']);
    transfer.keydown(key('ArrowRight'), 'a');
    expect(transfer.lists(instance.get())).toEqual({
      todo: ['b'],
      doing: ['c', 'a'],
      done: [],
    });
    transfer.keydown(key('ArrowRight'), 'a');
    expect(transfer.lists(instance.get()).done).toEqual(['a']);
    expect(set).not.toHaveBeenCalled();
    transfer.keydown(key(' '), 'a');
    expect(set).toHaveBeenCalledTimes(1);
    expect(set.mock.calls[0]?.[1]).toMatchObject({
      key: 'a',
      from: 'todo',
      to: 'done',
      index: 0,
      reason: 'move-key',
    });
    expect(instance.get().lists).toEqual({
      todo: ['b'],
      doing: ['c'],
      done: ['a'],
    });
  });

  test("focus on a card's handle follows the card into another list, where a framework renders it as a new element", async () => {
    const instance = create({ lists: { todo: ['a'], doing: [] } });
    const { transfer } = instance.api;
    const render = (badge = false) => {
      const card = document.body.appendChild(document.createElement('div'));
      if (badge) {
        card.appendChild(document.createElement('span')).textContent = 'Doing';
      }
      const title = card.appendChild(document.createElement('span'));
      title.textContent = 'Card';
      const handle = card.appendChild(document.createElement('button'));
      const unbind = transfer.bindItem(card, 'a');
      return { card, handle, unbind };
    };
    const first = render();
    first.handle.focus();
    transfer.keydown(key(' '), 'a');
    transfer.keydown(key('ArrowRight'), 'a');
    first.unbind();
    first.card.remove();
    const second = render(true);
    await new Promise(resolve => setTimeout(resolve));
    expect(document.activeElement).toBe(second.handle);
  });

  test('Escape puts it back, and a full list is skipped', () => {
    const instance = create({
      lists: { todo: ['a'], doing: ['c'], done: [] },
      limit: 1,
    });
    const { transfer, set } = instance.api;
    transfer.keydown(key('Enter'), 'a');
    transfer.keydown(key('ArrowRight'), 'a');
    // Doing is full, so it goes on to Done.
    expect(transfer.lists(instance.get()).done).toEqual(['a']);
    transfer.keydown(key('Escape'), 'a');
    expect(instance.get().moving).toBeNull();
    expect(instance.get().lists.todo).toEqual(['a']);
    expect(set).not.toHaveBeenCalled();
  });

  test('lists the owner changes mid-move stay changed, with the moved item where the user put it', () => {
    const instance = create({ lists: { todo: ['a', 'b'], done: [] } });
    const { transfer, set } = instance.api;
    transfer.grab('a');
    instance.setOptions({ lists: { todo: ['a', 'b'], done: ['c'] } });
    transfer.drop();
    expect(set).not.toHaveBeenCalled();
    transfer.grab('a');
    transfer.moveTo('done', 0);
    instance.setOptions({ lists: { todo: ['a', 'b', 'z'], done: ['c'] } });
    transfer.drop();
    expect(set.mock.calls[0]?.[0]).toEqual({ todo: ['b', 'z'], done: ['a', 'c'] });
  });

  test("a card dropped while its lists are on the way isn't moving, and the next move starts from the lists on screen", () => {
    vi.useFakeTimers();
    try {
      const instance = create({ lists: { todo: ['a', 'b'], done: [] }, saving: true });
      const { transfer, set } = instance.api;
      transfer.keydown(key(' '), 'a');
      transfer.keydown(key('ArrowRight'), 'a');
      transfer.keydown(key(' '), 'a');
      expect(transfer.lists(instance.get())).toEqual({
        todo: ['b'],
        done: ['a'],
      });
      expect(transfer.moving(instance.get(), 'a')).toBe(false);
      expect(transfer.dragging(instance.get(), 'a')).toBe(false);
      vi.advanceTimersByTime(100);
      transfer.grab('b');
      expect(transfer.moving(instance.get(), 'b')).toBe(true);
      // Ours: keys, where UI SDK calls `moveTo('done', 1)`, which we don't have.
      transfer.keydown(key('ArrowRight'), 'b');
      transfer.keydown(key('ArrowDown'), 'b');
      transfer.drop();
      expect(set.mock.calls.at(-1)![0]).toEqual({ todo: [], done: ['a', 'b'] });
      transfer.move('a', 'todo', 0);
      expect(set.mock.calls.at(-1)![0]).toEqual({ todo: ['a'], done: ['b'] });
    } finally {
      vi.useRealTimers();
    }
  });

  test('an item the owner deletes mid-move ends the move', () => {
    const instance = create({ lists: { todo: ['a', 'b'], done: [] } });
    const { transfer, set } = instance.api;
    transfer.grab('a');
    transfer.moveTo('done', 0);
    instance.setOptions({ lists: { todo: ['b'], done: [] } });
    expect(instance.get().moving).toBeNull();
    transfer.drop();
    expect(set).not.toHaveBeenCalled();
  });

  test('a list the owner fills mid-move ends the move into it', () => {
    const instance = create({ lists: { todo: ['a', 'b'], done: [] }, limit: 1 });
    const { transfer, set } = instance.api;
    transfer.grab('a');
    transfer.moveTo('done', 0);
    instance.setOptions({ lists: { todo: ['a', 'b'], done: ['c'] }, limit: 1 });
    expect(instance.get().moving).toBeNull();
    transfer.drop();
    expect(set).not.toHaveBeenCalled();
  });

  test('move commits at once, and the messages name the list', () => {
    const instance = create({ lists: { todo: ['a'], done: [] } });
    expect(instance.api.transfer.move('a', 'done', 0)).toBe(true);
    expect(instance.get().lists).toEqual({ todo: [], done: ['a'] });
    expect(
      transferMessage({
        type: 'drop',
        key: 'a',
        label: 'Write tests',
        list: 'Done',
        position: 1,
        total: 3,
      }),
    ).toBe('Dropped Write tests in Done, position 1 of 3.');
  });

  test('a pointer drag shows a copy over the page, moves the item between lists, and drops once', async () => {
    const instance = create({ lists: { todo: ['a', 'b'], doing: ['c'] } });
    const { transfer, set } = instance.api;
    const todo = rectBox(0, 0, 100, 200);
    const doing = rectBox(120, 0, 100, 200);
    cleanups.push(transfer.bindList(todo, 'todo'), transfer.bindList(doing, 'doing'));
    const cards = {
      a: rectBox(0, 0, 100, 40, todo),
      b: rectBox(0, 50, 100, 40, todo),
      c: rectBox(120, 0, 100, 40, doing),
    };
    cards.a.id = 'card-a';
    for (const [value, el] of Object.entries(cards)) {
      cleanups.push(transfer.bindItem(el, value));
    }

    // Nothing under the pointer scrolls, as jsdom has no layout.
    document.elementsFromPoint = () => [];
    cleanups.push(() => delete (document as Partial<Document>).elementsFromPoint);
    transfer.pointerdown(pointer('pointerdown', 50, 20), 'a');
    document.dispatchEvent(pointer('pointermove', 60, 20));
    await frame();
    const preview = document.querySelector<HTMLElement>('[data-drag-preview]')!;
    expect(preview).not.toBeNull();
    expect(preview.id).toBe('');
    // The copy follows the pointer while the item waits where it would drop.
    document.dispatchEvent(pointer('pointermove', 170, 60));
    await frame();
    expect(preview.style.translate).toBe('120px 40px');
    expect(transfer.lists(instance.get())).toEqual({
      todo: ['b'],
      doing: ['c', 'a'],
    });
    expect(set).not.toHaveBeenCalled();

    document.dispatchEvent(pointer('pointerup', 170, 60));
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
    expect(set).toHaveBeenCalledTimes(1);
    expect(instance.get().lists).toEqual({ todo: ['b'], doing: ['c', 'a'] });
  });
});
