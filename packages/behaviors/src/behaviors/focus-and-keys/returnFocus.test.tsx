// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Every overlay that moves focus gives it back the same way, whichever opened
// it and whatever happened to its trigger meanwhile. Ours: the trigger comes before what had focus
// (R357), an alert dialog is a dialog's `role`, the drawer shares the dialog's parts, and there
// is no date picker primitive.
import { useState } from 'react';

import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { createAgent } from '../../agent';
import { dialog } from '../../primitives/dialog/dialogPrimitive';
import { menu } from '../../primitives/menu/menuPrimitive';
import { popover } from '../../primitives/popover/popoverPrimitive';
import { select } from '../../primitives/select/selectPrimitive';
import { tour } from '../../primitives/tour/tourPrimitive';
import * as Dialog from '../../react/parts/dialog/Dialog';
import * as Menu from '../../react/parts/menu/Menu';
import * as Popover from '../../react/parts/popover/Popover';
import { Portal } from '../../react/Portal';
import { keys, settle } from '../../testing/input';
import { mount } from '../../testing/mount';
import { defined, ofType, query } from '../../tests/dom';

type Options = {
  defaultOpen?: boolean;
  open?: boolean;
  disabled?: boolean;
  finalFocus?: () => HTMLElement | null;
};
interface Kit {
  keys(...names: string[]): Promise<void>;
  click(target: Element): Promise<void>;
}
interface View extends Kit {
  api: { setOpen(open: boolean): boolean };
  state: { open: boolean };
  part(slot: string): HTMLElement | undefined;
  rerender(options: Options): void;
  unmount(): void;
}

const markup = (trigger: string, content: string) =>
  `<root><button>Before</button><trigger>${trigger}</trigger><positioner><content aria-label="${trigger}">${content}</content></positioner><button>After</button></root>`;
const items = () => [{ value: 'apple', label: 'Apple' }];

const popups: { name: string; trigger: string; mount(options: Options): View }[] = [
  {
    name: 'popover',
    trigger: 'Share',
    mount: options => mount(popover, options, markup('Share', '<button>Copy link</button>')),
  },
  {
    name: 'dialog',
    trigger: 'Rename',
    mount: options => mount(dialog, options, markup('Rename', '<close>Cancel</close>')),
  },
  {
    name: 'non-modal dialog',
    trigger: 'Inspect',
    mount: options =>
      mount(dialog, { modal: false, ...options }, markup('Inspect', '<close>Done</close>')),
  },
  {
    name: 'alert dialog',
    trigger: 'Delete',
    mount: options =>
      mount(dialog, { role: 'alertdialog', ...options }, markup('Delete', '<close>Cancel</close>')),
  },
  {
    name: 'menu',
    trigger: 'Actions',
    mount: options => mount(menu, options, markup('Actions', '<item value="copy">Copy</item>')),
  },
  {
    name: 'select',
    trigger: 'Fruit',
    mount: options =>
      mount(select, { items, ...options }, markup('Fruit', '<item value="apple">Apple</item>')),
  },
];
const popupOf = (name: string) =>
  defined(
    popups.find(popup => popup.name === name),
    name,
  );

const unmounts: (() => void)[] = [];
// Ours: the last test's closed overlay is what `opened()` reads, until its task ends.
beforeEach(() => settle());
afterEach(() => {
  cleanup();
  for (const unmount of unmounts.splice(0)) unmount();
  document.body.replaceChildren();
});

function mountPopup(popup: (typeof popups)[0], options: Options = {}) {
  const view = popup.mount(options);
  unmounts.push(view.unmount);
  return {
    view,
    api: view.api,
    isOpen: () => view.state.open,
    trigger: () => defined(view.part('trigger'), 'trigger'),
  };
}
// Ours: `keys` then the frames our overlays wait before they move focus.
const press = async (view: Kit, ...names: string[]) => {
  await view.keys(...names);
  await settle();
};
const pressOn = async (view: Kit, target: Element) => {
  await view.click(target);
  await settle();
};

const dialogOnly = (name: string) =>
  `<positioner><content aria-label="${name}"><close>Close ${name}</close></content></positioner>`;
function mountNext(name: string, options: Options = {}): View {
  const view = mount(dialog, options, `<root>${dialogOnly(name)}</root>`);
  unmounts.push(view.unmount);
  return view;
}

const findButton = (text: string) =>
  [...document.querySelectorAll('button')].find(el => el.textContent === text);
const button = (text: string) => defined(findButton(text), `the ${text} button`);
function addButton(text: string, parent: Element = document.body) {
  const el = document.createElement('button');
  el.textContent = text;
  return parent.appendChild(el);
}
function focusElsewhere(tag = 'button') {
  const elsewhere = document.body.appendChild(document.createElement(tag));
  elsewhere.textContent = 'Elsewhere';
  elsewhere.tabIndex = 0;
  elsewhere.focus();
  return elsewhere;
}
const focused = () =>
  document.activeElement === document.body ? 'the page' : document.activeElement?.textContent;

// The titles whose outcome our rules decide otherwise (phase 4 ledger, Task 6).
describe('not ported', () => {
  // R357: they put what had focus before the trigger.
  it.skip.each([
    'opened from code, closing gives focus back to what had it',
    'open from the start, closing gives focus back to what had it',
    'opened %s, it hands what had focus to the next dialog',
    'a dialog opened %s hands what had focus on through two dialogs that outlive it',
    "Dialog opened by its trigger's shortcut in a field returns focus to the field",
    'Popover opened from a contenteditable returns focus with the caret where it was',
  ])('R357: %s', () => undefined);
  // R288: a popover with several triggers.
  it.skip.each([
    'Popover closing after the trigger that opened it is gone moves focus past it, not to its other trigger',
    'Popover whose triggers all bind again while open keeps the one that opened it',
    'Popover closing after the trigger that opened it is gone and another binds moves focus past it',
    'Popover closing from its other trigger after the one that opened it is gone leaves focus there',
  ])('R288: %s', () => undefined);
});

describe.each(popups)('$name', popup => {
  it('Escape gives focus back to the trigger a key opened it from', async () => {
    const { view, trigger, isOpen } = mountPopup(popup);
    trigger().focus();
    await press(view, 'Enter');
    expect(isOpen()).toBe(true);
    await press(view, 'Escape');
    expect(isOpen()).toBe(false);
    expect(focused()).toBe(popup.trigger);
  });

  it('Escape gives focus back to the trigger a press opened it from', async () => {
    const { view, trigger, isOpen } = mountPopup(popup);
    await pressOn(view, trigger());
    expect(isOpen()).toBe(true);
    await press(view, 'Escape');
    expect(focused()).toBe(popup.trigger);
  });

  it('closing after its trigger left the page gives focus to what came after it', async () => {
    const { view, trigger, isOpen } = mountPopup(popup);
    trigger().focus();
    await press(view, 'Enter');
    trigger().remove();
    await press(view, 'Escape');
    expect(isOpen()).toBe(false);
    expect(focused()).toBe('After');
  });

  // R288: a modal dialog traps focus, and the others give it to the trigger from anywhere, as Zag's.
  (popup.name === 'non-modal dialog' ? it : it.skip)(
    'closing from code while focus is outside it leaves focus alone',
    async () => {
      const { view, api, trigger, isOpen } = mountPopup(popup);
      trigger().focus();
      await press(view, 'Enter');
      expect(isOpen()).toBe(true);
      button('After').focus();
      api.setOpen(false);
      await settle();
      expect(focused()).toBe('After');
    },
  );

  // Ours: what comes after the trigger takes only focus that was lost.
  it('closing from code after its trigger left the page takes no focus from elsewhere', async () => {
    const { view, api, trigger } = mountPopup(popup);
    trigger().focus();
    await press(view, 'Enter');
    trigger().remove();
    const elsewhere = addButton('Elsewhere');
    api.setOpen(false);
    elsewhere.focus();
    await settle();
    expect(focused()).toBe('Elsewhere');
  });
});

it('a popup its trigger opened still gives focus back to the trigger after an earlier open from the start', async () => {
  focusElsewhere();
  const { view, api, trigger } = mountPopup(popupOf('dialog'), { defaultOpen: true });
  await settle();
  api.setOpen(false);
  await settle();
  await pressOn(view, trigger());
  await press(view, 'Escape');
  expect(document.activeElement).toBe(trigger());
});

// Safari doesn't focus a button a mouse presses, so focus stays where it was. Ours: without the
// non-modal dialog, which returns where focus was, as DS's does.
describe.each(popups.filter(({ name }) => name !== 'non-modal dialog'))(
  '$name opened by a press that leaves focus elsewhere',
  popup => {
    it.each([false, true])(
      'gives focus to its trigger, after an open from the start: %s',
      async first => {
        const { view, api, trigger } = mountPopup(popup, first ? { defaultOpen: true } : {});
        if (first) {
          await settle();
          api.setOpen(false);
          await settle();
        }
        button('Before').focus();
        trigger().addEventListener('mousedown', event => event.preventDefault());
        await pressOn(view, trigger());
        await press(view, 'Escape');
        expect(document.activeElement).toBe(trigger());
      },
    );
  },
);

// Reopened from a dialog it opened, each one leads back to the other.
it.each(['from the start', 'from code'])(
  'a dialog opened %s and reopened from the dialog it opened still closes',
  async how => {
    focusElsewhere();
    const first = mountPopup(
      popupOf('dialog'),
      how === 'from the start' ? { defaultOpen: true } : {},
    );
    if (how === 'from code') first.api.setOpen(true);
    await settle();
    const next = mountNext('Next');
    for (const [api, open] of [
      [next.api, true],
      [first.api, false],
      [first.api, true],
      [first.api, false],
    ] as const) {
      api.setOpen(open);
      await settle();
    }
    await press(next, 'Escape');
    expect(first.isOpen()).toBe(false);
    expect(document.activeElement).not.toBe(document.body);
  },
);

it('the middle of three dialogs reopened from the last still closes', async () => {
  focusElsewhere();
  const first = mountPopup(popupOf('dialog'), { defaultOpen: true });
  await settle();
  const second = mountNext('Second');
  const third = mountNext('Third');
  for (const [api, open] of [
    [second.api, true],
    [third.api, true],
    [second.api, false],
    [second.api, true],
    [second.api, false],
    [third.api, false],
    [first.api, false],
  ] as const) {
    api.setOpen(open);
    await settle();
  }
  expect(second.state.open).toBe(false);
});

// What had focus can turn disabled, hidden or lose its tabindex while a dialog it opened is up.
describe.each(popups)("$name handing focus on after what had it can't take it", popup => {
  it.each(['disabled', 'hidden', 'without a tabindex'])(
    'opened from code, its trigger takes focus when what had it is %s',
    async how => {
      const elsewhere = focusElsewhere(how === 'without a tabindex' ? 'div' : 'button');
      const { view, api, trigger } = mountPopup(popup);
      api.setOpen(true);
      await settle();
      if (how === 'disabled') elsewhere.setAttribute('disabled', '');
      else if (how === 'hidden') elsewhere.hidden = true;
      else elsewhere.removeAttribute('tabindex');
      const next = mountNext('Next');
      next.api.setOpen(true);
      await settle();
      api.setOpen(false);
      await settle();
      await press(next, 'Escape');
      expect(view.state.open).toBe(false);
      expect(document.activeElement).toBe(trigger());
    },
  );
});

// A trigger disabled while its popup is open can't take focus back, so focus
// goes on to what follows it, as it does when the trigger left the page.
// Ours: a select writes its trigger's `disabled` itself, so it's the next test's.
describe.each(popups.filter(({ name }) => name !== 'select'))('$name', popup => {
  it.each(['Escape', 'a controlled close'])(
    'closed by %s after its trigger was disabled, focus goes to what follows the trigger',
    async how => {
      const { view, trigger } = mountPopup(popup);
      trigger().focus();
      await press(view, 'Enter');
      expect(view.state.open).toBe(true);
      ofType(trigger(), HTMLButtonElement).disabled = true;
      if (how === 'Escape') await press(view, 'Escape');
      else {
        view.rerender({ open: false });
        await settle();
      }
      expect(view.state.open).toBe(false);
      expect(focused()).toBe('After');
    },
  );
});

it('a select disabled while open gives focus to what follows its trigger when it closes', async () => {
  const { view, trigger } = mountPopup(popupOf('select'));
  trigger().focus();
  await press(view, 'Enter');
  view.rerender({ disabled: true });
  await settle();
  await press(view, 'Escape');
  expect(view.state.open).toBe(false);
  expect(focused()).toBe('After');
});

// UI SDK 318b39bb (`tests/specs/{dialog,popover,menu,select}.spec.ts` with `dropFocus` from
// `tests/fixtures/popup.ts`, the ways jsdom can run): focus that the element holding it can't keep
// stays in the open overlay. Ours: the hidden ways stub `checkVisibility`, which jsdom lacks.
const dropWays = [
  'remove',
  'disable',
  'hide',
  'invisible',
  'shadow',
  'inert-host',
  'closed-class',
  'closed-data',
] as const;
function dropFocus(content: HTMLElement, how: (typeof dropWays)[number]) {
  const button = document.createElement('button');
  button.textContent = 'Leaves';
  const host = content.appendChild(document.createElement('div'));
  if (how === 'shadow' || how === 'inert-host') host.attachShadow({ mode: 'open' }).append(button);
  else host.append(button);
  button.focus();
  if (how === 'hide' || how === 'invisible' || how.startsWith('closed')) {
    button.checkVisibility = () => false;
  }
  if (how === 'disable') button.disabled = true;
  else if (how === 'hide') button.style.display = 'none';
  else if (how === 'invisible') button.style.visibility = 'hidden';
  else if (how === 'inert-host') host.setAttribute('inert', '');
  else if (how === 'closed-class') host.className = 'closed';
  else if (how === 'closed-data') host.dataset.closed = '';
  else button.remove();
  return button;
}
// Ours: the focused element inside a shadow root, as upstream's `holdsFocus` reads it.
function deepActive() {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

describe.each(popups)("$name keeps focus its focused element can't keep", popup => {
  it.each(dropWays)('%s', async how => {
    const { view, trigger, isOpen } = mountPopup(popup);
    trigger().focus();
    await press(view, 'Enter');
    const content = defined(view.part('content'), 'content');
    const dropped = dropFocus(content, how);
    await settle();
    expect(isOpen()).toBe(true);
    const active = deepActive();
    expect(active !== dropped && content.contains(active)).toBe(true);
  });

  // `popup-focus-lost.test.ts`.
  it('a style written beside the focused element, or on the content to place it, reads no style', async () => {
    const { view, trigger } = mountPopup(popup);
    trigger().focus();
    await press(view, 'Enter');
    const content = defined(view.part('content'), 'content');
    const around = content.appendChild(document.createElement('div'));
    const button = around.appendChild(document.createElement('button'));
    const beside = content.appendChild(document.createElement('div'));
    button.focus();
    let checks = 0;
    button.checkVisibility = () => {
      checks++;
      return true;
    };
    beside.style.height = '20px';
    beside.className = 'row';
    content.style.top = '10px';
    await settle();
    expect(checks).toBe(0);
    around.className = 'collapsed';
    await settle();
    expect(checks).toBeGreaterThan(0);
  });
});

// A dialog mounted open, like one an overlay manager opens, has no trigger and
// no open to record where focus was, so it returns focus to what had it as it mounted.
describe('mounted open', () => {
  it('Escape returns focus to what had it when the dialog mounted open', async () => {
    const opener = focusElsewhere();
    const view = mountNext('Profile', { defaultOpen: true });
    await settle();
    expect(view.part('content')?.contains(document.activeElement)).toBe(true);
    await press(view, 'Escape');
    expect(view.state.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it('focus on the page body when it mounted gives it nowhere to return to', async () => {
    const view = mountNext('Profile', { defaultOpen: true });
    await settle();
    await press(view, 'Escape');
    expect(document.activeElement).toBe(document.body);
  });

  it.each(['with its focus inside', 'after a framework removed its element'])(
    'a dialog removed from the page while open returns focus to what had it, %s',
    async order => {
      const opener = focusElsewhere();
      const view = mountNext('Profile', { defaultOpen: true });
      await settle();
      expect(view.part('content')?.contains(document.activeElement)).toBe(true);
      if (order !== 'with its focus inside') view.part('content')?.remove();
      view.unmount();
      await settle();
      expect(document.activeElement).toBe(opener);
    },
  );

  it('a dialog removed along with what opened it leaves focus alone on the new page', async () => {
    const opener = focusElsewhere();
    const view = mountNext('Profile', { defaultOpen: true });
    await settle();
    opener.replaceWith(document.createElement('input'));
    view.unmount();
    await settle();
    expect(document.activeElement).toBe(document.body);
  });

  // A menu whose item mounts a dialog open, in a row of its own.
  async function openFromItem(following?: HTMLElement) {
    const actions = mount(
      menu,
      {},
      '<root><trigger>Actions</trigger><positioner><content aria-label="Actions"><item value="edit">Edit</item></content></positioner></root>',
    );
    unmounts.push(actions.unmount);
    const list = document.body.appendChild(document.createElement('div'));
    const row = actions.container;
    list.append(row, ...(following ? [following] : []));
    await pressOn(actions, defined(actions.part('trigger'), 'trigger'));
    const item = defined(actions.part('item', 'edit'), 'the Edit item');
    const opened: { view?: View } = {};
    item.addEventListener(
      'click',
      () => {
        opened.view = mountNext('Edit', { defaultOpen: true });
      },
      { capture: true },
    );
    await pressOn(actions, item);
    const view = defined(opened.view, 'the dialog');
    expect(view.part('content')?.contains(document.activeElement)).toBe(true);
    return { actions, row, view };
  }

  it("a dialog a menu item mounts open returns focus to the menu's trigger", async () => {
    const { actions, view } = await openFromItem();
    await press(view, 'Escape');
    expect(document.activeElement).toBe(actions.part('trigger'));
  });

  it('a dialog removed along with the menu that opened it leaves focus alone on the new page', async () => {
    const { actions, row, view } = await openFromItem();
    row.replaceWith(document.createElement('input'));
    view.unmount();
    actions.unmount();
    await settle();
    expect(document.activeElement).toBe(document.body);
  });

  it('a dialog removed along with the row whose menu opened it moves focus to the next row', async () => {
    const following = addButton('Next row');
    const { actions, row, view } = await openFromItem(following);
    row.remove();
    view.unmount();
    actions.unmount();
    await settle();
    expect(document.activeElement).toBe(following);
  });
});

describe.each([
  ['dialog', (markup: string): View => mount(dialog, {}, markup)],
  ['popover', (markup: string): View => mount(popover, {}, markup)],
] as const)('%s', (_, create) => {
  // Ours: `[data-autofocus]` names the target; a dialog's `initialFocus` is the next test's.
  it.each([
    ['a disabled button', '<button data-autofocus disabled>Save</button>'],
    ["an element that can't take focus", '<p data-autofocus>Saved</p>'],
  ])('an initialFocus that lands on %s focuses the content', async (_name, target) => {
    const view = create(
      `<root><trigger>Open</trigger><positioner><content aria-label="Open">${target}<button>Cancel</button></content></positioner></root>`,
    );
    unmounts.push(view.unmount);
    view.part('trigger')?.focus();
    await press(view, 'Enter');
    expect(view.state.open).toBe(true);
    expect(document.activeElement).toBe(view.part('content'));
  });
});

it('a dialog whose initialFocus lands on a disabled button focuses the content', async () => {
  const view: View = mount(
    dialog,
    { initialFocus: () => button('Save') },
    '<root><trigger>Open</trigger><positioner><content aria-label="Open"><button disabled>Save</button><button>Cancel</button></content></positioner></root>',
  );
  unmounts.push(view.unmount);
  view.part('trigger')?.focus();
  await press(view, 'Enter');
  expect(document.activeElement).toBe(view.part('content'));
});

// Ours: with no trigger, since the trigger comes first (R357).
it.each(['puts the caret back where it was', 'keeps a caret the app placed while it was open'])(
  'a popover opened from a contenteditable %s',
  async how => {
    const editor = document.body.appendChild(document.createElement('div'));
    Object.defineProperty(editor, 'isContentEditable', { value: true });
    editor.textContent = 'Hello world';
    editor.tabIndex = 0;
    editor.focus();
    const text = ofType(editor.firstChild, Text);
    document.getSelection()?.setBaseAndExtent(text, 11, text, 6);
    const view = mount(
      popover,
      {},
      '<root><positioner><content aria-label="Link"><input aria-label="URL"></content></positioner></root>',
    );
    unmounts.push(view.unmount);
    view.api.setOpen(true);
    await settle();
    const kept = how.startsWith('keeps');
    if (kept) document.getSelection()?.collapse(text, 3);
    else document.getSelection()?.collapse(document.body, 0);
    await press(view, 'Escape');
    const selection = document.getSelection();
    expect(document.activeElement).toBe(editor);
    expect(selection?.anchorNode).toBe(text);
    expect([selection?.anchorOffset, selection?.focusOffset]).toEqual(kept ? [3, 3] : [11, 6]);
  },
);

it.each(['popover', 'menu', 'select'])('%s gives focus to finalFocus first', async name => {
  const options = { finalFocus: () => button('After') };
  const { view, trigger } = mountPopup(popupOf(name), options);
  trigger().focus();
  await press(view, 'Enter');
  await press(view, 'Escape');
  expect(focused()).toBe('After');
});

it('a tour gives focus to what came after the element it started from', async () => {
  const app = document.body.appendChild(document.createElement('div'));
  const start = focusElsewhere();
  app.append(start, addButton('After'));
  start.focus();
  const view = mount(
    tour,
    { steps: [{ id: 'one', type: 'dialog' }], defaultOpen: true },
    '<root><positioner><content aria-label="Tour"><button>Next</button></content></positioner></root>',
  );
  unmounts.push(view.unmount);
  await new Promise(resolve => setTimeout(resolve, 150));
  start.remove();
  await press(view, 'Escape');
  expect(view.state.open).toBe(false);
  expect(focused()).toBe('After');
});

// The React parts, where a close renders before focus moves.
describe('in React', () => {
  const user = async (...names: string[]) => {
    await act(() => keys(document, names));
    await act(settle);
  };

  it('a popover whose trigger renders again while open returns focus to the new one', async () => {
    function Page({ open, trigger }: { open?: boolean; trigger: string }) {
      return (
        <Popover.Root defaultOpen={open}>
          <Popover.Trigger key={trigger}>{trigger}</Popover.Trigger>
          <Popover.Positioner>
            <Popover.Content aria-label='Share'>
              <button type='button'>Inside</button>
            </Popover.Content>
          </Popover.Positioner>
        </Popover.Root>
      );
    }
    for (const open of [undefined, true]) {
      const view = render(<Page open={open} trigger='Open' />);
      if (!open) fireEvent.click(button('Open'));
      await act(settle);
      view.rerender(<Page open={open} trigger='Close' />);
      act(() => button('Inside').focus());
      await user('Escape');
      expect(focused()).toBe('Close');
      view.unmount();
    }
  });

  it('a popover whose content binds again after its trigger is gone moves focus past it', async () => {
    function Page({ bare }: { bare?: boolean }) {
      return (
        <>
          <Popover.Root>
            {!bare && <Popover.Trigger>Share</Popover.Trigger>}
            <Portal>
              <Popover.Positioner>
                <Popover.Content key={String(bare)} aria-label='Share'>
                  <button type='button'>Inside</button>
                </Popover.Content>
              </Popover.Positioner>
            </Portal>
          </Popover.Root>
          <button type='button'>After</button>
        </>
      );
    }
    const view = render(<Page />);
    act(() => button('Share').focus());
    fireEvent.click(button('Share'));
    await act(settle);
    view.rerender(<Page bare />);
    act(() => button('Inside').focus());
    await user('Escape');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(focused()).toBe('After');
  });

  // A table's rows: each has a menu whose Delete asks first, as `renderMenuAction` does.
  function Rows({ conditional, inMenu }: { conditional?: boolean; inMenu?: boolean }) {
    const [rows, setRows] = useState(['one', 'two', 'three']);
    const [asking, setAsking] = useState<string>();
    const remove = (row?: string) => setRows(all => all.filter(other => other !== row));
    const confirm = (
      <Dialog.Root open={!!asking} onOpenChange={open => !open && setAsking(undefined)}>
        <Portal>
          <Dialog.Positioner>
            <Dialog.Content aria-label='Delete?'>
              <Dialog.Close onClick={() => remove(asking)}>Delete it</Dialog.Close>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    );
    return (
      <>
        <button type='button'>First on the page</button>
        <ul>
          {rows.map(row => (
            <li key={row}>
              <Menu.Root onSelect={() => (inMenu ? remove(row) : setAsking(row))}>
                <Menu.Trigger>{row}</Menu.Trigger>
                <Portal>
                  <Menu.Positioner>
                    <Menu.Content aria-label={row}>
                      <Menu.Item value='delete'>Delete</Menu.Item>
                    </Menu.Content>
                  </Menu.Positioner>
                </Portal>
              </Menu.Root>
            </li>
          ))}
        </ul>
        {(!conditional || asking) && confirm}
        <button type='button'>Last on the page</button>
      </>
    );
  }

  it.each([false, true])(
    'a confirm dialog that deletes the row whose menu opened it moves focus to the next row (rendered only while open: %s)',
    async conditional => {
      render(<Rows conditional={conditional} />);
      act(() => button('two').focus());
      await user('Enter');
      await user('Enter');
      expect(focused()).toBe('Delete it');
      fireEvent.click(button('Delete it'));
      await act(settle);
      expect(findButton('two')).toBeUndefined();
      expect(focused()).toBe('three');
    },
  );

  it('a menu item that deletes its row moves focus to the next row', async () => {
    render(<Rows inMenu />);
    act(() => button('two').focus());
    await user('Enter');
    await user('Enter');
    expect(findButton('two')).toBeUndefined();
    expect(focused()).toBe('three');
  });

  it('a dialog opened from a popover whose trigger is then removed returns focus past that trigger', async () => {
    function Page({ bare }: { bare?: boolean }) {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Popover.Root>
            {!bare && <Popover.Trigger>Share</Popover.Trigger>}
            <Portal>
              <Popover.Positioner>
                <Popover.Content aria-label='Share'>
                  <Popover.Close onClick={() => setOpen(true)}>Delete</Popover.Close>
                </Popover.Content>
              </Popover.Positioner>
            </Portal>
          </Popover.Root>
          <button type='button'>After</button>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Portal>
              <Dialog.Positioner>
                <Dialog.Content aria-label='Delete?'>
                  <Dialog.Close>Confirm</Dialog.Close>
                </Dialog.Content>
              </Dialog.Positioner>
            </Portal>
          </Dialog.Root>
        </>
      );
    }
    const view = render(<Page />);
    act(() => button('Share').focus());
    await user('Enter');
    act(() => button('Delete').focus());
    fireEvent.click(button('Delete'));
    await act(settle);
    expect(focused()).toBe('Confirm');
    view.rerender(<Page bare />);
    await user('Escape');
    expect(focused()).toBe('After');
  });

  // UI SDK 99999a5f (`tests/specs/drawer.spec.ts`, ?controlled&autofocus), on a dialog.
  it('closing returns focus to the button that opened it, though a field took focus as it mounted', async () => {
    function Page() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type='button' onClick={() => setOpen(true)}>
            Open from state
          </button>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Portal>
              <Dialog.Positioner>
                <Dialog.Content aria-label='Goal'>
                  {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- a dialog's autofocus field is what this test pins */}
                  <input aria-label='Goal' autoFocus />
                  <Dialog.Close>Cancel</Dialog.Close>
                </Dialog.Content>
              </Dialog.Positioner>
            </Portal>
          </Dialog.Root>
        </>
      );
    }
    render(<Page />);
    await act(settle);
    const opener = button('Open from state');
    const openIt = async () => {
      act(() => opener.focus());
      fireEvent.click(opener);
      await act(settle);
      expect(screen.getByRole('textbox', { name: 'Goal' })).toBe(document.activeElement);
    };
    await openIt();
    await user('Escape');
    expect(screen.queryByRole('textbox', { name: 'Goal' })).toBeNull();
    expect(document.activeElement).toBe(opener);
    await openIt();
    fireEvent.click(button('Cancel'));
    await act(settle);
    expect(screen.queryByRole('textbox', { name: 'Goal' })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it.each([
    ['Popover', Popover],
    ['Menu', Menu],
  ] as const)(
    "Escape on a %s an agent opened leaves the person's focus where it was",
    async (_, Parts) => {
      render(
        <>
          <input data-testid='note' aria-label='Note' />
          <Parts.Root data-testid='filters'>
            <Parts.Trigger>Filters</Parts.Trigger>
            <Portal>
              <Parts.Positioner>
                <Parts.Content aria-label='Filters'>Status</Parts.Content>
              </Parts.Positioner>
            </Portal>
          </Parts.Root>
        </>,
      );
      await act(settle);
      const agent = createAgent();
      act(() => screen.getByTestId('note').focus());
      await act(() => agent.act({ steps: [{ ref: 'Filters', action: 'setOpen', args: [true] }] }));
      await act(settle);
      expect(screen.getByTestId('filters--content')).toBeInTheDocument();
      expect(document.activeElement).toBe(screen.getByTestId('note'));
      await user('Escape');
      expect(screen.queryByTestId('filters--content')).toBeNull();
      expect(document.activeElement).toBe(screen.getByTestId('note'));
    },
  );

  it.each([
    ['a person', false],
    ['the agent', false],
    ['a person', true],
    ['the agent', true],
  ])(
    "a modal dialog an agent opened, closed by %s, gives focus back to the person's field (autoFocus: %s)",
    async (who, autoFocus) => {
      render(
        <>
          <input data-testid='note' aria-label='Note' />
          <Dialog.Root data-testid='rename'>
            <Dialog.Trigger>Rename</Dialog.Trigger>
            <Portal>
              <Dialog.Positioner>
                <Dialog.Content aria-label='Rename'>
                  {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- a dialog's autofocus field is what this test pins */}
                  <input aria-label='Name' autoFocus={autoFocus} />
                  <button type='button'>OK</button>
                </Dialog.Content>
              </Dialog.Positioner>
            </Portal>
          </Dialog.Root>
        </>,
      );
      await act(settle);
      const agent = createAgent();
      const setOpen = (open: boolean) =>
        act(() => agent.act({ steps: [{ ref: 'Rename', action: 'setOpen', args: [open] }] }));
      act(() => screen.getByTestId('note').focus());
      await setOpen(true);
      await act(settle);
      expect(screen.getByTestId('rename--content')).toContainElement(
        ofType(document.activeElement, HTMLElement),
      );
      if (who === 'a person') await user('Escape');
      else await setOpen(false);
      await act(settle);
      expect(screen.queryByTestId('rename--content')).toBeNull();
      expect(document.activeElement).toBe(screen.getByTestId('note'));
    },
  );

  it('a modal dialog an agent opened while nothing had focus gives it to its trigger as it animates out', async () => {
    const proto = Element.prototype;
    const original = Object.getOwnPropertyDescriptor(proto, 'getAnimations');
    let end: () => void = () => undefined;
    const finished = new Promise<void>(resolve => {
      end = resolve;
    });
    render(
      <>
        <Dialog.Root data-testid='rename'>
          <Dialog.Trigger>Rename</Dialog.Trigger>
          <Portal>
            <Dialog.Positioner>
              <Dialog.Content aria-label='Rename'>
                {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- a dialog's autofocus field is what this test pins */}
                <input aria-label='Name' autoFocus />
              </Dialog.Content>
            </Dialog.Positioner>
          </Portal>
        </Dialog.Root>
        <button type='button'>After</button>
      </>,
    );
    await act(settle);
    await act(() =>
      createAgent().act({ steps: [{ ref: 'Rename', action: 'setOpen', args: [true] }] }),
    );
    await act(settle);
    const content = screen.getByTestId('rename--content');
    Object.defineProperty(proto, 'getAnimations', {
      configurable: true,
      value(this: Element) {
        return this === content
          ? [
              {
                finished,
                playState: 'running',
                effect: { getComputedTiming: () => ({ endTime: 100 }), target: this },
              },
            ]
          : [];
      },
    });
    try {
      await user('Escape');
      expect(content).toBeInTheDocument();
      expect(document.activeElement).toBe(screen.getByTestId('rename--trigger'));
    } finally {
      if (original) Object.defineProperty(proto, 'getAnimations', original);
      else Reflect.deleteProperty(proto, 'getAnimations');
      end();
      await act(settle);
    }
  });

  it('a modal dialog an agent opened while nothing had focus gives it to its trigger', async () => {
    render(
      <Dialog.Root data-testid='rename'>
        <Dialog.Trigger>Rename</Dialog.Trigger>
        <Dialog.Positioner>
          <Dialog.Content aria-label='Rename'>
            <button type='button'>OK</button>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    await act(settle);
    await act(() =>
      createAgent().act({ steps: [{ ref: 'Rename', action: 'setOpen', args: [true] }] }),
    );
    await act(settle);
    await user('Escape');
    expect(document.activeElement).toBe(screen.getByTestId('rename--trigger'));
  });

  it('a non-modal dialog whose initial focus is a field outside that has it leaves it there', async () => {
    const view = mount(
      dialog,
      { modal: false, initialFocus: () => document.querySelector('input') },
      '<root><input aria-label="Search"><positioner><content aria-label="Results"><button>One</button></content></positioner></root>',
    );
    const search = query(document, 'input', HTMLInputElement);
    search.focus();
    view.api.setOpen(true);
    await settle();
    expect(document.activeElement).toBe(search);
    view.unmount();
  });
});
