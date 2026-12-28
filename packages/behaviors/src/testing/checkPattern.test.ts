// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterEach, describe, expect, it } from '@rstest/core';

import { isComposing } from '../kernel/events';
import { command } from '../primitives/command/commandPrimitive';
import { defined, ofType, query, queryAll } from '../tests/dom';
import { danglingReferences } from './aria';
import { checkPattern, type Pattern, patternProblems, STRICTER_THAN_APG } from './checkPattern';
import { settle } from './index';
import { mount } from './mount';
import { popupOf, triggerOf } from './patternContext';
import type { Assignable } from './typeEquals';

afterEach(() => {
  document.body.replaceChildren();
});
// Hand-made markup, in the page as is.
function render(markup: string) {
  const container = document.createElement('div');
  container.innerHTML = markup.trim();
  document.body.append(container);
  return ofType(container.firstElementChild, HTMLElement, 'the markup root');
}

// Roving focus done by hand: arrows, Home and End move focus and the tab stop
// among `selector`'s items, wrapping, and `onMove` runs on the item they reach.
function rove(
  container: HTMLElement,
  selector: string,
  {
    next = 'ArrowDown',
    previous = 'ArrowUp',
    onMove,
  }: {
    next?: string;
    previous?: string;
    onMove?: (item: HTMLElement) => void;
  } = {},
) {
  container.addEventListener('keydown', event => {
    const items = queryAll(container, selector, HTMLElement);
    const index = items.findIndex(item => item === document.activeElement);
    const moves: Record<string, number> = {
      [next]: index + 1,
      [previous]: index - 1,
      Home: 0,
      End: items.length - 1,
    };
    if (!(event.key in moves)) {
      return;
    }
    event.preventDefault();
    const target = items[((moves[event.key] ?? 0) + items.length) % items.length];
    for (const item of items) {
      item.tabIndex = item === target ? 0 : -1;
    }
    target?.focus();
    if (target) {
      onMove?.(target);
    }
  });
  return container;
}

// Selection that follows focus, by aria-selected.
const selectOnly = (selector: string) => (item: HTMLElement) => {
  const parent = defined(item.closest('[role]')?.parentElement, 'the parent of the item role');
  for (const other of parent.querySelectorAll(selector)) {
    other.setAttribute('aria-selected', String(other === item));
  }
};

it('a hand-made menubar passes', async () => {
  const root = render(`
    <div role="menubar" aria-label="App">
      <div role="menuitem" tabindex="0">File</div>
      <div role="menuitem" tabindex="-1">Edit</div>
      <div role="menuitem" tabindex="-1">View</div>
    </div>`);
  rove(root, '[role=menuitem]', { next: 'ArrowRight', previous: 'ArrowLeft' });
  await checkPattern(root, 'menubar');
});

it('a hand-made vertical menubar passes, its menus opening with ArrowRight', async () => {
  const root = render(`
    <div>
      <div role="menubar" aria-label="App" aria-orientation="vertical">
        <div role="menuitem" tabindex="0" aria-haspopup="menu" aria-expanded="false" aria-controls="file-menu">File</div>
        <div role="menuitem" tabindex="-1">Edit</div>
        <div role="menuitem" tabindex="-1">View</div>
      </div>
      <div role="menu" id="file-menu" aria-label="File" hidden>
        <div role="menuitem" tabindex="-1">New</div>
        <div role="menuitem" tabindex="-1">Open</div>
      </div>
    </div>`);
  const bar = query(root, '[role=menubar]', HTMLElement);
  const file = query(bar, '[aria-haspopup]', HTMLElement);
  const fileMenu = query(root, '#file-menu', HTMLElement);
  rove(bar, '[role=menuitem]');
  const openMenu = (open: boolean) => {
    fileMenu.hidden = !open;
    file.setAttribute('aria-expanded', String(open));
    (open ? query(fileMenu, '[role=menuitem]', HTMLElement) : file).focus();
  };
  file.addEventListener('keydown', event => event.key === 'ArrowRight' && openMenu(true));
  fileMenu.addEventListener(
    'keydown',
    event => !isComposing(event) && event.key === 'Escape' && openMenu(false),
  );
  await checkPattern(root, 'menubar');
});

// A hand-made open menu with roving focus and an item that names a submenu; `opens` wires
// ArrowRight to open it (focus on its first item) and ArrowLeft back to close it.
function submenuFixture(opens: boolean) {
  const root = render(`
    <div>
      <div role="menu" aria-label="Actions">
        <div role="menuitem" tabindex="0">Copy</div>
        <div role="menuitem" tabindex="-1" aria-haspopup="menu" aria-expanded="false" aria-controls="share">Share</div>
        <div role="menuitem" tabindex="-1">Delete</div>
      </div>
      <div role="menu" id="share" aria-label="Share" hidden>
        <div role="menuitem" tabindex="-1">Email</div>
      </div>
    </div>`);
  const menu = query(root, '[role=menu]', HTMLElement);
  const share = query(menu, '[aria-haspopup]', HTMLElement);
  const sub = query(root, '#share', HTMLElement);
  rove(menu, ':scope > [role=menuitem]');
  menu.addEventListener('keydown', event => {
    if (!opens || event.key !== 'ArrowRight' || document.activeElement !== share) return;
    sub.hidden = false;
    share.setAttribute('aria-expanded', 'true');
    query(sub, '[role=menuitem]', HTMLElement).focus();
  });
  sub.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft') return;
    sub.hidden = true;
    share.setAttribute('aria-expanded', 'false');
    share.focus();
  });
  query(menu, '[role=menuitem]', HTMLElement).focus();
  return root;
}

it('a hand-made menu whose submenu does not open on ArrowRight fails', async () => {
  const submenuRule = (problems: string[]) => problems.filter(p => /submenu/.test(p));
  expect(submenuRule(await patternProblems(submenuFixture(false), 'menu'))).toEqual([
    'div[role=menuitem] "Share": ArrowRight should open its submenu, with aria-expanded="true" (APG menu).',
  ]);
  document.body.replaceChildren();
  expect(submenuRule(await patternProblems(submenuFixture(true), 'menu'))).toEqual([]);
});

it('a hand-made slider with a range past a hundred steps gets its value back', async () => {
  const root = render(`
    <div role="slider" tabindex="0" aria-label="Volume" aria-valuemin="0" aria-valuemax="1000" aria-valuenow="500"></div>`);
  const moves: Record<string, (value: number) => number> = {
    ArrowRight: value => value + 1,
    ArrowUp: value => value + 1,
    ArrowLeft: value => value - 1,
    ArrowDown: value => value - 1,
    PageUp: value => value + 100,
    PageDown: value => value - 100,
    Home: () => 0,
    End: () => 1000,
  };
  root.addEventListener('keydown', event => {
    const move = moves[event.key];
    if (!move) {
      return;
    }
    event.preventDefault();
    const value = Math.min(1000, Math.max(0, move(Number(root.getAttribute('aria-valuenow')))));
    root.setAttribute('aria-valuenow', String(value));
  });
  await checkPattern(root, 'slider');
  expect(root.getAttribute('aria-valuenow')).toBe('500');
});

it('a hand-made slider with fractional steps gets its value back', async () => {
  const root = render(`
    <div role="slider" tabindex="0" aria-label="Opacity" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0.5"></div>`);
  const moves: Record<string, (value: number) => number> = {
    ArrowRight: value => value + 0.1,
    ArrowUp: value => value + 0.1,
    ArrowLeft: value => value - 0.1,
    ArrowDown: value => value - 0.1,
    PageUp: value => value + 0.3,
    PageDown: value => value - 0.3,
    Home: () => 0,
    End: () => 1,
  };
  root.addEventListener('keydown', event => {
    const move = moves[event.key];
    if (!move) {
      return;
    }
    event.preventDefault();
    const value = Math.min(1, Math.max(0, move(Number(root.getAttribute('aria-valuenow')))));
    root.setAttribute('aria-valuenow', String(Number(value.toFixed(6))));
  });
  await checkPattern(root, 'slider');
  expect(root.getAttribute('aria-valuenow')).toBe('0.5');
});

// A combobox whose popup is a grid, like a date picker's: ArrowDown opens it
// and Escape closes it, with focus on the input throughout.
function gridCombobox(haspopup: string, { imeAware = true } = {}) {
  const root = render(`
    <div>
      <input role="combobox" aria-label="Date" aria-expanded="false" aria-controls="dates" ${haspopup}>
      <div role="grid" id="dates" aria-label="Dates" hidden><div role="row"><div role="gridcell">1</div></div></div>
    </div>`);
  const input = query(root, 'input', HTMLInputElement);
  const grid = query(root, '[role=grid]', HTMLElement);
  input.addEventListener('keydown', event => {
    if ((imeAware && isComposing(event)) || (event.key !== 'ArrowDown' && event.key !== 'Escape')) {
      return;
    }
    grid.hidden = event.key === 'Escape';
    input.setAttribute('aria-expanded', String(!grid.hidden));
  });
  return root;
}

// UI SDK 1e924168: a list shown in the same layer as its input is always open, so its open and
// close keys aren't checked.
it('combobox, always open, like a command palette', async () => {
  const view = mount(
    command,
    {},
    `<root>
      <input as="input" aria-label="Search"></input>
      <list><item value="new">New file</item><item value="open">Open file</item></list>
    </root>`,
  );
  try {
    await checkPattern(view.root, 'combobox');
  } finally {
    view.unmount();
  }
});

it('a hand-made combobox with a grid popup passes with aria-haspopup naming it', async () => {
  await checkPattern(gridCombobox(`aria-haspopup="grid"`), 'combobox');
});

it('an IME Enter or Escape that acts fails', async () => {
  // Safari's final IME keydown (keyCode 229, isComposing false) closes this popup.
  expect(
    await patternProblems(gridCombobox(`aria-haspopup="grid"`, { imeAware: false }), 'combobox'),
  ).toEqual([
    'input[role=combobox]: Escape with keyCode 229 (IME composing) changed the widget; a composing keydown never acts.',
  ]);
});

// A combobox whose tree (`role`) holds one cascade level, its treeitem with `itemAttrs`, next to
// `extra`.
function cascadeCombobox(itemAttrs: string, extra = '', role = 'tree') {
  const root = render(`
    <div>
      <input role="combobox" aria-label="Region" aria-expanded="false" aria-controls="regions" aria-haspopup="${role}">
      <div role="${role}" id="regions" aria-label="Regions" hidden>
        ${extra}
        <div role="group"><div role="treeitem" aria-selected="false" ${itemAttrs}>Europe</div></div>
      </div>
    </div>`);
  const input = query(root, 'input', HTMLInputElement);
  const list = query(root, `[role=${role}]`, HTMLElement);
  input.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key !== 'ArrowDown' && event.key !== 'Escape') {
      return;
    }
    list.hidden = event.key === 'Escape';
    input.setAttribute('aria-expanded', String(!list.hidden));
  });
  return root;
}

it('checkCascade ignores a group that owns no treeitem', async () => {
  // A flat group, and a wrapper group whose treeitems sit in a level of their own.
  const extra = `
    <div role="group" aria-label="Pinned"><div role="presentation">None</div></div>
    <div role="group" aria-label="Wrapper"><div role="group"><div role="treeitem" aria-selected="false" aria-level="1">Asia</div></div></div>`;
  await checkPattern(cascadeCombobox('aria-level="1"', extra), 'combobox');
});

it('checkCascade still flags a treeitem without aria-level', async () => {
  const problems = await patternProblems(cascadeCombobox(''), 'combobox');
  expect(problems).toEqual([
    'div[role=treeitem] "Europe": has no aria-level; each treeitem of a cascade says its depth, counting from 1 (ARIA).',
  ]);
});

it('a combobox flags treeitems in a listbox popup: levels make a tree', async () => {
  const problems = await patternProblems(
    cascadeCombobox('aria-level="1"', '', 'listbox'),
    'combobox',
  );
  expect(problems).toEqual([
    'div[role=treeitem] "Europe": is a treeitem inside a listbox, which ARIA lets own only options and groups; a popup of levels is a tree (ARIA).',
  ]);
});

// A combobox whose cascade has a content row (`aria-haspopup="dialog"`) opening a dialog level with
// `dialogAttrs`. ArrowRight opens it (moving focus in when `focusIn`), and Escape in it closes it.
function contentCombobox(dialogAttrs: string, focusIn: boolean) {
  const root = render(`
    <div>
      <input role="combobox" aria-label="Period" aria-expanded="false" aria-controls="periods" aria-haspopup="tree">
      <div role="tree" id="periods" aria-label="Periods" hidden>
        <div role="group">
          <div role="treeitem" id="custom" aria-level="1" aria-selected="false" aria-haspopup="dialog" aria-expanded="false" aria-controls="custom-level">Custom</div>
        </div>
        <div role="dialog" id="custom-level" ${dialogAttrs} hidden><input aria-label="From"></div>
      </div>
    </div>`);
  const input = query(root, 'input[role=combobox]', HTMLInputElement);
  const list = query(root, '[role=tree]', HTMLElement);
  const row = query(root, '[role=treeitem]', HTMLElement);
  const level = query(root, '[role=dialog]', HTMLElement);
  const showLevel = (shown: boolean) => {
    level.hidden = !shown;
    row.setAttribute('aria-expanded', String(shown));
  };
  root.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key === 'Escape' && event.target instanceof Node && level.contains(event.target)) {
      showLevel(false);
      input.focus();
    } else if (event.key === 'ArrowDown' || event.key === 'Escape') {
      list.hidden = event.key === 'Escape';
      input.setAttribute('aria-expanded', String(!list.hidden));
      input.setAttribute('aria-activedescendant', list.hidden ? '' : 'custom');
    } else if (event.key === 'ArrowRight') {
      showLevel(true);
      if (focusIn) level.querySelector('input')?.focus();
    }
  });
  return root;
}

it('checkCascade runs the dialog checks on the content level', async () => {
  // Named, focus in on open, and Escape back to its row: only the named ownership problem.
  expect(
    await patternProblems(contentCombobox('aria-labelledby="custom"', true), 'combobox'),
  ).toEqual([
    'div#custom-level[role=dialog]: is a content level: a dialog inside a listbox or tree, which ARIA lets own only items and groups; render the list in a List part beside the level, or exempt "content level".',
  ]);
  document.body.replaceChildren();
  // No name, and the focus stays on the combobox.
  const problems = await patternProblems(contentCombobox('', false), 'combobox', {
    exempt: ['content level'],
  });
  expect(problems).toEqual([
    'div#custom-level[role=dialog]: has no accessible name; give it aria-label or aria-labelledby (APG dialog).',
    'div#custom-level[role=dialog]: opened with ArrowRight, but focus stayed on input[role=combobox]; opening a dialog moves focus into it (APG dialog).',
  ]);
});

it('id references inside a shadow root resolve in that shadow root', () => {
  const host = render(`<div></div>`);
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <span id="fruit-label">Fruit</span>
    <input role="combobox" aria-labelledby="fruit-label" aria-expanded="true" aria-controls="fruits">
    <div role="listbox" id="fruits"><div role="option" aria-selected="false">Apple</div></div>`;
  const input = query(shadow, 'input', HTMLInputElement);
  const list = query(shadow, '[role=listbox]', Element);
  expect(danglingReferences(input)).toEqual([]);
  expect(popupOf(input, ['listbox'])).toBe(list);
  expect(triggerOf(list)).toBe(input);
  const lookalike = render(`<div><span id="other"></span></div>`);
  input.setAttribute('aria-describedby', 'other');
  expect(danglingReferences(input)).toMatchObject([{ attribute: 'aria-describedby', id: 'other' }]);
  lookalike.remove();
});

it('a hand-made listbox passes when its styles hide an option, which arrows skip', async () => {
  // Names that start alike, so typeahead has no single target and stays out of it.
  const root = render(`
    <div role="listbox" aria-label="Fruit">
      <div role="option" aria-selected="true" tabindex="0">Apple</div>
      <div role="option" aria-selected="false" tabindex="-1" style="display: none">Apricot</div>
      <div role="option" aria-selected="false" tabindex="-1">Avocado</div>
    </div>`);
  rove(root, '[role=option]:not([style])', {
    onMove: selectOnly('[role=option]'),
  });
  await checkPattern(root, 'listbox');
});

it('a hand-made listbox passes when a stylesheet hides the group around options, which arrows skip', async () => {
  const root = render(`
    <div>
    <style>.closed { display: none }</style>
    <div role="listbox" aria-label="Fruit">
      <div role="option" aria-selected="true" tabindex="0">Apple</div>
      <div class="closed"><div role="option" aria-selected="false" tabindex="-1">Apricot</div></div>
      <div role="option" aria-selected="false" tabindex="-1">Avocado</div>
    </div>
    </div>`);
  rove(root, '[role=listbox] > [role=option]', {
    onMove: selectOnly('[role=option]'),
  });
  await checkPattern(root, 'listbox');
});

it('a hand-made toolbar passes when a stylesheet hides a control, which arrows skip', async () => {
  const root = render(`
    <div>
    <style>.closed { display: none }</style>
    <div role="toolbar" aria-label="Format">
      <button tabindex="0">Bold</button>
      <span class="closed"><button tabindex="-1">Italic</button></span>
      <button tabindex="-1">Underline</button>
    </div>
    </div>`);
  rove(root, '[role=toolbar] > button', {
    next: 'ArrowRight',
    previous: 'ArrowLeft',
  });
  await checkPattern(root, 'toolbar');
});

it('a toolbar with every control disabled has no tab stop and passes; an enabled one needs one', async () => {
  const off = render(`
    <div role="toolbar" aria-label="Format">
      <button disabled>Bold</button>
      <button disabled>Italic</button>
    </div>`);
  expect(await patternProblems(off, 'toolbar')).toEqual([]);
  const link = render(`
    <div role="toolbar" aria-label="Format">
      <button disabled>Bold</button>
      <a href="#help" tabindex="-1" aria-disabled="true">Help</a>
    </div>`);
  expect(await patternProblems(link, 'toolbar')).toEqual([]);
  const none = render(`
    <div role="toolbar" aria-label="Format">
      <button tabindex="-1">Bold</button>
      <button tabindex="-1">Italic</button>
    </div>`);
  expect((await patternProblems(none, 'toolbar')).join('\n')).toMatch(/has no tab stop/);
});

it('a listbox with every option disabled, or disabled itself, has no tab stop and passes', async () => {
  const off = render(`
    <div role="listbox" aria-label="Fruit">
      <div role="option" aria-selected="false" aria-disabled="true" tabindex="-1">Apple</div>
      <div role="option" aria-selected="false" aria-disabled="true" tabindex="-1">Banana</div>
    </div>`);
  expect(await patternProblems(off, 'listbox')).toEqual([]);
  const box = render(`
    <div role="listbox" aria-label="Fruit" aria-disabled="true">
      <div role="option" aria-selected="false" tabindex="-1">Apple</div>
    </div>`);
  expect(await patternProblems(box, 'listbox')).toEqual([]);
  const none = render(`
    <div role="listbox" aria-label="Fruit">
      <div role="option" aria-selected="false" tabindex="-1">Apple</div>
      <div role="option" aria-selected="false" tabindex="-1">Banana</div>
    </div>`);
  expect((await patternProblems(none, 'listbox')).join('\n')).toMatch(/has no tab stop/);
});

it('a tree with every shown item disabled, or disabled itself, has no tab stop and passes', async () => {
  const off = render(`
    <div role="tree" aria-label="Files">
      <div role="treeitem" aria-expanded="false" aria-disabled="true" tabindex="-1">src
        <div role="group" inert><div role="treeitem" tabindex="-1">index.ts</div></div>
      </div>
      <div role="treeitem" aria-disabled="true" tabindex="-1">README.md</div>
    </div>`);
  expect(await patternProblems(off, 'tree')).toEqual([]);
  const box = render(`
    <div role="tree" aria-label="Files" aria-disabled="true">
      <div role="treeitem" tabindex="-1">README.md</div>
    </div>`);
  expect(await patternProblems(box, 'tree')).toEqual([]);
  const none = render(`
    <div role="tree" aria-label="Files">
      <div role="treeitem" tabindex="-1">README.md</div>
    </div>`);
  expect((await patternProblems(none, 'tree')).join('\n')).toMatch(/has no tab stop/);
});

it('a native radio group passes when styles hide its first radio, which Tab skips', async () => {
  const root = render(`
    <div role="radiogroup" aria-label="Size">
      <label style="display: none"><input type="radio" name="size" value="s">Small</label>
      <label><input type="radio" name="size" value="m">Medium</label>
    </div>`);
  await expect(checkPattern(root, 'radio-group')).resolves.toBeUndefined();
});

it('a hand-made listbox passes when the slot it renders an option in is hidden', async () => {
  const root = render(`<div role="listbox" aria-label="Fruit">
    <div role="option" aria-selected="true" tabindex="0">Apple</div>
    <div role="option" aria-selected="false" tabindex="-1" slot="closed">Apricot</div>
    <div role="option" aria-selected="false" tabindex="-1">Avocado</div>
  </div>`);
  root.attachShadow({
    mode: 'open',
  }).innerHTML = `<slot></slot><slot name="closed" style="display: none"></slot>`;
  rove(root, '[role=option]:not([slot])', {
    onMove: selectOnly('[role=option]'),
  });
  await checkPattern(root, 'listbox');
});

// UI SDK 203f75c1: hand-made markup stands in for upstream's radio group primitive.
it('radio group with the hidden native radios a form needs', async () => {
  const root = render(`<div role="radiogroup" aria-label="Size">
    <div role="radio" aria-checked="false" tabindex="-1">Small</div><input type="radio" name="size" value="s" aria-hidden="true" tabindex="-1">
    <div role="radio" aria-checked="true" tabindex="0">Medium</div><input type="radio" name="size" value="m" checked aria-hidden="true" tabindex="-1">
  </div>`);
  const check = (item: HTMLElement) => {
    for (const radio of root.querySelectorAll('[role=radio]')) {
      radio.setAttribute('aria-checked', String(radio === item));
    }
  };
  rove(root, '[role=radio]', { onMove: check });
  rove(root, '[role=radio]', { next: 'ArrowRight', previous: 'ArrowLeft', onMove: check });
  await checkPattern(root, 'radio-group');
});

it('a hand-made checkbox group passes with a hidden native input beside its checkboxes', async () => {
  const group = document.body.appendChild(document.createElement('div'));
  group.innerHTML = `<div role="group" aria-label="Toppings">
    <button role="checkbox" aria-checked="true" aria-label="Cheese"></button>
    <input type="checkbox" checked aria-hidden="true" tabindex="-1">
  </div>`;
  const cheese = query(group, 'button', HTMLButtonElement);
  cheese.addEventListener('click', () =>
    cheese.setAttribute('aria-checked', String(cheese.getAttribute('aria-checked') !== 'true')),
  );
  await expect(checkPattern(group, 'checkbox')).resolves.toBeUndefined();
});

// UI SDK 83c18633: a hand-made select stands in for upstream's select primitive. Its trigger is
// the tab stop, and Space on an option chooses it and closes the list, so neither is asked of it.
it('the open list of a select, which its trigger owns', async () => {
  const root = render(`<div>
    <button type="button" role="combobox" aria-label="Fruit" aria-expanded="true" aria-controls="fruit">Apricot</button>
    <div role="listbox" id="fruit" tabindex="-1" aria-label="Fruit">
      <div role="option" aria-selected="false" tabindex="-1">Apple</div>
      <div role="option" aria-selected="true" tabindex="-1">Apricot</div>
      <div role="option" aria-selected="false" tabindex="-1">Avocado</div>
    </div>
  </div>`);
  const list = query(root, '[role=listbox]', HTMLElement);
  rove(list, '[role=option]');
  await checkPattern(list, 'listbox');
  expect(list.querySelector('[aria-selected=true]')?.textContent).toBe('Apricot');
});

// UI SDK 0406bb16: hand-made controls stand in for upstream's primitives.
it('read-only controls, which take focus and keep their state', async () => {
  const wifi = render(
    `<button type="button" role="switch" aria-checked="true" aria-readonly="true">Wi-Fi</button>`,
  );
  await checkPattern(wifi, 'switch');
  const accept = render(
    `<div role="checkbox" tabindex="0" aria-checked="false" aria-readonly="true">Accept</div>`,
  );
  await checkPattern(accept, 'checkbox');
  const volume = render(
    `<div role="slider" tabindex="0" aria-label="Volume" aria-readonly="true" aria-valuemin="0" aria-valuemax="100" aria-valuenow="30"></div>`,
  );
  await checkPattern(volume, 'slider');
  const size = render(`<div role="radiogroup" aria-label="Size" aria-readonly="true">
    <div role="radio" aria-checked="false" tabindex="-1">Small</div>
    <div role="radio" aria-checked="true" tabindex="0">Medium</div>
    <div role="radio" aria-checked="false" tabindex="-1">Large</div>
  </div>`);
  rove(size, '[role=radio]');
  rove(size, '[role=radio]', { next: 'ArrowRight', previous: 'ArrowLeft' });
  await checkPattern(size, 'radio-group');
  expect(size.querySelector('[aria-checked=true]')?.textContent).toBe('Medium');
});

// Tab wraps by hand inside `#box`, the way a dialog keeps focus inside, from its first button.
function trapTab(root: HTMLElement) {
  const box = query(root, '#box', HTMLElement);
  box.addEventListener('keydown', event => {
    if (event.key !== 'Tab') {
      return;
    }
    event.preventDefault();
    const stops = [...box.querySelectorAll('button')];
    const next =
      stops[
        (stops.findIndex(stop => stop === document.activeElement) +
          (event.shiftKey ? stops.length - 1 : 1)) %
          stops.length
      ];
    next?.focus();
  });
  query(root, '#one', HTMLElement).focus();
  return root;
}

// UI SDK a63834dc.
it('a hand-made dialog that keeps Tab inside and leaves the page usable passes without aria-modal', async () => {
  const root = render(`<div>
    <main><button id="opener" aria-haspopup="dialog" aria-expanded="true" aria-controls="box">Open</button></main>
    <aside inert>A closed panel</aside>
    <div id="box" role="dialog" aria-label="Box"><button id="one">One</button><button id="two">Two</button></div>
  </div>`);
  const box = query(root, '#box', HTMLElement);
  const opener = query(root, '#opener', HTMLElement);
  box.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key === 'Escape') {
      box.hidden = true;
      opener.setAttribute('aria-expanded', 'false');
      opener.focus();
    }
  });
  opener.addEventListener('click', () => {
    box.hidden = false;
    opener.setAttribute('aria-expanded', 'true');
    query(root, '#one', HTMLElement).focus();
  });
  await checkPattern(trapTab(root), 'dialog');
});

it('a dialog with no trigger that leaves the page beside it usable passes without aria-modal', async () => {
  const root = render(`<div>
    <aside inert>A closed panel</aside>
    <main>
      <p>The page</p>
      <div id="box" role="dialog" aria-label="Box"><button id="one">One</button><button id="two">Two</button></div>
      <button id="after">After</button>
    </main>
  </div>`);
  const box = query(root, '#box', HTMLElement);
  box.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key === 'Escape') {
      box.hidden = true;
      // With no trigger to return to, focus goes on to the page; hidden, it would fall to the body.
      query(root, '#after', HTMLElement).focus();
    }
  });
  query(root, '#one', HTMLElement).focus();
  await checkPattern(root, 'dialog');
});

// UI SDK b013fba0.
it('settle waits for a frame scheduled after an event', async () => {
  let ran = false;
  requestAnimationFrame(() => {
    ran = true;
  });
  await settle();
  expect(ran).toBe(true);
});

describe('broken markup fails', () => {
  it("a listbox whose arrows don't move past an option its styles hide", async () => {
    const root = render(`
      <div role="listbox" aria-label="Fruit">
        <div role="option" aria-selected="true" tabindex="0">Apple</div>
        <div role="option" aria-selected="false" tabindex="-1" style="display: none">Apricot</div>
        <div role="option" aria-selected="false" tabindex="-1">Avocado</div>
      </div>`);
    await expect(checkPattern(root, 'listbox')).rejects.toThrow(/ArrowDown/);
  });

  it('a tree branch whose group its styles hide, without aria-expanded', async () => {
    const root = render(`
      <div role="tree" aria-label="Files">
        <div role="treeitem" tabindex="0">src
          <div role="group" style="display: none"><div role="treeitem" tabindex="-1">index.ts</div></div>
        </div>
      </div>`);
    await expect(checkPattern(root, 'tree')).rejects.toThrow(
      /has child items but no aria-expanded/,
    );
  });

  // UI SDK a63834dc: replaces "a dialog that keeps Tab inside without aria-modal".
  it.each([
    [
      'with its trigger',
      `<button aria-haspopup="dialog" aria-expanded="true" aria-controls="box">Open</button>`,
      '',
    ],
    ['with what sits beside it', `<p>The page</p>`, ''],
    ['behind a backdrop beside it', `<p>The page</p>`, `<div></div>`],
  ])(
    'a dialog that makes the page behind it inert, %s, without aria-modal',
    async (_name, page, backdrop) => {
      const root = render(`<div>
      <main inert>${page}</main>
      <div>${backdrop}<div id="box" role="dialog" aria-label="Box"><button id="one">One</button><button id="two">Two</button></div></div>
    </div>`);
      await expect(checkPattern(trapTab(root), 'dialog')).rejects.toThrow(
        /is modal but has no aria-modal="true"/,
      );
    },
  );

  it('a modal dialog whose Tab keeps focus where it is', async () => {
    const root = render(`<div>
      <div role="dialog" aria-modal="true" aria-label="Box"><button id="one">One</button><button id="two">Two</button></div>
      <button id="after">After</button>
    </div>`);
    const box = query(root, '[role=dialog]', HTMLElement);
    box.addEventListener('keydown', event => {
      if (isComposing(event)) return;
      if (event.key === 'Tab') {
        event.preventDefault();
      }
      if (event.key === 'Escape') {
        box.hidden = true;
        query(root, '#after', HTMLElement).focus();
      }
    });
    query(root, '#one', HTMLElement).focus();
    const error = await checkPattern(root, 'dialog').catch((caught: Error) => caught);
    expect(String(error)).toContain(
      'checkPattern found 2 problems with the dialog pattern:\n- div[role=dialog]: Tab keeps focus on button#one',
    );
    expect(String(error)).toContain('- div[role=dialog]: Shift+Tab keeps focus on button#one');
  });

  // UI SDK 1e924168.
  it("an open combobox whose list sits in a popover and Escape doesn't close", async () => {
    const root = render(`
      <div>
        <input role="combobox" aria-label="Date" aria-expanded="true" aria-controls="dates" aria-haspopup="grid">
        <div popover style="display: block"><div role="grid" id="dates" aria-label="Dates"><div role="row"><div role="gridcell">1</div></div></div></div>
      </div>`);
    await expect(checkPattern(root, 'combobox')).rejects.toThrow(/Escape should close its popup/);
  });

  it('a combobox with a grid popup and no aria-haspopup', async () => {
    await expect(checkPattern(gridCombobox(''), 'combobox')).rejects.toThrow(
      `checkPattern found 1 problem with the combobox pattern:\n- input[role=combobox]: controls a grid, so it has aria-haspopup="grid"`,
    );
  });

  it('an accordion header button with no name', async () => {
    const root = render(`
      <div>
        <h3><button type="button" aria-expanded="false" aria-controls="panel"></button></h3>
        <div id="panel" hidden>Ships in a day.</div>
      </div>`);
    const button = query(root, 'button', HTMLButtonElement);
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      query(root, '#panel', HTMLElement).hidden = expanded;
    });
    await expect(checkPattern(root, 'accordion')).rejects.toThrow(
      'checkPattern found 1 problem with the accordion pattern:\n- button: has no accessible name',
    );
  });

  it('a tablist with two tab stops', async () => {
    const root = render(`
      <div>
        <div role="tablist" aria-label="Settings">
          <button role="tab" id="tab-a" aria-selected="true" aria-controls="panel-a" tabindex="0">Account</button>
          <button role="tab" id="tab-b" aria-selected="false" aria-controls="panel-b" tabindex="0">Password</button>
        </div>
        <div role="tabpanel" id="panel-a" aria-labelledby="tab-a">Account panel</div>
        <div role="tabpanel" id="panel-b" aria-labelledby="tab-b" hidden>Password panel</div>
      </div>`);
    rove(query(root, '[role=tablist]', HTMLElement), '[role=tab]', {
      next: 'ArrowRight',
      previous: 'ArrowLeft',
      onMove: selectOnly('[role=tab]'),
    });
    await expect(checkPattern(root, 'tabs')).rejects.toThrow(
      'checkPattern found 1 problem with the tabs pattern:\n- div[role=tablist]: has 2 tab stops (button#tab-a[role=tab], button#tab-b[role=tab]); a composite has one',
    );
  });

  it('a listbox option without aria-selected', async () => {
    // Names that start alike, so typeahead has no single target and stays out of it.
    const root = render(`
      <div role="listbox" aria-label="Fruit">
        <div role="option" id="apple" aria-selected="true" tabindex="0">Apple</div>
        <div role="option" id="apricot" tabindex="-1">Apricot</div>
        <div role="option" id="avocado" aria-selected="false" tabindex="-1">Avocado</div>
      </div>`);
    rove(root, '[role=option]', { onMove: selectOnly('[role=option]') });
    await expect(checkPattern(root, 'listbox')).rejects.toThrow(
      `checkPattern found 1 problem with the listbox pattern:\n- div#apricot[role=option]: has no aria-selected`,
    );
  });

  it('an aria-controls that points nowhere', async () => {
    const root = render(`
      <div>
        <button type="button" aria-expanded="true" aria-controls="details">Details</button>
        <div id="detail">More about it.</div>
      </div>`);
    const button = query(root, 'button', HTMLButtonElement);
    button.addEventListener('click', () =>
      button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true')),
    );
    await expect(checkPattern(root, 'disclosure')).rejects.toThrow(
      `checkPattern found 1 problem with the disclosure pattern:\n- button "Details": aria-controls points at "details", which isn't in the page`,
    );
  });

  // UI SDK 0406bb16.
  it('a read-only switch that Space still toggles', async () => {
    const button = render(
      `<button type="button" role="switch" aria-checked="true" aria-readonly="true">Encrypt backups</button>`,
    );
    button.addEventListener('click', () =>
      button.setAttribute('aria-checked', String(button.getAttribute('aria-checked') !== 'true')),
    );
    await expect(checkPattern(button, 'switch')).rejects.toThrow(
      `checkPattern found 1 problem with the switch pattern:\n- button[role=switch] "Encrypt backups": Space changed aria-checked from "true", but aria-readonly="true" says it can't change`,
    );
  });

  it('a read-only slider whose arrows still move it', async () => {
    const thumb = render(
      `<div role="slider" tabindex="0" aria-label="Volume" aria-readonly="true" aria-valuenow="30"></div>`,
    );
    thumb.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') {
        thumb.setAttribute('aria-valuenow', '31');
      }
    });
    await expect(checkPattern(thumb, 'slider')).rejects.toThrow(
      `ArrowRight changed the value from 30 to 31, but aria-readonly="true" says it can't change`,
    );
  });

  it('a read-only radio group whose arrows still check', async () => {
    const root = render(`<div role="radiogroup" aria-label="Size" aria-readonly="true">
      <div role="radio" aria-checked="true" tabindex="0">Small</div>
      <div role="radio" aria-checked="false" tabindex="-1">Medium</div>
    </div>`);
    rove(root, '[role=radio]', {
      onMove: item => {
        for (const radio of root.querySelectorAll('[role=radio]')) {
          radio.setAttribute('aria-checked', String(radio === item));
        }
      },
    });
    await expect(checkPattern(root, 'radio-group')).rejects.toThrow(
      `[role=radio] "Medium": ArrowDown checked it, but the group's aria-readonly="true" says it can't change`,
    );
  });

  it('a read-only radio group whose arrows clear its radio', async () => {
    const root = render(`<div role="radiogroup" aria-label="Size" aria-readonly="true">
      <div role="radio" aria-checked="true" tabindex="0">Small</div>
      <div role="radio" aria-checked="false" tabindex="-1">Medium</div>
    </div>`);
    rove(root, '[role=radio]', {
      onMove: () => {
        for (const radio of root.querySelectorAll('[role=radio]')) {
          radio.setAttribute('aria-checked', 'false');
        }
      },
    });
    await expect(checkPattern(root, 'radio-group')).rejects.toThrow(
      `[role=radio] "Small": ArrowDown unchecked it, but the group's aria-readonly="true" says it can't change`,
    );
  });

  it('a disclosure button with no name', async () => {
    const button = render(`<button type="button" aria-expanded="false"></button>`);
    button.addEventListener('click', () =>
      button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true')),
    );
    await expect(checkPattern(button, 'disclosure')).rejects.toThrow(
      'checkPattern found 1 problem with the disclosure pattern:\n- button: has no accessible name',
    );
  });

  it("arrows that don't move", async () => {
    const root = render(`
      <div role="listbox" aria-label="Fruit">
        <div role="option" id="apple" aria-selected="true" tabindex="0">Apple</div>
        <div role="option" id="banana" aria-selected="false" tabindex="-1">Banana</div>
      </div>`);
    const error = await checkPattern(root, 'listbox').catch((caught: Error) => caught);
    expect(String(error)).toContain(
      'div#apple[role=option]: ArrowDown should move focus to the next option, div#banana[role=option], but focus stayed (APG listbox).',
    );
  });

  it("arrows that don't swap right to left", async () => {
    const root = render(`
      <div dir="rtl">
        <div role="tablist" aria-label="Settings">
          <button role="tab" id="tab-a" aria-selected="true" aria-controls="panel" tabindex="0">Account</button>
          <button role="tab" id="tab-b" aria-selected="false" tabindex="-1">Password</button>
          <button role="tab" id="tab-c" aria-selected="false" tabindex="-1">Billing</button>
        </div>
        <div role="tabpanel" id="panel" aria-labelledby="tab-a">Panel</div>
      </div>`);
    rove(query(root, '[role=tablist]', HTMLElement), '[role=tab]', {
      next: 'ArrowRight',
      previous: 'ArrowLeft',
    });
    const error = await checkPattern(root, 'tabs').catch((caught: Error) => caught);
    expect(String(error)).toContain(
      'button#tab-a[role=tab]: ArrowLeft should move focus to the next tab',
    );
  });

  it('a key that drops focus to the body', async () => {
    const root = render(`
      <div role="radiogroup" aria-label="Size">
        <button role="radio" aria-checked="true" tabindex="0">Small</button>
        <button role="radio" aria-checked="false" tabindex="-1">Large</button>
      </div>`);
    root.addEventListener('keydown', event => {
      if (event.key.startsWith('Arrow')) {
        ofType(event.target, Element, 'the target').remove();
      }
    });
    await expect(checkPattern(root, 'radio-group')).rejects.toThrow(
      `- button[role=radio] "Small": after ArrowDown, focus fell to the body`,
    );
  });

  it('one error lists every problem', async () => {
    const root = render(`
      <div role="listbox">
        <div role="option" tabindex="0">Apple</div>
        <button role="option" tabindex="0">Banana</button>
      </div>`);
    const error = await checkPattern(root, 'listbox').catch((caught: Error) => caught);
    const message = String(error);
    expect(message).toContain('- div[role=listbox]: has no accessible name');
    expect(message).toContain(`- div[role=option] "Apple": has no aria-selected`);
    expect(message).toContain('- div[role=listbox]: has 2 tab stops');
  });

  it("a pattern it doesn't support yet says which it does", async () => {
    // A feed isn't a pattern it checks yet, which its type says too; a JS caller can still pass it.
    const feedIsAPattern: Assignable<'feed', Pattern> = false;
    expect(feedIsAPattern).toBe(false);
    const checked: unknown = Reflect.apply(checkPattern, undefined, [
      render(`<div role="feed"></div>`),
      'feed',
    ]);
    await expect(checked).rejects.toThrow(
      'checkPattern doesn\'t support "feed" yet. It supports listbox, menu, menubar, tabs, radio-group',
    );
  });
});

// A non-modal popover with role dialog, like Ark's: Enter on the trigger
// opens it with focus inside, and Escape or focus leaving it closes it and
// unmounts it. Tab out of it reaches the button after the trigger.
function popover() {
  const root = render(`<div>
    <button id="opener" aria-haspopup="dialog" aria-expanded="false" aria-controls="box">Open</button>
    <button id="after">After</button>
  </div>`);
  const opener = query(root, '#opener', HTMLElement);
  const box = render(`<div id="box" role="dialog" aria-label="Box"><button>One</button></div>`);
  const show = (open: boolean) => {
    if (open) {
      opener.after(box);
    } else {
      box.remove();
    }
    opener.setAttribute('aria-expanded', String(open));
  };
  opener.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key === 'Enter') {
      show(true);
      query(box, 'button', HTMLButtonElement).focus();
    }
  });
  box.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key === 'Escape') {
      show(false);
      opener.focus();
    }
  });
  box.addEventListener('focusout', event => {
    if (!(event.relatedTarget instanceof Node && box.contains(event.relatedTarget))) {
      show(false);
    }
  });
  show(false);
  opener.focus();
  opener.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  return root;
}

it('a non-modal popover that closes when Tab leaves it passes the dialog pattern', async () => {
  const problems = await patternProblems(popover(), 'dialog');
  expect(problems).toEqual([]);
  expect(document.getElementById('box')).not.toBe(null);
});

// A hand-made tooltip, rendered in the body the way a portal renders it:
// open, named by the trigger's aria-describedby, and gone on Escape.
function tooltip({ describedby = true, content = 'Copies the link' } = {}) {
  const root = render(`<div><button type="button" id="copy">Copy</button></div>`);
  const trigger = query(root, 'button', HTMLButtonElement);
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.setAttribute('role', 'tooltip');
  tip.innerHTML = content;
  document.body.append(tip);
  if (describedby) {
    trigger.setAttribute('aria-describedby', 'tip');
  }
  trigger.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key === 'Escape') {
      tip.remove();
      trigger.removeAttribute('aria-describedby');
    }
  });
  trigger.focus();
  return root;
}

describe('tooltip', () => {
  it('checkPattern tooltip: 0 problems on a correct fixture', async () => {
    expect(await patternProblems(tooltip(), 'tooltip')).toEqual([]);
  });

  it('checkPattern tooltip reports missing aria-describedby', async () => {
    await expect(checkPattern(tooltip({ describedby: false }), 'tooltip')).rejects.toThrow(
      'checkPattern found 1 problem with the tooltip pattern:\n- div#tip[role=tooltip]: no element has aria-describedby naming it',
    );
  });

  it('reports a tooltip with no id, one that holds focusable elements, and an Escape that keeps it', async () => {
    const root = render(`<div><button type="button" aria-describedby="x">Copy</button></div>`);
    const tip = render(`<div role="tooltip">Copied <a href="/undo">Undo</a></div>`);
    query(root, 'button', HTMLButtonElement).focus();
    const problems = await patternProblems(root, 'tooltip', { exempt: ['points at "x"'] });
    expect(problems).toEqual([
      'div[role=tooltip]: has no id, so no aria-describedby can name it (APG tooltip).',
      'div[role=tooltip]: holds a focusable a "Undo"; a tooltip never takes focus, so an interactive one is exempt (APG tooltip).',
      'div[role=tooltip]: no element has aria-describedby naming it, so its trigger is not described by it (APG tooltip).',
      'div[role=tooltip]: Escape should close it (APG tooltip).',
    ]);
    expect(tip.isConnected).toBe(true);
  });

  it('a page with no open tooltip', async () => {
    await expect(checkPattern(render(`<button>Copy</button>`), 'tooltip')).rejects.toThrow(
      'has no open tooltip; open it before checking the tooltip pattern.',
    );
  });
});

// A hand-made toggle group: arrows rove, a click toggles aria-pressed.
function toggleGroup(markup: string) {
  const root = render(markup);
  rove(root, 'button', { next: 'ArrowRight', previous: 'ArrowLeft' });
  for (const button of root.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
    });
  }
  return root;
}

describe('toggle-group', () => {
  it('a hand-made toggle group passes', async () => {
    const root = toggleGroup(`
      <div role="group" aria-label="Text style">
        <button type="button" aria-pressed="true" tabindex="0">Bold</button>
        <button type="button" aria-pressed="false" tabindex="-1">Italic</button>
        <button type="button" aria-pressed="false" tabindex="-1">Underline</button>
      </div>`);
    expect(await patternProblems(root, 'toggle-group')).toEqual([]);
  });

  it('a toggle group with every item disabled has no tab stop and passes', async () => {
    const root = render(`
      <div role="group" aria-label="Text style">
        <button type="button" aria-pressed="false" disabled>Bold</button>
        <button type="button" aria-pressed="false" disabled>Italic</button>
      </div>`);
    expect(await patternProblems(root, 'toggle-group')).toEqual([]);
  });

  it('an item without aria-pressed', async () => {
    const root = toggleGroup(`
      <div role="group" aria-label="Text style">
        <button type="button" aria-pressed="false" tabindex="0">Bold</button>
        <button type="button" tabindex="-1">Italic</button>
      </div>`);
    const problems = await patternProblems(root, 'toggle-group');
    expect(problems.some(p => p.startsWith('button') && p.includes('has no aria-pressed'))).toBe(
      true,
    );
  });

  it('a group without a name, two tab stops and an item Space does not toggle', async () => {
    const root = render(`
      <div role="group">
        <button type="button" aria-pressed="false" tabindex="0">Bold</button>
        <button type="button" aria-pressed="false" tabindex="0">Italic</button>
      </div>`);
    const problems = (await patternProblems(root, 'toggle-group')).join('\n');
    expect(problems).toContain('div[role=group]: has no accessible name');
    expect(problems).toContain('has 2 tab stops');
    expect(problems).toContain('Space should change aria-pressed');
  });

  it("arrows that don't move", async () => {
    const root = render(`
      <div role="group" aria-label="Text style">
        <button type="button" aria-pressed="false" tabindex="0">Bold</button>
        <button type="button" aria-pressed="false" tabindex="-1">Italic</button>
      </div>`);
    const problems = (await patternProblems(root, 'toggle-group')).join('\n');
    expect(problems).toContain('ArrowRight should move focus to the next');
  });
});

it('patternProblems returns problems instead of throwing', async () => {
  document.body.innerHTML = '<div role="tablist"><button role="tab">A</button></div>';
  const problems = await patternProblems(document.body, 'tabs');
  expect(problems.some(p => p.includes('has no accessible name'))).toBe(true);
});

it('exempt drops matching problems', async () => {
  document.body.innerHTML =
    '<div role="tablist"><button role="tab" aria-selected="true" tabindex="0">A</button></div>';
  const problems = await patternProblems(document.body, 'tabs', {
    exempt: ['has no accessible name'],
  });
  expect(problems.some(p => p.includes('has no accessible name'))).toBe(false);
});

it('STRICTER_THAN_APG drops the problems the APG does not require', async () => {
  const tablist = render(`
    <div>
      <div role="tablist">
        <button role="tab" id="tab-a" aria-selected="true" aria-controls="panel-a" tabindex="0">Account</button>
        <button role="tab" id="tab-b" aria-selected="false" aria-controls="panel-b" tabindex="-1">Password</button>
      </div>
      <div role="tabpanel" id="panel-a" aria-labelledby="tab-a">Account panel</div>
      <div role="tabpanel" id="panel-b" aria-labelledby="tab-b" hidden>Password panel</div>
    </div>`);
  rove(query(tablist, '[role=tablist]', HTMLElement), '[role=tab]', {
    next: 'ArrowRight',
    previous: 'ArrowLeft',
    onMove: selectOnly('[role=tab]'),
  });
  expect(await patternProblems(tablist, 'tabs')).toEqual([
    expect.stringContaining('has no accessible name; give it aria-label or aria-labelledby'),
  ]);
  expect(await patternProblems(tablist, 'tabs', { exempt: STRICTER_THAN_APG })).toEqual([]);
  tablist.remove();

  const dialog = render(`<div>
    <main inert><p>The page</p></main>
    <div id="box" role="dialog" aria-label="Box"><button id="one">One</button><button id="two">Two</button></div>
  </div>`);
  const box = query(dialog, '#box', HTMLElement);
  // The page beside it is inert, so the dialog is modal; Tab wraps by hand and Escape closes it.
  box.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key === 'Escape') {
      box.hidden = true;
    }
    if (event.key !== 'Tab') {
      return;
    }
    event.preventDefault();
    const stops = [...box.querySelectorAll('button')];
    const next =
      stops[
        (stops.findIndex(stop => stop === document.activeElement) +
          (event.shiftKey ? stops.length - 1 : 1)) %
          stops.length
      ];
    next?.focus();
  });
  query(dialog, '#one', HTMLElement).focus();
  expect(await patternProblems(dialog, 'dialog')).toContainEqual(
    expect.stringContaining('has no aria-modal="true"'),
  );
  expect(
    (await patternProblems(dialog, 'dialog', { exempt: STRICTER_THAN_APG })).filter(problem =>
      problem.includes('aria-modal'),
    ),
  ).toEqual([]);
});

it('act wraps every key press and focus move, with what each schedules', async () => {
  const root = render(`
    <div role="menubar" aria-label="App">
      <div role="menuitem" tabindex="0">File</div>
      <div role="menuitem" tabindex="-1">Edit</div>
    </div>`);
  rove(root, '[role=menuitem]', { next: 'ArrowRight', previous: 'ArrowLeft' });
  let inside = false;
  let calls = 0;
  const outside: string[] = [];
  const record = (event: Event) => {
    if (!inside) {
      outside.push(event.type);
    }
  };
  document.addEventListener('keydown', record, true);
  document.addEventListener('focusin', record, true);
  const act = async (fn: () => Promise<void>) => {
    calls++;
    inside = true;
    try {
      await fn();
    } finally {
      inside = false;
    }
  };
  try {
    await checkPattern(root, 'menubar', { act });
  } finally {
    document.removeEventListener('keydown', record, true);
    document.removeEventListener('focusin', record, true);
  }
  expect(calls).toBeGreaterThan(0);
  expect(outside).toEqual([]);
});

it('Escape is checked after what it schedules, like a close and focus return a frame later', async () => {
  const root = render(`<div>
    <button id="opener" aria-haspopup="dialog" aria-expanded="true" aria-controls="box">Open</button>
    <div id="box" role="dialog" aria-modal="true" aria-label="Box"><button id="one">One</button></div>
  </div>`);
  const opener = query(root, '#opener', HTMLElement);
  const box = query(root, '#box', HTMLElement);
  // Tab stays on the one button, the way a modal dialog keeps focus inside.
  box.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    if (event.key === 'Tab') {
      event.preventDefault();
    }
    if (event.key === 'Escape') {
      requestAnimationFrame(() => {
        box.hidden = true;
        opener.setAttribute('aria-expanded', 'false');
        requestAnimationFrame(() => opener.focus());
      });
    }
  });
  query(root, '#one', HTMLElement).focus();
  const problems = await patternProblems(root, 'dialog');
  expect(problems.filter(problem => /Escape|fell to the body/.test(problem))).toEqual([]);
  expect(box.hidden).toBe(true);
});

// A hand-made number field: an input with role spinbutton that ArrowUp/Down, Home and End step
// and Enter reads, and two steppers out of the Tab order.
function spinbuttonFixture({
  valueNow = true,
  stepperTabIndex = '-1',
  dead = [],
}: {
  valueNow?: boolean;
  stepperTabIndex?: string;
  dead?: string[];
} = {}) {
  const root = render(`<div>
    <label for="qty">Quantity</label>
    <input id="qty" role="spinbutton" type="text" value="5" aria-valuemin="0" aria-valuemax="10" aria-valuenow="5">
    <button type="button" tabindex="${stepperTabIndex}" aria-label="increment value" aria-controls="qty">+</button>
    <button type="button" tabindex="${stepperTabIndex}" aria-label="decrease value" aria-controls="qty">-</button>
  </div>`);
  const input = query(root, '#qty', HTMLInputElement);
  const show = (value: number) => {
    input.value = String(value);
    if (valueNow) {
      input.setAttribute('aria-valuenow', String(value));
    }
  };
  if (!valueNow) {
    input.removeAttribute('aria-valuenow');
  }
  const moves: Record<string, (value: number) => number> = {
    ArrowUp: value => value + 1,
    ArrowDown: value => value - 1,
    Home: () => 0,
    End: () => 10,
    Enter: value => value,
  };
  input.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    const move = moves[event.key];
    if (!move || dead.includes(event.key)) {
      return;
    }
    event.preventDefault();
    show(Math.min(10, Math.max(0, move(Number(input.value)))));
  });
  return { root, input };
}

it('a hand-made spinbutton passes and gets its value back', async () => {
  const { root, input } = spinbuttonFixture();
  expect(await patternProblems(root, 'spinbutton')).toEqual([]);
  expect([input.value, input.getAttribute('aria-valuenow')]).toEqual(['5', '5']);
});

it('checkPattern spinbutton flags a key that does not step, and Home/End that miss the bounds', async () => {
  const keyProblems = async (dead: string[]) =>
    (await patternProblems(spinbuttonFixture({ dead }).root, 'spinbutton')).filter(problem =>
      problem.includes('should'),
    );
  expect(await keyProblems(['ArrowUp'])).toEqual([
    expect.stringContaining('ArrowUp should raise the value from 5'),
  ]);
  expect(await keyProblems(['ArrowDown'])).toEqual([
    expect.stringContaining('ArrowDown should lower the value from 6'),
  ]);
  expect(await keyProblems(['Home', 'End'])).toEqual([
    expect.stringContaining('End should set the value to its maximum, 10'),
    expect.stringContaining('Home should set the value to its minimum, 0'),
  ]);
});

it('checkPattern spinbutton flags a missing aria-valuenow, and steppers in the Tab order', async () => {
  const { root } = spinbuttonFixture({ valueNow: false, stepperTabIndex: '0' });
  const problems = await patternProblems(root, 'spinbutton');
  expect(
    problems.filter(problem => problem.includes('has the value "5" but no aria-valuenow')),
  ).toHaveLength(1);
  expect(
    problems.filter(problem => problem.includes('is a stepper in the Tab order')),
  ).toHaveLength(2);
});

it('checkPattern spinbutton flags aria-valuenow out of its bounds, unless the field is invalid', async () => {
  const { root, input } = spinbuttonFixture();
  input.setAttribute('aria-valuenow', '15');
  input.value = '15';
  const outside = (problems: string[]) =>
    problems.filter(problem => problem.includes('is outside aria-valuemin'));
  expect(outside(await patternProblems(root, 'spinbutton'))).toHaveLength(1);
  input.value = '15';
  input.setAttribute('aria-valuenow', '15');
  input.setAttribute('aria-invalid', 'true');
  expect(outside(await patternProblems(root, 'spinbutton'))).toEqual([]);
});

it('an empty spinbutton needs no aria-valuenow', async () => {
  const { root, input } = spinbuttonFixture();
  input.value = '';
  input.removeAttribute('aria-valuenow');
  input.readOnly = true;
  expect(await patternProblems(root, 'spinbutton')).toEqual([]);
});

it('a native input type=number passes spinbutton', async () => {
  const root = render(`<div>
    <label>Quantity <input type="number" min="0" max="10" value="5"></label>
  </div>`);
  expect(await patternProblems(root, 'spinbutton')).toEqual([]);
});

it('checkPattern spinbutton flags a root with no spinbutton', async () => {
  const root = render('<div><input type="text" aria-label="Name"></div>');
  expect(await patternProblems(root, 'spinbutton')).toEqual([
    expect.stringContaining("has no element with role spinbutton, so it isn't a spinbutton"),
  ]);
});

// A window splitter done by hand: arrows move it by 10 within its bounds, Home and End
// to them, and Enter collapses it and puts it back.
function splitter(markup: string) {
  const root = render(markup);
  const thumb = query(root, '[role=separator]', HTMLElement);
  let restore = 0;
  thumb.addEventListener('keydown', event => {
    if (isComposing(event)) return;
    const now = Number(thumb.getAttribute('aria-valuenow'));
    const moves: Record<string, number> = {
      ArrowLeft: now - 10,
      ArrowRight: now + 10,
      Home: 0,
      End: 100,
    };
    let next = moves[event.key];
    if (event.key === 'Enter') {
      next = now ? 0 : restore;
      restore = now;
    }
    if (next === undefined) return;
    event.preventDefault();
    thumb.setAttribute('aria-valuenow', String(Math.min(100, Math.max(0, next))));
  });
  return root;
}

describe('window-splitter', () => {
  const good = `
    <div>
      <nav id="nav" aria-label="Navigation">Links</nav>
      <div role="separator" tabindex="0" aria-orientation="vertical" aria-label="Navigation"
        aria-controls="nav" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100"></div>
      <main>Content</main>
    </div>`;

  it('a hand-made splitter passes and is left where it was', async () => {
    const root = splitter(good);
    expect(await patternProblems(root, 'window-splitter')).toEqual([]);
    expect(query(root, '[role=separator]', Element).getAttribute('aria-valuenow')).toBe('40');
  });

  it('a splitter at its maximum passes', async () => {
    const root = splitter(good.replace('aria-valuenow="40"', 'aria-valuenow="100"'));
    expect(await patternProblems(root, 'window-splitter')).toEqual([]);
  });

  it('a splitter with no name, value, pane or tab stop', async () => {
    const root = render(`<div><div role="separator" aria-orientation="vertical"></div></div>`);
    const problems = (await patternProblems(root, 'window-splitter')).join('\n');
    expect(problems).toContain('has no accessible name');
    expect(problems).toContain('has no aria-valuenow');
    expect(problems).toContain('names no primary pane with aria-controls');
    expect(problems).toContain('takes no focus');
  });

  it("arrows that don't move it, and an End short of its maximum", async () => {
    const still = render(good);
    expect((await patternProblems(still, 'window-splitter')).join('\n')).toContain(
      'ArrowLeft and ArrowRight should move the splitter',
    );
    document.body.replaceChildren();
    const root = splitter(good);
    query(root, '[role=separator]', Element).addEventListener(
      'keydown',
      event => {
        if (!(event instanceof KeyboardEvent) || event.key !== 'End') return;
        event.stopImmediatePropagation();
        ofType(event.target, Element, 'the target').setAttribute('aria-valuenow', '90');
      },
      { capture: true },
    );
    expect((await patternProblems(root, 'window-splitter')).join('\n')).toContain(
      'End should move the splitter to its maximum, 100',
    );
  });

  it('a horizontal splitter moves with ArrowUp and ArrowDown', async () => {
    const root = render(good.replace('aria-orientation="vertical"', ''));
    expect((await patternProblems(root, 'window-splitter')).join('\n')).toContain(
      'ArrowUp and ArrowDown should move the splitter',
    );
  });
});

// A grid done by hand: one tab stop that the arrows, Home, End and Ctrl+Home/End move
// between cells, without wrapping.
function grid(markup: string) {
  const root = render(markup);
  const rows = () =>
    [...root.querySelectorAll('[role=row]')].map(row => [
      ...queryAll(row, '[role=gridcell], [role=columnheader]', HTMLElement),
    ]);
  root.addEventListener('keydown', event => {
    const all = rows();
    const r = all.findIndex(row => row.some(cell => cell === document.activeElement));
    const c = defined(all[r], 'the focused row').findIndex(cell => cell === document.activeElement);
    const last = all.length - 1;
    const ctrl = event.ctrlKey;
    const moves: Record<string, [number, number]> = {
      ArrowRight: [r, c + 1],
      ArrowLeft: [r, c - 1],
      ArrowDown: [r + 1, c],
      ArrowUp: [r - 1, c],
      Home: ctrl ? [0, 0] : [r, 0],
      End: ctrl
        ? [last, defined(all[last], 'the last row').length - 1]
        : [r, defined(all[r], 'the focused row').length - 1],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const target = all[move[0]]?.[move[1]];
    if (!target) return;
    for (const cell of all.flat()) cell.tabIndex = cell === target ? 0 : -1;
    target.focus();
  });
  return root;
}

const gridMarkup = `
  <div role="grid" aria-label="Rules">
    <div role="row">
      <div role="columnheader" tabindex="0">Name</div>
      <div role="columnheader" tabindex="-1">Action</div>
      <div role="columnheader" tabindex="-1">Hits</div>
    </div>
    <div role="row">
      <div role="gridcell" tabindex="-1">SQLi</div>
      <div role="gridcell" tabindex="-1">Block</div>
      <div role="gridcell" tabindex="-1">12</div>
    </div>
    <div role="row">
      <div role="gridcell" tabindex="-1">XSS</div>
      <div role="gridcell" tabindex="-1">Monitor</div>
      <div role="gridcell" tabindex="-1">3</div>
    </div>
  </div>`;

describe('grid', () => {
  it('a hand-made grid passes and keeps its tab stop', async () => {
    const root = grid(gridMarkup);
    expect(await patternProblems(root, 'grid')).toEqual([]);
    expect(query(root, '[tabindex="0"]', Element).textContent).toBe('Name');
  });

  it('a grid entered on a middle cell passes', async () => {
    const root = grid(
      gridMarkup
        .replace('tabindex="0">Name', 'tabindex="-1">Name')
        .replace('tabindex="-1">Block', 'tabindex="0">Block'),
    );
    expect(await patternProblems(root, 'grid')).toEqual([]);
  });

  it('a grid with no name, two tab stops and a cell outside a row', async () => {
    const root = grid(
      gridMarkup
        .replace(' aria-label="Rules"', '')
        .replace('tabindex="-1">Hits', 'tabindex="0">Hits')
        .replace('</div>\n  </div>', '</div>\n    <div role="gridcell">Stray</div>\n  </div>'),
    );
    const problems = (await patternProblems(root, 'grid')).join('\n');
    expect(problems).toContain('div[role=grid]: has no accessible name');
    expect(problems).toContain('has 2 tab stops');
    expect(problems).toContain('sits in no row');
  });

  it("arrows that don't move between cells", async () => {
    const root = render(gridMarkup);
    const problems = (await patternProblems(root, 'grid')).join('\n');
    expect(problems).toContain('ArrowRight should move focus to the cell to the right');
    expect(problems).toContain('ArrowDown should move focus to the cell below');
  });

  it('a Ctrl+End that stays in the row', async () => {
    const root = grid(gridMarkup);
    root.addEventListener(
      'keydown',
      event => {
        if (event.key === 'End' && event.ctrlKey) {
          event.stopImmediatePropagation();
          event.preventDefault();
        }
      },
      { capture: true },
    );
    const problems = (await patternProblems(root, 'grid')).join('\n');
    expect(problems).toContain('Control+End should move focus to the last cell in the grid');
  });
});
