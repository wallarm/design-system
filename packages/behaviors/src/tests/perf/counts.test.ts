// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Count gates for the most-used popups and lists, from upstream tests/specs/{menu,select,tooltip,
// popup-open}.counts.spec.ts. See budgets.ts for every bound and why it is what it is.
import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';

import {
  accordion,
  listbox,
  menu,
  popover,
  select,
  tabs,
  timeline,
  toolbar,
  tooltip,
  tree,
} from '../../index';
import { type Mounted, mount } from '../../testing/mount';
import { budgets } from './budgets';
import { type CallCounter, countCalls, overBudget, report, sizes } from './counts';

const items = (n: number) =>
  Array.from({ length: n }, (_, i) => `<item value="i${i}">Item ${i}</item>`).join('');
const list = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ value: `i${i}`, label: `Item ${i}` }));

let counter: CallCounter;
let view: Mounted<unknown, unknown> | undefined;

beforeEach(() => {
  counter = countCalls();
});
afterEach(() => {
  view?.unmount();
  view = undefined;
  counter.restore();
});

// Frames an idle open popup sits through, as a person reading it would.
async function idle(frames = 10) {
  for (let i = 0; i < frames; i++) await view?.settle();
}

async function arrowKeys(presses = 10) {
  counter.reset();
  for (let i = 0; i < presses; i++) await view?.keys('ArrowDown');
  return counter.read();
}

function gate(name: keyof typeof budgets, n: number, result: Record<string, number>) {
  report(name, n, result);
  expect(overBudget(result, budgets[name].counts, n), `See budgets.ts "${name}".`).toEqual([]);
}

describe('work per interaction in popups and lists', () => {
  for (const n of sizes) {
    it(`menu: arrow keys do no work that grows with the item count (n=${n})`, async () => {
      view = mount(
        menu,
        {},
        `<trigger>Actions</trigger><positioner><content>${items(n)}</content></positioner>`,
      );
      view.part('trigger')?.focus();
      await view.keys('Enter');
      await view.settle();
      expect(view.part('item', 'i0')?.hasAttribute('data-highlighted')).toBe(true);
      const result = await arrowKeys();
      expect(view.part('item', `i${Math.min(10, n - 1)}`)?.hasAttribute('data-highlighted')).toBe(
        true,
      );
      gate('menu.arrow-key', n, result);
    });

    it(`select: opening reads no layout that grows with the option count (n=${n})`, async () => {
      view = mount(
        select,
        { items: () => list(n) },
        `<root><trigger aria-label="Pick"><value-text placeholder="Pick"></value-text></trigger><positioner><content>${items(n)}</content></positioner></root>`,
      );
      view.part('trigger')?.focus();
      counter.reset();
      await view.keys('Enter');
      await view.settle();
      expect(view.part('content')?.getAttribute('data-state')).toBe('open');
      gate('select.open', n, counter.read());
    });

    it(`select: arrow keys do no work that grows with the option count (n=${n})`, async () => {
      view = mount(
        select,
        { items: () => list(n) },
        `<root><trigger aria-label="Pick"><value-text placeholder="Pick"></value-text></trigger><positioner><content>${items(n)}</content></positioner></root>`,
      );
      view.part('trigger')?.focus();
      await view.keys('Enter');
      await view.settle();
      gate('select.arrow-key', n, await arrowKeys());
    });

    it(`listbox: moving the highlight does no work that grows with the option count (n=${n})`, async () => {
      view = mount(listbox, { items: list(n) }, `<root aria-label="Items">${items(n)}</root>`);
      await view.keys('Tab');
      await view.settle();
      const result = await arrowKeys();
      expect(document.activeElement?.textContent).toBe(`Item ${Math.min(10, n - 1)}`);
      gate('listbox.arrow-key', n, result);
    });
  }

  it('popover: opening positions once, and an idle open popover reads no layout', async () => {
    view = mount(
      popover,
      {},
      '<trigger>Share</trigger><positioner><content aria-label="Share">Link</content></positioner>',
    );
    counter.reset();
    await view.click('trigger');
    await view.settle();
    expect(view.part('content')?.getAttribute('data-state')).toBe('open');
    gate('popover.open', 1, counter.read());
    counter.reset();
    await idle();
    gate('popup.idle', 1, counter.read());
  });

  it('tooltip: focus opens and positions it once, and an idle open tooltip reads no layout', async () => {
    view = mount(
      tooltip,
      {},
      '<trigger>Save</trigger><positioner><content>Saves the file</content></positioner>',
    );
    counter.reset();
    // Keyboard focus opens it at once; a script `focus()` doesn't.
    await view.keys('Tab');
    await view.settle();
    expect(view.part('content')?.getAttribute('data-state')).toBe('open');
    gate('tooltip.focus', 1, counter.read());
    counter.reset();
    await idle();
    gate('popup.idle', 1, counter.read());
  });
});

// Roving focus, accordions and trees, from upstream tests/specs/{tabs,toolbar,timeline,accordion,
// tree}.counts.spec.ts. Mounting counts from a reset just before `mount`.
describe('work per interaction in roving lists, accordions and trees', () => {
  const range = (n: number, part: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => part(i + 1)).join('');

  async function arrows(key: string, presses = 10) {
    counter.reset();
    for (let i = 0; i < presses; i++) await view?.keys(key);
    return counter.read();
  }

  for (const n of sizes) {
    it(`tabs: arrow keys do no work that grows with the tab count (n=${n})`, async () => {
      view = mount(
        tabs,
        { defaultValue: 't1' },
        `<root><list aria-label="Tabs">${range(n, i => `<trigger value="t${i}">Tab ${i}</trigger>`)}</list>${range(n, i => `<content value="t${i}">Panel ${i}</content>`)}</root>`,
      );
      await view.keys('Tab');
      // The first switch sets the activation direction, which every tab and panel shows.
      await view.keys('ArrowRight');
      await view.settle();
      const result = await arrows('ArrowRight');
      expect(document.activeElement?.textContent).toBe(`Tab ${(11 % n) + 1}`);
      gate('tabs.arrow-key', n, result);
    });

    it(`toolbar: arrow keys do no work that grows with the item count (n=${n})`, async () => {
      view = mount(
        toolbar,
        {},
        `<root aria-label="Tools">${range(n, i => `<item value="b${i}">Button ${i}</item>`)}</root>`,
      );
      await view.keys('Tab');
      await view.settle();
      const result = await arrows('ArrowRight');
      expect(document.activeElement?.textContent).toBe(`Button ${(10 % n) + 1}`);
      gate('toolbar.arrow-key', n, result);
    });

    it(`timeline: arrow keys do no work that grows with the event count (n=${n})`, async () => {
      view = mount(
        timeline,
        {},
        `<root aria-label="History">${range(n, i => `<item value="e${i}"><title>Event ${i}</title></item>`)}</root>`,
      );
      await view.keys('Tab');
      await view.settle();
      const result = await arrows('ArrowDown');
      expect(document.activeElement?.textContent).toBe(`Event ${(10 % n) + 1}`);
      gate('timeline.arrow-key', n, result);
    });

    it(`accordion: mounting puts the items in order once, and opening one does no work that grows (n=${n})`, async () => {
      counter.reset();
      view = mount(
        accordion,
        {},
        `<root>${range(n, i => `<item value="q${i}"><heading><trigger value="q${i}">Question ${i}</trigger></heading><content value="q${i}">Answer ${i}</content></item>`)}</root>`,
      );
      await view.settle();
      gate('accordion.mount', n, counter.read());
      counter.reset();
      await view.click(`trigger:q${n}`);
      await view.settle();
      expect(view.part('trigger', `q${n}`)?.getAttribute('aria-expanded')).toBe('true');
      gate('accordion.toggle', n, counter.read());
    });

    it(`tree: mounting puts each folder's items in order once, and expanding one does no work that grows (n=${n})`, async () => {
      counter.reset();
      view = mount(
        tree,
        {},
        `<root aria-label="Files">${range(n, i => `<item value="f${i}" branch><row value="f${i}" branch>Folder ${i}</row><group value="f${i}" branch><item value="f${i}a" parent="f${i}"><row value="f${i}a">File ${i}a</row></item><item value="f${i}b" parent="f${i}"><row value="f${i}b">File ${i}b</row></item></group></item>`)}</root>`,
      );
      await view.settle();
      gate('tree.mount', n, counter.read());
      counter.reset();
      await view.click(`row:f${n}`);
      await view.settle();
      expect(view.part('item', `f${n}`)?.getAttribute('aria-expanded')).toBe('true');
      gate('tree.expand', n, counter.read());
    });
  }
});

it('flags a count over its bound: a fixed one at any size, a per-item or per-pair one past its share', () => {
  const budget = { a: 2, b: { base: 1, perItem: 2 }, c: { perPair: 0.5 } };
  expect(overBudget({ a: 2, b: 21, c: 50 }, budget, 10)).toEqual([]);
  expect(overBudget({ a: 3, b: 22, c: 51 }, budget, 10)).toEqual([
    'a: 3 > 2',
    'b: 22 > 21',
    'c: 51 > 50',
  ]);
});
