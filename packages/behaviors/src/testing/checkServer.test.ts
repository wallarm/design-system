// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// checkServer and checkDirection, driving real primitives the way their docs
// show. From upstream's testing-kit (its checkServer/checkDirection cases),
// server-references and server-references-everywhere tests. Ours: tabs'
// `tab`/`panel` slots are `trigger`/`content` and a panel stays in the page
// `hidden`; the slider's range input is its `hidden-input`; dialogs and menus
// render their content in a `positioner`; every primitive's fixture comes from
// `FIXTURES`.
// Port map, skipped (R292, no such primitive here): `a horizontal playlist
// follows the reading direction` (sortable); the progress, meter and timeline
// cases of server-references; tabs-indicator-direction (no
// indicator slot). Skipped, ours differs: `a menu renders on a server from
// state alone` (our menu content reads the `parent` option for a submenu's
// label; exempt in `coverageExemptions.ts`), `a slider follows the reading
// direction` (exempt there too: arrows are physical, as DS Slider's Zag with no
// `dir`), `an open dialog is named on the server` (below) and `a dialog with no
// title…` (no title fallback, as in mount.test).
import { afterEach, describe, expect, it } from '@rstest/core';

import { definePrimitive } from '../kernel/definePrimitive';
import { checkbox } from '../primitives/checkbox/checkboxPrimitive';
import { collapsible } from '../primitives/collapsible/collapsiblePrimitive';
import { command } from '../primitives/command/commandPrimitive';
import { dialog } from '../primitives/dialog/dialogPrimitive';
import { field, fieldSet } from '../primitives/field/fieldPrimitive';
import { radioGroup } from '../primitives/radioGroup/radioGroupPrimitive';
import { slider } from '../primitives/slider/sliderPrimitive';
import { switchPrimitive } from '../primitives/switch/switchPrimitive';
import { tabs } from '../primitives/tabs/tabsPrimitive';
import { toolbar } from '../primitives/toolbar/toolbarPrimitive';
import { defined } from '../tests/dom';
import { FIXTURES } from '../tests/fixtures';
import { checkDirection } from './checkDirection';
import { checkServer } from './checkServer';
import { fixture } from './fixture';
import { mount } from './mount';

const mounts: { unmount: () => void }[] = [];
afterEach(() => {
  for (const view of mounts.splice(0)) view.unmount();
  document.body.replaceChildren();
});

const serverElement = (html: string, selector: string) => {
  const template = document.createElement('template');
  template.innerHTML = html;
  const found = template.content.querySelector(selector);
  if (!found) throw new Error(`No ${selector} in ${html}`);
  return found;
};

const settled = () => new Promise(resolve => setTimeout(resolve));

const tabsMarkup =
  '<root><list aria-label="Settings"><trigger value="a">Account</trigger><trigger value="b">Password</trigger><trigger value="c">Billing</trigger></list><content value="a">A</content><content value="b">B</content><content value="c">C</content></root>';

describe('checkServer', () => {
  it('tabs render on a server from state alone', () => {
    const html = checkServer(tabs, { defaultValue: 'b' }, tabsMarkup);
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-selected="true"');
    // As UI SDK: a panel not shown is out of the page, and its tab points at nothing.
    expect(serverElement(html, '[role="tabpanel"]').textContent).toBe('B');
    expect(html).not.toContain('>A</div>');
    // Kept, it stays in the page, hidden.
    const kept = checkServer(
      tabs,
      { defaultValue: 'b' },
      tabsMarkup.replace('<content value="a">', '<content value="a" keepMounted>'),
    );
    expect(serverElement(kept, '[role="tabpanel"][hidden]').textContent).toBe('A');
  });

  it('checkServer names a part whose attributes read the clock or an option', () => {
    const clocked = definePrimitive({
      name: 'clocked',
      options: { label: 'string' },
      state: (_options: { label?: string }) => ({}),
      api: ctx => ({ label: () => ctx.options().label }),
      slots: {
        root: { attrs: () => ({ 'data-at': String(Date.now()) }) },
        title: { attrs: (_state, { api }) => ({ title: api.label() }) },
      },
    });
    expect(() => checkServer(clocked, { label: 'Hi' }, '<root><title>T</title></root>')).toThrow(
      /`root` reads the clock or randomness \(`Date.now`\)[\s\S]*`title` reads option `label`/,
    );
  });

  const starting = (initial: () => string) =>
    definePrimitive({
      name: 'starting',
      state: () => ({ value: initial() }),
      api: () => ({}),
      slots: {
        root: { attrs: (state: { value: string }) => ({ 'data-value': state.value }) },
      },
    });

  it('checkServer fails a primitive whose state starts from randomness or the window', () => {
    expect(() =>
      checkServer(
        starting(() => String(Math.random())),
        {},
        '<root></root>',
      ),
    ).toThrow(/creating it reads the clock or randomness \(`Math.random`\)/);
    const where = starting(() => (typeof window === 'undefined' ? 'server' : 'browser'));
    expect(() => checkServer(where, {}, '<root></root>')).toThrow(/creating it reads `window`/);
  });

  it('a slider and a dialog render on a server from state alone', () => {
    const sliderHtml = checkServer(
      slider,
      { defaultValue: [40] },
      '<root><control><track><range></range></track><thumb index="0"><hidden-input index="0" aria-label="Volume"></hidden-input></thumb></control></root>',
    );
    // Ours: the thumb is the ARIA slider, and its input is hidden.
    expect(serverElement(sliderHtml, '[role="slider"]').getAttribute('aria-valuenow')).toBe('40');
    expect(serverElement(sliderHtml, 'input').getAttribute('value')).toBe('40');
    const dialogHtml = checkServer(
      dialog,
      { defaultOpen: true },
      '<trigger>Edit</trigger><positioner><content><title>Edit profile</title><description>Make changes.</description><close>Done</close></content></positioner>',
    );
    expect(dialogHtml).toContain('role="dialog"');
  });

  // Ours: Zag's dialog writes aria-labelledby only once it finds its title in the page, and ours
  // counts mounted titles the same way (R288a), so on a server the content has none yet.
  it.skip('an open dialog is named on the server', () => undefined);

  it('checkServer fails a primitive whose state reads the clock with new Date, randomness from crypto or the location', () => {
    const reads = (initial: () => string) => () =>
      checkServer(starting(initial), {}, '<root></root>');
    expect(reads(() => new Date().toISOString())).toThrow(
      /creating it reads the clock or randomness \(`new Date\(\)`\)/,
    );
    expect(reads(() => Date())).toThrow(/\(`Date\(\)`\)/);
    expect(reads(() => crypto.randomUUID())).toThrow(/\(`crypto.randomUUID`\)/);
    expect(reads(() => String(crypto.getRandomValues(new Uint8Array(1))[0]))).toThrow(
      /\(`crypto.getRandomValues`\)/,
    );
    // oxlint-disable-next-line eslint/no-restricted-globals -- reading `location` is the case.
    expect(reads(() => typeof location)).toThrow(/creating it reads `location`/);
    expect(reads(() => new Date(0).toISOString())()).toContain(
      'data-value="1970-01-01T00:00:00.000Z"',
    );
    expect(new Date().getTime()).toBeGreaterThan(0);
    expect(crypto.randomUUID()).toHaveLength(36);
  });
});

describe('checkDirection', () => {
  it('tabs follow the reading direction', async () => {
    await checkDirection(tabs, { defaultValue: 'a' }, tabsMarkup);
  });

  it('checkDirection fails when arrows ignore the direction', async () => {
    const fixed = definePrimitive({
      name: 'fixed',
      state: () => ({ index: 0 }),
      api: () => ({}),
      slots: {
        root: {
          // Ours: a focusable role must declare its focus (WDS-B025).
          focus: 'roving',
          attrs: () => ({ tabIndex: 0, role: 'slider' }),
          on: {
            keydown: (event, { store }) => {
              const { key } = event;
              if (key === 'ArrowRight') store.set({ index: store.get().index + 1 });
              if (key === 'ArrowLeft') store.set({ index: store.get().index - 1 });
            },
          },
        },
      },
    });
    await expect(checkDirection(fixed, {}, '<root></root>')).rejects.toThrow(
      /ArrowLeft right to left leaves state/,
    );
  });

  it("checkDirection puts the page's direction back when mounting throws", async () => {
    const failing = definePrimitive({
      name: 'failing',
      state: () => ({}),
      api: () => ({}),
      slots: {
        root: {
          bind: () => {
            throw new Error('broken bind');
          },
        },
      },
    });
    await expect(checkDirection(failing, {}, '<root></root>')).rejects.toThrow('broken bind');
    expect(document.documentElement.getAttribute('dir')).toBeNull();
  });

  it('checks of the reading direction at once each get the page to themselves', async () => {
    document.documentElement.setAttribute('dir', 'ltr');
    try {
      await Promise.all([
        checkDirection(tabs, { defaultValue: 'a' }, tabsMarkup),
        checkDirection(tabs, { defaultValue: 'b' }, tabsMarkup),
      ]);
      expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    } finally {
      document.documentElement.removeAttribute('dir');
    }
  });

  // Ours: items take a value; a part with none has no key in `mount`, where React gives it one.
  it('a toolbar follows the reading direction, though its tab stop is a generated id', async () => {
    await checkDirection(
      toolbar,
      {},
      '<root aria-label="Format"><item value="bold">Bold</item><item value="italic">Italic</item><item value="underline">Underline</item></root>',
    );
  });

  it('checkDirection compares values named left and right as they are', async () => {
    await checkDirection(
      radioGroup,
      { defaultValue: 'center' },
      '<root aria-label="Align"><item value="left"><item-input aria-label="Left"></item-input></item><item value="center"><item-input aria-label="Center"></item-input></item><item value="right"><item-input aria-label="Right"></item-input></item></root>',
    );
    const aligned = definePrimitive({
      name: 'aligned',
      state: () => ({ align: 'center' }),
      api: () => ({}),
      slots: {
        root: {
          attrs: () => ({ tabIndex: 0 }),
          on: {
            keydown: (event, { store }) => {
              const { key } = event;
              if (key === 'ArrowRight') store.set({ align: 'right' });
              if (key === 'ArrowLeft') store.set({ align: 'left' });
            },
          },
        },
      },
    });
    await expect(checkDirection(aligned, {}, '<root></root>')).rejects.toThrow(
      /ArrowLeft right to left leaves state/,
    );
  });
});

describe('fixture', () => {
  it('closes a primitive over its options and markup', async () => {
    const tabsFixture = fixture(tabs, { defaultValue: 'a' }, tabsMarkup, ['ArrowRight']);
    expect(tabsFixture.name).toBe('tabs');
    expect(tabsFixture.keys).toEqual(['ArrowRight']);
    expect(tabsFixture.server()).toContain('role="tablist"');
    await tabsFixture.direction();
    const view = tabsFixture.mount();
    mounts.push(view);
    expect(view.part('trigger', 'a')?.getAttribute('aria-selected')).toBe('true');
  });
});

describe('server references', () => {
  const commandMarkup = (list: boolean) =>
    `<root><input aria-label="Search commands"></input>${list ? '<list></list>' : ''}</root>`;

  it("a command's search field controls its list in the server's HTML", () => {
    const html = checkServer(command, {}, commandMarkup(true));
    const list = serverElement(html, '[data-slot="command-list"]');
    expect(serverElement(html, '[role="combobox"]').getAttribute('aria-controls')).toBe(list.id);
  });

  it("a command's search field controls its list once it binds", async () => {
    const view = mount(command, {}, commandMarkup(true));
    mounts.push(view);
    await settled();
    expect(view.part('input')?.getAttribute('aria-controls')).toBe(view.part('list')?.id);
  });

  it('a command without a list controls nothing once it binds', async () => {
    const view = mount(command, {}, commandMarkup(false));
    mounts.push(view);
    await settled();
    expect(view.part('input')?.hasAttribute('aria-controls')).toBe(false);
  });

  const collapsibleMarkup = (panel: boolean) =>
    `<root><trigger>Details</trigger>${panel ? '<panel>Panel</panel>' : ''}</root>`;

  it("an open collapsible's trigger controls its panel in the server's HTML", () => {
    const html = checkServer(collapsible, { defaultOpen: true }, collapsibleMarkup(true));
    const panel = serverElement(html, '[data-slot="collapsible-panel"]');
    expect(serverElement(html, 'button').getAttribute('aria-controls')).toBe(panel.id);
  });

  it('an open collapsible without a panel controls nothing once it binds', async () => {
    const view = mount(collapsible, { defaultOpen: true }, collapsibleMarkup(false));
    mounts.push(view);
    await settled();
    expect(view.part('trigger')?.hasAttribute('aria-controls')).toBe(false);
  });

  it('a collapsible opened after it binds controls its panel once the panel mounts', async () => {
    const view = mount(collapsible, {}, collapsibleMarkup(true));
    mounts.push(view);
    await settled();
    expect(view.part('trigger')?.hasAttribute('aria-controls')).toBe(false);
    await view.click(defined(view.part('trigger'), 'the trigger'));
    await settled();
    expect(view.part('trigger')?.getAttribute('aria-controls')).toBe(view.part('panel')?.id);
  });
});

// The HTML a server sends names only ids its own elements have, since nothing
// repairs a reference before the page hydrates.
describe('server references everywhere', () => {
  const references = [
    'aria-labelledby',
    'aria-describedby',
    'aria-controls',
    'aria-activedescendant',
    'aria-owns',
    'aria-details',
    'aria-errormessage',
    'for',
  ];
  const naming = ['aria-labelledby', 'aria-describedby'];

  // Each id without its instance's prefix, so a line reads the same every run.
  function dangling(html: string, attributes: string[]) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const root = template.content;
    const ids = new Set([...root.querySelectorAll('[id]')].map(el => el.id));
    // oxlint-disable-next-line wds/no-data-slot-locator -- every part of the server markup is the subject, named by its slot
    return [...root.querySelectorAll('[data-slot]')].flatMap(el =>
      attributes.flatMap(attribute =>
        (el.getAttribute(attribute) ?? '')
          .split(/\s+/)
          .filter(id => id && !ids.has(id))
          .map(
            id => `${el.getAttribute('data-slot')} ${attribute}=${id.replace(/^server-\d+-/, '')}`,
          ),
      ),
    );
  }

  // Ours: a reference to a part of another primitive, joined in React by context.
  const elsewhere: Record<string, string[]> = {
    field: ['field-label for=control'],
  };

  // Ours: the fixtures that fail checkServer are exempt (coverageExemptions.ts) and left out here.
  const rendered = Object.entries(FIXTURES).flatMap(([name, entry]) => {
    try {
      return [[name, entry.server()] as const];
    } catch {
      return [];
    }
  });

  it.each(rendered)('%s: every reference names an element', (name, html) => {
    expect(dangling(html, references)).toEqual(elsewhere[name] ?? []);
    const template = document.createElement('template');
    template.innerHTML = html;
    const ids = [...template.content.querySelectorAll('[id]')].map(el => el.id);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  // The parts an author leaves out on purpose, naming the element another way.
  const optional = ['label', 'title', 'description', 'legend', 'instructions'];
  // Ours: the fixture's markup, which `PrimitiveFixture` closes over, given again.
  const cases = [
    [
      'dialog',
      (markup: string) => checkServer(dialog, { defaultOpen: true }, markup),
      '<trigger>Edit</trigger><positioner><content><title>Edit profile</title><description>Make changes.</description><close>Done</close></content></positioner>',
    ],
    [
      'checkbox',
      (markup: string) => checkServer(checkbox, {}, markup),
      '<root><control></control><label>Terms</label><description>Read them.</description><input aria-label="Terms"></input></root>',
    ],
    [
      'switch',
      (markup: string) => checkServer(switchPrimitive, {}, markup),
      '<root><control><thumb></thumb></control><label>Wi-Fi</label><description>Join networks.</description><input aria-label="Wi-Fi"></input></root>',
    ],
    [
      'field',
      (markup: string) => checkServer(field, {}, markup),
      '<root><label>Name</label><description>Your name.</description></root>',
    ],
    [
      'field set',
      (markup: string) => checkServer(fieldSet, {}, markup),
      '<root><legend>Address</legend><description>Where you live.</description></root>',
    ],
  ] as const;

  // A reference the server writes to a part that was left out, which binding
  // drops in the browser. Take a line out when its component stops writing it,
  // and add none: a new part writes a reference only to what renders.
  // Ours: none, since ours references a label, title or description only once it's mounted (R288a).
  const known = new Set<string>();

  const without = (markup: string, tag: string) =>
    markup.replace(new RegExp(`<${tag}>[^<]*</${tag}>`, 'g'), '');

  it('no part is named or described by a part that was left out', () => {
    const found = new Set<string>();
    for (const [name, render, markup] of cases) {
      for (const tag of optional.filter(tag => markup.includes(`<${tag}>`))) {
        for (const reference of dangling(render(without(markup, tag)), naming)) {
          found.add(`${name} without ${tag}: ${reference}`);
        }
      }
    }
    expect([...found].filter(line => !known.has(line))).toEqual([]);
    expect([...known].filter(line => !found.has(line))).toEqual([]);
  });
});
