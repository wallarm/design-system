// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/core/test/token-input.test.ts (titles upstream's). Ours: an instance is a `mount`
// of `tokenInput` with its editor; upstream's `tokenInput({ id })` becomes `create(options)`, and
// writes take positional `reason, event` (R337), so `insert`'s `{ at, resolve }` is its fourth
// argument. The cases after `static markup` are ours: the editor's DOM, a Backspace on a token,
// the agent's checked value and where analytics attributes land.
import { afterEach, beforeAll, beforeEach, describe, expect, rstest, test } from '@rstest/core';

import { setAnnouncer } from '../../behaviors/platform/announce';
import { type Mounted, mount } from '../../testing/mount';
import { defined, ofType } from '../../tests/dom';
import type { Token } from '../../text/textEditor';
import type { TokenInputValue } from './tokenInputModel';
import {
  type TokenInputInternals,
  type TokenInputOptions,
  type TokenInputState,
  tokenInput,
} from './tokenInputPrimitive';
import { createTokenView, renderStaticHtml } from './tokenInputView';

const file = { type: 'file', value: 'src/a.ts', label: 'a.ts' };
const tokens = (value: (string | Token)[]) => value.filter(segment => typeof segment !== 'string');

const views: Mounted<TokenInputState, TokenInputInternals>[] = [];
const create = (
  options: TokenInputOptions,
  markup = '<root><editor aria-label="Prompt"></editor></root>',
) => {
  const view = mount(tokenInput, options, markup);
  views.push(view);
  return view;
};

beforeAll(() => setAnnouncer(() => undefined));
afterEach(() => {
  for (const view of views.splice(0)) view.unmount();
});

describe('pending tokens', () => {
  test('a token removed while it loads comes back settled on undo', async () => {
    const instance = create({});
    let settle = (): void => undefined;
    const loaded = new Promise<void>(resolve => {
      settle = resolve;
    });
    instance.api.insert(file, undefined, undefined, { resolve: loaded });
    const [token] = tokens(instance.api.getValue());
    expect(token?.status).toBe('pending');
    instance.api.removeToken(token?.id ?? '');
    settle();
    await loaded;
    await Promise.resolve();
    instance.api.undo();
    const [restored] = tokens(instance.api.getValue());
    expect(restored?.id).toBe(token?.id);
    expect(restored?.status).toBeUndefined();
  });
});

describe('token ids', () => {
  test('a repeated id names one token, so updating or removing it touches only that one', () => {
    const instance = create({
      defaultValue: [{ ...file, id: 'a' }, ' ', { ...file, id: 'a' }],
    });
    const ids = tokens(instance.api.getValue()).map(token => token.id);
    expect(new Set(ids).size).toBe(2);
    instance.api.updateToken('a', { label: 'b.ts' });
    expect(tokens(instance.api.getValue()).map(token => token.label)).toEqual(['b.ts', 'a.ts']);
    instance.api.removeToken('a');
    expect(tokens(instance.api.getValue())).toHaveLength(1);
  });

  test('a token that fails to load leaves a supplied token with the id it would have generated', async () => {
    const generated = tokens(create({ defaultValue: [file] }).api.getValue())[0]?.id;
    expect(generated).toMatch(/^t\d+$/);
    const next = `t${Number(generated?.slice(1)) + 1}`;
    const instance = create({ defaultValue: [{ ...file, label: 'b.ts', id: next }] });
    const failed = Promise.reject(new Error('offline'));
    instance.api.insert(file, undefined, undefined, { at: 'end', resolve: failed });
    await failed.catch(() => undefined);
    await Promise.resolve();
    expect(tokens(instance.api.getValue()).map(token => token.label)).toEqual(['b.ts']);
  });

  test('a loading token inserted with an id the value has settles itself, not the other token', async () => {
    const instance = create({ defaultValue: [{ ...file, label: 'b.ts', id: 'a' }] });
    const failed = Promise.reject(new Error('offline'));
    instance.api.insert({ ...file, id: 'a' }, undefined, undefined, { at: 'end', resolve: failed });
    await failed.catch(() => undefined);
    await Promise.resolve();
    expect(tokens(instance.api.getValue()).map(token => token.label)).toEqual(['b.ts']);
  });

  test("a loading token settles itself when onValueChange replaces the value as it's inserted", async () => {
    let replaced = false;
    const instance = create({
      onValueChange() {
        if (replaced) {
          return;
        }
        replaced = true;
        instance.api.setValue([{ ...file, label: 'b.ts', id: 'b' }]);
      },
    });
    const failed = Promise.reject(new Error('offline'));
    instance.api.insert(file, undefined, undefined, { at: 'end', resolve: failed });
    await failed.catch(() => undefined);
    await Promise.resolve();
    expect(tokens(instance.api.getValue()).map(token => token.label)).toEqual(['b.ts']);
  });
});

describe('setValue', () => {
  test('writing the value the editor holds leaves the caret where it is', () => {
    const instance = create({ defaultValue: ['Plan now'] });
    const { internal } = instance.api;
    internal.setSelection({ start: 2, end: 2 });
    instance.api.setValue(instance.api.getValue());
    instance.api.setValue(['Plan now']);
    expect(internal.selection()).toEqual({ start: 2, end: 2 });
    instance.api.setValue(['Plan later']);
    expect(internal.selection()).toEqual({ start: 10, end: 10 });
  });

  test("writing back an edit the owner canceled keeps the edit's caret", () => {
    const instance = create({
      defaultValue: ['Plan now'],
      onValueChange: (_value, details) => {
        if (details.reason === 'input-change') {
          details.cancel();
        }
      },
    });
    const { internal } = instance.api;
    internal.commit(['PlXan now'], {
      reason: 'input-change',
      selection: { start: 3, end: 3 },
    });
    expect(instance.api.getValue()).toEqual(['Plan now']);
    instance.api.setValue(['PlXan now']);
    expect(instance.api.getValue()).toEqual(['PlXan now']);
    expect(internal.selection()).toEqual({ start: 3, end: 3 });
    instance.api.setValue(['Plan later']);
    expect(internal.selection()).toEqual({ start: 10, end: 10 });
  });

  // From 0a10d3ba.
  test("writing back an edit the owner canceled is still the person's, so a trigger menu follows it", () => {
    const instance = create({
      defaultValue: ['Hi '],
      onValueChange: (_value, details) => {
        if (details.reason === 'input-change') {
          details.cancel();
        }
      },
    });
    const users: boolean[] = [];
    instance.api.editor().subscribe(change => {
      if (change.type === 'input') {
        users.push(change.user);
      }
    });
    instance.api.internal.commit(['Hi @'], {
      reason: 'input-change',
      selection: { start: 4, end: 4 },
    });
    instance.api.setValue(['Hi @']);
    instance.api.setValue(['Bye']);
    expect(users).toEqual([true, false]);
  });

  test.each<['setValue' | 'insert', unknown]>([
    ['setValue', [{ type: 'mention', value: 'ada' }]],
    ['setValue', [3]],
    ['insert', { type: 'mention', value: 'ada' }],
    ['insert', 3],
    ['insert', undefined],
  ])('%s with %j throws before the value changes', (method, value) => {
    const seen: unknown[] = [];
    const instance = create({
      defaultValue: ['Ask '],
      onValueChange: next => seen.push(next),
    });
    // An untyped caller's value: past the types on purpose.
    expect(() => {
      Reflect.apply(instance.api[method], instance.api, [value]);
    }).toThrow(TypeError);
    expect(instance.api.getValue()).toEqual(['Ask ']);
    expect(seen).toEqual([]);
  });
});

// From packages/core/test/token-input-typed-before-bind.test.ts (1261f736).
describe('typed before bind', () => {
  const ada = { type: 'mention', value: 'ada', label: '@ada', id: 'a' };
  const bob = { type: 'mention', value: 'bob', label: '@bob', id: 'b' };
  const value: TokenInputValue = ['Hi ', ada, ' there\n'];
  let editor: HTMLElement;

  const viewOf = (el: HTMLElement) =>
    createTokenView(el, {
      describe: () => 'mention',
      customContent: () => false,
      onHosts: () => undefined,
    });

  // The server's markup, as the browser parses it from the page.
  const serverRender = (rendered: TokenInputValue) => {
    editor.innerHTML = renderStaticHtml(rendered);
  };

  beforeEach(() => {
    editor = document.createElement('div');
    document.body.append(editor);
  });
  afterEach(() => editor.remove());

  test("the server's markup, untouched, reads nothing", () => {
    serverRender(value);
    expect(viewOf(editor).typedBeforeBind(value)).toBeUndefined();
  });

  test.each([
    ['text', ['Hi']],
    ['text ending in a new line', ['one\ntwo\n']],
    ['carriage returns', ['one\r\ntwo\rthree']],
    ['markup characters', ['<b>&amp;"x"</b>']],
    ['a lone token', [ada]],
    ['two tokens side by side', [ada, bob]],
    ['tokens between text', ['a ', ada, ' b ', bob, ' c']],
    ['a token with an empty label', ['a ', { ...ada, label: '' }]],
    [
      'a token whose label and type hold markup characters',
      [{ ...ada, type: 'x"<y>', label: '<&>\r\n' }],
    ],
  ] satisfies [string, TokenInputValue][])(
    "the server's markup for %s, untouched, reads nothing",
    (_, rendered) => {
      serverRender(rendered);
      expect(viewOf(editor).typedBeforeBind(rendered)).toBeUndefined();
    },
  );

  test("text typed into the server's markup reads, with its tokens", () => {
    serverRender(value);
    defined(editor.firstChild, 'the first text').textContent = 'Hello ';
    expect(viewOf(editor).typedBeforeBind(value)).toEqual(['Hello ', ada, ' there\n']);
  });

  test("a host deleted from the server's markup reads without its token", () => {
    serverRender(value);
    editor.querySelector('[data-slot="token-input-host"]')?.remove();
    expect(viewOf(editor).typedBeforeBind(value)).toEqual(['Hi ', ' there\n']);
  });

  test('an empty editor reads nothing', () => {
    expect(viewOf(editor).typedBeforeBind(value)).toBeUndefined();
  });

  test('hosts a view bound before left read nothing', () => {
    viewOf(editor).render(value);
    editor.append('typed');
    expect(viewOf(editor).typedBeforeBind(value)).toBeUndefined();
  });

  test('checking for text typed before bind neither writes nor reads markup', () => {
    serverRender(value);
    const typedInto = ofType(editor.cloneNode(true), HTMLElement, 'the copy');
    defined(typedInto.firstChild, 'the first text').textContent = 'Hello ';
    const descriptor = defined(
      Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'),
      'innerHTML',
    );
    const set = rstest.fn();
    const get = rstest.fn();
    Object.defineProperty(Element.prototype, 'innerHTML', { ...descriptor, set, get });
    try {
      expect(viewOf(editor).typedBeforeBind(value)).toBeUndefined();
      expect(viewOf(typedInto).typedBeforeBind(value)).toBeDefined();
    } finally {
      Object.defineProperty(Element.prototype, 'innerHTML', descriptor);
    }
    expect(set).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
  });
});

describe('static markup', () => {
  test('text that reads like the sentinel attribute stays text', () => {
    const html = renderStaticHtml(['data-ui-sentinel']);
    expect(html).toBe('data-ui-sentinel');
  });

  // From 1b874abe's tests/specs/csp.spec.ts, as a unit case: no hidden label, so no `style`.
  test('hosts leave out the hidden label, whose style a strict style-src refuses', () => {
    const html = renderStaticHtml(['Hi ', file]);
    expect(html).not.toContain('style=');
    expect(html).not.toContain('token-input-token-label');
  });
});

// From packages/core/test/token-input-insert-announce.test.ts (c01fbeab).
describe('insert announcements', () => {
  const ada = { type: 'mention', value: 'ada', label: '@ada' };

  test.each<[string, Token | (string | Token)[]]>([
    ['a token', ada],
    ['a value holding a token', [ada, ' ']],
  ])('inserting %s announces the token', (_, content) => {
    const view = create({
      defaultValue: ['Hi '],
      getTokenDescription: () => 'mention of Ada',
    });
    view.api.insert(content, undefined, undefined, { at: 'end' });
    expect(view.announced.at(-1)).toBe('Inserted mention of Ada @ada');
  });
});

describe('the editor (ours)', () => {
  const ada = { type: 'mention', value: 'ada', label: 'Ada', id: 'ada' };

  test('renders text and a host per token, which reads its label and kind', () => {
    const view = create({ defaultValue: ['Ask ', ada, ' now'] });
    const editor = view.part('editor');
    expect(editor?.getAttribute('role')).toBe('textbox');
    expect(editor?.getAttribute('contenteditable')).toBe('true');
    expect(editor?.getAttribute('aria-multiline')).toBe('true');
    const host = editor?.querySelector('[data-token-id="ada"]');
    expect(host?.getAttribute('contenteditable')).toBe('false');
    expect(host?.getAttribute('data-token-type')).toBe('mention');
    expect(host?.textContent).toBe('Ada mention');
    expect(editor?.textContent?.replaceAll('​', '')).toBe('Ask Ada mention now');
  });

  test('Backspace after a token removes the whole token, announced', async () => {
    // Ours: the details beyond reason and source reach the callback, not `view.changes`.
    const heard: unknown[] = [];
    const view = create({
      defaultValue: ['Ask ', ada],
      onValueChange: (_value, details) => {
        heard.push(details);
      },
    });
    const editor = ofType(view.part('editor'), HTMLElement, 'editor');
    editor.focus();
    view.api.internal.view()?.select({ start: 5, end: 5 });
    editor.dispatchEvent(
      new InputEvent('beforeinput', {
        inputType: 'deleteContentBackward',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(view.api.getValue()).toEqual(['Ask ']);
    expect(heard.at(-1)).toMatchObject({
      reason: 'input-change',
      inputType: 'deleteContentBackward',
      removed: [expect.objectContaining({ id: 'ada' })],
    });
    expect(view.announced.at(-1)).toBe('Removed mention Ada');
    expect(editor.querySelector('[data-token-id]')).toBeNull();
  });

  test.each([
    ['ltr', 'ArrowRight'],
    ['rtl', 'ArrowLeft'],
  ])('%s: %s before a token moves past it in one press', (dir, key) => {
    const view = create({ defaultValue: ['Ask ', ada, ' now'] });
    const editor = ofType(view.part('editor'), HTMLElement, 'editor');
    editor.style.direction = dir;
    editor.focus();
    const tokenView = view.api.internal.view();
    tokenView?.select({ start: 4, end: 4 });
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    editor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(tokenView?.selection()).toEqual({ start: 5, end: 5 });
  });

  test("an agent's insert and removeToken go through the api, and a bad value throws first", () => {
    const view = create({ defaultValue: ['Ask '] });
    const { actions = {} } = tokenInput.config.agent ?? {};
    // An action's arguments are the agent's, untyped: applied as it calls them.
    Reflect.apply(defined(actions.insert, 'insert'), undefined, [view.api, ada]);
    expect(view.api.getValue()).toEqual(['Ask ', ada, ' ']);
    Reflect.apply(defined(actions.removeToken, 'removeToken'), undefined, [view.api, 'ada']);
    expect(view.api.getValue()).toEqual(['Ask  ']);
    const setValue = defined(actions.setValue, 'setValue');
    expect(() => Reflect.apply(setValue, undefined, [view.api, [{ type: 'mention' }]])).toThrow(
      "A token input's value is a list of text and tokens",
    );
    actions.clear?.(view.api);
    expect(view.api.getValue()).toEqual([]);
  });

  test('a controlled value whose token has no id reads with one id, the same array each time', () => {
    const value = ['Ask ', { type: 'mention', value: 'ada', label: 'Ada' }];
    const view = create({ value });
    const first = view.api.getValue();
    expect(view.api.getValue()).toBe(first);
    const id = tokens(first)[0]?.id ?? '';
    expect(id).toMatch(/^t\d+$/);
    view.rerender({ value });
    expect(view.api.getValue()).toBe(first);
    expect(view.part('editor')?.querySelector(`[data-token-id="${id}"]`)).not.toBeNull();
  });

  test('data-analytics-id and data-analytics-props land on the editor', () => {
    const view = create(
      { defaultValue: ['Ask'] },
      '<root><editor aria-label="Prompt" data-analytics-id="prompt" data-analytics-props=\'{"form":"chat"}\'></editor></root>',
    );
    const editor = view.part('editor');
    expect(editor?.getAttribute('data-analytics-id')).toBe('prompt');
    expect(editor?.getAttribute('data-analytics-props')).toBe('{"form":"chat"}');
    expect(editor?.getAttribute('contenteditable')).toBe('true');
  });
});
