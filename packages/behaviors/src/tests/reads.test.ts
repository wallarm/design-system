// The contract of `SlotDefinition.reads` (C21): a part keeps its last attributes while the string is
// the same, so one string must never stand for two results. `mount` computes every attribute, so
// this compares what `reads` promises with what `attrs` and `present` really give.
import { afterEach, describe, expect, it } from '@rstest/core';
import * as behaviors from '../index';
import type { Primitive } from '../kernel/definePrimitive';
import type { SlotDefinition } from '../kernel/types';
import { fixture, type PrimitiveFixture } from '../testing/fixture';
import { FIXTURES } from './fixtures';

type Slot = SlotDefinition<unknown, unknown>;
type AnyPrimitive = Primitive<unknown, unknown, unknown, Record<string, Slot>>;

const LETTERS = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
  { value: 'c', label: 'C' },
];
const FEWER = [{ value: 'a', label: 'A', disabled: true }, LETTERS[1]];
const FOLDERS = [
  { value: 'a', label: 'A', children: [{ value: 'b', label: 'B' }] },
  { value: 'c', label: 'C', disabled: true },
];

// Lists with options placed by index, nested, hidden by a query or loaded late, which the smallest
// markup in `FIXTURES` leaves out.
const options = (more = '') =>
  LETTERS.map(({ value, label }, index) => {
    return `<item value="${value}" index="${index}"${more}>${label}</item>`;
  }).join('');
const MORE: Record<string, PrimitiveFixture> = {
  listbox: fixture(
    behaviors.listbox,
    { items: LETTERS },
    `<root aria-label="Letters">${options()}</root>`,
  ),
  combobox: fixture(
    behaviors.combobox,
    { defaultOpen: true, multiple: true, maxSelected: 1 },
    `<root><input aria-label="Letter"></input><content><list>${options()}</list></content></root>`,
  ),
  autocomplete: fixture(
    behaviors.autocomplete,
    { defaultOpen: true },
    `<root><input aria-label="Letter"></input><content><list>${options()}</list></content></root>`,
  ),
  menu: fixture(
    behaviors.menu,
    { defaultOpen: true },
    '<positioner><content aria-label="Letters"><item value="a" shortcut="Mod+A">A</item><checkbox-item value="b" checked>B</checkbox-item><radio-item value="c">C</radio-item></content></positioner>',
  ),
  select: fixture(
    behaviors.select,
    { defaultOpen: true, items: () => LETTERS },
    `<root><trigger aria-label="Letter"></trigger><positioner><content>${options()}</content></positioner></root>`,
  ),
  'select levels': fixture(
    behaviors.select,
    {
      defaultOpen: true,
      items: () => [
        { value: 'a', label: 'A', lazy: true },
        { value: 'c', label: 'C' },
      ],
      loadChildren: () => new Promise(() => undefined),
    },
    `<root><trigger aria-label="Letter"></trigger><positioner><content><level parent="a">${options(' level="a"')}</level></content></positioner></root>`,
  ),
  tree: fixture(
    behaviors.tree,
    { items: FOLDERS, selectable: true, defaultExpanded: ['a'] },
    '<root aria-label="Letters"><item value="a"><row value="a">A</row></item><item value="b"><row value="b">B</row></item><item value="c"><row value="c">C</row></item></root>',
  ),
};

const KEYS = ['ArrowDown', 'ArrowDown', 'ArrowUp', 'End', 'ArrowRight', 'Home', 'Enter', 'Space'];
const CHANGES: Record<string, unknown>[] = [
  { disabled: true },
  { disabled: false },
  { multiple: true },
  { status: 'loading' },
  { status: 'idle' },
];
/** Each list's other items, as it takes them. */
const ITEMS: Record<string, Record<string, unknown>[]> = {
  listbox: [{ items: FEWER }, { items: LETTERS }],
  select: [{ items: () => FEWER }, { items: () => LETTERS }],
  combobox: [{ items: FEWER }, { items: undefined }, { query: 'b' }, { query: '' }],
  autocomplete: [{ items: FEWER }, { items: undefined }, { value: 'b' }, { value: '' }],
  // One thing about the first folder changes at a time: disabled, a leaf, the number of rows;
  // then nothing can be selected.
  'tree-view': [
    { items: FOLDERS, expanded: ['a'] },
    { items: [{ ...FOLDERS[0], disabled: true }, FOLDERS[1]] },
    { items: [{ value: 'a', label: 'A' }, FOLDERS[1]] },
    { items: [...FOLDERS, { value: 'd', label: 'D' }] },
    { selectable: false },
  ],
};

const restores: (() => void)[] = [];
afterEach(() => {
  for (const restore of restores.splice(0)) restore();
});

/**
 * Notes what each part of `primitive` gave for each `reads` string: the strings that gave two
 * results, and the slots with a part whose string changed.
 */
function watchReads(primitive: AnyPrimitive) {
  const changed = new Set<string>();
  const broken: unknown[] = [];
  for (const [slot, def] of Object.entries(primitive.config.slots)) {
    const { attrs, reads } = def;
    if (!attrs || !reads) continue;
    // `mount` gives each part one props object for good.
    const parts = new Map<unknown, Map<string, string>>();
    def.attrs = (state, view) => {
      const given = attrs.call(def, state, view);
      const result = JSON.stringify([def.present?.(state, view) ?? true, given]);
      const string = reads.call(def, state, view);
      const seen = parts.get(view.props) ?? new Map<string, string>();
      parts.set(view.props, seen);
      const before = seen.get(string);
      if (before !== undefined && before !== result)
        broken.push({ slot, key: view.key, reads: string, before, result });
      seen.set(string, result);
      if (seen.size > 1) changed.add(slot);
      return given;
    };
    restores.push(() => {
      def.attrs = attrs;
    });
  }
  return { changed, broken };
}

const primitives = behaviors as unknown as Record<string, AnyPrimitive>;
const primitiveOf = (name: string) => primitives[name.split(' ')[0] as string] as AnyPrimitive;
const cases = [...Object.entries(FIXTURES), ...Object.entries(MORE)].filter(([name]) =>
  Object.values(primitiveOf(name).config.slots).some(slot => slot.reads),
);

async function drive({ name, keys, mount }: PrimitiveFixture) {
  const view = mount();
  try {
    await view.keys('Tab');
    // A menu's and a select's keys go to their content.
    view.part('content')?.focus();
    await view.keys(...KEYS, ...keys);
    for (const change of [...CHANGES, ...(ITEMS[name] ?? [])]) {
      view.rerender(change);
      await view.keys(...KEYS.slice(0, 2));
    }
  } finally {
    view.unmount();
  }
}

describe('reads', () => {
  it.each(cases)('%s: one reads string never stands for two results', async (name, entry) => {
    const { changed, broken } = watchReads(primitiveOf(name));
    await drive(entry);
    expect(broken).toEqual([]);
    // Its options really changed while they were watched.
    if (entry === MORE[name]) expect(changed).toContain('item');
  });
});
