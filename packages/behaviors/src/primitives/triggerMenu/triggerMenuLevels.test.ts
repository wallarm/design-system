// Ours: upstream covers levels and selection only through the trigger menu primitive, whose
// suite Task 20 ports. These run the two modules on an in-memory editor.
import { describe, expect, rstest, test } from '@rstest/core';

import type {
  EditorChange,
  TextEditorAdapter,
  TextRange,
  TokenInsert,
} from '../../text/textEditor';
import { argumentOf, createTriggerLevels, type TriggerLevel } from './triggerMenuLevels';
import type {
  TriggerDefinition,
  TriggerMenuData,
  TriggerMenuOptions,
} from './triggerMenuPrimitive';
import { createTriggerSelect } from './triggerMenuSelect';

// A text editor in memory: a token is one U+FFFC, and the caret follows every edit.
function createEditor({ tokens = false } = {}) {
  let text = '';
  let caret = 0;
  const listeners = new Set<(change: EditorChange) => void>();
  const emit = (change: EditorChange) => {
    for (const listener of listeners) {
      listener(change);
    }
  };
  const edit = (range: TextRange, inserted: string, user: boolean) => {
    text = text.slice(0, range.start) + inserted + text.slice(range.end);
    caret = range.start + inserted.length;
    emit({ type: 'input', inserted, range, user });
  };
  const editor: TextEditorAdapter = {
    element: undefined,
    textBefore(length) {
      const offset = Math.max(0, caret - length);
      return { text: text.slice(offset, caret), offset };
    },
    selection: () => ({ start: caret, end: caret }),
    rectAt: () => null,
    replace: rstest.fn((range: TextRange, content: string | TokenInsert) =>
      edit(range, typeof content === 'string' ? content : '￼', false),
    ),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    composing: () => false,
    tokens,
  };
  return {
    editor,
    text: () => text,
    type: (typed: string) => edit({ start: caret, end: caret }, typed, true),
    backspace: () => edit({ start: caret - 1, end: caret }, '', true),
  };
}

// The levels and the select wired the way the primitive wires them.
function setup(
  triggers: TriggerDefinition[],
  { tokens = false, onSelect }: Partial<TriggerMenuOptions> & { tokens?: boolean } = {},
) {
  const field = createEditor({ tokens });
  const applied: { level: TriggerLevel; query: string }[] = [];
  const close = rstest.fn();
  const waiting = rstest.fn();
  const options = (): TriggerMenuOptions => ({ triggers, onSelect });
  let highlight: string | null = null;
  const levels = createTriggerLevels({
    editor: () => field.editor,
    rules: () => triggers,
    isWriting: () => select.isWriting(),
    apply: (level, query) => applied.push({ level, query }),
    close,
  });
  const items = (): TriggerMenuData | undefined => {
    const level = levels.current();
    if (!level) {
      return undefined;
    }
    const source = argumentOf(level)?.items ?? triggers[level.rule]?.items;
    return typeof source === 'function' ? undefined : source;
  };
  const select = createTriggerSelect({
    levels,
    editor: () => field.editor,
    options,
    items,
    find: () => undefined,
    highlighted: () => highlight,
    itemProps: () => undefined,
    toKey: value => String(value),
    waiting,
  });
  field.editor.subscribe(levels.onEditorChange);
  return {
    ...field,
    levels,
    select,
    applied,
    close,
    waiting,
    highlight: (key: string | null) => {
      highlight = key;
    },
  };
}

const model: TriggerDefinition = {
  char: '/',
  items: [{ value: 'model', label: 'model', arguments: [{ name: 'name' }] }],
};

describe('trigger menu levels', () => {
  test('an item with arguments enters an argument level and Backspace on an empty query backs out', () => {
    const menu = setup([model]);
    menu.type('/mo');
    expect(menu.applied.at(-1)?.query).toBe('mo');
    menu.select.choose('model');
    expect(menu.text()).toBe('/model ');
    const level = menu.levels.current();
    expect(level?.item?.value).toBe('model');
    expect(level?.queryStart).toBe(7);
    expect(argumentOf(level)?.name).toBe('name');
    expect(menu.applied.at(-1)?.query).toBe('');

    menu.backspace();
    expect(menu.levels.current()?.item).toBeUndefined();
    expect(menu.applied.at(-1)?.query).toBe('model');
    expect(menu.close).not.toHaveBeenCalled();
  });

  test('a required argument blocks select until it has a value', () => {
    const onSelect = rstest.fn();
    const menu = setup(
      [
        {
          char: '/',
          items: [
            { value: 'model', label: 'model', arguments: [{ name: 'name', required: true }] },
          ],
        },
      ],
      { onSelect },
    );
    menu.type('/');
    menu.select.choose('model');
    menu.select.accept();
    expect(onSelect).not.toHaveBeenCalled();
    expect(menu.levels.current()?.item?.value).toBe('model');

    menu.type('gpt');
    menu.select.accept();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[1].arguments).toEqual({ name: 'gpt' });
    expect(menu.text()).toBe('/model gpt ');
    expect(menu.close).toHaveBeenCalledWith('item-press', undefined);
    expect(menu.levels.current()).toBeNull();
  });

  test('argumentOf reads the argument the level asks for', () => {
    const level: TriggerLevel = {
      rule: 0,
      match: { trigger: '/', start: 0, end: 13, query: 'run' },
      queryStart: 9,
      item: { value: 'run', label: 'run', arguments: [{ name: 'job' }, { name: 'env' }] },
      starts: [5, 9],
      values: { job: 'build' },
    };
    expect(argumentOf(null)).toBeUndefined();
    expect(argumentOf({ ...level, item: undefined, starts: [] })).toBeUndefined();
    expect(argumentOf({ ...level, starts: [5] })?.name).toBe('job');
    expect(argumentOf(level)?.name).toBe('env');
  });

  test("select inserts the item's text through the editor and waits for waitUntil before closing", () => {
    const people: TriggerDefinition = { char: '@', items: [{ value: 'ada', label: 'Ada' }] };
    const plain = setup([people]);
    plain.type('hi @a');
    plain.select.choose('ada');
    expect(plain.text()).toBe('hi @Ada ');
    expect(plain.close).toHaveBeenCalledWith('item-press', undefined);

    const settled = Promise.resolve();
    const tokens = setup([people], {
      tokens: true,
      onSelect: (_value, details) => details.waitUntil(settled),
    });
    tokens.type('@a');
    tokens.select.choose('ada');
    expect(tokens.waiting).toHaveBeenCalledWith(settled);
    expect(tokens.editor.replace).toHaveBeenLastCalledWith(
      { start: 0, end: 2 },
      { type: 'mention', value: 'ada', label: 'Ada', data: { trigger: '@' } },
      { pending: settled },
    );
    // The token waits as pending; the menu closes at once, as upstream's.
    expect(tokens.close).toHaveBeenCalledWith('item-press', undefined);
  });
});
