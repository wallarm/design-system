// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The testing kit, driving real primitives the way its docs show: from markup,
// with a person's keys and pointer. From upstream's testing-kit (its mount and
// input cases; checkServer/checkDirection are Task 6), testing-settle,
// mount-announcements and mounted-open-focus tests. Ours: tabs' `tab`/`panel`
// slots are `trigger`/`content`, a panel stays in the page `hidden`, and
// upstream's `onDestroy` is our `onConnect` cleanup.
// Port map, skipped (R292, no such primitive here): `a playlist reorders from
// the keyboard and announces it` and `a playlist reorders by a drag past the
// threshold` (sortable); a drag of a plain part stands in for the second.
// Skipped, dialog behavior ours doesn't have (DS parity, not the kit): `a
// dialog with no title is named by its trigger once mounted…` and `a dialog
// removed along with the row whose menu opened it moves focus to the next row`.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { AGENT_ACTION_EVENT, createAgent } from '../agent';
import { offPage } from '../agent/registry';
import { announce } from '../behaviors/platform/announce';
import { definePrimitive } from '../kernel/definePrimitive';
import { checkbox } from '../primitives/checkbox/checkboxPrimitive';
import { dialog } from '../primitives/dialog/dialogPrimitive';
import { menu } from '../primitives/menu/menuPrimitive';
import { radioGroup } from '../primitives/radioGroup/radioGroupPrimitive';
import { slider } from '../primitives/slider/sliderPrimitive';
import { tabs } from '../primitives/tabs/tabsPrimitive';
import { defined } from '../tests/dom';
import { nativeKey, settle } from './input';
import { mount } from './mount';
import { partAttrs, partPresent, partState } from './parts';

const mounts: { unmount: () => void }[] = [];
afterEach(() => {
  for (const view of mounts.splice(0)) view.unmount();
  document.body.replaceChildren();
  offPage.clear();
});
// A macrotask fake timers don't hold back: Node's own, saved before any test fakes them.
const setImmediateReal = globalThis.setImmediate;
const kept = <T extends { unmount: () => void }>(view: T) => {
  mounts.push(view);
  return view;
};

const wait = () => new Promise(resolve => setTimeout(resolve, 20));

describe('mount and input', () => {
  it("a part's value keys it, declared with slotProps or not, as in React", () => {
    const probe = definePrimitive({
      name: 'probe',
      state: () => ({}),
      api: () => ({}),
      slots: { root: {}, item: {} },
    });
    const view = mount(
      probe,
      {},
      '<root><item value="a"></item><item value="b" data-testid="b"></item></root>',
    );
    try {
      expect(view.part('item', 'b')).toBe(view.container.querySelector('[data-testid="b"]'));
    } finally {
      view.unmount();
    }
  });

  // Ours: markup tags are lower case, so a slot named in camel case is its kebab tag.
  it('a slot named in camel case is written as its kebab tag', () => {
    const probe = definePrimitive({
      name: 'probe',
      state: () => ({}),
      api: () => ({}),
      slots: { root: {}, columnHeader: {} },
    });
    const view = mount(probe, {}, '<root><column-header value="a">A</column-header></root>');
    try {
      expect(view.part('columnHeader', 'a')?.getAttribute('data-slot')).toBe('probe-column-header');
    } finally {
      view.unmount();
    }
  });

  // Ours: a setup file's stub, like `() => []` for createAutoScroll, doesn't hide mount's boxes.
  it('hit tests its parts over a stub a setup file left', () => {
    const doc: { elementsFromPoint?: unknown } = document;
    doc.elementsFromPoint = () => [];
    const probe = definePrimitive({
      name: 'probe',
      state: () => ({}),
      api: () => ({}),
      slots: { root: {}, item: {} },
    });
    const view = mount(probe, {}, '<root><item value="a">A</item></root>');
    try {
      expect(document.elementsFromPoint(10, 10)).toContain(view.part('item', 'a'));
    } finally {
      view.unmount();
      delete doc.elementsFromPoint;
    }
  });

  it('parts bind children first, then their parent, as React parts do', () => {
    const order: string[] = [];
    const probe = definePrimitive({
      name: 'probe',
      state: () => ({}),
      api: () => ({}),
      slots: {
        root: {
          bind: () => {
            order.push('root');
          },
        },
        item: {
          bind: () => {
            order.push('item');
          },
        },
      },
    });
    const view = mount(probe, {}, '<root><item></item><item></item></root>');
    view.unmount();
    expect(order).toEqual(['item', 'item', 'root']);
  });

  it("tabs move with the arrow keys, as a person's keyboard changes", async () => {
    const view = kept(
      mount(
        tabs,
        { defaultValue: 'a' },
        `<root>
          <list aria-label="Settings">
            <trigger value="a">Account</trigger>
            <trigger value="b">Password</trigger>
          </list>
          <content value="a">Account panel</content>
          <content value="b">Password panel</content>
        </root>`,
      ),
    );
    await view.keys('Tab');
    expect(document.activeElement).toBe(view.part('trigger', 'a'));
    await view.keys('ArrowRight');
    expect(view.state.value).toBe('b');
    expect(view.changes.at(-1)).toMatchObject({
      key: 'value',
      value: 'b',
      reason: 'list-navigation',
      source: 'keyboard',
    });
    expect(view.part('content', 'b')?.hidden).toBe(false);
    expect(view.part('content', 'a')?.hidden).toBe(true);
  });

  it('a click selects with the mouse as its source', async () => {
    const view = kept(
      mount(
        tabs,
        { defaultValue: 'a' },
        '<root><list><trigger value="a">A</trigger><trigger value="b">B</trigger></list></root>',
      ),
    );
    await view.click('trigger:b');
    expect(view.changes.at(-1)).toMatchObject({
      key: 'value',
      value: 'b',
      source: 'mouse',
    });
  });

  it('Enter on a button clicks it with the keyboard as its source', async () => {
    const view = kept(
      mount(
        menu,
        {},
        '<trigger>Actions</trigger><positioner><content aria-label="Actions"><item value="a">A</item></content></positioner>',
      ),
    );
    await view.keys('Tab', 'Enter');
    expect(view.state.open).toBe(true);
    expect(view.changes.find(change => change.key === 'open')).toMatchObject({
      source: 'keyboard',
    });
  });

  it('Tab from elsewhere in the page goes into the markup', async () => {
    const before = Object.assign(document.createElement('button'), { textContent: 'Before' });
    const between = Object.assign(document.createElement('button'), { textContent: 'Between' });
    document.body.prepend(before, between);
    before.focus();
    const view = kept(
      mount(
        tabs,
        { defaultValue: 'a' },
        '<root><list aria-label="Settings"><trigger value="a">A</trigger></list></root>',
      ),
    );
    await view.keys('Tab');
    expect(document.activeElement).toBe(view.part('trigger', 'a'));
  });

  it('drag presses, moves past the threshold in steps and releases where it ends', async () => {
    const seen: string[] = [];
    const record = (event: PointerEvent) => {
      seen.push(`${event.type} ${event.clientX}`);
    };
    const handle = definePrimitive({
      name: 'handle',
      state: () => ({}),
      api: () => ({}),
      slots: {
        root: { on: { pointerdown: record, pointermove: record, pointerup: record } },
      },
    });
    const view = kept(mount(handle, {}, '<root>Drag me</root>'));
    await view.drag('root', { by: { x: 20, y: 0 } });
    expect(seen[0]).toBe('pointerdown 100');
    expect(seen.at(-1)).toBe('pointerup 120');
    expect(seen.filter(type => type.startsWith('pointermove')).length).toBeGreaterThanOrEqual(2);
  });

  it('a checkbox toggles from Space on its native input', async () => {
    const view = kept(
      mount(
        checkbox,
        {},
        '<root><control></control><label>Terms</label><input aria-label="Terms"></input></root>',
      ),
    );
    view.part('input')?.focus();
    await view.keys('Space');
    expect(view.state.checked).toBe(true);
    expect(view.changes.at(-1)?.source).toBe('keyboard');
  });

  it('nativeKey moves a native radio group and steps a range input', () => {
    document.body.innerHTML =
      '<input type="radio" name="size" value="s" checked><input type="radio" name="size" value="m"><input type="range" min="0" max="10" value="5">';
    const [small, medium, range] = document.querySelectorAll('input');
    small?.focus();
    nativeKey(defined(small, 'small'), 'ArrowDown');
    expect(document.activeElement).toBe(medium);
    expect(medium?.checked).toBe(true);
    nativeKey(defined(range, 'range'), 'ArrowRight');
    expect(range?.value).toBe('6');
    nativeKey(defined(range, 'range'), 'End');
    expect(range?.value).toBe('10');
  });

  it('a radio group moves with the arrow keys', async () => {
    const view = kept(
      mount(
        radioGroup,
        { defaultValue: 'left' },
        '<root aria-label="Align"><item value="left"><item-input value="left" aria-label="Left"></item-input></item><item value="right"><item-input value="right" aria-label="Right"></item-input></item></root>',
      ),
    );
    await view.keys('Tab', 'ArrowDown');
    expect(view.state.value).toBe('right');
    expect(view.changes.at(-1)?.source).toBe('keyboard');
  });

  const failing = (where: 'state' | 'attrs' | 'bind') =>
    definePrimitive({
      name: 'failing',
      state: () => {
        if (where === 'state') throw new Error('broken state');
        return {};
      },
      api: () => ({}),
      slots: {
        root: {
          attrs: () => {
            if (where === 'attrs') throw new Error('broken attrs');
            return {};
          },
          bind: () => {
            if (where === 'bind') throw new Error('broken bind');
          },
        },
      },
    });

  it('a mount that throws leaves no markup and gives announcements back to the page', () => {
    for (const where of ['state', 'attrs', 'bind'] as const) {
      expect(() => mount(failing(where), {}, '<root data-testid="failing">A</root>')).toThrow(
        `broken ${where}`,
      );
      expect(document.body.querySelector('[data-testid="failing"]')).toBeNull();
    }
    announce('Saved');
    expect(document.querySelector('[data-announcer]')).not.toBeNull();
  });

  it('unmount runs every step when a cleanup throws, once', () => {
    let destroyed = 0;
    const leaky = definePrimitive({
      name: 'leaky',
      state: () => ({}),
      api: ctx => {
        ctx.onConnect(() => () => destroyed++);
        return {};
      },
      slots: {
        root: {
          bind: () => () => {
            throw new Error('broken cleanup');
          },
        },
      },
    });
    const view = mount(leaky, {}, '<root>A</root>');
    expect(() => view.unmount()).toThrow('broken cleanup');
    expect(destroyed).toBe(1);
    expect(view.container.isConnected).toBe(false);
    expect(() => view.unmount()).not.toThrow();
    announce('Saved');
    expect(document.querySelector('[data-announcer]')).not.toBeNull();
  });

  it('settle waits for a frame scheduled after an event', async () => {
    let ran = false;
    requestAnimationFrame(() => {
      ran = true;
    });
    await settle();
    expect(ran).toBe(true);
  });

  it('settle returns under fake timers and leaves their timers to the test', async () => {
    rs.useFakeTimers();
    try {
      let ran = false;
      setTimeout(() => {
        ran = true;
      });
      const settled = settle().then(() => 'settled');
      const timeout = new Promise(resolve => queueMicrotask(() => setImmediateReal(resolve)));
      expect(await Promise.race([settled, timeout.then(() => 'hung')])).toBe('settled');
      expect(ran).toBe(false);
      rs.advanceTimersByTime(1);
      expect(ran).toBe(true);
    } finally {
      rs.useRealTimers();
    }
  });
});

describe('announcements', () => {
  const plain = definePrimitive({
    name: 'plain',
    state: () => ({}),
    api: () => ({}),
    slots: { root: {} },
  });

  it('a mounted primitive still hears announcements after another one unmounts', () => {
    const first = mount(plain, {}, '<root>A</root>');
    const second = mount(plain, {}, '<root>B</root>');
    second.unmount();
    announce('Saved');
    expect(first.announced).toEqual(['Saved']);
    expect(second.announced).toEqual([]);
    first.unmount();
  });

  it("once every mount is gone, announcements go to the page's live regions again", () => {
    mount(plain, {}, '<root>A</root>').unmount();
    announce('Saved');
    expect(document.querySelector('[data-announcer]')).not.toBeNull();
  });
});

// A dialog mounted open, like one an overlay manager opens, has no trigger and
// no open to record where focus was, so it returns focus to what had it as it mounted.
describe('a dialog mounted open', () => {
  const profile =
    '<positioner><content><title>Profile</title><close>Close</close></content></positioner>';
  const menuMarkup = (value: string, label: string) =>
    `<trigger>Actions</trigger><positioner><content><item value="${value}">${label}</item></content></positioner>`;
  const mountDialog = (title: string) =>
    mount(
      dialog,
      { defaultOpen: true },
      `<positioner><content><title>${title}</title><close>Close</close></content></positioner>`,
    );
  type DialogView = ReturnType<typeof mountDialog>;
  // Mounts a dialog open from the item's click, as an app's menu action does.
  function opensDialog(item: HTMLElement, title: string, opened: { view?: DialogView }) {
    item.addEventListener(
      'click',
      () => {
        opened.view = mountDialog(title);
      },
      { capture: true },
    );
  }

  it('Escape returns focus to what had it when the dialog mounted open', async () => {
    const opener = document.body.appendChild(document.createElement('button'));
    opener.textContent = 'Open';
    opener.focus();
    const view = kept(mount(dialog, { defaultOpen: true }, profile));
    await wait();
    expect(view.part('content')?.contains(document.activeElement)).toBe(true);
    await view.keys('Escape');
    await wait();
    expect(view.state.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it('focus on the page body when it mounted gives it nowhere to return to', async () => {
    const view = kept(mount(dialog, { defaultOpen: true }, profile));
    await wait();
    await view.keys('Escape');
    await wait();
    expect(document.activeElement).toBe(document.body);
  });

  it("a dialog a menu item mounts open returns focus to the menu's trigger", async () => {
    const actions = kept(mount(menu, {}, menuMarkup('edit', 'Edit')));
    await actions.click('trigger');
    await wait();
    const item = defined(actions.part('item'), 'item');
    const opened: { view?: DialogView } = {};
    opensDialog(item, 'Edit', opened);
    await actions.click(item);
    await wait();
    const view = kept(defined(opened.view, 'the dialog'));
    expect(view.part('content')?.contains(document.activeElement)).toBe(true);
    await view.keys('Escape');
    await wait();
    expect(document.activeElement).toBe(actions.part('trigger'));
  });

  for (const order of ['with its focus inside', 'after a framework removed its element']) {
    it(`a dialog removed from the page while open returns focus to what had it, ${order}`, async () => {
      const opener = document.body.appendChild(document.createElement('button'));
      opener.focus();
      const view = mount(dialog, { defaultOpen: true }, profile);
      await wait();
      expect(view.part('content')?.contains(document.activeElement)).toBe(true);
      if (order !== 'with its focus inside') view.part('content')?.remove();
      view.unmount();
      await wait();
      expect(document.activeElement).toBe(opener);
    });
  }

  it('a dialog removed along with what opened it leaves focus alone on the new page', async () => {
    const opener = document.body.appendChild(document.createElement('button'));
    opener.focus();
    const view = mount(dialog, { defaultOpen: true }, profile);
    await wait();
    opener.replaceWith(document.createElement('input'));
    view.unmount();
    await wait();
    expect(document.activeElement).toBe(document.body);
  });

  it('a dialog removed along with the menu that opened it leaves focus alone on the new page', async () => {
    const actions = mount(menu, {}, menuMarkup('edit', 'Edit'));
    const app = document.body.appendChild(document.createElement('div'));
    const page = actions.container;
    app.append(page);
    await actions.click('trigger');
    await wait();
    const opened: { view?: DialogView } = {};
    opensDialog(defined(actions.part('item'), 'item'), 'Edit', opened);
    await actions.click('item');
    await wait();
    page.replaceWith(document.createElement('input'));
    opened.view?.unmount();
    actions.unmount();
    await wait();
    expect(document.activeElement).toBe(document.body);
  });
});

// Ours (R307): the kit is the bridge's test double, so an agent finds a mount.
describe('mount and the agent', () => {
  const markup =
    '<root><list aria-label="Sections"><trigger value="a">A</trigger><trigger value="b">B</trigger></list></root>';

  it('mount wires a primitive without React', async () => {
    const m = kept(
      mount(
        tabs,
        { defaultValue: 'a' },
        '<root><list><trigger value="a">A</trigger><trigger value="b">B</trigger></list></root>',
      ),
    );
    await m.keys('Tab', 'ArrowRight');
    expect(m.state.value).toBe('b');
    expect(m.changes[0]?.source).toBe('keyboard');
  });

  it('asAgent reports the agent source', async () => {
    const m = kept(mount(tabs, { defaultValue: 'a' }, markup));
    await m.asAgent(() => m.api.selection.set(['b']));
    expect(m.changes.at(-1)?.source).toBe('agent');
    expect(m.state.value).toBe('b');
  });

  it('createAgent acts on a mounted tabs', async () => {
    const m = kept(mount(tabs, { defaultValue: 'a' }, markup));
    const agent = createAgent();
    const ref = agent.snapshot().find(found => found.component === 'tabs')?.ref;
    expect(ref).toBeDefined();
    const heard: Event[] = [];
    const listener = (event: Event) => heard.push(event);
    document.addEventListener(AGENT_ACTION_EVENT, listener);
    try {
      await agent.act({ steps: [{ ref: defined(ref, 'ref'), action: 'setValue', args: ['b'] }] });
    } finally {
      document.removeEventListener(AGENT_ACTION_EVENT, listener);
    }
    expect(m.state.value).toBe('b');
    expect(m.changes.at(-1)?.source).toBe('agent');
    expect(heard).toHaveLength(1);
  });

  it('unmount removes the container and disconnects', () => {
    const m = mount(tabs, { defaultValue: 'a' }, markup);
    const agent = createAgent();
    expect(agent.snapshot().some(found => found.component === 'tabs')).toBe(true);
    m.unmount();
    expect(m.container.isConnected).toBe(false);
    // The registry keeps what a component showed when it left, marked off the page.
    expect(agent.snapshot().some(found => found.component === 'tabs' && !found.offPage)).toBe(
      false,
    );
  });

  it('rerender applies new options', () => {
    const m = kept(mount(tabs, { value: 'a' }, markup));
    m.rerender({ value: 'b' });
    expect(m.part('trigger', 'b')?.getAttribute('aria-selected')).toBe('true');
  });

  // The skill once named a `view.settle()` that doesn't exist.
  it('has every member the testing pages name', () => {
    const m = kept(mount(tabs, {}, markup));
    for (const page of ['guides/testing.md', 'skills/wallarm-ui/references/testing.md']) {
      const md = readFileSync(resolve(__dirname, '../..', page), 'utf8');
      const named = [...md.matchAll(/\bview\.(\w+)/g)].map(([, name = '']) => name);
      expect(named.length).toBeGreaterThan(0);
      expect(named.filter(name => !(name in m))).toEqual([]);
    }
  });
});

// From upstream's testing kit at c0159a7b: `root`, `settle`, `settled`, `drag({ to })` and the
// part readers (docs' `Reading Parts`). Ours: the readers take the instance and the slot.
describe('root, settle, settled, drag and the part readers', () => {
  it('root is the first element of the markup', () => {
    const view = kept(
      mount(
        tabs,
        { defaultValue: 'a' },
        '<root><list><trigger value="a">A</trigger></list></root>',
      ),
    );
    expect(view.root).toBe(view.container.firstElementChild);
    expect(view.root.getAttribute('data-slot')).toBe('tabs');
  });

  it('settle waits for a frame scheduled after an event', async () => {
    const view = kept(mount(tabs, {}, '<root></root>'));
    let ran = false;
    requestAnimationFrame(() => {
      ran = true;
    });
    await view.settle();
    expect(ran).toBe(true);
  });

  it('settled holds one change per interaction a commit settles, changes every step', async () => {
    const view = kept(
      mount(
        slider,
        { defaultValue: [40] },
        '<root><control><track><range></range></track><thumb index="0"><hidden-input index="0" aria-label="Volume"></hidden-input></thumb></control></root>',
      ),
    );
    view.part('thumb')?.focus();
    await view.keys('ArrowRight');
    expect(view.changes.at(-1)).toMatchObject({ key: 'value', source: 'keyboard' });
    expect(view.settled.at(-1)).toMatchObject({ key: 'value', source: 'keyboard' });
    expect(view.settled.length).toBeLessThanOrEqual(view.changes.length);
  });

  it('drag moves onto another part', async () => {
    const seen: string[] = [];
    const record = (event: PointerEvent) => {
      seen.push(`${event.type} ${event.clientY}`);
    };
    const handle = definePrimitive({
      name: 'handle',
      state: () => ({}),
      api: () => ({}),
      slots: { root: {}, item: { on: { pointerdown: record, pointerup: record } } },
    });
    const view = kept(
      mount(handle, {}, '<root><item value="a">A</item><item value="b">B</item></root>'),
    );
    await view.drag('item:a', { to: 'item:b' });
    expect(seen).toEqual(['pointerdown 20', 'pointerup 60']);
    await view.drag(defined(view.part('item', 'b'), 'item b'), {
      to: defined(view.part('item', 'a'), 'item a'),
    });
    expect(seen.at(-1)).toBe('pointerup 20');
  });

  it('reads a part without a DOM', () => {
    const readMore = definePrimitive({
      name: 'read-more',
      state: () => ({ open: false }),
      api: ctx => ({ toggle: () => ctx.store.set({ open: !ctx.store.get().open }) }),
      slots: {
        root: {},
        trigger: {
          attrs: (state: { open: boolean }) => ({ 'aria-expanded': String(state.open) }),
          state: (state: { open: boolean }) => ({ open: state.open }),
        },
        panel: { present: (state: { open: boolean }) => state.open },
      },
    });
    const instance = readMore.create({}, 'more');
    expect(partPresent(instance, 'panel')).toBe(false);
    instance.api.toggle();
    expect(partAttrs(instance, 'trigger')).toMatchObject({
      'data-slot': 'read-more-trigger',
      'aria-expanded': 'true',
    });
    expect(partState(instance, 'trigger')).toEqual({ open: true });
    expect(partState(instance, 'root')).toEqual({});
    expect(partPresent(instance, 'panel')).toBe(true);
    expect(() => partAttrs(instance, 'nope')).toThrow('read-more has no nope slot.');
  });
});
