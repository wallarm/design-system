// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/core/test/autocomplete.test.ts (titles upstream's) and
// packages/core/test/composition-highlight.test.ts. Ours: an instance is `autocomplete.create`
// connected; the text is `store.get().value` and open `store.get().open` (no controller getters);
// upstream's `changed` keys of one store write become the highlight read right after
// `setOptions`, which our store settles in the same call. The composition cases upstream runs
// on select and command run on autocomplete here: our select and command keep their own query
// handling (R331), and the same core holds the filter.
import { afterEach, describe, expect, rstest, test } from '@rstest/core';
import type { ListData } from '../../collections/listData';
import { mount } from '../../testing/mount';
import { type AutocompleteOptions, autocomplete } from './autocompletePrimitive';

afterEach(() => document.body.replaceChildren());

// The microtasks after a mount: the list settles and the items' mounts are counted.
const flush = () => new Promise(resolve => setTimeout(resolve));

const fruits: ListData = [
  'Apple',
  'Apricot',
  'Banana',
  'Blueberry',
  { value: 'cherry', label: 'Cherry', disabled: true },
];

const create = (options: AutocompleteOptions) => {
  const instance = autocomplete.create(options, 'a');
  instance.connect();
  return instance;
};
type Instance = ReturnType<typeof create>;

// The text field as the core reads it, with the caret at the end.
function field(value: string) {
  const input = {
    value,
    selectionStart: value.length,
    selectionEnd: value.length,
    setSelectionRange(start: number, end: number) {
      input.selectionStart = start;
      input.selectionEnd = end;
    },
    matches: () => false,
  };
  return input;
}

function type(instance: Instance, text: string, inputType = 'insertText') {
  const input = field(text);
  instance.api.internal.typed(
    input as unknown as HTMLInputElement,
    new InputEvent('input', { inputType }),
  );
  return input;
}

// Ours: real events, which the reason map checks in development.
const key = (name: string) => new KeyboardEvent('keydown', { key: name, cancelable: true });

const keys = (instance: Instance) => instance.api.listbox.entries().map(entry => entry.key);
const value = (instance: Instance) => instance.store.get().value;
const isOpen = (instance: Instance) => instance.store.get().open;

describe('autocomplete headless', () => {
  test('Enter with nothing highlighted closes the suggestions as a commit of the text', () => {
    const onOpenChange = rstest.fn();
    const instance = create({ items: fruits, onOpenChange });
    type(instance, 'ap');
    expect(isOpen(instance)).toBe(true);
    instance.api.internal.onInputKeyDown(key('Enter'));
    expect(isOpen(instance)).toBe(false);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'input-commit' }),
    );
  });

  test('the text is the value, and typing filters and opens the suggestions', () => {
    const onValueChange = rstest.fn();
    const instance = create({ items: fruits, onValueChange });
    type(instance, 'ap');
    expect(value(instance)).toBe('ap');
    expect(keys(instance)).toEqual(['Apple', 'Apricot']);
    expect(isOpen(instance)).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'ap',
      expect.objectContaining({ reason: 'input-change' }),
    );
  });

  test('inline completion fills in the first match, keeps the typed case and selects the rest', () => {
    const instance = create({ items: fruits, inlineComplete: true });
    const input = type(instance, 'ban');
    expect(input.value).toBe('banana');
    expect([input.selectionStart, input.selectionEnd]).toEqual([3, 6]);
    expect(value(instance)).toBe('banana');
    expect(instance.store.get()).toMatchObject({ highlighted: 'Banana', query: 'ban' });
  });

  test('deleting never completes again', () => {
    const instance = create({ items: fruits, inlineComplete: true });
    type(instance, 'ban');
    const input = type(instance, 'ban', 'deleteContentBackward');
    expect(input.value).toBe('ban');
    expect(value(instance)).toBe('ban');
  });

  test('disabled suggestions are never completed', () => {
    const instance = create({ items: fruits, inlineComplete: true });
    expect(type(instance, 'ch').value).toBe('ch');
  });

  test('Enter with nothing highlighted submits the text', () => {
    const onSubmit = rstest.fn();
    const instance = create({ items: fruits, onSubmit });
    type(instance, 'kiwi');
    const enter = key('Enter');
    instance.api.internal.onInputKeyDown(enter);
    expect(onSubmit).toHaveBeenCalledWith('kiwi', expect.objectContaining({ event: enter }));
    expect(isOpen(instance)).toBe(false);
    expect(enter.defaultPrevented).toBe(false);
  });

  test('Enter on a highlighted suggestion fills it in without submitting', () => {
    const onSubmit = rstest.fn();
    const instance = create({ items: fruits, autoHighlight: true, onSubmit });
    type(instance, 'blu');
    const enter = key('Enter');
    instance.api.internal.onInputKeyDown(enter);
    expect(value(instance)).toBe('Blueberry');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(enter.defaultPrevented).toBe(true);
  });

  test('with submitOnSelect, choosing a suggestion submits it', () => {
    const onSubmit = rstest.fn();
    const instance = create({ items: fruits, submitOnSelect: true, onSubmit });
    type(instance, 'ban');
    instance.api.internal.press('Banana');
    expect(onSubmit).toHaveBeenCalledWith('Banana', expect.anything());
  });

  // From UI SDK f5b3e1fa.
  test('with submitOnSelect, a controlled field submits the chosen suggestion', () => {
    const onSubmit = rstest.fn();
    const instance = create({
      items: fruits,
      value: 'ban',
      onValueChange: rstest.fn(),
      submitOnSelect: true,
      autoHighlight: true,
      onSubmit,
    });
    type(instance, 'ban');
    instance.api.internal.press('Banana');
    expect(onSubmit).toHaveBeenLastCalledWith('Banana', expect.anything());
    type(instance, 'blu');
    instance.api.internal.onInputKeyDown(key('Enter'));
    expect(onSubmit).toHaveBeenLastCalledWith('Blueberry', expect.anything());
  });

  test('a pick says which suggestion it was, though two share a label', () => {
    const onValueChange = rstest.fn();
    const instance = create({
      items: [
        { value: 'site-1', label: 'Example' },
        { value: 'site-2', label: 'Example' },
      ],
      onValueChange,
    });
    type(instance, 'ex');
    expect(onValueChange.mock.lastCall?.[1].item).toBeUndefined();
    instance.api.internal.press('site-2');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'Example',
      expect.objectContaining({
        reason: 'item-press',
        item: { value: 'site-2', label: 'Example' },
      }),
    );
  });

  test('a value from outside also becomes what filters', () => {
    const instance = create({ items: fruits });
    instance.api.setValue('blue');
    expect(keys(instance)).toEqual(['Blueberry']);
  });

  test('a value that onValueChange puts in place of the typed one is what filters', () => {
    const instance: Instance = create({
      items: fruits,
      onValueChange: next => {
        if (next === 'ap') {
          instance.api.setValue('ban');
        }
      },
    });
    type(instance, 'ap');
    expect(value(instance)).toBe('ban');
    expect(instance.store.get().query).toBe('ban');
    expect(keys(instance)).toEqual(['Banana']);
  });

  test('items that drop the highlighted suggestion clear the highlight in the same change', () => {
    const instance = create({ items: fruits, defaultOpen: true });
    instance.api.internal.onInputKeyDown(key('ArrowDown'));
    expect(instance.store.get().highlighted).toBe('Apple');
    instance.setOptions({ items: ['Banana'], defaultOpen: true });
    expect(instance.store.get().highlighted).toBeNull();
  });

  test('Escape takes an inline completion back out', () => {
    const onValueChange = rstest.fn();
    const instance = create({ items: fruits, inlineComplete: true, onValueChange });
    type(instance, 'apr');
    instance.api.internal.onInputKeyDown(key('Escape'));
    expect(value(instance)).toBe('apr');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'apr',
      expect.objectContaining({ reason: 'escape-key' }),
    );
  });

  test('ArrowRight accepts an inline completion, so Escape keeps it', () => {
    const instance = create({ items: fruits, inlineComplete: true });
    type(instance, 'ba');
    expect(value(instance)).toBe('banana');
    instance.api.internal.onInputKeyDown(key('ArrowRight'));
    instance.api.internal.onInputKeyDown(key('Escape'));
    expect(value(instance)).toBe('banana');
    expect(keys(instance)).toEqual(['Banana']);
  });

  test('a canceled change keeps the text', () => {
    const instance = create({
      items: fruits,
      defaultValue: 'a',
      onValueChange: (_, details) => details.cancel(),
    });
    type(instance, 'ab');
    expect(value(instance)).toBe('a');
    expect(keys(instance)).toEqual(['Apple', 'Apricot', 'Banana']);
  });
});

const composingInputEvent = (text: string) =>
  new InputEvent('input', {
    bubbles: true,
    isComposing: true,
    inputType: 'insertCompositionText',
    data: text,
  });

const compose = (input: HTMLInputElement, text: string) => {
  input.value = text;
  input.dispatchEvent(composingInputEvent(text));
};

const endCompose = (input: HTMLInputElement, text: string) =>
  input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: text }));

describe('autocomplete composition', () => {
  // Upstream's select case, on autocomplete.
  test("a select's search that commits a composition highlights a match the committed text shows", async () => {
    const view = mount(
      autocomplete,
      { autoHighlight: true, defaultOpen: true },
      '<root><input aria-label="Letter"></input><content><list><item value="a">Alpha</item><item value="b">Beta</item></list></content></root>',
    );
    await flush();
    const input = view.part('input') as HTMLInputElement;
    compose(input, 'B');
    expect(view.state.highlighted).toBe(null);
    endCompose(input, 'B');
    expect(view.state.highlighted).toBe('b');
    view.unmount();
  });

  // Upstream's command case, on autocomplete: a controlled text asks for a highlight only once
  // the composition commits.
  test('a command with its text and value controlled asks for a highlight only for committed text', () => {
    const onHighlight = rstest.fn();
    const onValueChange = rstest.fn();
    const options: AutocompleteOptions = {
      items: ['Calendar', 'Settings', 'Search'],
      autoHighlight: true,
      value: '',
      open: true,
      onValueChange,
      onHighlight,
    };
    const instance = create(options);
    const input = { value: 'sx', matches: () => false } as unknown as HTMLInputElement;
    instance.api.internal.typed(input, composingInputEvent('sx'));
    expect(onHighlight).not.toHaveBeenCalled();
    instance.setOptions({ ...options, value: 'set' });
    (input as { value: string }).value = 'set';
    const end = new CompositionEvent('compositionend');
    instance.api.internal.onCompositionEnd(input, end);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'set',
      expect.objectContaining({ reason: 'input-change', event: end, composing: false }),
    );
    expect(onHighlight).toHaveBeenLastCalledWith('Settings', expect.anything());
  });

  test('a select with emptyItems keeps them while composing from an empty search', async () => {
    const view = mount(
      autocomplete,
      { items: ['Alpha', 'Beta', 'Gamma'], emptyItems: ['Recent'], defaultOpen: true },
      '<root><input aria-label="Letter"></input><content><list></list></content></root>',
    );
    await flush();
    const input = view.part('input') as HTMLInputElement;
    const listed = () => view.api.listbox.entries().map(entry => entry.label);
    expect(listed()).toEqual(['Recent']);
    compose(input, 'が');
    expect(listed()).toEqual(['Recent']);
    view.unmount();
  });

  test('while an input method composes, the filter holds and its Enter picks nothing', async () => {
    const onValueChange = rstest.fn();
    const view = mount(
      autocomplete,
      { defaultOpen: true, onValueChange },
      '<root><input aria-label="City"></input><content><list><item value="東京">東京</item><item value="大阪">大阪</item><item value="京都">京都</item></list></content></root>',
    );
    await flush();
    const input = view.part('input') as HTMLInputElement;
    const shown = () => view.api.listbox.entries().map(entry => entry.key);
    expect(shown()).toEqual(['東京', '大阪', '京都']);
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    compose(input, 'と');
    compose(input, 'とう');
    expect(shown()).toEqual(['東京', '大阪', '京都']);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
    );
    expect(view.changes.filter(change => change.reason === 'item-press')).toEqual([]);
    expect(view.state.open).toBe(true);
    compose(input, '東京');
    endCompose(input, '東京');
    expect(shown()).toEqual(['東京']);
    expect(onValueChange.mock.calls.map(([text, details]) => [text, details.composing])).toEqual([
      ['と', true],
      ['とう', true],
      ['東京', true],
      ['東京', false],
    ]);
    view.unmount();
  });
});

// packages/web/test/autocomplete.test.ts (37417f09), on the headless parts.
describe('autocomplete trigger', () => {
  test("the trigger's first press opens suggestions that open on focus", async () => {
    const view = mount(
      autocomplete,
      { openOnFocus: true },
      '<root><input as="input" aria-label="Fruit"></input><trigger as="button" aria-label="Show fruits"></trigger><content><list><item value="Apple">Apple</item><item value="Pear">Pear</item></list></content></root>',
    );
    await flush();
    const button = view.part('trigger') as HTMLElement;
    const expanded: boolean[] = [];
    for (let i = 0; i < 3; i++) {
      button.click();
      await flush();
      expanded.push(view.state.open);
    }
    expect(expanded).toEqual([true, false, true]);
    expect(document.activeElement).toBe(view.part('input'));
    expect(
      view.changes.filter(change => change.key === 'open').map(change => change.reason),
    ).toEqual(['trigger-press', 'trigger-press', 'trigger-press']);
    view.unmount();
  });
});
