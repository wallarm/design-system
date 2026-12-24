// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { createStore } from '../kernel/store';
import {
  createListboxEngine,
  itemKey,
  type ListboxEngineConfig,
  noFiltering,
  revealInWindow,
} from './listboxEngine';
import { createFilteredListbox } from './listboxFilter';
import type { ListData } from './listData';

const tick = () => new Promise<void>(resolve => queueMicrotask(resolve));

function setup(options: Partial<ListboxEngineConfig> = {}) {
  const store = createStore<{ highlighted: string | null }>({ highlighted: null });
  const listbox = createFilteredListbox({
    store,
    focus: 'virtual',
    items: () => undefined,
    toKey: value => itemKey(value),
    filter: () => 'contains',
    query: () => '',
    loop: () => false,
    active: () => true,
    ...options,
  });
  return { store, listbox };
}

const itemEl = (text: string) => {
  const el = document.createElement('div');
  el.textContent = text;
  document.body.append(el);
  return el;
};

afterEach(() => {
  document.body.replaceChildren();
});

describe('listbox engine, UI SDK 64223f12 fixes', () => {
  it('a step past the end skips a disabled last option', () => {
    const { store, listbox } = setup({
      items: () => [
        { value: 'a', label: 'A', disabled: true },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C' },
        { value: 'd', label: 'D', disabled: true },
      ],
      skipDisabled: true,
    });
    store.set({ highlighted: 'd' });
    listbox.move(1);
    expect(store.get().highlighted).toBe('d');
    listbox.move(10);
    expect(store.get().highlighted).toBe('d');
    listbox.move(-1);
    expect(store.get().highlighted).toBe('c');
    listbox.move(1);
    expect(store.get().highlighted).toBe('c');
    store.set({ highlighted: 'a' });
    listbox.move(-1);
    expect(store.get().highlighted).toBe('a');
    listbox.move(-10);
    expect(store.get().highlighted).toBe('a');
  });

  it('a data item is disabled by its own prop', () => {
    const { store, listbox } = setup({ items: () => ['a', 'b', 'c'], skipDisabled: true });
    listbox.register('b', itemEl('b'), () => ({ value: 'b', disabled: true }));
    expect(listbox.find('b')?.disabled).toBe(true);
    expect(listbox.isItemDisabled('b')).toBe(true);
    store.set({ highlighted: 'a' });
    expect(listbox.stepKey(1)).toBe('c');
  });

  it('onHighlight hears null when the highlighted item leaves', async () => {
    const onHighlight = rs.fn();
    const { store, listbox } = setup({ onHighlight });
    const unregister = listbox.register('apple', itemEl('Apple'), () => ({ value: 'apple' }));
    listbox.register('banana', itemEl('Banana'), () => ({ value: 'banana' }));
    await tick();
    listbox.highlight('apple');
    expect(onHighlight).toHaveBeenLastCalledWith('apple', 0, undefined);
    unregister();
    await tick();
    expect(store.get().highlighted).toBe(null);
    expect(onHighlight).toHaveBeenLastCalledWith(null, -1);
  });

  it('page keys stop at the ends while arrows wrap', () => {
    const items = Array.from({ length: 12 }, (_, index) => `item ${index}`);
    const { store, listbox } = setup({ items: () => items, loop: () => true });
    store.set({ highlighted: 'item 10' });
    expect(listbox.stepKey(10)).toBe('item 11');
    store.set({ highlighted: 'item 11' });
    expect(listbox.stepKey(10)).toBe('item 11');
    expect(listbox.stepKey(1)).toBe('item 0');
    store.set({ highlighted: 'item 0' });
    expect(listbox.stepKey(-10)).toBe('item 0');
    expect(listbox.stepKey(-1)).toBe('item 11');
  });

  it("rendered items that don't match hide", () => {
    const { listbox } = setup({ items: () => ['apple', 'banana'], query: () => 'ban' });
    expect(listbox.matches('apple', { value: 'apple' })).toBe(false);
    expect(listbox.matches('banana', { value: 'banana' })).toBe(true);
    // An item the app renders beside the data, like a footer action, is not the data's to hide.
    expect(listbox.matches('extra', { value: 'extra' })).toBe(true);
    expect(listbox.listing()).toEqual({ apple: '-' });
  });
});

describe('listbox engine, ours', () => {
  it('noFiltering keeps every item for any query', () => {
    const store = createStore<{ highlighted: string | null }>({ highlighted: null });
    const listbox = createListboxEngine(
      {
        store,
        focus: 'virtual',
        items: () => ['apple', 'banana'],
        toKey: value => itemKey(value),
        filter: () => 'contains',
        query: () => 'zzz',
        loop: () => false,
        active: () => true,
      },
      noFiltering,
    );
    expect(listbox.entries().map(entry => entry.key)).toEqual(['apple', 'banana']);
    expect(listbox.matches('apple', { value: 'apple' })).toBe(true);
  });

  it('nested groups flatten to their items', () => {
    const items: ListData = [
      { type: 'group', items: ['a', { type: 'separator' }, { type: 'group', items: ['b'] }] },
    ];
    const { listbox } = setup({ items: () => items });
    expect(listbox.entries().map(entry => entry.key)).toEqual(['a', 'b']);
    expect(listbox.entries().map(entry => entry.group)).toEqual(['group-0', 'group-0-2']);
  });

  it('nested groups filter and rank like the top level', () => {
    const items: ListData = [
      {
        type: 'group',
        label: 'Fruit',
        items: ['apple', { type: 'group', items: ['pear', 'peach'] }],
      },
      'plum',
    ];
    const { listbox } = setup({ items: () => items, query: () => 'pea' });
    expect(listbox.entries().map(entry => entry.key)).toEqual(['pear', 'peach']);
    expect(listbox.visibleData()?.list).toEqual([
      { type: 'group', label: 'Fruit', items: [{ type: 'group', items: ['pear', 'peach'] }] },
    ]);
    const ranked = setup({
      items: () => items,
      query: () => 'p',
      rank: () => true,
      filter: () => (item, query) => (item.label.startsWith(query) ? item.label.length : 0),
    }).listbox;
    expect(ranked.entries().map(entry => entry.key)).toEqual(['peach', 'pear', 'plum']);
  });

  it('a typeaheadTimeout of 350 starts a new search after 400 ms', () => {
    rs.useFakeTimers();
    try {
      const items = () => ['banana', 'berry', 'eel'];
      const { listbox } = setup({ items, typeaheadTimeout: 350 });
      expect(listbox.search('b', null)?.key).toBe('banana');
      rs.advanceTimersByTime(400);
      expect(listbox.search('e', 'banana')?.key).toBe('eel');
      // The default window (500 ms) would still be building "be".
      const slow = setup({ items }).listbox;
      expect(slow.search('b', null)?.key).toBe('banana');
      rs.advanceTimersByTime(400);
      expect(slow.search('e', 'banana')?.key).toBe('berry');
    } finally {
      rs.useRealTimers();
    }
  });

  it('firstEnabled is undefined for an empty list', () => {
    expect(setup({ items: () => [] }).listbox.firstEnabled()).toBeUndefined();
    expect(setup().listbox.firstEnabled()).toBeUndefined();
  });
});

// From packages/core/test/list-reveal.test.ts (7ea4e500).
describe('revealInWindow', () => {
  afterEach(() => {
    rs.unstubAllGlobals();
  });

  // A list whose third item sits below a 100px window.
  function belowTheWindow() {
    rs.stubGlobal('innerHeight', 100);
    const field = document.body.appendChild(document.createElement('input'));
    const elsewhere = document.body.appendChild(document.createElement('button'));
    const root = document.body.appendChild(document.createElement('div'));
    root.id = 'palette-list';
    const item = root.appendChild(document.createElement('div'));
    item.getBoundingClientRect = () => new DOMRect(0, 400, 100, 20);
    const scrolled = rs.fn();
    item.scrollIntoView = scrolled;
    return { field, elsewhere, root, item, scrolled };
  }

  it('leaves the page alone while focus is outside the list', () => {
    const { elsewhere, root, item, scrolled } = belowTheWindow();
    elsewhere.focus();
    revealInWindow(item, root);
    expect(scrolled).not.toHaveBeenCalled();
  });

  it('follows an item while focus is on the field that controls the list', () => {
    const { field, root, item, scrolled } = belowTheWindow();
    field.setAttribute('aria-controls', 'palette-list');
    field.focus();
    revealInWindow(item, root);
    expect(scrolled).toHaveBeenCalledOnce();
  });
});
