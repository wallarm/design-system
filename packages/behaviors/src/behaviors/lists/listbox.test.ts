// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/core/test/{create-listbox,listbox-keyboard,listbox-virtual-focus}.test.ts (the
// scroll cases from 1f46b51a).
// Ours: the `picker` primitive is defined through our `definePrimitive` and rendered with `mount`;
// its option slot is `item`, so ids read `p-item-apple` (`optionId`). The select and combobox
// key cases drive the picker (Select keeps its own highlight pipeline, R334; "Ctrl+N opens a
// closed list" is in combobox.test.ts), and the virtual-focus cases a picker whose list is
// the tab stop, in place of upstream's Listbox `virtualFocus` (our Listbox keeps roving focus, R348).
import { afterEach, describe, expect, rstest, test } from '@rstest/core';

import type { ListFilter } from '../../collections/listboxEngine';
import { listStep } from '../../collections/listboxKeyboard';
import type { ListData } from '../../collections/listData';
import { createChange } from '../../kernel/createChange';
import type { AnySlots } from '../../kernel/definePrimitive';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { slotAttrs } from '../../kernel/slotAttrs';
import type { ListHighlightDetails } from '../../kernel/types';
import { type Mounted, mount } from '../../testing/mount';
import { defined, ofType } from '../../tests/dom';
import { setPlatform } from '../focus-and-keys/shortcut';
import { createListbox, type ListboxBehavior } from './listbox';

type PickerOptions = {
  focus?: 'real' | 'virtual';
  items?: ListData;
  filter?: ListFilter;
  loop?: boolean;
  // Ours: the value an option starts chosen with, which the list highlights when it takes focus.
  defaultChosen?: string;
  // Ours: searches land a microtask later, the way frameworks that batch their renders mount
  // and unmount options after a change (upstream's `deferred` render).
  deferred?: boolean;
  onEnd?: () => void;
  onHighlight?: (key: string | null, details: ListHighlightDetails) => void;
};
type PickerState = { query: string; highlighted: string | null; chosen: string | null };
type OptionProps = { value: string; label?: string; disabled?: boolean };
type PickerApi = {
  search: (query: string) => void;
  choose: (key: string) => void;
  listbox: ListboxBehavior<PickerState>;
};

const picker = definePrimitive({
  name: 'picker',
  options: {
    focus: 'string',
    items: 'value',
    filter: 'value',
    loop: 'boolean',
    defaultChosen: 'string',
    deferred: 'boolean',
    onEnd: 'callback',
    onHighlight: 'callback',
  },
  state: (options: PickerOptions): PickerState => ({
    query: '',
    highlighted: null,
    chosen: options.defaultChosen ?? null,
  }),
  api: (context): PickerApi => {
    const change = createChange(context);
    const options = context.options;
    return {
      search(query) {
        if (options().deferred) queueMicrotask(() => context.store.set({ query }));
        else context.store.set({ query });
      },
      choose: key => change('chosen', key, { reason: 'press' }),
      listbox: createListbox(context, {
        key: 'highlighted',
        focus: options().focus,
        items: options().items && (() => options().items ?? []),
        query: () => context.store.get().query,
        filter: () => options().filter ?? 'contains',
        loop: () => options().loop ?? true,
        onEnd: () => options().onEnd?.(),
        onHighlight: (key, details) => options().onHighlight?.(key, details),
      }),
    };
  },
  slots: {
    input: {
      role: 'combobox',
      focus: 'native',
      attrs: (state, { api }) => ({ 'aria-activedescendant': api.listbox.activeId(state) }),
      on: {
        keydown(event, { api, store }) {
          const { highlighted } = store.get();
          if (event.key === 'Enter' && highlighted !== null) {
            api.choose(highlighted);
            return;
          }
          api.listbox.keydown(event);
        },
      },
    },
    // Ours: with virtual focus the list is the tab stop (upstream's Listbox `virtualFocus`).
    list: {
      role: 'listbox',
      focus: 'active-descendant',
      attrs: (state, { api }) => {
        // An option's `tabindex` is left out with virtual focus.
        const real = api.listbox.attrs(state, { key: '', props: {} }).tabindex !== undefined;
        return {
          tabindex: real ? -1 : 0,
          'aria-activedescendant': real ? undefined : api.listbox.activeId(state),
        };
      },
      on: {
        focus(event, { api, store, el }) {
          if (event.target !== el || el.tabIndex < 0) return;
          const { chosen, highlighted } = store.get();
          if (highlighted === null) {
            if (chosen === null) api.listbox.move('first');
            else api.listbox.highlight(chosen);
          }
        },
        focusout(event, { api, el }) {
          if (
            el.tabIndex >= 0 &&
            !(event.relatedTarget instanceof Node && el.contains(event.relatedTarget))
          ) {
            api.listbox.highlight(null);
          }
        },
        keydown(event, { api, store, el }) {
          if (event.target !== el) return;
          const { highlighted } = store.get();
          if (event.key === 'Enter' && highlighted !== null) {
            api.choose(highlighted);
          } else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            api.listbox.move(event.key === 'Home' ? 'first' : 'last', event);
          } else {
            api.listbox.keydown(event);
          }
        },
      },
    },
    item: {
      role: 'option',
      focus: 'active-descendant',
      props: slotProps<OptionProps>({ value: true, label: true, disabled: 'boolean' }),
      present: (_state, view) => view.api.listbox.shows(view),
      attrs: (state, view) => ({
        ...view.api.listbox.attrs(state, view),
        'aria-selected': String(state.chosen === view.key),
      }),
      on: {
        click: (_event, { api, key }) => api.choose(key ?? ''),
        keydown: (event, { api }) => api.listbox.keydown(event),
        pointermove(event, { api, key, props }) {
          if (!props.disabled) api.listbox.highlight(key ?? null, { event });
        },
      },
      bind: (el, ctx) => ctx.api.listbox.bind(el, ctx),
    },
  },
});

const mounts: Mounted<PickerState, PickerApi, PickerOptions>[] = [];
afterEach(() => {
  for (const view of mounts.splice(0)) view.unmount();
  rstest.unstubAllGlobals();
  document.body.replaceChildren();
  setPlatform('other');
});

const tick = () => new Promise(resolve => setTimeout(resolve));

const markupOf = (values: OptionProps[]) =>
  `<input as="input"></input><list>${values
    .map(
      ({ value, label, disabled }) =>
        `<item value="${value}"${disabled ? ' disabled' : ''}>${label ?? value}</item>`,
    )
    .join('')}</list>`;

function render(options: PickerOptions, values: OptionProps[]) {
  const view = mount(picker, options, markupOf(values));
  mounts.push(view);
  const input = ofType(view.part('input'), HTMLInputElement, 'input');
  const list = defined(view.part('list'), 'list');
  const elements = values.map(({ value }) => defined(view.part('item', value), value));
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    ofType(document.activeElement, HTMLElement, 'the focused element').dispatchEvent(event);
    return event;
  };
  return {
    view,
    input,
    list,
    options: elements,
    press,
    type: (query: string) => view.api.search(query),
    highlighted: () => view.state.highlighted,
    shown: () => [...list.children].map(el => el.textContent),
  };
}

const trees = ['ash', 'birch', 'cedar', 'elm', 'fir'].map(value => ({ value }));

// Lays out 30px options in a 100px list, since jsdom has no layout.
function scrollable(list: HTMLElement, options: HTMLElement[]) {
  Object.defineProperties(list, {
    scrollTop: { value: 0, writable: true },
    clientHeight: { value: 100 },
    scrollHeight: { value: options.length * 30 },
  });
  list.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  options.forEach((option, index) => {
    Object.defineProperty(option, 'offsetHeight', { value: 30 });
    option.getBoundingClientRect = () => new DOMRect(0, index * 30 - list.scrollTop, 100, 30);
  });
  rstest.stubGlobal('getComputedStyle', () => ({ overflowY: 'auto' }));
}

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
  { value: 'date', label: 'Date' },
];

describe('createListbox', () => {
  test('options render their attributes on the server, before anything binds', () => {
    const instance = picker.create({}, 'p');
    const view = (slot: string, props: Record<string, unknown>) => ({
      id: (name: string, key?: string) => `p-${name}${key === undefined ? '' : `-${key}`}`,
      key: typeof props.value === 'string' ? props.value : undefined,
      props,
      api: instance.api,
    });
    const slots: AnySlots<PickerState, PickerApi> = picker.config.slots;
    const attrsOf = (slot: string, props: Record<string, unknown>) =>
      slotAttrs(
        'picker',
        slot,
        defined(slots[slot], slot),
        instance.store.get(),
        view(slot, props),
        {},
      );
    expect(attrsOf('item', { value: 'apple', disabled: true })).toMatchObject({
      id: 'p-item-apple',
      role: 'option',
      tabindex: '-1',
      'aria-disabled': 'true',
    });
    expect(attrsOf('input', {})['aria-activedescendant']).toBeUndefined();
  });

  test('with virtual focus, the arrows move the highlight and focus stays in the input', async () => {
    const { input, options, press, highlighted } = render({ focus: 'virtual' }, fruits);
    await tick();
    input.focus();
    press('ArrowDown');
    expect(highlighted()).toBe('apple');
    expect(input.getAttribute('aria-activedescendant')).toMatch(/-item-apple$/);
    expect(options[0]?.hasAttribute('data-highlighted')).toBe(true);
    expect(options[0]?.hasAttribute('tabindex')).toBe(false);
    press('ArrowDown');
    press('ArrowDown');
    expect(highlighted()).toBe('date');
    expect(document.activeElement).toBe(input);
    press('ArrowUp');
    expect(highlighted()).toBe('banana');
    expect(press('Home').defaultPrevented).toBe(false);
    press('Enter');
    expect(options[1]?.getAttribute('aria-selected')).toBe('true');
  });

  test('moving past either end wraps, or stops without loop', async () => {
    const wraps = render({ focus: 'virtual' }, fruits);
    await tick();
    wraps.input.focus();
    wraps.press('ArrowUp');
    expect(wraps.highlighted()).toBe('date');
    wraps.press('ArrowDown');
    expect(wraps.highlighted()).toBe('apple');
    for (const view of mounts.splice(0)) view.unmount();
    document.body.replaceChildren();
    const stops = render({ focus: 'virtual', loop: false }, fruits);
    await tick();
    stops.input.focus();
    stops.press('ArrowUp');
    stops.press('ArrowDown');
    expect(stops.highlighted()).toBe('date');
  });

  test('typing filters the bound options, and the highlight leaves with its option', async () => {
    const { input, press, type, highlighted, shown, view } = render({ focus: 'virtual' }, fruits);
    await tick();
    input.focus();
    press('ArrowDown');
    expect(highlighted()).toBe('apple');
    type('an');
    await tick();
    expect(shown()).toEqual(['Banana']);
    expect(highlighted()).toBeNull();
    expect(view.api.listbox.count()).toBe(1);
    press('ArrowDown');
    expect(highlighted()).toBe('banana');
    type('');
    await tick();
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Date']);
  });

  test('with real focus, the keys move focus, and Home, End and typing find options', async () => {
    const { options, press, highlighted } = render({}, fruits);
    await tick();
    options[0]?.focus();
    press('ArrowDown');
    expect(document.activeElement).toBe(options[1]);
    press('End');
    expect(document.activeElement).toBe(options[3]);
    press('Home');
    expect(highlighted()).toBe('apple');
    press('d');
    expect(document.activeElement).toBe(options[3]);
    expect(press(' ').defaultPrevented).toBe(false);
  });

  test('data items render filtered, and a function filter ranks them', async () => {
    const items: ListData = [
      'Apple',
      { type: 'separator' },
      { type: 'group', label: 'Berries', items: ['Blueberry', 'Raspberry'] },
    ];
    const instance = picker.create(
      {
        items,
        filter: (item, query) =>
          item.label.toLowerCase().startsWith(query)
            ? 2
            : item.label.toLowerCase().includes(query)
              ? 1
              : 0,
      },
      'p',
    );
    const { listbox, search } = instance.api;
    expect(listbox.items()).toBe(items);
    search('r');
    expect(listbox.items()).toEqual([
      { type: 'group', label: 'Berries', items: ['Raspberry', 'Blueberry'] },
    ]);
    expect(listbox.count()).toBe(2);
  });

  test('the highlight reports its index, and reaching the last option asks for the next page', async () => {
    const onEnd = rstest.fn();
    const onHighlight = rstest.fn();
    const { input, press } = render({ focus: 'virtual', onEnd, onHighlight }, fruits);
    await tick();
    input.focus();
    press('ArrowDown');
    expect(onHighlight).toHaveBeenLastCalledWith('apple', expect.objectContaining({ index: 0 }));
    expect(onEnd).not.toHaveBeenCalled();
    press('ArrowDown', { metaKey: true });
    expect(onHighlight).toHaveBeenLastCalledWith('date', expect.objectContaining({ index: 3 }));
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  test('the highlighted option leaving the list reports no highlight', async () => {
    const onHighlight = rstest.fn();
    const { input, press, type, highlighted } = render({ focus: 'virtual', onHighlight }, fruits);
    await tick();
    input.focus();
    press('ArrowDown');
    expect(onHighlight).toHaveBeenLastCalledWith('apple', expect.objectContaining({ index: 0 }));
    type('ban');
    await tick();
    expect(highlighted()).toBe(null);
    expect(onHighlight).toHaveBeenLastCalledWith(null, expect.objectContaining({ index: -1 }));
  });

  test('with real focus, focus that lands on an option another way highlights it', async () => {
    const { options, highlighted } = render({}, fruits);
    await tick();
    options[1]?.focus();
    expect(highlighted()).toBe('banana');
    expect(document.activeElement).toBe(options[1]);
  });

  test("an empty list highlights nothing, so Enter can't choose a hidden option", async () => {
    const instance = picker.create({ focus: 'virtual', items: ['Apple', 'Banana'] }, 'p');
    const { listbox, search } = instance.api;
    listbox.move('first');
    expect(instance.store.get()).toMatchObject({ highlighted: 'Apple' });
    search('zz');
    listbox.move('first');
    expect(instance.store.get()).toMatchObject({ highlighted: null });
    expect(listbox.activeId(instance.store.get())).toBeUndefined();
  });

  test('the first match stays highlighted while options mount after the query changes', async () => {
    const { view, input, press, type, highlighted } = render(
      { focus: 'virtual', deferred: true },
      fruits,
    );
    await tick();
    input.focus();
    type('an');
    await tick();
    type('');
    view.api.listbox.move('first');
    expect(highlighted()).toBe('banana');
    await tick();
    expect(highlighted()).toBe('apple');
    press('ArrowDown');
    await tick();
    expect(highlighted()).toBe('banana');
  });

  test('with real focus, focus returns to the list when its option leaves', async () => {
    const { list, options, type } = render({}, fruits);
    await tick();
    options[3]?.focus();
    type('an');
    await tick();
    expect(document.activeElement).toBe(list);
  });

  // Ours (Task 2): the order comes from the page, so a list re-rendered in another order steps
  // through the new one.
  test('after the items reorder, ArrowDown follows the new order', async () => {
    const values = [{ value: 'a' }, { value: 'b' }, { value: 'c' }];
    const { list, options, press } = render({}, values);
    const a = defined(options[0], 'a');
    const b = defined(options[1], 'b');
    const c = defined(options[2], 'c');
    await tick();
    b.focus();
    press('ArrowDown');
    expect(document.activeElement).toBe(c);
    b.focus();
    list.append(c, b, a);
    b.focus();
    press('ArrowDown');
    expect(document.activeElement).toBe(a);
  });

  test("a pointer highlight leaves the list where it's scrolled", async () => {
    const { list, options, highlighted } = render({ focus: 'virtual' }, trees);
    await tick();
    scrollable(list, options);
    options[3]?.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
    expect(highlighted()).toBe('elm');
    expect(list.scrollTop).toBe(0);
  });

  test('the keys and typing scroll the highlighted option into view', async () => {
    const { list, options, press } = render({}, trees);
    await tick();
    scrollable(list, options);
    options[0]?.focus();
    press('End');
    expect(list.scrollTop).toBe(50);
    press('Home');
    expect(list.scrollTop).toBe(0);
    press('e');
    expect(document.activeElement).toBe(options[3]);
    expect(list.scrollTop).toBe(20);
  });
});

// From listbox-keyboard.test.ts.
type Modifiers = { altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean };

function key(name: string, modifiers: Modifiers = {}) {
  return new KeyboardEvent('keydown', { key: name, cancelable: true, ...modifiers });
}

const plainFruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'date', label: 'Date' },
];

describe('listStep', () => {
  const apple = { apple: true };

  test('arrows step by one item', () => {
    expect(listStep(key('ArrowDown'), apple)).toBe(1);
    expect(listStep(key('ArrowUp'), apple)).toBe(-1);
  });

  test('Cmd with an arrow goes to the last or first item', () => {
    expect(listStep(key('ArrowDown', { metaKey: true }), apple)).toBe('last');
    expect(listStep(key('ArrowUp', { metaKey: true }), apple)).toBe('first');
  });

  test('PageDown and PageUp step by a page', () => {
    expect(listStep(key('PageDown'), apple)).toBe(10);
    expect(listStep(key('PageUp'), apple)).toBe(-10);
  });

  test('Ctrl+N and Ctrl+P step by one item on Apple platforms only', () => {
    expect(listStep(key('n', { ctrlKey: true }), apple)).toBe(1);
    expect(listStep(key('p', { ctrlKey: true }), apple)).toBe(-1);
    expect(listStep(key('n', { ctrlKey: true }), { apple: false })).toBeUndefined();
  });

  test('Ctrl+N with another modifier, and N alone, are no step', () => {
    expect(listStep(key('n', { ctrlKey: true, shiftKey: true }), apple)).toBeUndefined();
    expect(listStep(key('n', { ctrlKey: true, altKey: true }), apple)).toBeUndefined();
    expect(listStep(key('n'), apple)).toBeUndefined();
  });

  test('Home, End and other keys are no step', () => {
    expect(listStep(key('Home'), apple)).toBeUndefined();
    expect(listStep(key('End'), apple)).toBeUndefined();
    expect(listStep(key('Enter'), apple)).toBeUndefined();
  });
});

// Ours: upstream's select (its content's keys, real focus) and combobox (its input's keys,
// virtual focus), on the picker.
describe('select list keys', () => {
  const open = () => picker.create({ items: plainFruits }, 's');
  type Picker = ReturnType<typeof open>;
  const highlighted = (instance: Picker) => instance.store.get().highlighted;

  test('Ctrl+N and Ctrl+P move the highlight on Apple platforms', () => {
    setPlatform('apple');
    const instance = open();
    const { keydown } = instance.api.listbox;
    keydown(key('n', { ctrlKey: true }));
    keydown(key('n', { ctrlKey: true }));
    expect(highlighted(instance)).toBe('banana');
    keydown(key('p', { ctrlKey: true }));
    expect(highlighted(instance)).toBe('apple');
  });

  test('Ctrl+N moves nothing on other platforms', () => {
    const instance = open();
    const event = key('n', { ctrlKey: true });
    instance.api.listbox.keydown(event);
    expect(highlighted(instance)).toBe(null);
    expect(event.defaultPrevented).toBe(false);
  });

  test('Cmd with an arrow highlights the last or first item', () => {
    const instance = open();
    const { keydown } = instance.api.listbox;
    keydown(key('ArrowDown', { metaKey: true }));
    expect(highlighted(instance)).toBe('date');
    keydown(key('ArrowUp', { metaKey: true }));
    expect(highlighted(instance)).toBe('apple');
  });

  test('typing still searches by first letters', () => {
    setPlatform('apple');
    const instance = open();
    instance.api.listbox.keydown(key('c'));
    expect(highlighted(instance)).toBe('cherry');
  });
});

describe('combobox list keys', () => {
  const open = () => picker.create({ focus: 'virtual', items: plainFruits }, 'c');
  type Picker = ReturnType<typeof open>;
  const highlighted = (instance: Picker) => instance.store.get().highlighted;

  test('Ctrl+N and Ctrl+P move the highlight on Apple platforms', () => {
    setPlatform('apple');
    const instance = open();
    const { keydown } = instance.api.listbox;
    keydown(key('n', { ctrlKey: true }));
    keydown(key('n', { ctrlKey: true }));
    expect(highlighted(instance)).toBe('banana');
    keydown(key('p', { ctrlKey: true }));
    expect(highlighted(instance)).toBe('apple');
  });

  test('Ctrl+N moves nothing on other platforms', () => {
    const instance = open();
    const event = key('n', { ctrlKey: true });
    instance.api.listbox.keydown(event);
    expect(highlighted(instance)).toBe(null);
    expect(event.defaultPrevented).toBe(false);
  });

  test('Cmd with an arrow highlights the last or first item', () => {
    const instance = open();
    const { keydown } = instance.api.listbox;
    keydown(key('ArrowDown', { metaKey: true }));
    expect(highlighted(instance)).toBe('date');
    keydown(key('ArrowUp', { metaKey: true }));
    expect(highlighted(instance)).toBe('apple');
  });
});

// From listbox-virtual-focus.test.ts.
describe('virtual focus', () => {
  const letters = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta', disabled: true },
    { value: 'c', label: 'Gamma' },
    { value: 'd', label: 'Delta' },
  ];

  function setup(options: PickerOptions = {}) {
    const rendered = render({ focus: 'virtual', ...options }, letters);
    const root = rendered.list;
    const pointsAt = () => {
      const id = root.getAttribute('aria-activedescendant');
      return id ? document.getElementById(id)?.textContent : null;
    };
    return { ...rendered, root, pointsAt };
  }

  test("the list is the tab stop, and its options aren't", () => {
    const { view, root } = setup();
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(view.part('item', 'a')?.getAttribute('tabindex')).toBe(null);
  });

  test('the pointer moves the highlight, but not onto a disabled option', async () => {
    const { view, root, pointsAt } = setup({ defaultChosen: 'a' });
    root.focus();
    await tick();
    await view.hover('item:b');
    expect(pointsAt()).toBe('Alpha');
    await view.hover('item:c');
    expect(pointsAt()).toBe('Gamma');
  });

  test('keys move the highlight while focus stays on the list', async () => {
    const { view, root, pointsAt } = setup({ defaultChosen: 'a' });
    root.focus();
    await tick();
    expect(pointsAt()).toBe('Alpha');
    await view.keys('ArrowDown');
    expect(document.activeElement).toBe(root);
    expect(pointsAt()).toBe('Gamma');
    await view.keys('End');
    expect(pointsAt()).toBe('Delta');
    await view.keys('Enter');
    expect(view.state.chosen).toBe('d');
    expect(document.activeElement).toBe(root);
  });

  test('leaving the list drops the highlight', async () => {
    const { root } = setup();
    const after = document.body.appendChild(document.createElement('button'));
    root.focus();
    await tick();
    expect(root.hasAttribute('aria-activedescendant')).toBe(true);
    after.focus();
    await tick();
    expect(root.hasAttribute('aria-activedescendant')).toBe(false);
  });

  test('without it, focus moves onto the options', async () => {
    const { view, root } = setup({ focus: 'real', defaultChosen: 'a' });
    expect(root.getAttribute('tabindex')).toBe('-1');
    view.part('item', 'a')?.focus();
    await view.keys('ArrowDown');
    expect(document.activeElement).toBe(view.part('item', 'c'));
    expect(root.hasAttribute('aria-activedescendant')).toBe(false);
  });
});
