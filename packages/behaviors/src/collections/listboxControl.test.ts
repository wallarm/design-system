// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From upstream's list-named-by-field (with d75b312e's case) and labels-locale tests. Ours: our
// command keeps its own list naming, so the field-name cases run on autocomplete, combobox and a
// stub primitive built from `bindFieldName` and `listName`; the list control cases drive
// `createListControl` through a stub primitive.
import { afterEach, describe, expect, it, onTestFinished } from '@rstest/core';

import { definePrimitive } from '../kernel/definePrimitive';
import { autocomplete } from '../primitives/autocomplete/autocompletePrimitive';
import { combobox } from '../primitives/combobox/comboboxPrimitive';
import { mount } from '../testing/mount';
import { defined } from '../tests/dom';
import { bindFieldName, type FieldName, listName } from './fieldName';
import {
  createListControl,
  initialListControlState,
  type ListControlOptions,
  type ListControlState,
  syncListControlState,
} from './listboxControl';
import { formatLabels } from './listboxValue';

const mounts: { unmount: () => void }[] = [];
afterEach(() => {
  for (const mounted of mounts.splice(0)) mounted.unmount();
  document.body.replaceChildren();
});

// A field and its list, named by `fieldName` the way combobox and autocomplete name theirs.
const namedField = definePrimitive({
  name: 'namedField',
  state: (): { labeled: boolean; fieldName: FieldName } => ({ labeled: false, fieldName: null }),
  api: () => ({}),
  slots: {
    root: {},
    input: {
      bind: (el, { id, store }) => bindFieldName(el, store, id('label')),
    },
    list: {
      role: 'listbox',
      attrs: (state, view) => ({ id: view.id('list'), ...listName(state, view.id) }),
    },
  },
});

const views = {
  autocomplete: (input: string) =>
    mount(
      autocomplete,
      { items: ['Astro', 'Next.js'], defaultOpen: true },
      `<root>${input}<content><list></list></content></root>`,
    ),
  combobox: (input: string) =>
    mount(
      combobox,
      { items: ['Astro', 'Next.js'], defaultOpen: true },
      `<root>${input}<content><list></list></content></root>`,
    ),
  'stub field': (input: string) => mount(namedField, {}, `<root>${input}<list></list></root>`),
};

describe('a list named by its field', () => {
  for (const [name, view] of Object.entries(views)) {
    it(`a ${name} list takes its field's aria-label, not the text typed in it`, async () => {
      const mounted = view('<input aria-label="Framework">');
      mounts.push(mounted);
      await Promise.resolve();
      const list = defined(mounted.part('list'), 'list');
      expect(list.getAttribute('aria-label')).toBe('Framework');
      expect(list.hasAttribute('aria-labelledby')).toBe(false);
    });

    it(`a ${name} list takes the ids that name its field`, async () => {
      const heading = document.body.appendChild(document.createElement('h2'));
      heading.id = 'framework-heading';
      const mounted = view('<input aria-labelledby="framework-heading">');
      mounts.push(mounted);
      await Promise.resolve();
      expect(mounted.part('list')?.getAttribute('aria-labelledby')).toBe('framework-heading');
    });

    it(`a ${name} list follows its field's name when it changes`, async () => {
      const mounted = view('<input aria-label="Framework" aria-labelledby="field-label">');
      mounts.push(mounted);
      await Promise.resolve();
      const input = defined(mounted.part('input'), 'input');
      input.removeAttribute('aria-labelledby');
      await new Promise(resolve => setTimeout(resolve, 0));
      const list = defined(mounted.part('list'), 'list');
      expect(list.getAttribute('aria-label')).toBe('Framework');
      expect(list.hasAttribute('aria-labelledby')).toBe(false);
      input.setAttribute('aria-label', 'Stack');
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(list.getAttribute('aria-label')).toBe('Stack');
    });
  }
});

type PickerOptions = ListControlOptions & { maxSelected?: number };

// A list control with nothing on top, for its engine, value and active descendant.
const picker = definePrimitive({
  name: 'picker',
  state: (options: PickerOptions): ListControlState => initialListControlState(options),
  sync: (options: PickerOptions) => syncListControlState(options),
  api: ctx => {
    const elements = new Map<string, HTMLElement>();
    const control = createListControl<PickerOptions, ListControlState, string>(ctx, {
      focus: 'virtual',
      filter: () => 'contains',
      query: () => ctx.store.get().query,
      contentElement: () => undefined,
      element: slot => elements.get(slot),
      blocked: (entry, selection) => {
        const { maxSelected } = ctx.options();
        return (
          !entry.pinned &&
          ctx.store.get().multiple &&
          maxSelected !== undefined &&
          selection.values().length >= maxSelected &&
          !selection.isSelected(entry.key, entry.value)
        );
      },
    });
    return { ...control.internal, setValue: control.setValue };
  },
  slots: { root: {} },
});

describe('createListControl', () => {
  it('activeDescendant names a highlighted item only once its element is connected', () => {
    const mounted = mount(picker, { defaultOpen: true }, '<root></root>');
    mounts.push(mounted);
    const { api } = mounted;
    api.store.set({ highlighted: 'a' });
    expect(api.activeDescendant(mounted.state)).toBeUndefined();
    const el = document.createElement('div');
    const unregister = api.listbox.register('a', el, () => ({ value: 'a', label: 'A' }));
    expect(api.activeDescendant(mounted.state)).toBeUndefined();
    mounted.container.append(el);
    expect(api.activeDescendant(mounted.state)).toMatch(/-item-a$/);
    unregister();
  });

  it('a value selection keeps at most maxSelected', () => {
    const mounted = mount(
      picker,
      { multiple: true, defaultValue: ['a', 'b'], items: ['a', 'b', 'c'], maxSelected: 2 },
      '<root></root>',
    );
    mounts.push(mounted);
    const { listbox, selection } = mounted.api;
    const entry = (key: string) => listbox.entries().find(item => item.key === key);
    expect(selection.keys()).toEqual(['a', 'b']);
    expect(listbox.disabled(defined(entry('c'), 'c'))).toBe(true);
    expect(listbox.disabled(defined(entry('a'), 'a'))).toBe(false);
    expect(mounted.api.setValue(selection.toggled('a', 'a'))).toBe(true);
    expect(selection.keys()).toEqual(['b']);
    expect(listbox.disabled(defined(entry('c'), 'c'))).toBe(false);
  });
});

describe('formatLabels', () => {
  it('formatLabels shows maxLabels and a count', () => {
    expect(formatLabels(['Apple', 'Banana'])).toBe('Apple, Banana');
    expect(formatLabels(['Apple', 'Banana'], { maxLabels: 2 })).toBe('Apple and Banana');
    expect(formatLabels(['Apple', 'Banana', 'Orange', 'Pear'], { maxLabels: 1 })).toBe(
      'Apple and 3 more',
    );
  });

  it('the default count, which is English, joins in English on a page in another language', () => {
    document.documentElement.lang = 'es';
    onTestFinished(() => document.documentElement.removeAttribute('lang'));
    expect(formatLabels(['Apple', 'Banana', 'Orange', 'Pear'], { maxLabels: 2 })).toBe(
      'Apple, Banana, and 2 more',
    );
    expect(
      formatLabels(
        ['Apple', 'Banana', 'Pear'],
        { maxLabels: 2, getMoreLabel: n => `${n} más` },
        'es',
      ),
    ).toBe('Apple, Banana y 1 más');
  });
});
