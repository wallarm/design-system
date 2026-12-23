// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/core/test/trigger-menu.test.ts, trigger-menu-controlled-status.test.ts,
// trigger-menu-editor-release.test.ts, trigger-menu-parts-unbind.test.ts and (c0159a7b)
// trigger-menu-iframe-keys.test.ts (titles upstream's),
// with packages/core/test/fake-editor.ts. Ours: an instance is `triggerMenu.create` connected
// (upstream `kept`), `disconnect`/`connect` are upstream's `release`/`keep`, a part binds through
// its slot's `bind` (upstream `bind(instance.part(…))`), state is `store.get()`, and the api's
// writes are positional (R337). The last describe is ours: `after`, arguments and the agent.
import { afterEach, beforeEach, describe, expect, rstest, test } from '@rstest/core';
import { setAnnouncer } from '../../behaviors/platform/announce';
import type { AnySlots } from '../../kernel/definePrimitive';
import { mount } from '../../testing/mount';
import { defined } from '../../tests/dom';
import type { EditorChange, TextEditorAdapter, TokenInsert } from '../../text/textEditor';
import {
  type TriggerDefinition,
  type TriggerMenuOptions,
  type TriggerMenuState,
  triggerMenu,
} from './triggerMenuPrimitive';

// A plain-text editor with a caret, driven by the test like a user would type.
function fakeEditor() {
  let text = '';
  let caret = 0;
  const listeners = new Set<(change: EditorChange) => void>();
  const emit = (change: EditorChange) => {
    for (const listener of listeners) listener(change);
  };
  const replaced: (string | TokenInsert)[] = [];
  const editor: TextEditorAdapter & {
    type: (chars: string, options?: { user?: boolean }) => void;
    backspace: () => void;
    moveCaret: (to: number) => void;
    readonly text: string;
    replaced: (string | TokenInsert)[];
  } = {
    element: undefined,
    textBefore: length => {
      const offset = Math.max(0, caret - length);
      return { text: text.slice(offset, caret), offset };
    },
    selection: () => ({ start: caret, end: caret }),
    rectAt: () => null,
    replace(range, content) {
      replaced.push(content);
      const inserted = typeof content === 'string' ? content : content.label;
      text = text.slice(0, range.start) + inserted + text.slice(range.end);
      caret = range.start + inserted.length;
      emit({ type: 'input', range, inserted, user: false });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    composing: () => false,
    type(chars, { user = true } = {}) {
      const range = { start: caret, end: caret };
      text = text.slice(0, caret) + chars + text.slice(caret);
      caret += chars.length;
      emit({ type: 'input', range, inserted: chars, user });
    },
    backspace() {
      const range = { start: caret - 1, end: caret };
      text = text.slice(0, caret - 1) + text.slice(caret);
      caret--;
      emit({ type: 'input', range, inserted: '', user: true });
    },
    moveCaret(to) {
      caret = to;
      emit({ type: 'selection' });
    },
    get text() {
      return text;
    },
    replaced,
  };
  return editor;
}

// Upstream `kept`: an instance connected as a framework keeps it.
function kept(options: Partial<TriggerMenuOptions> & { triggers: TriggerDefinition[] }) {
  const instance = triggerMenu.create(options, 'menu');
  instance.connect();
  return instance;
}
type Instance = ReturnType<typeof kept>;

const people = [
  { value: 'alice', label: 'Alice' },
  { value: 'alan', label: 'Alan' },
  { value: 'bob', label: 'Bob' },
];

function setup(triggers: TriggerDefinition[], options: Partial<TriggerMenuOptions> = {}) {
  const editor = fakeEditor();
  const instance = kept({ triggers, editor, ...options });
  const visible = () => instance.api.listbox.entries().map(entry => entry.label);
  return {
    editor,
    instance,
    api: instance.api,
    visible,
    state: () => instance.store.get(),
  };
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('matching', () => {
  test('typing a trigger opens the menu, and the query filters it', () => {
    const { editor, state, visible } = setup([{ char: '@', items: people }]);
    editor.type('hi @');
    expect(state().open).toBe(true);
    editor.type('al');
    expect(state().query).toBe('al');
    expect(visible()).toEqual(['Alice', 'Alan']);
  });

  // Ours: `'fuzzy'` filters and ranks, as in combobox and autocomplete.
  test("filter: 'fuzzy' matches letters in order and ranks the best first", () => {
    const items = ['settings panel', 'spin', 'other'];
    const { editor, visible } = setup([{ char: '/', items, filter: 'fuzzy' }]);
    editor.type('/sp');
    expect(visible()).toEqual(['spin', 'settings panel']);
  });

  test("an edit that isn't the user's never opens the menu", () => {
    const { editor, state } = setup([{ char: '@', items: people }]);
    editor.type('@al', { user: false });
    expect(state().open).toBe(false);
  });

  test("a caret move into a match doesn't open it, and one out of it closes", () => {
    const onOpenChange = rstest.fn();
    const { editor, state } = setup([{ char: '@', items: people }], { onOpenChange });
    editor.type('@al x');
    expect(state().open).toBe(false);
    editor.moveCaret(3);
    expect(state().open).toBe(false);
    editor.moveCaret(5);
    editor.type(' @');
    expect(state().open).toBe(true);
    editor.moveCaret(1);
    expect(state().open).toBe(false);
    expect(onOpenChange.mock.calls.at(-1)?.[1].reason).toBe('caret-move');
  });

  test('closing empties the query, and reports only the queries typed while open', () => {
    const onQueryChange = rstest.fn();
    const { editor, state } = setup([{ char: '@', items: people }], { onQueryChange });
    editor.type('@al');
    expect(onQueryChange.mock.calls.map(([query]) => query)).toEqual(['al']);
    editor.moveCaret(0);
    expect(state()).toMatchObject({ open: false, query: '' });
    expect(onQueryChange).toHaveBeenCalledTimes(1);
  });

  test('a query that stops matching closes the menu, and Backspace reopens it', () => {
    const { editor, state } = setup([{ char: '@', items: people }]);
    editor.type('@alx');
    expect(state().open).toBe(false);
    editor.backspace();
    expect(state().open).toBe(true);
  });
});

describe('choosing', () => {
  // From f2af69a9. Ours: the element is a real textarea, since the menu writes its ARIA there.
  test('choosing before a space takes its place, so the text keeps one space', () => {
    const { editor, api } = setup([{ char: '@', items: people }]);
    const field = document.createElement('textarea');
    Object.defineProperty(field, 'value', { get: () => editor.text });
    Object.assign(editor, { element: field });
    editor.type('Ask about pricing');
    editor.moveCaret(3);
    editor.type(' @bo');
    api.internal.choose('bob');
    expect(editor.text).toBe('Ask @Bob about pricing');
    expect(editor.selection()).toEqual({ start: 9, end: 9 });
  });

  // From a804a0a6.
  test("choosing an argument's suggestion takes that one, not the highlighted one", () => {
    const onSelect = rstest.fn();
    const { editor, api } = setup(
      [
        {
          char: '/',
          items: [
            {
              value: 'invite',
              label: 'invite',
              arguments: [{ name: 'person', required: true, items: people }],
            },
          ],
        },
      ],
      { onSelect },
    );
    editor.type('/');
    api.internal.choose('invite');
    api.listbox.highlight('alice');
    api.internal.choose('alan');
    expect(editor.text).toBe('/invite alan ');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(
      'invite',
      expect.objectContaining({ arguments: { person: 'alan' } }),
    );
  });

  // From a804a0a6.
  test('choosing a disabled argument suggestion takes nothing', () => {
    const onSelect = rstest.fn();
    const { editor, api } = setup(
      [
        {
          char: '/',
          items: [
            {
              value: 'invite',
              label: 'invite',
              arguments: [
                {
                  name: 'person',
                  required: true,
                  items: [
                    { value: 'alice', label: 'Alice' },
                    { value: 'alan', label: 'Alan', disabled: true },
                  ],
                },
              ],
            },
          ],
        },
      ],
      { onSelect },
    );
    editor.type('/');
    api.internal.choose('invite');
    api.listbox.highlight('alice');
    api.internal.choose('alan');
    expect(editor.text).toBe('/invite ');
    expect(onSelect).not.toHaveBeenCalled();
  });

  // From a804a0a6 (packages/core/test/agent-trigger-menu.test.ts).
  test('choose while the menu is kept closed over a match chooses nothing', () => {
    const onSelect = rstest.fn();
    const { editor, api, state } = setup(
      [{ char: '/', boundary: 'start', items: [{ value: 'translate', label: 'translate' }] }],
      { onSelect, open: false },
    );
    api.open();
    expect(api.getMatch()).not.toBeNull();
    expect(state().open).toBe(false);
    expect(api.choose('translate')).toBe(false);
    expect(editor.text).toBe('/');
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('choosing replaces the trigger and the query, and reports the value', () => {
    const onSelect = rstest.fn();
    const { editor, api } = setup([{ char: '@', items: people }], { onSelect });
    editor.type('hi @bo');
    api.internal.choose('bob');
    expect(editor.text).toBe('hi @Bob ');
    expect(onSelect).toHaveBeenCalledWith(
      'bob',
      expect.objectContaining({ trigger: '@', arguments: {} }),
    );
  });

  test('preventDefault skips the insertion', () => {
    const { editor, api } = setup([{ char: '@', items: people }], {
      onSelect: (_value, details) => details.preventDefault(),
    });
    editor.type('@bo');
    api.internal.choose('bob');
    expect(editor.text).toBe('@bo');
  });

  test("an editor that takes tokens gets one, pending while onSelect's Promise runs", () => {
    const editor = fakeEditor();
    Object.assign(editor, { tokens: true });
    const pending: unknown[] = [];
    const replace = editor.replace;
    editor.replace = (range, content, options) => {
      pending.push(options?.pending);
      replace(range, content, options);
    };
    const instance = kept({
      editor,
      triggers: [{ char: '@', type: 'person', items: people }],
      onSelect: () => Promise.resolve({ label: '@Bob Jones' }),
    });
    editor.type('@bo');
    instance.api.internal.choose('bob');
    expect(editor.replaced.at(-1)).toEqual({
      type: 'person',
      value: 'bob',
      label: 'Bob',
      data: { trigger: '@' },
    });
    expect(pending.at(-1)).toBeInstanceOf(Promise);
    expect(instance.store.get().open).toBe(false);
  });
});

describe('controller', () => {
  test('setOpen(true) reopens the match that close() closed', () => {
    const { editor, api, state } = setup([{ char: '@', items: people }]);
    editor.type('hi @al');
    api.close();
    expect(state().open).toBe(false);
    api.setOpen(true);
    expect(state().open).toBe(true);
    expect(state().query).toBe('al');
  });

  test('setOpen(true) without a match at the caret stays closed', () => {
    const { editor, api, state } = setup([{ char: '@', items: people }]);
    editor.type('hi');
    api.setOpen(true);
    expect(state().open).toBe(false);
  });
});

describe('lifecycle', () => {
  test('an editor a TriggerMenuInput built is followed again once the instance is kept again', () => {
    const { instance, state } = setup([{ char: '@', items: people }]);
    const own = fakeEditor();
    instance.api.internal.setOwnEditor(own);
    instance.disconnect();
    own.type('hi @');
    expect(state().open).toBe(false);
    instance.connect();
    own.type('a');
    expect(state().open).toBe(true);
  });
});

describe('loading', () => {
  beforeEach(() => {
    rstest.useFakeTimers();
  });
  afterEach(() => {
    rstest.useRealTimers();
  });

  test('a stale load never lands, and its signal aborts', async () => {
    const signals: Record<string, AbortSignal> = {};
    const resolvers: Record<string, (items: { value: string; label: string }[]) => void> = {};
    const { editor, visible } = setup([
      {
        char: '#',
        items: (query, { signal }) => {
          signals[query] = signal;
          return new Promise(resolve => {
            resolvers[query] = resolve;
          });
        },
      },
    ]);
    editor.type('#a');
    await rstest.advanceTimersByTimeAsync(200);
    editor.type('l');
    await rstest.advanceTimersByTimeAsync(200);
    resolvers.al?.([{ value: 'alpha', label: 'alpha' }]);
    await rstest.advanceTimersByTimeAsync(0);
    resolvers.a?.([{ value: 'stale', label: 'stale' }]);
    await rstest.advanceTimersByTimeAsync(0);
    expect(signals.a?.aborted).toBe(true);
    expect(visible()).toEqual(['alpha']);
  });

  test('closing before a load starts still lets the next open load', async () => {
    const queries: string[] = [];
    const { editor, instance, visible } = setup([
      {
        char: '#',
        items: async query => {
          queries.push(query);
          return [{ value: 'alpha', label: 'alpha' }];
        },
      },
    ]);
    editor.type('#');
    editor.backspace();
    editor.type('#');
    await rstest.advanceTimersByTimeAsync(200);
    expect(queries).toEqual(['']);
    expect(visible()).toEqual(['alpha']);
    expect(instance.store.get()).toMatchObject({ open: true, loading: 'idle' });
  });
});

describe('controlled status', () => {
  afterEach(() => setAnnouncer(undefined));

  test('a menu with open controlled says nothing about suggestions as it closes', () => {
    const said: string[] = [];
    setAnnouncer(text => said.push(text));
    const editor = fakeEditor();
    const requested: boolean[] = [];
    const options: TriggerMenuOptions = {
      editor,
      triggers: [{ char: '@', items: ['Ada', 'Alan', 'Bob'] }],
      open: false,
      onOpenChange: open => requested.push(open),
    };
    const instance = kept(options);
    editor.type('@a');
    instance.setOptions({ ...options, open: true });
    editor.moveCaret(0);
    instance.setOptions({ ...options, open: false });
    expect(requested).toEqual([true, false]);
    expect(said.filter(Boolean)).toEqual([]);
  });
});

describe('editor release', () => {
  afterEach(() => document.body.replaceChildren());

  test('a trigger menu that lets go of its editor takes its ARIA off the element', () => {
    const field = document.body.appendChild(document.createElement('textarea'));
    field.setAttribute('aria-label', 'Message');
    const editor = Object.assign(fakeEditor(), { element: field });
    const instance = kept({
      triggers: [{ char: '@', items: [{ value: 'ada', label: 'Ada' }] }],
      editor,
    });
    editor.type('@');
    expect(field.getAttribute('aria-haspopup')).toBe('listbox');
    expect(field.hasAttribute('aria-controls')).toBe(true);
    instance.disconnect();
    for (const name of ['aria-haspopup', 'aria-autocomplete', 'aria-controls']) {
      expect(field.hasAttribute(name)).toBe(false);
    }
    expect(field.getAttribute('aria-label')).toBe('Message');
  });
});

// From `packages/core/test/trigger-menu-iframe-keys.test.ts` (c615d15f).
describe('iframe keys', () => {
  afterEach(() => document.body.replaceChildren());

  function frameField() {
    const frame = document.body.appendChild(document.createElement('iframe'));
    const doc = defined(frame.contentDocument, 'the frame document');
    return doc.body.appendChild(doc.createElement('textarea'));
  }

  function open(editor: ReturnType<typeof fakeEditor>) {
    const onSelect = rstest.fn();
    const instance = kept({
      triggers: [{ char: '@', items: [{ value: 'ada', label: 'Ada' }] }],
      editor,
      onSelect,
    });
    return { instance, onSelect };
  }

  function enter(field: HTMLElement) {
    const view = defined(field.ownerDocument.defaultView, 'the frame window');
    field.dispatchEvent(
      new view.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
  }

  test('in an iframe, Enter in the editor chooses the highlighted item', () => {
    const field = frameField();
    const editor = Object.assign(fakeEditor(), { element: field });
    const { instance, onSelect } = open(editor);
    editor.type('@');
    expect(instance.store.get().open).toBe(true);
    enter(field);
    expect(onSelect).toHaveBeenCalledWith('ada', expect.anything());
    expect(editor.text).toBe('@Ada ');
    instance.disconnect();
  });

  test('an editor whose element arrives in an iframe after the menu connects sends its keys from there', () => {
    const editor = fakeEditor();
    const { instance, onSelect } = open(editor);
    Object.assign(editor, { element: frameField() });
    editor.type('@');
    enter(defined(editor.element, 'the editor element'));
    expect(onSelect).toHaveBeenCalledWith('ada', expect.anything());
    instance.disconnect();
  });

  test('an editor whose element moves into an iframe sends its keys from there', () => {
    const editor = fakeEditor();
    Object.assign(editor, {
      element: document.body.appendChild(document.createElement('textarea')),
    });
    const { instance, onSelect } = open(editor);
    Object.assign(editor, { element: frameField() });
    editor.type('@');
    enter(defined(editor.element, 'the editor element'));
    expect(onSelect).toHaveBeenCalledWith('ada', expect.anything());
    instance.disconnect();
  });
});

// Ours (upstream `bind(instance.part(slot, props), el)`): runs a slot's `bind` on an element.
// The slots by name, for the tests that run one.
const slots = (): AnySlots<TriggerMenuState, Instance['api']> => triggerMenu.config.slots;

function bindPart(
  instance: Instance,
  slot: string,
  el: HTMLElement,
  props: Record<string, unknown> = {},
) {
  const def = slots()[slot];
  const cleanup = def?.bind?.(el, {
    el,
    id: (target: string, key?: string) => `menu-${target}${key ? `-${key}` : ''}`,
    key: typeof props.value === 'string' ? props.value : undefined,
    props,
    api: instance.api,
    store: instance.store,
  });
  return () => cleanup?.();
}

describe('parts unbind', () => {
  const cleanups: (() => void)[] = [];
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) cleanup();
  });

  function setupParts() {
    const editor = fakeEditor();
    const instance = kept({ triggers: [{ char: '@' }, { char: '/' }], editor });
    const content = document.body.appendChild(document.createElement('div'));
    const list = content.appendChild(document.createElement('div'));
    cleanups.push(
      bindPart(instance, 'content', content),
      bindPart(instance, 'list', list),
      () => instance.disconnect(),
      () => content.remove(),
    );
    const part = (slot: 'empty' | 'item', props?: Record<string, unknown>) => {
      const el = list.appendChild(document.createElement('div'));
      const unbind = bindPart(instance, slot, el, props);
      return () => {
        unbind();
        el.remove();
      };
    };
    const open = () => instance.store.get().open;
    return { editor, part, open };
  }

  test('an empty part that unmounts stops holding the menu open', async () => {
    const { editor, part, open } = setupParts();
    const removeEmpty = part('empty');
    await flush();
    editor.type('@zzz');
    await flush();
    expect(open()).toBe(true);
    removeEmpty();
    await flush();
    expect(open()).toBe(false);
    editor.type(' /nomatch');
    await flush();
    expect(open()).toBe(false);
  });

  test('the menu closes when its last row unmounts', async () => {
    const { editor, part, open } = setupParts();
    const removeRow = part('item', { value: 'alice', label: 'Alice' });
    await flush();
    editor.type('@a');
    await flush();
    expect(open()).toBe(true);
    removeRow();
    await flush();
    expect(open()).toBe(false);
  });

  test('an empty part that rebinds in the same commit keeps the menu open', async () => {
    const { editor, part, open } = setupParts();
    const removeEmpty = part('empty');
    await flush();
    editor.type('@zzz');
    await flush();
    removeEmpty();
    part('empty');
    await flush();
    expect(open()).toBe(true);
  });

  test('an empty part that mounts as the last row unmounts keeps the menu open', async () => {
    const { editor, part, open } = setupParts();
    const removeRow = part('item', { value: 'alice', label: 'Alice' });
    await flush();
    editor.type('@a');
    await flush();
    removeRow();
    part('empty');
    await flush();
    expect(open()).toBe(true);
  });
});

// Ours: what the upstream suite leaves to its React and web tests.
describe('levels', () => {
  const models = [
    {
      value: 'model',
      label: 'model',
      arguments: [
        { name: 'name', items: ['opus', 'sonnet'] },
        { name: 'effort', hint: '<low|high>' },
      ],
    },
    { value: 'more', label: 'more', after: 'continue' as const },
    { value: 'send', label: 'send', after: 'submit' as const },
  ];

  test("an item's arguments list one level each, with a hint, and Enter finishes on optional ones", () => {
    const onSelect = rstest.fn();
    const { editor, api, state } = setup([{ char: '/', items: models }], { onSelect });
    editor.type('/mo');
    api.internal.choose('model');
    expect(editor.text).toBe('/model ');
    expect(state()).toMatchObject({ argument: 'name', hint: '<name> <low|high>' });
    expect(api.listbox.entries().map(entry => entry.key)).toEqual(['opus', 'sonnet']);
    editor.type('so');
    api.internal.onKeyDown(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    expect(onSelect).toHaveBeenCalledWith(
      'model',
      expect.objectContaining({ arguments: { name: 'sonnet' } }),
    );
    expect(state().open).toBe(false);
  });

  test("after: 'continue' keeps the menu on the same trigger, and 'submit' asks the editor to send", () => {
    const submit = rstest.fn();
    const { editor, api, state } = setup([{ char: '/', items: models }]);
    Object.assign(editor, { submit });
    editor.type('/mor');
    api.internal.choose('more');
    expect(state()).toMatchObject({ open: true, trigger: '/' });
    editor.type('se');
    api.internal.choose('send');
    expect(submit).toHaveBeenCalledTimes(1);
  });

  test('Tab chooses an item that submits without sending', () => {
    const submit = rstest.fn();
    const { editor, api } = setup([{ char: '/', items: models }]);
    Object.assign(editor, { submit });
    editor.type('/se');
    api.internal.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }));
    expect(editor.text).toBe('/send ');
    expect(submit).not.toHaveBeenCalled();
  });

  test('an arrow key moves the highlight, and Escape on a free-text argument dismisses the match', () => {
    const { editor, api, state } = setup([{ char: '/', items: models }]);
    editor.type('/model');
    api.internal.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
    expect(state().navigated).toBe(true);
    api.internal.choose('model');
    editor.type('opus');
    api.internal.onKeyDown(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }));
    expect(state()).toMatchObject({ argument: 'effort', open: false });
    api.internal.onKeyDown(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(state()).toMatchObject({ argument: null, trigger: null });
  });

  test("the agent's insert writes at the caret, and its setOpen reopens a match", () => {
    const { editor, api, state } = setup([{ char: '@', items: people }]);
    editor.type('hi ');
    const { actions = {} } = triggerMenu.config.agent ?? {};
    // An action's arguments are the agent's, untyped: applied as it calls them.
    Reflect.apply(defined(actions.insert, 'insert'), undefined, [api, 'there']);
    expect(editor.text).toBe('hi there');
    editor.type(' @al');
    api.close();
    Reflect.apply(defined(actions.setOpen, 'setOpen'), undefined, [api, true]);
    expect(state().open).toBe(true);
  });
});

// From packages/core/test/trigger-menu-highlight.test.ts (e8f7407d), titles upstream's. Ours:
// `mount` is the parts bound with `bindPart`, and an item's attributes are read from its slot.
describe('highlight', () => {
  const items = Array.from({ length: 100 }, (_, index) => ({
    value: `item-${index + 1}`,
    label: `Item ${index + 1}`,
  }));
  const key = (name: string) => new KeyboardEvent('keydown', { key: name, cancelable: true });

  function setupHighlight() {
    const heard: [unknown, number, Event | undefined][] = [];
    const { editor, api } = setup([{ char: '@', items }], {
      onHighlight: (value, { index, event }) => heard.push([value, index, event]),
    });
    const press = (name: string) => {
      const event = key(name);
      api.internal.onKeyDown(event);
      return event;
    };
    return { editor, heard, press };
  }

  test('onHighlight reports the first match once the menu opens, with its index', () => {
    const { editor, heard } = setupHighlight();
    editor.type('@');
    expect(heard.at(-1)).toEqual(['item-1', 0, undefined]);
  });

  test("onHighlight reports each arrow key with the item's index among the visible items and the key's event", () => {
    const { editor, heard, press } = setupHighlight();
    editor.type('@10');
    expect(heard.at(-1)?.slice(0, 2)).toEqual(['item-10', 0]);
    const down = press('ArrowDown');
    expect(heard.at(-1)).toEqual(['item-100', 1, down]);
    const up = press('ArrowUp');
    expect(heard.at(-1)).toEqual(['item-10', 0, up]);
  });

  test('ArrowUp from the first item wraps to the last, and onHighlight reports its index in the whole list', () => {
    const { editor, heard, press } = setupHighlight();
    editor.type('@');
    press('ArrowUp');
    expect(heard.at(-1)?.slice(0, 2)).toEqual(['item-100', 99]);
  });

  const cleanups: (() => void)[] = [];
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) cleanup();
  });

  function itemAttrs(instance: Instance, props: Record<string, unknown>) {
    return (
      slots().item?.attrs?.(instance.store.get(), {
        id: (target: string, key?: string) => `menu-${target}${key ? `-${key}` : ''}`,
        key: typeof props.value === 'string' ? props.value : undefined,
        props,
        api: instance.api,
      }) ?? {}
    );
  }

  function mountItem(triggers: TriggerDefinition[], props: Record<string, unknown>) {
    const editor = fakeEditor();
    const instance = kept({ triggers, editor });
    const content = document.body.appendChild(document.createElement('div'));
    const list = content.appendChild(document.createElement('div'));
    const row = list.appendChild(document.createElement('div'));
    cleanups.push(
      bindPart(instance, 'content', content),
      bindPart(instance, 'list', list),
      bindPart(instance, 'item', row, props),
      () => instance.disconnect(),
      () => content.remove(),
    );
    return { editor, attrs: () => itemAttrs(instance, props) };
  }

  test("an item placed by index says its place in the whole list, and the list's size follows the query", async () => {
    const { editor, attrs } = mountItem([{ char: '@', items }], {
      value: 'item-50',
      label: 'Item 50',
      index: 49,
    });
    editor.type('@');
    await flush();
    expect(attrs()['aria-posinset']).toBe('50');
    expect(attrs()['aria-setsize']).toBe('100');
    editor.type('50');
    await flush();
    expect(attrs()['aria-setsize']).toBe('1');
  });

  test('an item without an index leaves its position to the list', async () => {
    const { editor, attrs } = mountItem([{ char: '@' }], { value: 'ada', label: 'Ada' });
    editor.type('@');
    await flush();
    expect(attrs()['aria-posinset']).toBeUndefined();
    expect(attrs()['aria-setsize']).toBeUndefined();
  });
});

// From packages/core/test/trigger-menu-exit-query.test.ts (c6d02cc4), titles upstream's. Ours: the
// view is `testing/mount`, an item's `hidden` is read as a property, and the editor is this file's.
describe('exit query', () => {
  const guests = [
    { value: 'hollis', label: 'Hollis Grant' },
    { value: 'ines', label: 'Inès Moreau' },
  ];
  const markup = `<root><content><list>${guests
    .map(({ value, label }) => `<item value="${value}" label="${label}">${label}</item>`)
    .join('')}<separator></separator></list></content></root>`;
  const frames = () => new Promise(resolve => setTimeout(resolve, 50));
  const views: { unmount: () => void }[] = [];
  afterEach(() => {
    for (const view of views.splice(0)) view.unmount();
    rstest.restoreAllMocks();
    document.body.replaceChildren();
  });

  // Gives the content an exit that lasts until the returned function runs.
  function exitPending(content: Element) {
    const computed = window.getComputedStyle;
    const fading: Record<PropertyKey, string> = {
      transitionDuration: '10s',
      transitionDelay: '0s',
      animationDuration: '0s',
      animationDelay: '0s',
    };
    rstest.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
      const style = computed(el, pseudo);
      if (el !== content) {
        return style;
      }
      return new Proxy(style, {
        get: (target, key) => {
          if (key in fading) {
            return fading[key];
          }
          const value = Reflect.get(target, key);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
    });
    let end: () => void = () => undefined;
    const finished = new Promise<void>(resolve => {
      end = resolve;
    });
    Object.assign(content, {
      getAnimations: () => [{ finished, effect: null }],
    });
    return end;
  }

  function view(triggers: TriggerDefinition[]) {
    const editor = fakeEditor();
    const mounted = mount(triggerMenu, { editor, triggers }, markup);
    views.push(mounted);
    const shown = () =>
      guests
        .filter(({ value }) => !defined(mounted.part('item', value), value).hidden)
        .map(({ label }) => label);
    return { editor, view: mounted, shown };
  }

  test('the list keeps the items that matched while it animates out', async () => {
    const { editor, view: mounted, shown } = view([{ char: '@' }]);
    editor.type('@hol');
    await frames();
    expect(shown()).toEqual(['Hollis Grant']);
    const end = exitPending(defined(mounted.part('content'), 'content'));
    mounted.api.internal.choose('hollis');
    await frames();
    expect(mounted.state.open).toBe(false);
    expect(mounted.state.query).toBe('');
    expect(mounted.state.mounted).toBe(true);
    expect(shown()).toEqual(['Hollis Grant']);
    expect(defined(mounted.part('separator'), 'separator').hidden).toBe(true);
    end();
    await frames();
    expect(mounted.state.mounted).toBe(false);
    editor.type(' @');
    await frames();
    expect(shown()).toEqual(['Hollis Grant', 'Inès Moreau']);
  });

  test('a new trigger typed while the list animates out filters by its own query', async () => {
    const { editor, view: mounted } = view([
      { char: '@', type: 'mention' },
      { char: '/', type: 'command', filter: false },
    ]);
    editor.type('@hol');
    await frames();
    const end = exitPending(defined(mounted.part('content'), 'content'));
    mounted.api.close();
    expect(mounted.state.open).toBe(false);
    expect(mounted.state.mounted).toBe(true);
    editor.type(' /');
    await frames();
    expect(mounted.state.open).toBe(true);
    expect(mounted.api.internal.itemCount()).toBe(2);
    end();
  });
});
