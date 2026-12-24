// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A focused option a virtualized list scrolls out drops focus to the page. It
// takes focus back when it renders again only while the person stays put.
import { afterEach, expect, rs, test } from '@rstest/core';

import { createStore } from '../kernel/store';
import { itemKey } from './listboxEngine';
import { createFilteredListbox } from './listboxFilter';
import type { ListData } from './listData';

afterEach(() => document.body.replaceChildren());

const settle = () => new Promise(resolve => setTimeout(resolve));

const fruits: ListData = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
];

function list() {
  const store = createStore<{ highlighted: string | null }>({ highlighted: null });
  const cleanups: (() => void)[] = [];
  const listbox = createFilteredListbox({
    store,
    onDestroy: cleanup => cleanups.push(cleanup),
    focus: 'real',
    items: () => fruits,
    toKey: value => itemKey(value),
    filter: () => 'contains',
    query: () => '',
    loop: () => true,
    active: () => true,
  });
  const render = (value: string) => {
    const el = document.body.appendChild(document.createElement('div'));
    el.tabIndex = -1;
    el.dataset.testid = `option-${value}`;
    const leave = listbox.register(itemKey(value), el, () => ({ label: value, value }));
    return { el, leave };
  };
  const destroy = () => {
    for (const cleanup of cleanups) cleanup();
  };
  return { store, listbox, render, destroy };
}

async function scrollOut() {
  const { store, listbox, render, destroy } = list();
  const row = render('banana');
  listbox.highlight(itemKey('banana'));
  row.el.focus();
  row.el.remove();
  row.leave();
  await settle();
  return { store, render, destroy };
}

test('a focused option scrolled out takes focus back when it renders again', async () => {
  const { store, render } = await scrollOut();
  expect(store.get().highlighted).toBe(itemKey('banana'));
  render('banana');
  await settle();
  expect(document.activeElement).toBe(document.querySelector('[data-testid="option-banana"]'));
});

test('a press on the page after the option scrolled out gives its focus up', async () => {
  const { store, render } = await scrollOut();
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  expect(store.get().highlighted).toBe(null);
  render('banana');
  await settle();
  expect(document.activeElement).toBe(document.body);
});

test('a key pressed on the page after the option scrolled out gives its focus up', async () => {
  const { render } = await scrollOut();
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
  render('banana');
  await settle();
  expect(document.activeElement).toBe(document.body);
});

test('focus going to a field after the option scrolled out keeps it there', async () => {
  const { render } = await scrollOut();
  const search = document.body.appendChild(document.createElement('input'));
  search.focus();
  render('banana');
  await settle();
  expect(document.activeElement).toBe(search);
});

test('a listbox destroyed while a scrolled-out option waits stops listening', async () => {
  const { destroy } = await scrollOut();
  const removed = rs.spyOn(document, 'removeEventListener');
  destroy();
  expect(removed).toHaveBeenCalledWith('focusin', expect.any(Function), true);
  removed.mockRestore();
});

// 4dd7b1de.
test('a listbox unmounted with a focused option waits for nothing', async () => {
  const { listbox, render, destroy } = list();
  const row = render('banana');
  listbox.highlight(itemKey('banana'));
  row.el.focus();
  const added = rs.spyOn(document, 'addEventListener');
  destroy();
  row.el.remove();
  row.leave();
  await settle();
  expect(added).not.toHaveBeenCalledWith('focusin', expect.any(Function), true);
  added.mockRestore();
});
