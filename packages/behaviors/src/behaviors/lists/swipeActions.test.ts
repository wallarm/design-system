// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The `createSwipeActions` cases of UI SDK's `packages/core/test/editor-blocks.test.ts`.
import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { createSwipeActions, type SwipeDraft, type SwipeOpen } from './swipeActions';

let cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.forEach(cleanup => cleanup());
  cleanups = [];
  document.body.innerHTML = '';
});

const key = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', {
    key,
    cancelable: true,
    bubbles: true,
    ...init,
  });

const pointer = (type: string, clientX: number, clientY: number) =>
  new PointerEvent(type, {
    clientX,
    clientY,
    button: 0,
    isPrimary: true,
    bubbles: true,
    cancelable: true,
  });

// An element at a fixed place, as jsdom has no layout.
function box(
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

describe('createSwipeActions', () => {
  type MailState = { open: SwipeOpen | null; swiping: SwipeDraft | null };
  const mail = definePrimitive({
    name: 'mail',
    state: (_options: {}): MailState => ({ open: null, swiping: null }),
    api: context => {
      const archived = rs.fn((_key: string, _side: string) => true);
      const swipe = createSwipeActions<MailState>(context, {
        key: 'open',
        draft: 'swiping',
        onFullSwipe: (key, side) => archived(key, side),
      });
      return { swipe, archived };
    },
    slots: { row: { props: slotProps<{ value: string }>({ value: true }) } },
  });
  // A row 400 wide with 160 of actions on its end, two buttons, and none on its start.
  const mount = () => {
    const instance = mail.create({}, 'm');
    instance.connect();
    cleanups.push(() => instance.disconnect());
    const row = box(0, 0, 400, 60);
    row.tabIndex = 0;
    const actions = box(240, 0, 160, 60, row);
    actions.innerHTML = '<button>Flag</button><button>Delete</button>';
    cleanups.push(
      instance.api.swipe.bindRow(row, 'a'),
      instance.api.swipe.bindActions(actions, 'a', 'end'),
    );
    return { instance, swipe: instance.api.swipe, row, actions };
  };
  // Pointer events a set time apart, so a swipe's speed is known.
  let time = 0;
  const at = (type: string, x: number, ms: number) => {
    time += ms;
    const event = pointer(type, x, 30);
    Object.defineProperty(event, 'timeStamp', { value: time });
    return event;
  };
  const swipe = (
    target: { swipe: { pointerdown: Function }; row: HTMLElement },
    path: number[],
    ms = 50,
  ) => {
    target.swipe.pointerdown(at('pointerdown', 300, 0), 'a', target.row);
    for (const x of path) {
      document.dispatchEvent(at('pointermove', x, ms));
    }
    document.dispatchEvent(at('pointerup', path.at(-1) ?? 0, ms));
  };

  test('a slow swipe past half the actions opens them, and short of half snaps back', () => {
    const row = mount();
    const { instance } = row;
    swipe(row, [290, 270, 250, 240, 235]);
    expect(instance.store.get().open).toBeNull();
    swipe(row, [290, 260, 230, 210, 205, 200]);
    expect(instance.store.get().open).toEqual({ key: 'a', side: 'end' });
    expect(row.swipe.offset(instance.store.get(), 'a')).toBe(-160);
    expect(row.swipe.actionsAttrs(instance.store.get(), 'a', 'end')).toEqual({
      'data-side': 'end',
      inert: undefined,
    });
    // Nothing on the start side, so a swipe the other way only resists.
    expect(row.swipe.actionsAttrs(instance.store.get(), 'a', 'start').inert).toBe(true);
  });

  test('a swipe moves the row in a live draft, and a flick decides whichever way it went', () => {
    const row = mount();
    const { instance, swipe: actions } = row;
    actions.pointerdown(at('pointerdown', 300, 0), 'a', row.row);
    document.dispatchEvent(at('pointermove', 280, 50));
    return new Promise<void>(resolve =>
      requestAnimationFrame(() => {
        // Ours: the offset is `style`, apart from the attributes.
        expect(actions.style(instance.store.get(), 'a')).toBe('--swipe-x:-20px');
        expect(actions.contentAttrs(instance.store.get(), 'a')).toEqual({
          'data-swipe': 'end',
          'data-swiping': '',
          'data-full': undefined,
        });
        // A flick: 30 pixels in 10 milliseconds.
        document.dispatchEvent(at('pointermove', 250, 10));
        document.dispatchEvent(at('pointerup', 250, 1));
        expect(instance.store.get().open).toEqual({ key: 'a', side: 'end' });
        expect(instance.store.get().swiping).toBeNull();
        // From open, a flick back closes it.
        actions.pointerdown(at('pointerdown', 100, 0), 'a', row.row);
        document.dispatchEvent(at('pointermove', 115, 50));
        document.dispatchEvent(at('pointermove', 140, 10));
        document.dispatchEvent(at('pointerup', 140, 1));
        expect(instance.store.get().open).toBeNull();
        resolve();
      }),
    );
  });

  test('a second finger pressing another row mid-swipe leaves the first row to the first finger', async () => {
    const { instance, swipe: actions, row } = mount();
    const other = box(0, 60, 400, 60);
    cleanups.push(
      actions.bindRow(other, 'b'),
      actions.bindActions(box(240, 60, 160, 60, other), 'b', 'end'),
    );
    const touch = (type: string, x: number, pointerId: number) => {
      time += 50;
      const event = new PointerEvent(type, {
        clientX: x,
        clientY: 30,
        pointerId,
        pointerType: 'touch',
        isPrimary: pointerId === 1,
        button: 0,
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, 'timeStamp', { value: time });
      return event;
    };
    actions.pointerdown(touch('pointerdown', 300, 1), 'a', row);
    document.dispatchEvent(touch('pointermove', 280, 1));
    await new Promise(resolve => requestAnimationFrame(resolve));
    actions.pointerdown(touch('pointerdown', 300, 2), 'b', other);
    document.dispatchEvent(touch('pointerup', 300, 2));
    for (const x of [260, 230, 210, 200]) {
      document.dispatchEvent(touch('pointermove', x, 1));
    }
    document.dispatchEvent(touch('pointerup', 200, 1));
    expect(instance.store.get().open).toEqual({ key: 'a', side: 'end' });
    expect(instance.store.get().swiping).toBeNull();
  });

  test("a second finger outside an open row leaves the first finger's swipe of it where it is", async () => {
    const { instance, swipe: actions, row } = mount();
    const other = box(0, 60, 400, 60);
    cleanups.push(actions.bindRow(other, 'b'));
    const touch = (type: string, x: number, pointerId: number) => {
      time += 50;
      const event = new PointerEvent(type, {
        clientX: x,
        clientY: 30,
        pointerId,
        pointerType: 'touch',
        isPrimary: pointerId === 1,
        button: 0,
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, 'timeStamp', { value: time });
      return event;
    };
    actions.show('a', 'end');
    actions.pointerdown(touch('pointerdown', 100, 1), 'a', row);
    document.dispatchEvent(touch('pointermove', 120, 1));
    await new Promise(resolve => requestAnimationFrame(resolve));
    const offset = actions.offset(instance.store.get(), 'a');
    other.dispatchEvent(touch('pointerdown', 300, 2));
    expect(actions.offset(instance.store.get(), 'a')).toBe(offset);
    expect(instance.store.get().open).toEqual({ key: 'a', side: 'end' });
  });

  test('a swipe cut short by its component going away puts the row back', async () => {
    const { instance, swipe: actions, row } = mount();
    actions.pointerdown(at('pointerdown', 300, 0), 'a', row);
    document.dispatchEvent(at('pointermove', 260, 50));
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(instance.store.get().swiping).not.toBeNull();
    // Ours: a disconnect, where UI SDK destroys the instance.
    instance.disconnect();
    expect(instance.store.get().swiping).toBeNull();
    // The pointer no longer reaches it.
    document.dispatchEvent(at('pointermove', 200, 50));
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(instance.store.get().swiping).toBeNull();
  });

  test('a long swipe runs the first action, and only then', () => {
    const row = mount();
    const { instance } = row;
    swipe(row, [280, 200, 120, 60, 50]);
    expect(instance.api.archived).toHaveBeenCalledWith('a', 'end');
    expect(instance.store.get().open).toBeNull();
  });

  test('Left and Right open the actions and move through them, and Escape closes them', () => {
    const { instance, swipe: actions, row } = mount();
    const [flag, remove] = row.querySelectorAll('button');
    row.focus();
    // Right would swipe toward the start, where there's nothing.
    expect(actions.keydown(key('ArrowRight'), 'a')).toBe(false);
    expect(actions.keydown(key('ArrowLeft'), 'a')).toBe(true);
    expect(instance.store.get().open).toEqual({ key: 'a', side: 'end' });
    expect(document.activeElement).toBe(flag);
    actions.keydown(Object.defineProperty(key('ArrowRight'), 'target', { value: flag }), 'a');
    expect(document.activeElement).toBe(remove);
    // Past the last stays put; back toward the row's content from the first closes.
    actions.keydown(Object.defineProperty(key('ArrowRight'), 'target', { value: remove }), 'a');
    expect(document.activeElement).toBe(remove);
    actions.keydown(Object.defineProperty(key('ArrowLeft'), 'target', { value: remove }), 'a');
    actions.keydown(Object.defineProperty(key('ArrowLeft'), 'target', { value: flag }), 'a');
    expect(instance.store.get().open).toBeNull();
    expect(document.activeElement).toBe(row);

    actions.keydown(key('ArrowLeft'), 'a');
    actions.keydown(key('Escape'), 'a');
    expect(instance.store.get().open).toBeNull();
    expect(document.activeElement).toBe(row);
  });

  test('a press anywhere but the open row closes it', () => {
    const { instance, swipe: actions, row } = mount();
    actions.show('a', 'end');
    row.querySelector('button')!.dispatchEvent(pointer('pointerdown', 250, 30));
    expect(instance.store.get().open).toEqual({ key: 'a', side: 'end' });
    document.body.dispatchEvent(pointer('pointerdown', 600, 300));
    expect(instance.store.get().open).toBeNull();
  });
});

// `disabled`: "Whether a row can't be swiped", which `show` and a new press already respect.
test('a row disabled mid-swipe neither opens nor runs its full-swipe action on release', () => {
  type MailState = { open: SwipeOpen | null; swiping: SwipeDraft | null };
  let locked = false;
  const archived = rs.fn(() => true);
  const mail = definePrimitive({
    name: 'mail',
    state: (_options: {}): MailState => ({ open: null, swiping: null }),
    api: context => ({
      swipe: createSwipeActions<MailState>(context, {
        key: 'open',
        draft: 'swiping',
        onFullSwipe: archived,
        disabled: () => locked,
      }),
    }),
    slots: { row: { props: slotProps<{ value: string }>({ value: true }) } },
  });
  const instance = mail.create({}, 'm');
  instance.connect();
  cleanups.push(() => instance.disconnect());
  const row = box(0, 0, 400, 60);
  const actions = box(240, 0, 160, 60, row);
  actions.innerHTML = '<button>Delete</button>';
  const { swipe } = instance.api;
  cleanups.push(swipe.bindRow(row, 'a'), swipe.bindActions(actions, 'a', 'end'));
  swipe.pointerdown(pointer('pointerdown', 390, 30), 'a', row);
  document.dispatchEvent(pointer('pointermove', 370, 30));
  document.dispatchEvent(pointer('pointermove', 100, 30));
  locked = true;
  document.dispatchEvent(pointer('pointerup', 100, 30));
  expect(archived).not.toHaveBeenCalled();
  expect(instance.store.get().open).toBeNull();
  expect(swipe.show('a', 'end')).toBe(false);
});

// Ours: `bindContent` paints the offset, as our attrs carry no style.
test('bindContent paints the offset on the content and clears it on cleanup', () => {
  type MailState = { open: SwipeOpen | null; swiping: SwipeDraft | null };
  const mail = definePrimitive({
    name: 'mail',
    state: (_options: {}): MailState => ({ open: null, swiping: null }),
    api: context => ({
      swipe: createSwipeActions<MailState>(context, { key: 'open', draft: 'swiping' }),
    }),
    slots: { row: { props: slotProps<{ value: string }>({ value: true }) } },
  });
  const instance = mail.create({}, 'm');
  const { swipe } = instance.api;
  const row = box(0, 0, 400, 60);
  const content = box(0, 0, 400, 60, row);
  const unbind = swipe.bindContent(content, 'a');
  cleanups.push(swipe.bindRow(row, 'a'), swipe.bindActions(box(240, 0, 160, 60, row), 'a', 'end'));
  expect(content.style.getPropertyValue('--swipe-x')).toBe('0px');
  swipe.show('a', 'end');
  expect(content.style.getPropertyValue('--swipe-x')).toBe('-160px');
  unbind();
  expect(content.style.getPropertyValue('--swipe-x')).toBe('');
});
