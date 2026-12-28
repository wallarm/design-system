// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/core/test/item-icon.test.ts (the combobox and autocomplete rows; the select case
// skipped, R339) and the "select all" cases of packages/core/test/listbox-rows.test.ts (titles
// upstream's). Ours: a slot's attrs, state and presence are read from its definition (no
// `instance.part`); the parts ship with the primitive (no `use(feature)`); select-all's state is
// `{ checked: boolean | 'mixed', disabled }` (R339), so the select half of the indeterminate case
// runs on combobox; the item-text, typeahead, filtered select-all and "No results" cases are ours.
import { afterEach, describe, expect, rstest, test } from '@rstest/core';

import { type AnySlots, type Primitive, readState } from '../kernel/definePrimitive';
import { slotAttrs } from '../kernel/slotAttrs';
import type { SlotView } from '../kernel/types';
import { autocomplete } from '../primitives/autocomplete/autocompletePrimitive';
import { type ComboboxOptions, combobox } from '../primitives/combobox/comboboxPrimitive';
import { mount } from '../testing/mount';
import { defined } from '../tests/dom';
import { selectAllKey } from './listboxKeys';

const mounts: { unmount: () => void }[] = [];
afterEach(() => {
  for (const mounted of mounts.splice(0)) mounted.unmount();
  rstest.useRealTimers();
  document.body.replaceChildren();
});

const settle = () => new Promise(resolve => setTimeout(resolve, 20));

// A slot of a headless instance, read the way a renderer reads it.
function slot<O, S, A>(
  primitive: Primitive<O, S, A, AnySlots<S, A>>,
  instance: { store: { get(): S }; api: A },
  name: string,
  props: Record<string, unknown> = {},
) {
  const def = primitive.config.slots[name];
  if (!def) throw new Error(`no slot ${name}`);
  const state = readState<Partial<O>, S>(primitive, instance.store.get(), {});
  const view: SlotView<A> = {
    id: (part, key) => `x-${part}${key === undefined ? '' : `-${key}`}`,
    key: undefined,
    props,
    api: instance.api,
  };
  return {
    attrs: () => slotAttrs(primitive.name, name, def, state, view, {}),
    state: () => def.state?.(state, view),
    present: () => def.present?.(state, view) ?? true,
  };
}

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
  { value: 'orange', label: 'Orange' },
];

const comboboxOf = (options: ComboboxOptions) => {
  const instance = combobox.create(options, 'c');
  instance.connect();
  return instance;
};

describe('item icons', () => {
  // Each primitive's item-icon slot, read from a fresh headless instance.
  const parts = [
    {
      name: 'combobox-item-icon',
      create: () => {
        const instance = combobox.create({}, 'i');
        return (props?: Record<string, unknown>) => slot(combobox, instance, 'item-icon', props);
      },
    },
    {
      name: 'autocomplete-item-icon',
      create: () => {
        const instance = autocomplete.create({}, 'i');
        return (props?: Record<string, unknown>) =>
          slot(autocomplete, instance, 'item-icon', props);
      },
    },
  ];

  test.each(parts)('$name is hidden from assistive technology', ({ create, name }) => {
    expect(create()().attrs()).toEqual({
      'data-slot': name,
      'aria-hidden': 'true',
    });
  });

  test.each(parts)('$name says when it flips in right-to-left text', ({ create }) => {
    const icon = create();
    expect(icon({ mirror: true }).attrs()).toMatchObject({
      'data-mirror': '',
    });
    expect(icon({ mirror: true }).state()).toEqual({
      mirror: true,
    });
    expect(icon().state()).toEqual({ mirror: false });
  });

  test('marks its item and the list around it while bound', async () => {
    const view = mount(
      combobox,
      { defaultOpen: true },
      '<root><input aria-label="Fruit"></input><content><list><item value="apple"><item-icon>★</item-icon>Apple</item><item value="pear">Pear</item></list></content></root>',
    );
    mounts.push(view);
    await settle();
    expect(view.part('item', 'apple')?.hasAttribute('data-has-icon')).toBe(true);
    expect(view.part('item', 'pear')?.hasAttribute('data-has-icon')).toBe(false);
    expect(view.part('list')?.hasAttribute('data-has-icons')).toBe(true);
  });
});

describe('value icons', () => {
  // Stands in for an icon element.
  const icon = (name: string) => Object.assign(document.createElement('span'), { title: name });

  test.skip("a select's value icon is present once the selected item's icon is known (R339: Select gets item icons at the swap)", () =>
    undefined);

  test('a combobox shows no value icon while several items are selected', async () => {
    const instance = comboboxOf({ multiple: true, defaultValue: ['apple'] });
    instance.api.internal.icons.register('apple', icon('apple'));
    instance.api.internal.icons.register('pear', icon('pear'));
    await Promise.resolve();
    expect(slot(combobox, instance, 'value-icon').present()).toBe(true);
    instance.api.setValue(['apple', 'pear']);
    expect(slot(combobox, instance, 'value-icon').present()).toBe(false);
  });

  test('an icon stays known after its item leaves, as what `keep` leaves', () => {
    const { icons } = comboboxOf({}).api.internal;
    const live = icon('live');
    const copy = icon('copy');
    const unregister = icons.register('apple', live, () => copy);
    expect(icons.get('apple')).toBe(live);
    unregister();
    expect(icons.get('apple')).toBe(copy);
  });

  test("the value icon copies the chosen item's icon, and keeps it once the list closes", async () => {
    const view = mount(
      combobox,
      { defaultValue: 'apple', defaultOpen: true },
      '<root><value-icon></value-icon><input aria-label="Fruit"></input><content><list><item value="apple"><item-icon>★</item-icon>Apple</item></list></content></root>',
    );
    mounts.push(view);
    await settle();
    expect(view.part('value-icon')?.textContent).toBe('★');
    expect(view.part('value-icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  // From packages/core/test/value-icon-late.test.ts (51dae3ef). Ours: mounted from markup, the
  // icon's item leaves as the list closes.
  // Ours: the combobox case only; our select has no markup mount (R339), and its value icon is
  // the same `valueIconPart`.
  const late = [
    {
      name: 'combobox',
      markup:
        '<root><value-icon></value-icon><input aria-label="Status"></input><content><list><item value="done"><item-icon></item-icon>Done</item></list></content></root>',
    },
  ];
  const svg = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"></path></svg>';

  test.each(late)(
    "a $name's value icon shows what its item's icon renders later",
    async ({ markup }) => {
      const view = mount(combobox, { defaultValue: 'done', defaultOpen: true }, markup);
      mounts.push(view);
      await settle();
      const icon = defined(view.part('item-icon'), 'item-icon');
      const value = defined(view.part('value-icon'), 'value-icon');
      expect(value.innerHTML).toBe('');
      icon.innerHTML = svg;
      await settle();
      expect(value.innerHTML).toBe(icon.innerHTML);
      icon.querySelector('path')?.setAttribute('d', 'M6 6l12 12');
      await settle();
      expect(value.innerHTML).toBe(icon.innerHTML);
    },
  );

  test.each(late)(
    "a $name's value icon keeps its copy when the icon is emptied as its item leaves",
    async ({ markup }) => {
      const view = mount(
        combobox,
        { defaultValue: 'done', defaultOpen: true },
        markup.replace('<item-icon></item-icon>', `<item-icon>${svg}</item-icon>`),
      );
      mounts.push(view);
      await settle();
      const icon = defined(view.part('item-icon'), 'item-icon');
      const value = defined(view.part('value-icon'), 'value-icon');
      const copy = icon.innerHTML;
      expect(value.innerHTML).toBe(copy);
      view.api.setOpen(false);
      await settle();
      icon.replaceChildren();
      await settle();
      expect(value.innerHTML).toBe(copy);
    },
  );
});

describe('typeahead skips the icon', () => {
  test("typeahead skips the icon's text", async () => {
    const view = mount(
      combobox,
      { filter: 'startsWith' },
      '<root><input aria-label="Letter"></input><content><list><item value="alpha">Alpha</item><item value="beta"><item-icon>★</item-icon>Beta</item></list></content></root>',
    );
    mounts.push(view);
    defined(view.part('input'), 'input').focus();
    await view.type('b');
    await settle();
    expect(view.api.listbox.labelOf('beta')).toBe('Beta');
    expect(view.part('item', 'beta')?.hidden).toBe(false);
    expect(view.part('item', 'alpha')?.hidden).toBe(true);
  });
});

describe('item text', () => {
  test('marks what the text matched, and nothing once it matches nothing', async () => {
    const view = mount(
      combobox,
      { items: ['Alpha', 'Alto', 'Beta'] },
      '<root><input aria-label="Word"></input><content><list><item value="Alpha"><item-text write></item-text></item><item value="Beta"><item-text write></item-text></item></list></content></root>',
    );
    mounts.push(view);
    defined(view.part('input'), 'input').focus();
    await view.type('lp');
    await settle();
    const text = defined(view.part('item-text'), 'item-text');
    expect(text.textContent).toBe('Alpha');
    const marks = [...text.querySelectorAll('mark')];
    expect(marks.map(mark => mark.textContent)).toEqual(['lp']);
    expect(marks[0]?.hasAttribute('data-matched')).toBe(true);
    expect(text.hasAttribute('data-matched')).toBe(true);
  });

  test("an autocomplete's suggestion text is marked too", async () => {
    const view = mount(
      autocomplete,
      { items: ['Paris', 'Prague'] },
      '<root><input as="input" aria-label="City"></input><content><list><item value="Paris"><item-text write></item-text></item><item value="Prague"><item-text write></item-text></item></list></content></root>',
    );
    mounts.push(view);
    defined(view.part('input'), 'input').focus();
    await view.type('pr');
    await settle();
    const marks = [...view.container.querySelectorAll('mark')].map(mark => mark.textContent);
    expect(marks).toEqual(['Pr']);
  });

  test('state splits the given text where the query matched', () => {
    const instance = comboboxOf({ items: ['Alpha'] });
    instance.api.setQuery('ph');
    expect(
      slot(combobox, instance, 'item-text', { value: 'Alpha', text: 'Alpha' }).state(),
    ).toEqual({
      segments: [
        { text: 'Al', match: false },
        { text: 'ph', match: true },
        { text: 'a', match: false },
      ],
      matched: true,
    });
  });
});

describe('select all', () => {
  test('selects every item that matches and can be chosen, then clears them', () => {
    const instance = comboboxOf({ items: fruits, multiple: true });
    const { api } = instance;
    api.setOpen(true);
    api.internal.choose(selectAllKey());
    expect(instance.store.get().value).toEqual(['apple', 'banana', 'orange']);
    api.internal.choose(selectAllKey());
    expect(instance.store.get().value).toEqual([]);
  });

  test('covers only what the text matches, and keeps what else was selected', () => {
    const instance = comboboxOf({ items: fruits, multiple: true, defaultValue: ['apple'] });
    const { api } = instance;
    api.setOpen(true);
    api.setQuery('an');
    api.internal.choose(selectAllKey());
    expect(instance.store.get().value).toEqual(['apple', 'banana', 'orange']);
  });

  test('is indeterminate while some are selected, and disabled when choosing all would pass maxSelected', () => {
    const instance = comboboxOf({ items: fruits, multiple: true, defaultValue: ['banana'] });
    const state = () => slot(combobox, instance, 'select-all').state();
    expect(state()).toMatchObject({ checked: 'mixed' });
    instance.api.internal.choose(selectAllKey());
    expect(state()).toMatchObject({ checked: true });
    const limited = comboboxOf({ items: fruits, multiple: true, maxSelected: 2 });
    expect(slot(combobox, limited, 'select-all').state()).toMatchObject({ disabled: true });
    limited.api.internal.choose(selectAllKey());
    expect(limited.store.get().value).toEqual([]);
  });

  test('select-all acts on the filtered items only', async () => {
    const view = mount(
      combobox,
      { items: ['alpha', 'alto', 'beta'], multiple: true },
      '<root><input aria-label="Words"></input><content><list><select-all>Select all</select-all><item value="alpha">alpha</item><item value="alto">alto</item><item value="beta">beta</item></list></content></root>',
    );
    mounts.push(view);
    defined(view.part('input'), 'input').focus();
    await view.type('al');
    await settle();
    const option = defined(view.part('select-all'), 'select-all');
    expect(option.getAttribute('role')).toBe('option');
    expect(option.getAttribute('aria-checked')).toBe('false');
    await view.click(option);
    expect(view.state.value).toEqual(['alpha', 'alto']);
    expect(option.getAttribute('aria-checked')).toBe('true');
    view.api.setValue(['alpha']);
    const def = combobox.config.slots['select-all'];
    expect(
      def.state?.(view.state, { id: () => '', key: undefined, props: {}, api: view.api }),
    ).toEqual({ checked: 'mixed', disabled: false });
    expect(option.getAttribute('aria-checked')).toBe('mixed');
  });

  test('is absent without multiple', () => {
    expect(slot(combobox, comboboxOf({ items: fruits }), 'select-all').present()).toBe(false);
  });
});

describe('result announcements', () => {
  test('no results is announced once', async () => {
    const view = mount(
      combobox,
      { items: ['Apple', 'Banana'] },
      '<root><input aria-label="Fruit"></input><content><list></list></content></root>',
    );
    mounts.push(view);
    defined(view.part('input'), 'input').focus();
    await view.type('z');
    await new Promise(resolve => setTimeout(resolve, 600));
    await view.type('q');
    await new Promise(resolve => setTimeout(resolve, 600));
    expect(view.announced.filter(text => text === 'No results').length).toBe(1);
  });

  test('one polite announcement per result count change', async () => {
    const view = mount(
      combobox,
      { items: ['Apple', 'Apricot', 'Banana'] },
      '<root><input aria-label="Fruit"></input><content><list></list></content></root>',
    );
    mounts.push(view);
    defined(view.part('input'), 'input').focus();
    await view.type('ap');
    await new Promise(resolve => setTimeout(resolve, 600));
    expect(view.announced).toEqual(['2 results']);
  });
});
