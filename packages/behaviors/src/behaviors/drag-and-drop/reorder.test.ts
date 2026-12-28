// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// UI SDK's packages/core/test/reorder.test.ts: `createReorder` and `bindDrag` as a component of
// your own uses them, a sortable list on `createRovingFocus` and `createReorder`. Ours: the
// sortable is defined with our `definePrimitive`, and `render` wires its item slot the way an
// adapter does (attrs, handlers, `bind`), moving elements into the rendered order a microtask
// after it changes, as React and Vue do. UI SDK's `instance.preview` case is left out: our kernel
// has no render-before-handover pass.
import { afterEach, describe, expect, test, rs as vi } from '@rstest/core';

import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, SlotEventContext, SlotView } from '../../kernel/types';
import { defined, query } from '../../tests/dom';
import { createRovingFocus } from '../focus-and-keys/rovingFocus';
import { bindDrag } from './drag';
import {
  columnsOf,
  createReorder,
  dropIndex,
  gridDropIndex,
  movedTo,
  type ReorderDraft,
} from './reorder';

type SortableOptions = {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (
    value: string[],
    details: ChangeDetails<'drag' | 'move-key' | 'imperative'>,
  ) => void;
  orientation?: 'horizontal' | 'vertical' | 'grid';
  group?: string[];
  preview?: boolean;
};
type SortableState = {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
};
type ItemProps = { value: string; disabled?: boolean };

const sortable = definePrimitive({
  name: 'sortable',
  state: (options: SortableOptions): SortableState => ({
    value: options.value ?? options.defaultValue ?? [],
    focused: null,
    moving: null,
  }),
  api: context => {
    const change = createChange(context);
    const orientation = () => context.options().orientation ?? 'vertical';
    const roving = createRovingFocus(context, {
      key: 'focused',
      orientation: () => (orientation() === 'vertical' ? 'vertical' : 'horizontal'),
    });
    const reorder = createReorder<SortableState, ItemProps>(context, {
      slot: 'item',
      key: 'value',
      draft: 'moving',
      set: (value, details) => change('value', value, details),
      orientation,
      disabled: item => !!item.props.disabled,
      group: key => {
        const group = context.options().group ?? [];
        return group.includes(key) ? group : [key];
      },
      preview: context.options().preview,
    });
    return { roving, reorder };
  },
  slots: {
    item: {
      props: slotProps<ItemProps>({ value: true, disabled: true }),
      attrs: (state, view) => ({
        tabIndex: view.api.roving.tabIndex(state.focused, String(view.key), !!view.props.disabled),
        'data-grabbed': state.moving?.key === view.key ? '' : undefined,
      }),
      on: {
        keydown: (event, { api, key }) => {
          if (!api.reorder.keydown(event, String(key))) api.roving.keydown(event);
        },
        pointerdown: (event, { api, key }) => api.reorder.pointerdown(event, String(key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: !!ctx.props.disabled }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.splice(0).forEach(cleanup => cleanup());
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

type Api = ReturnType<typeof sortable.create>['api'];

// Ours: what an adapter does for each item part, in place of UI SDK's `partAttrs` and `bind`.
function render(
  options: SortableOptions,
  items: ItemProps[] = ['a', 'b', 'c', 'd'].map(value => ({ value })),
) {
  const instance = sortable.create(options, 's');
  instance.connect();
  cleanups.push(() => instance.disconnect());
  const def = sortable.config.slots.item;
  const list = document.createElement('div');
  document.body.append(list);
  const els = new Map<string, HTMLElement>();
  // The latest props of each item, read as an adapter's `props` getter does.
  const latest = new Map(items.map(props => [props.value, props]));
  for (const props of items) {
    const el = document.createElement('div');
    el.textContent = `Item ${props.value}`;
    const view = (): SlotView<Api, ItemProps> => ({
      id: (slot, key) => `s-${slot}-${key ?? ''}`,
      key: props.value,
      props: defined(latest.get(props.value)),
      api: instance.api,
    });
    const context = (): SlotEventContext<SortableState, Api, ItemProps> => ({
      ...view(),
      get props() {
        return defined(latest.get(props.value));
      },
      el,
      store: instance.store,
    });
    const write = () => {
      for (const [name, value] of Object.entries(def.attrs?.(instance.store.get(), view()) ?? {})) {
        const attr = name === 'tabIndex' ? 'tabindex' : name;
        if (value === undefined) {
          el.removeAttribute(attr);
        } else {
          // oxlint-disable-next-line typescript/no-base-to-string -- attribute values are text, numbers or booleans, set as React sets them
          el.setAttribute(attr, String(value));
        }
      }
    };
    write();
    cleanups.push(instance.store.subscribe(write));
    el.addEventListener('keydown', event => def.on?.keydown?.(event, context()));
    el.addEventListener('pointerdown', event => def.on?.pointerdown?.(event, context()));
    list.append(el);
    const unbind = def.bind?.(el, context());
    cleanups.push(() => unbind?.());
    els.set(props.value, el);
  }
  // Renders the order a microtask after it changes, by moving elements, as React and Vue do.
  let shown = instance.api.reorder.order(instance.store.get());
  cleanups.push(
    instance.store.subscribe(() =>
      queueMicrotask(() => {
        const order = instance.api.reorder.order(instance.store.get());
        if (order === shown) {
          return;
        }
        shown = order;
        // Moving an element out of the document drops its focus, like a browser does.
        const active = document.activeElement;
        for (const key of order) {
          const el = els.get(key);
          if (el) list.append(el);
        }
        if (active instanceof HTMLElement && list.contains(active)) {
          active.blur();
        }
      }),
    ),
  );
  const press = (key: string, init: KeyboardEventInit = {}) =>
    defined(document.activeElement, 'the focused element').dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      }),
    );
  const shownOrder = () => [...list.children].map(el => el.textContent?.slice(5));
  // Ours: a re-render with new props, in place of UI SDK's `instance.part(...)`.
  const setProps = (props: ItemProps) => latest.set(props.value, props);
  return { instance, list, els, press, shownOrder, setProps };
}

const tick = () => new Promise(resolve => setTimeout(resolve));
const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
// jsdom 31 runs animation frames on one `setTimeout` of its own, faked along with the rest: one
// left on the fake clock when it's dropped never runs, and no frame comes again in this file. So
// the clock runs out first, microtasks included, since a timer's promise can ask for a frame.
async function realTimers() {
  await vi.runAllTimersAsync();
  vi.useRealTimers();
}

// Items 40px tall stacked from the top, by where each element is in the list now.
function stackRects(list: HTMLElement) {
  const top = (el: HTMLElement) => [...list.children].indexOf(el) * 40;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return new DOMRect(0, top(this), 100, 40);
  });
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return top(this);
  });
}

const pointer = (
  type: string,
  init: { x?: number; y?: number; target?: EventTarget; id?: number } = {},
) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.x ?? 0,
    clientY: init.y ?? 0,
    buttons: type === 'pointerup' ? 0 : 1,
    pointerId: init.id ?? 1,
    isPrimary: true,
    pointerType: 'mouse',
  });
  (init.target ?? document).dispatchEvent(event);
  return event;
};

describe('createReorder with the keyboard', () => {
  test('Space picks an item up, arrows move it, and Space drops it in one change', async () => {
    const onValueChange = vi.fn();
    const { instance, els, press, shownOrder } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    await tick();
    defined(els.get('b')).focus();
    press(' ');
    expect(instance.store.get().moving).toMatchObject({ key: 'b', pointer: false });
    expect(defined(els.get('b')).hasAttribute('data-grabbed')).toBe(true);
    press('ArrowDown');
    press('ArrowDown');
    await tick();
    expect(shownOrder()).toEqual(['a', 'c', 'd', 'b']);
    expect(onValueChange).not.toHaveBeenCalled();
    press(' ');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(['a', 'c', 'd', 'b']);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'move-key' });
    expect(instance.store.get()).toMatchObject({
      value: ['a', 'c', 'd', 'b'],
      moving: null,
    });
  });

  test('the moved item keeps focus when the list moves its element', async () => {
    const { els, press } = render({ defaultValue: ['a', 'b', 'c', 'd'] });
    await tick();
    defined(els.get('a')).focus();
    press('Enter');
    press('ArrowDown');
    await tick();
    expect(document.activeElement).toBe(els.get('a'));
  });

  test('Home and End move the item to either end, and arrows stop there', async () => {
    const { press, els, shownOrder } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
    });
    await tick();
    defined(els.get('c')).focus();
    press(' ');
    press('Home');
    await tick();
    expect(shownOrder()).toEqual(['c', 'a', 'b', 'd']);
    press('ArrowUp');
    press('End');
    await tick();
    expect(shownOrder()).toEqual(['a', 'b', 'd', 'c']);
  });

  test('Escape puts the item back and changes nothing', async () => {
    const onValueChange = vi.fn();
    const { instance, els, press, shownOrder } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    press('ArrowDown');
    press('Escape');
    await tick();
    expect(shownOrder()).toEqual(['a', 'b', 'c', 'd']);
    expect(instance.store.get().moving).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(els.get('a'));
  });

  test('focus moving to another control puts the item back, as Tab does', async () => {
    const onValueChange = vi.fn();
    const { instance, els, press, shownOrder } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    const elsewhere = document.body.appendChild(document.createElement('button'));
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    press('ArrowDown');
    await tick();
    expect(document.activeElement).toBe(els.get('a'));
    elsewhere.focus();
    await tick();
    expect(instance.store.get().moving).toBeNull();
    expect(shownOrder()).toEqual(['a', 'b', 'c', 'd']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(elsewhere);
  });

  test('an item picked up from code after the app removed the one the keyboard held stays picked up when focus moves', async () => {
    const onValueChange = vi.fn();
    const { instance, els, press } = render({
      value: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    const elsewhere = document.body.appendChild(document.createElement('button'));
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    instance.setOptions({ value: ['b', 'c', 'd'], onValueChange });
    await tick();
    expect(instance.store.get().moving).toBeNull();
    instance.api.reorder.grab('b');
    elsewhere.focus();
    await tick();
    expect(instance.store.get().moving).toMatchObject({ key: 'b' });
  });

  test('arrows move focus between items until one is picked up', async () => {
    const { els, press } = render({ defaultValue: ['a', 'b', 'c', 'd'] });
    await tick();
    defined(els.get('a')).focus();
    press('ArrowDown');
    expect(document.activeElement).toBe(els.get('b'));
  });

  test('other keys are swallowed while an item is up, so focus stays on it', async () => {
    const { els, press } = render({ defaultValue: ['a', 'b', 'c', 'd'] });
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    press('ArrowRight');
    press('ArrowDown', { ctrlKey: true });
    expect(document.activeElement).toBe(els.get('a'));
  });

  test('horizontal lists move with Left and Right, swapped right to left', async () => {
    const { list, els, press, shownOrder } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      orientation: 'horizontal',
    });
    list.style.direction = 'rtl';
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    press('ArrowLeft');
    await tick();
    expect(shownOrder()).toEqual(['b', 'a', 'c', 'd']);
  });

  test("a disabled item can't be picked up, but others move past it", async () => {
    const { els, press, shownOrder } = render({ defaultValue: ['a', 'b', 'c'] }, [
      { value: 'a' },
      { value: 'b', disabled: true },
      { value: 'c' },
    ]);
    await tick();
    defined(els.get('b')).focus();
    press(' ');
    expect(defined(els.get('b')).hasAttribute('data-grabbed')).toBe(false);
    defined(els.get('a')).focus();
    press(' ');
    press('ArrowDown');
    press(' ');
    await tick();
    expect(shownOrder()).toEqual(['b', 'a', 'c']);
  });

  test('an item enabled after it binds can be picked up', async () => {
    const { els, press, setProps } = render({ defaultValue: ['a', 'b', 'c'] }, [
      { value: 'a' },
      { value: 'b', disabled: true },
      { value: 'c' },
    ]);
    await tick();
    setProps({ value: 'b' });
    defined(els.get('b')).focus();
    press(' ');
    expect(defined(els.get('b')).hasAttribute('data-grabbed')).toBe(true);
  });

  test('a canceled change puts the item back', async () => {
    const { instance, els, press, shownOrder } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange: (_value, details) => details.cancel(),
    });
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    press('ArrowDown');
    press(' ');
    await tick();
    expect(instance.store.get()).toMatchObject({
      value: ['a', 'b', 'c', 'd'],
      moving: null,
    });
    expect(shownOrder()).toEqual(['a', 'b', 'c', 'd']);
  });

  test('a controlled list shows the dropped order until its new value arrives, without the old one between', async () => {
    const late: { instance?: ReturnType<typeof render>['instance'] } = {};
    const rendered: string[][] = [];
    const onValueChange = (value: string[]) =>
      queueMicrotask(() => defined(late.instance).setOptions({ value, onValueChange }));
    const view = render({ value: ['a', 'b', 'c', 'd'], onValueChange });
    const { instance } = view;
    late.instance = instance;
    await tick();
    defined(view.els.get('a')).focus();
    view.press(' ');
    view.press('ArrowDown');
    cleanups.push(
      instance.store.subscribe(() =>
        rendered.push(instance.api.reorder.order(instance.store.get())),
      ),
    );
    view.press(' ');
    await tick();
    expect(instance.store.get()).toMatchObject({
      value: ['b', 'a', 'c', 'd'],
      moving: null,
    });
    expect(rendered.length).toBeGreaterThan(0);
    expect(rendered.every(order => order[0] === 'b')).toBe(true);
  });

  test('a controlled list whose parent keeps the old value shows it again a second later', async () => {
    const { instance, els, press, shownOrder } = render({
      value: ['a', 'b', 'c', 'd'],
      onValueChange: () => undefined,
    });
    await tick();
    vi.useFakeTimers();
    try {
      defined(els.get('a')).focus();
      press(' ');
      press('ArrowDown');
      press(' ');
      await vi.advanceTimersByTimeAsync(999);
      expect(shownOrder()).toEqual(['b', 'a', 'c', 'd']);
      await vi.advanceTimersByTimeAsync(1);
      expect(instance.store.get().moving).toBeNull();
      expect(shownOrder()).toEqual(['a', 'b', 'c', 'd']);
    } finally {
      await realTimers();
    }
  });

  test('an item dropped while its controlled value is on the way is put down, and picking it up again lasts past the wait', async () => {
    const { instance, els, press } = render({
      value: ['a', 'b', 'c', 'd'],
      onValueChange: () => undefined,
    });
    const order = () => instance.api.reorder.order(instance.store.get());
    await tick();
    vi.useFakeTimers();
    try {
      defined(els.get('a')).focus();
      press(' ');
      press('ArrowDown');
      press(' ');
      await vi.advanceTimersByTimeAsync(500);
      defined(els.get('a')).focus();
      press('ArrowDown');
      press('Escape');
      expect(order()).toEqual(['b', 'a', 'c', 'd']);
      defined(els.get('a')).focus();
      press(' ');
      expect(instance.store.get().moving?.key).toBe('a');
      await vi.advanceTimersByTimeAsync(1000);
      expect(instance.store.get().moving?.key).toBe('a');
    } finally {
      await realTimers();
    }
  });

  test("an item dropped while its controlled value is on the way isn't moving, and the next move starts from the order on screen", async () => {
    const onValueChange = vi.fn();
    const { instance, els, press } = render({
      value: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    const { reorder } = instance.api;
    await tick();
    vi.useFakeTimers();
    try {
      defined(els.get('a')).focus();
      press(' ');
      press('ArrowDown');
      press(' ');
      expect(reorder.order(instance.store.get())).toEqual(['b', 'a', 'c', 'd']);
      expect(reorder.moving(instance.store.get(), 'a')).toBe(false);
      expect(reorder.dragging(instance.store.get(), 'a')).toBe(false);
      await vi.advanceTimersByTimeAsync(100);
      defined(els.get('a')).focus();
      press(' ');
      expect(reorder.moving(instance.store.get(), 'a')).toBe(true);
      press('ArrowDown');
      press(' ');
      expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual(['b', 'c', 'a', 'd']);
    } finally {
      await realTimers();
    }
  });

  test("a second drop during a save keeps its order on screen while the first drop's value arrives", async () => {
    const onValueChange = vi.fn<(value: string[]) => void>();
    const { instance, els, press, shownOrder } = render({
      value: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    const { reorder } = instance.api;
    await tick();
    vi.useFakeTimers();
    try {
      defined(els.get('a')).focus();
      press(' ');
      press('ArrowDown');
      press(' ');
      await vi.advanceTimersByTimeAsync(100);
      defined(els.get('c')).focus();
      press(' ');
      press('ArrowUp');
      press(' ');
      const [first = [], second = []] = onValueChange.mock.calls.map(([value]) => value);
      expect(second).toEqual(['b', 'c', 'a', 'd']);
      instance.setOptions({ value: [...first], onValueChange });
      await vi.advanceTimersByTimeAsync(100);
      expect(reorder.order(instance.store.get())).toEqual(second);
      expect(shownOrder()).toEqual(second);
      instance.setOptions({ value: [...second], onValueChange });
      await vi.advanceTimersByTimeAsync(0);
      expect(instance.store.get().moving).toBeNull();
      expect(shownOrder()).toEqual(second);
    } finally {
      await realTimers();
    }
  });

  test("a pickup during two drops' saves keeps the order on screen when the first drop's value arrives", async () => {
    const onValueChange = vi.fn<(value: string[]) => void>();
    const { instance, els, press } = render({
      value: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    const { reorder } = instance.api;
    await tick();
    vi.useFakeTimers();
    try {
      defined(els.get('a')).focus();
      press(' ');
      press('ArrowDown');
      press(' ');
      await vi.advanceTimersByTimeAsync(100);
      defined(els.get('c')).focus();
      press(' ');
      press('ArrowUp');
      press(' ');
      await vi.advanceTimersByTimeAsync(100);
      defined(els.get('d')).focus();
      press(' ');
      const [first] = defined(onValueChange.mock.calls[0], 'the first change');
      instance.setOptions({ value: [...first], onValueChange });
      expect(instance.store.get().moving?.key).toBe('d');
      expect(reorder.order(instance.store.get())).toEqual(['b', 'c', 'a', 'd']);
      press('ArrowUp');
      press(' ');
      expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual(['b', 'c', 'd', 'a']);
    } finally {
      await realTimers();
    }
  });

  test('a list destroyed while its dropped draft waits leaves its store alone', async () => {
    const { instance, els, press } = render({
      value: ['a', 'b', 'c', 'd'],
      onValueChange: () => undefined,
    });
    await tick();
    vi.useFakeTimers();
    try {
      defined(els.get('a')).focus();
      press(' ');
      press('ArrowDown');
      press(' ');
      const dropped = instance.store.get().moving;
      // Ours: a disconnect, where UI SDK destroys the instance.
      instance.disconnect();
      vi.advanceTimersByTime(1000);
      expect(instance.store.get().moving).toBe(dropped);
    } finally {
      await realTimers();
    }
  });

  test('a list that connects again while its dropped draft waits lets go once its value arrives', async () => {
    const onValueChange = () => undefined;
    const { instance, els, press } = render({ value: ['a', 'b', 'c', 'd'], onValueChange });
    await tick();
    vi.useFakeTimers();
    try {
      defined(els.get('a')).focus();
      press(' ');
      press('ArrowDown');
      press(' ');
      // Ours: a hidden `<Activity>` disconnects, then connects the same instance again.
      instance.disconnect();
      instance.setOptions({ value: ['b', 'a', 'c', 'd'], onValueChange });
      instance.connect();
      expect(instance.store.get().moving).toBeNull();
      expect(instance.api.reorder.order(instance.store.get())).toEqual(['b', 'a', 'c', 'd']);
    } finally {
      await realTimers();
    }
  });

  test('a controlled list whose new value also drops an item lets go of the dropped one', async () => {
    const late: { instance?: ReturnType<typeof render>['instance'] } = {};
    const onValueChange = (value: string[]) =>
      queueMicrotask(() =>
        defined(late.instance).setOptions({
          value: value.filter(key => key !== 'd'),
          onValueChange,
        }),
      );
    const view = render({ value: ['a', 'b', 'c', 'd'], onValueChange });
    const { instance } = view;
    late.instance = instance;
    await tick();
    defined(view.els.get('a')).focus();
    view.press(' ');
    view.press('ArrowDown');
    view.press(' ');
    await tick();
    await tick();
    expect(instance.store.get().moving).toBeNull();
    expect(instance.api.reorder.order(instance.store.get())).toEqual(['b', 'a', 'c']);
  });

  test('move() commits at once, for a menu item like Move to top', () => {
    const onValueChange = vi.fn();
    const { instance } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    expect(instance.api.reorder.move('c', 0)).toBe(true);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'imperative',
    });
    expect(instance.store.get().value).toEqual(['c', 'a', 'b', 'd']);
    expect(instance.api.reorder.move('c', 0)).toBe(false);
  });
});

describe('createReorder with a pointer', () => {
  test("a drag past the threshold picks the item up, reorders by the items' middles, and drops in one change", async () => {
    const onValueChange = vi.fn();
    const { instance, list, els, shownOrder } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    stackRects(list);
    await tick();
    pointer('pointerdown', { target: els.get('a'), x: 10, y: 20 });
    pointer('pointermove', { x: 10, y: 21 });
    await frame();
    expect(instance.store.get().moving).toBeNull();
    pointer('pointermove', { x: 10, y: 105 });
    await frame();
    expect(instance.store.get().moving).toMatchObject({ key: 'a', pointer: true });
    await tick();
    expect(shownOrder()).toEqual(['b', 'c', 'a', 'd']);
    pointer('pointerup', { x: 10, y: 105 });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'drag' });
    expect(instance.store.get()).toMatchObject({
      value: ['b', 'c', 'a', 'd'],
      moving: null,
    });
  });

  test('the dragged element gets --drag-x and --drag-y that keep it under the pointer, cleared on drop', async () => {
    const { list, els } = render({ defaultValue: ['a', 'b', 'c', 'd'] });
    stackRects(list);
    await tick();
    pointer('pointerdown', { target: els.get('a'), x: 10, y: 20 });
    pointer('pointermove', { x: 15, y: 70 });
    await frame();
    await tick();
    await frame();
    // The pointer moved 50 down and the element moved 40 down to second place, so 10 is left to translate.
    expect(defined(els.get('a')).style.getPropertyValue('--drag-y')).toBe('10px');
    expect(defined(els.get('a')).style.getPropertyValue('--drag-x')).toBe('5px');
    pointer('pointerup', { x: 15, y: 70 });
    expect(defined(els.get('a')).style.getPropertyValue('--drag-y')).toBe('');
  });

  test("a press that doesn't move is a click, and changes nothing", async () => {
    const onValueChange = vi.fn();
    const { instance, list, els } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    stackRects(list);
    await tick();
    pointer('pointerdown', { target: els.get('a'), x: 10, y: 20 });
    pointer('pointerup', { x: 10, y: 20 });
    expect(instance.store.get().moving).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("a press something else already handled, like a toggle inside the item, doesn't start a drag", async () => {
    const onValueChange = vi.fn();
    const { instance, list } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    stackRects(list);
    await tick();
    const down = new PointerEvent('pointerdown', {
      cancelable: true,
      clientX: 10,
      clientY: 20,
      buttons: 1,
      pointerId: 1,
      isPrimary: true,
      pointerType: 'mouse',
    });
    down.preventDefault();
    instance.api.reorder.pointerdown(down, 'a');
    pointer('pointermove', { x: 10, y: 80 });
    await frame();
    expect(instance.store.get().moving).toBeNull();
    pointer('pointerup', { x: 10, y: 80 });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('Escape during a drag puts the item back', async () => {
    const onValueChange = vi.fn();
    const { instance, list, els, shownOrder } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    stackRects(list);
    await tick();
    pointer('pointerdown', { target: els.get('a'), x: 10, y: 20 });
    pointer('pointermove', { x: 10, y: 105 });
    await frame();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    pointer('pointerup', { x: 10, y: 105 });
    await tick();
    expect(instance.store.get().moving).toBeNull();
    expect(shownOrder()).toEqual(['a', 'b', 'c', 'd']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('pointercancel, like the browser taking over for a scroll, puts the item back', async () => {
    const { instance, list, els } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
    });
    stackRects(list);
    await tick();
    pointer('pointerdown', { target: els.get('a'), x: 10, y: 20 });
    pointer('pointermove', { x: 10, y: 105 });
    await frame();
    pointer('pointercancel');
    expect(instance.store.get()).toMatchObject({
      value: ['a', 'b', 'c', 'd'],
      moving: null,
    });
  });

  test('destroying the list mid-drag stops following the pointer', async () => {
    const { instance, list, els } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
    });
    stackRects(list);
    await tick();
    const remove = vi.spyOn(document, 'removeEventListener');
    pointer('pointerdown', { target: els.get('a'), x: 10, y: 20 });
    pointer('pointermove', { x: 10, y: 105 });
    await frame();
    instance.disconnect();
    expect(remove.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(['pointermove', 'pointerup', 'pointercancel', 'keydown']),
    );
  });
});

describe('the pure pieces', () => {
  test('dropIndex counts the middles the pointer has passed, backwards right to left', () => {
    expect(dropIndex([20, 60, 100], 70)).toBe(2);
    expect(dropIndex([20, 60, 100], 0)).toBe(0);
    expect(dropIndex([300, 200, 100], 150, { reversed: true })).toBe(2);
  });

  test('movedTo returns the same array when the item is already there', () => {
    const order = ['a', 'b', 'c'];
    expect(movedTo(order, 'a', 0)).toBe(order);
    expect(movedTo(order, 'a', 5)).toEqual(['b', 'c', 'a']);
  });

  test('movedTo moves several keys as one block in list order', () => {
    const order = ['a', 'b', 'c', 'd', 'e'];
    expect(movedTo(order, ['d', 'b'], 0)).toEqual(['b', 'd', 'a', 'c', 'e']);
    expect(movedTo(order, ['a', 'c'], 3)).toEqual(['b', 'd', 'e', 'a', 'c']);
    expect(movedTo(['a', 'b', 'c'], ['b', 'c'], 1)).toEqual(['a', 'b', 'c']);
  });

  test('gridDropIndex goes after rows above the pointer and the passed middles on its row', () => {
    // Two rows of three 100 by 40 tiles.
    const rects = [0, 1, 2, 3, 4, 5].map(i => {
      const left = (i % 3) * 100;
      const top = Math.floor(i / 3) * 40;
      return { left, top, right: left + 100, bottom: top + 40 };
    });
    expect(gridDropIndex(rects, { x: 10, y: 10 })).toBe(0);
    expect(gridDropIndex(rects, { x: 160, y: 10 })).toBe(2);
    expect(gridDropIndex(rects, { x: 10, y: 50 })).toBe(3);
    expect(gridDropIndex(rects, { x: 290, y: 70 })).toBe(6);
    expect(gridDropIndex(rects, { x: 0, y: 200 })).toBe(6);
    expect(gridDropIndex(rects, { x: 140, y: 10 }, { reversed: true })).toBe(2);
  });

  test('columnsOf counts the items on the first row', () => {
    expect(columnsOf([0, 0, 0, 40, 40])).toBe(3);
    expect(columnsOf([0, 40, 80])).toBe(1);
    expect(columnsOf([])).toBe(1);
  });
});

// Tiles 100 by 40 in rows of `columns`, by where each element is in the list now.
function gridRects(list: HTMLElement, columns: number) {
  const box = (el: HTMLElement) => {
    const index = [...list.children].indexOf(el);
    const left = (index % columns) * 100;
    const top = Math.floor(index / columns) * 40;
    return new DOMRect(left, top, 100, 40);
  };
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return box(this);
  });
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return box(this).top;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return box(this).left;
  });
}

const six = ['a', 'b', 'c', 'd', 'e', 'f'];

describe('createReorder with groups', () => {
  test('picking up a grouped item gathers the group where it is and moves it as one block', async () => {
    const onValueChange = vi.fn();
    const { instance, els, press, shownOrder } = render(
      { defaultValue: six, group: ['b', 'e'], onValueChange },
      six.map(value => ({ value })),
    );
    await tick();
    defined(els.get('e')).focus();
    press(' ');
    expect(instance.store.get().moving).toMatchObject({ key: 'e', keys: ['b', 'e'] });
    await tick();
    expect(shownOrder()).toEqual(['a', 'c', 'd', 'b', 'e', 'f']);
    expect(instance.api.reorder.moving(instance.store.get(), 'b')).toBe(true);
    expect(instance.api.reorder.moving(instance.store.get(), 'a')).toBe(false);
    press('ArrowDown');
    press(' ');
    await tick();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(instance.store.get().value).toEqual(['a', 'c', 'd', 'f', 'b', 'e']);
  });

  test('Escape puts the whole group back where each item was', async () => {
    const { instance, els, press, shownOrder } = render(
      { defaultValue: six, group: ['a', 'f'] },
      six.map(value => ({ value })),
    );
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    press('ArrowDown');
    press('Escape');
    await tick();
    expect(instance.store.get()).toMatchObject({ value: six, moving: null });
    expect(shownOrder()).toEqual(six);
  });

  test('announcements count the items that move together', async () => {
    const { els, press } = render(
      { defaultValue: six, group: ['a', 'c'] },
      six.map(value => ({ value })),
    );
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    await new Promise(resolve => setTimeout(resolve, 150));
    expect(document.body.textContent).toContain('Picked up 2 items, position 1 of 6.');
  });
});

describe('createReorder in a grid', () => {
  test('Left and Right move by one, Up and Down by a row, and a row past either end stays put', async () => {
    const { instance, list, els, press } = render(
      { defaultValue: six, orientation: 'grid' },
      six.map(value => ({ value })),
    );
    gridRects(list, 3);
    await tick();
    defined(els.get('a')).focus();
    press(' ');
    press('ArrowDown');
    expect(instance.store.get().moving?.order).toEqual(['b', 'c', 'd', 'a', 'e', 'f']);
    press('ArrowDown');
    expect(instance.store.get().moving?.order).toEqual(['b', 'c', 'd', 'a', 'e', 'f']);
    press('ArrowRight');
    expect(instance.store.get().moving?.order).toEqual(['b', 'c', 'd', 'e', 'a', 'f']);
    press('ArrowUp');
    expect(instance.store.get().moving?.order).toEqual(['b', 'a', 'c', 'd', 'e', 'f']);
    press('Escape');
  });

  test("a drag finds its place by rows, then by the middles on the pointer's row", async () => {
    const onValueChange = vi.fn();
    const { instance, list, els, shownOrder } = render(
      { defaultValue: six, orientation: 'grid', onValueChange },
      six.map(value => ({ value })),
    );
    gridRects(list, 3);
    await tick();
    pointer('pointerdown', { target: els.get('a'), x: 50, y: 20 });
    // Onto the second row, past the middle of its first tile.
    pointer('pointermove', { x: 160, y: 60 });
    await frame();
    await tick();
    expect(shownOrder()).toEqual(['b', 'c', 'd', 'e', 'a', 'f']);
    pointer('pointerup', { x: 160, y: 60 });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(instance.store.get().value).toEqual(['b', 'c', 'd', 'e', 'a', 'f']);
  });
});

describe('createReorder with a preview', () => {
  test("a copy follows the pointer above the page with the group's count, and goes on drop", async () => {
    const { list, els } = render(
      { defaultValue: ['a', 'b', 'c', 'd'], group: ['a', 'b'], preview: true },
      ['a', 'b', 'c', 'd'].map(value => ({ value })),
    );
    stackRects(list);
    await tick();
    pointer('pointerdown', { target: els.get('a'), x: 10, y: 20 });
    pointer('pointermove', { x: 30, y: 70 });
    await frame();
    const copy = query(document, '[data-drag-preview]', HTMLElement);
    expect(copy).not.toBeNull();
    expect(copy.getAttribute('aria-hidden')).toBe('true');
    expect(copy.getAttribute('data-drag-count')).toBe('2');
    expect(copy.style.translate).toBe('20px 50px');
    // The item stays in the list, where it would drop, without following the pointer.
    expect(defined(els.get('a')).style.getPropertyValue('--drag-y')).toBe('');
    pointer('pointerup', { x: 30, y: 70 });
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
  });
});

describe('bindDrag', () => {
  test('reports nothing before the threshold, then starts once and moves once per frame', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const onStart = vi.fn();
    // The sample is one object for every report, so each is copied.
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const down = pointer('pointerdown', { target: el });
    bindDrag(el, down, {
      threshold: 3,
      onStart,
      onMove: sample => onMove({ ...sample }),
      onEnd,
    });
    pointer('pointermove', { x: 2 });
    await frame();
    expect(onStart).not.toHaveBeenCalled();
    pointer('pointermove', { x: 5 });
    pointer('pointermove', { x: 8 });
    await frame();
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]?.[0]).toMatchObject({ x: 8, movementX: 8 });
    pointer('pointerup', { x: 8 });
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), false);
  });

  test('a press canceled before the threshold ends once, as canceled', () => {
    const el = document.createElement('div');
    document.body.append(el);
    const onEnd = vi.fn();
    const down = pointer('pointerdown', { target: el });
    bindDrag(el, down, { threshold: 3, onMove: () => undefined, onEnd });
    pointer('pointercancel');
    pointer('pointerup');
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
  });

  test('a drag canceled with Escape swallows the click its release sends', async () => {
    const el = document.createElement('a');
    el.href = '#card';
    document.body.append(el);
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    const onEnd = vi.fn();
    const down = pointer('pointerdown', { target: el });
    bindDrag(el, down, {
      threshold: 3,
      cancelOnEscape: true,
      onMove: () => undefined,
      onEnd,
    });
    pointer('pointermove', { x: 20 });
    await frame();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
    pointer('pointerup', { target: el });
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onClick).not.toHaveBeenCalled();
    await tick();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test("another pointer's release doesn't disarm the click guard of a drag canceled with Escape", async () => {
    const el = document.createElement('a');
    el.href = '#card';
    document.body.append(el);
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    const down = pointer('pointerdown', { target: el });
    bindDrag(el, down, {
      threshold: 3,
      cancelOnEscape: true,
      onMove: () => undefined,
      onEnd: () => undefined,
    });
    pointer('pointermove', { x: 20 });
    await frame();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    pointer('pointerdown', { id: 2 });
    pointer('pointerup', { id: 2 });
    await tick();
    pointer('pointerup', { target: el });
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onClick).not.toHaveBeenCalled();
  });

  test('a release that sends no click after Escape, like a finger lifting, leaves the next click alone', async () => {
    const el = document.createElement('a');
    el.href = '#card';
    document.body.append(el);
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    const down = pointer('pointerdown', { target: el });
    bindDrag(el, down, {
      threshold: 3,
      cancelOnEscape: true,
      onMove: () => undefined,
      onEnd: () => undefined,
    });
    pointer('pointermove', { x: 20 });
    await frame();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    pointer('pointerup', { target: el });
    await tick();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('Escape ends the drag for good', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const down = pointer('pointerdown', { target: el });
    bindDrag(el, down, { threshold: 3, cancelOnEscape: true, onMove, onEnd });
    pointer('pointermove', { x: 20 });
    await frame();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    const moves = onMove.mock.calls.length;
    pointer('pointermove', { x: 60 });
    await frame();
    pointer('pointerup', { x: 60 });
    expect(onMove).toHaveBeenCalledTimes(moves);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), true);
  });

  test("Escape's click guard prevents the dragged pointer's click and lets another pointer's click through", async () => {
    const el = document.createElement('a');
    el.href = '#card';
    document.body.append(el);
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    const down = pointer('pointerdown', { target: el });
    bindDrag(el, down, {
      threshold: 3,
      cancelOnEscape: true,
      onMove: () => undefined,
      onEnd: () => undefined,
    });
    pointer('pointermove', { x: 20 });
    await frame();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    pointer('pointerdown', { id: 2, target: el });
    pointer('pointerup', { id: 2, target: el });
    const other = Object.assign(new MouseEvent('click', { bubbles: true, cancelable: true }), {
      pointerId: 2,
    });
    expect(el.dispatchEvent(other)).toBe(true);
    expect(onClick).toHaveBeenCalledOnce();
    pointer('pointerup', { target: el });
    const own = Object.assign(new MouseEvent('click', { bubbles: true, cancelable: true }), {
      pointerId: 1,
    });
    expect(el.dispatchEvent(own)).toBe(false);
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('onStart returning false stops following the pointer', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const down = pointer('pointerdown', { target: el });
    bindDrag(el, down, { threshold: 3, onStart: () => false, onMove, onEnd });
    pointer('pointermove', { x: 10 });
    await frame();
    pointer('pointerup', { x: 10 });
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });
});

describe('createReorder after a missed release', () => {
  test('a new pen press ends the drag that missed its release, without committing it, and picks up the pressed item', async () => {
    const onValueChange = vi.fn();
    const { instance, list, els } = render({
      defaultValue: ['a', 'b', 'c', 'd'],
      onValueChange,
    });
    stackRects(list);
    await tick();
    const pen = (
      type: string,
      init: { x: number; y: number; id: number; target?: EventTarget },
    ) => {
      const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: init.x,
        clientY: init.y,
        buttons: 1,
      });
      Object.assign(event, {
        pointerId: init.id,
        isPrimary: true,
        pointerType: 'pen',
      });
      (init.target ?? document).dispatchEvent(event);
    };
    pen('pointerdown', { target: els.get('a'), x: 10, y: 20, id: 1 });
    pen('pointermove', { x: 10, y: 105, id: 1 });
    await frame();
    expect(instance.store.get().moving).toMatchObject({ key: 'a' });
    pen('pointerdown', { target: els.get('b'), x: 10, y: 20, id: 2 });
    pen('pointermove', { x: 10, y: 105, id: 2 });
    await frame();
    expect(instance.store.get().moving).toMatchObject({ key: 'b' });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(instance.store.get().value).toEqual(['a', 'b', 'c', 'd']);
  });
});

// A drop commits the order the list has now, moved: only `set` changes which items there are.
test('an item the owner removes mid-drag stays removed when the drag drops', async () => {
  const onValueChange = vi.fn();
  const { instance, list, els } = render({
    value: ['a', 'b', 'c', 'd'],
    onValueChange,
  });
  stackRects(list);
  await tick();
  pointer('pointerdown', { target: els.get('a'), x: 10, y: 20 });
  pointer('pointermove', { x: 10, y: 65 });
  await frame();
  expect(instance.store.get().moving).toMatchObject({ key: 'a', pointer: true });
  instance.setOptions({ value: ['a', 'b', 'c'], onValueChange });
  pointer('pointerup', { x: 10, y: 65 });
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange.mock.calls[0]?.[0]).toEqual(['b', 'a', 'c']);
});

test('an order the owner changes mid-move stays when the item drops where it was', () => {
  const onValueChange = vi.fn();
  const { instance } = render({ value: ['a', 'b', 'c'], onValueChange });
  instance.api.reorder.grab('a');
  instance.setOptions({ value: ['b', 'a', 'c'], onValueChange });
  expect(instance.api.reorder.order(instance.store.get())).toEqual(['b', 'a', 'c']);
  instance.api.reorder.drop();
  expect(onValueChange).not.toHaveBeenCalled();
});

test('an order the owner changes mid-move keeps the moved item where the user put it', () => {
  const onValueChange = vi.fn();
  const { instance } = render({ value: ['a', 'b', 'c', 'd'], onValueChange });
  instance.api.reorder.grab('a');
  instance.api.reorder.moveTo(1);
  instance.setOptions({ value: ['d', 'c', 'b', 'a', 'e'], onValueChange });
  instance.api.reorder.drop();
  expect(onValueChange.mock.calls[0]?.[0]).toEqual(['d', 'a', 'c', 'b', 'e']);
});

test('a group the owner reverses mid-move stays where the user put it', () => {
  const onValueChange = vi.fn();
  const { instance } = render({
    value: ['a', 'b', 'c', 'd'],
    group: ['a', 'b'],
    onValueChange,
  });
  instance.api.reorder.grab('a');
  instance.api.reorder.moveTo(1);
  instance.setOptions({
    value: ['b', 'a', 'c', 'd'],
    group: ['a', 'b'],
    onValueChange,
  });
  instance.api.reorder.drop();
  expect(onValueChange.mock.calls[0]?.[0]).toEqual(['c', 'b', 'a', 'd']);
});
