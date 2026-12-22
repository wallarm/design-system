// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/core/test/{combobox,combobox-composition,combobox-highlight,combobox-enter-closed,
// combobox-focus-out,combobox-native-label}.test.ts and the combobox half of filter-rank.test.ts
// (titles upstream's). Ours: a headless instance is `combobox.create` connected; upstream's
// controller getters read the store (`getValue` → `value`, `getQuery` → `query`); writes are
// positional (`hide('escape-key')`, `clear(event)`, R337); the create part's props reach the api
// through `setCreateProps` (no `instance.part`); `rerenderOf(view).setOptions` is `rerender`;
// `type` is `typeText`. controlled-lists.test.ts has no combobox case (its snapshots are our
// `controlled` keys and `sync`). Chips: combobox-chip-role.test.ts, combobox-chips-field-name.test.ts
// (our Field names a native input with `<label for>`, as Ark does, so a stub writes the input's
// `aria-labelledby` the way upstream's Field does) and the "chips that fit" cases of
// listbox-rows.test.ts; the chip keys and collapsing cases are ours. "Ctrl+N opens a closed list
// on Apple platforms" is the combobox case of listbox-keyboard.test.ts. "loading more" is the combobox
// case f7d6fed9 added to listbox-rows.test.ts.
import { afterEach, describe, expect, rstest, test } from '@rstest/core';
import { setPlatform } from '../../behaviors/focus-and-keys/shortcut';
import { selectAllKey } from '../../collections/listboxKeys';
import type { ListItemData } from '../../collections/listData';
import { mount } from '../../testing/mount';
import { fuzzyScore } from '../../text/fuzzy';
import { chipsThatFit } from './comboboxChips';
import { type ComboboxOptions, combobox } from './comboboxPrimitive';

const frameworks = [
  { value: 'next', label: 'Next.js' },
  { value: 'astro', label: 'Astro' },
];

const create = (options: ComboboxOptions) => {
  const instance = combobox.create(options, 'c');
  instance.connect();
  return instance;
};
const value = (instance: ReturnType<typeof create>) => instance.store.get().value;
const query = (instance: ReturnType<typeof create>) => instance.store.get().query;

type View = ReturnType<typeof mount<ComboboxOptions, unknown, unknown>>;
const mounts: { unmount: () => void }[] = [];
afterEach(() => {
  for (const mounted of mounts.splice(0)) mounted.unmount();
  rstest.restoreAllMocks();
  document.body.replaceChildren();
  setPlatform('other');
});

function view(options: ComboboxOptions, markup: string) {
  const mounted = mount(combobox, options, markup);
  mounts.push(mounted);
  return mounted;
}

const settle = () => new Promise(resolve => setTimeout(resolve, 20));

describe('combobox headless', () => {
  test('clearing empties the value and the text', () => {
    const instance = create({ items: frameworks, defaultValue: 'astro' });
    expect(query(instance)).toBe('Astro');
    instance.api.clear();
    expect(value(instance)).toBe(null);
    expect(query(instance)).toBe('');
  });

  test('a canceled clear keeps the value and its label in the input', () => {
    const instance = create({
      items: frameworks,
      defaultValue: 'astro',
      onValueChange: (_value, details) => details.cancel(),
    });
    instance.api.clear(new MouseEvent('click'));
    expect(value(instance)).toBe('astro');
    expect(query(instance)).toBe('Astro');
  });

  test('a canceled choice keeps the value and its label in the input', () => {
    const instance = create({
      items: frameworks,
      defaultValue: 'astro',
      onValueChange: (_value, details) => details.cancel(),
    });
    instance.api.setQuery('ne');
    instance.api.internal.choose('next');
    expect(value(instance)).toBe('astro');
    expect(query(instance)).toBe('Astro');
  });

  test("a canceled custom value puts the value's label back in the input", () => {
    const instance = create({
      items: frameworks,
      defaultValue: 'astro',
      allowCustomValue: true,
      onValueChange: (_value, details) => details.cancel(),
    });
    instance.api.internal.typed('Remix');
    instance.api.internal.hide('focus-out');
    expect(value(instance)).toBe('astro');
    expect(query(instance)).toBe('Astro');
  });

  test('Escape after deleting the text brings the value back with the reason escape-key', () => {
    const reasons: string[] = [];
    const instance = create({
      items: frameworks,
      defaultValue: 'astro',
      onValueChange: (_value, details) => reasons.push(details.reason),
    });
    instance.api.internal.typed('');
    expect(value(instance)).toBe(null);
    instance.api.internal.hide('escape-key');
    expect(value(instance)).toBe('astro');
    expect(query(instance)).toBe('Astro');
    expect(reasons).toEqual(['input-change', 'escape-key']);
  });

  test('Escape after clearing keeps the value cleared', () => {
    const instance = create({ items: frameworks, defaultValue: 'astro' });
    instance.api.internal.typed('');
    instance.api.internal.typed('N');
    instance.api.clear(new MouseEvent('click'));
    instance.api.internal.typed('N');
    instance.api.internal.hide('escape-key');
    expect(value(instance)).toBe(null);
  });

  test('Escape brings back the value deleted last, not an earlier one', () => {
    const instance = create({ items: frameworks, defaultValue: 'astro' });
    // Deleting the text without the list opening, then setting a value from code.
    instance.api.internal.typed('');
    instance.api.setValue('next');
    instance.api.internal.typed('N');
    instance.api.internal.typed('');
    instance.api.internal.hide('escape-key');
    expect(value(instance)).toBe('next');
    expect(query(instance)).toBe('Next.js');
  });

  test('clearing with nothing selected still empties the text', () => {
    const instance = create({ items: frameworks });
    instance.api.setQuery('ne');
    instance.api.clear();
    expect(query(instance)).toBe('');
  });

  test('a read-only combobox ignores clear', () => {
    const instance = create({ items: frameworks, defaultValue: 'astro', readOnly: true });
    instance.api.clear();
    expect(value(instance)).toBe('astro');
    expect(query(instance)).toBe('Astro');
  });

  test('a value set before its items load shows their label once they arrive', () => {
    const instance = create({ items: [], value: 'astro' });
    instance.setOptions({ items: frameworks, value: 'astro' });
    expect(query(instance)).toBe('Astro');
  });

  test('a selected item renamed while its value stays shows its new label', () => {
    const instance = create({ items: [{ value: 'a', label: 'Run A' }], value: 'a' });
    expect(query(instance)).toBe('Run A');
    instance.setOptions({ items: [{ value: 'a', label: 'Renamed' }], value: 'a' });
    expect(query(instance)).toBe('Renamed');
  });

  test('renaming the selected item keeps the text the user typed', () => {
    const options = { items: frameworks, value: 'astro' };
    const instance = create(options);
    instance.api.internal.typed('Ast');
    instance.setOptions({
      ...options,
      items: [frameworks[0]!, { value: 'astro', label: 'Astro 5' }],
    });
    expect(query(instance)).toBe('Ast');
  });

  test('a multiple combobox keeps its text when new items arrive', () => {
    const options = { items: frameworks, multiple: true, keepQuery: true };
    const instance = create(options);
    instance.api.setQuery('astro');
    instance.api.internal.choose('astro');
    expect(value(instance)).toEqual(['astro']);
    instance.setOptions({ ...options, items: [...frameworks] });
    expect(query(instance)).toBe('astro');
  });
});

test('Ctrl+N opens a closed list on Apple platforms', () => {
  setPlatform('apple');
  const instance = create({ items: frameworks });
  instance.api.internal.onInputKeyDown(
    new KeyboardEvent('keydown', { key: 'n', ctrlKey: true, cancelable: true }),
  );
  expect(instance.store.get().open).toBe(true);
});

describe('a create option whose onCreate returns a Promise', () => {
  const deferred = () => {
    let resolve!: () => void;
    const promise = new Promise<void>(done => {
      resolve = done;
    });
    return { promise, resolve };
  };

  test('resolving after the list closed and reopened leaves it open', async () => {
    const save = deferred();
    const instance = create({ items: frameworks });
    instance.api.internal.setCreateProps({ onCreate: () => save.promise });
    instance.api.internal.typed('Kiwi');
    instance.api.internal.create();
    instance.api.setOpen(false);
    const reopened = instance.api.open();
    expect(reopened).toBeInstanceOf(Promise);
    save.resolve();
    await save.promise;
    await Promise.resolve();
    expect(instance.store.get().open).toBe(true);
  });

  test('with multiple, text typed while it was pending stays', async () => {
    const save = deferred();
    const instance = create({ items: frameworks, multiple: true });
    instance.api.internal.setCreateProps({ onCreate: () => save.promise });
    instance.api.internal.typed('Kiwi');
    instance.api.internal.create();
    instance.api.internal.typed('Ast');
    save.resolve();
    await save.promise;
    await Promise.resolve();
    expect(query(instance)).toBe('Ast');
  });
});

describe('composition', () => {
  const markup = '<input aria-label="City"></input><content><list></list></content>';

  function compose(input: HTMLInputElement, text: string) {
    input.value = text;
    input.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        isComposing: true,
        inputType: 'insertCompositionText',
        data: text,
      }),
    );
  }

  function endComposition(input: HTMLInputElement) {
    input.dispatchEvent(
      new CompositionEvent('compositionend', { bubbles: true, data: input.value }),
    );
  }

  function insert(input: HTMLInputElement, text: string) {
    input.value = text;
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  }

  function setup(items: string[] = ['Zürich', '東京', '大阪']) {
    const heard: string[] = [];
    const mounted = view(
      {
        items,
        onQueryChange: (text, details) => heard.push(details.composing ? `(${text})` : text),
      },
      markup,
    );
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    const api = mounted.api as ReturnType<typeof create>['api'];
    const listed = () => api.listbox.entries().map(entry => entry.label);
    return { mounted, input, heard, listed };
  }

  test("composing text follows the input but doesn't filter until it ends", () => {
    const { mounted, input, heard, listed } = setup();
    compose(input, 'とうk');
    compose(input, '東京');
    expect((mounted.state as { query: string }).query).toBe('東京');
    expect(listed()).toEqual(['Zürich', '東京', '大阪']);
    endComposition(input);
    expect(listed()).toEqual(['東京']);
    expect(heard).toEqual(['(とうk)', '(東京)', '東京']);
  });

  test('an input after the composition ends reports the text once', () => {
    const { input, heard } = setup();
    compose(input, 'z¨');
    endComposition(input);
    insert(input, 'zü');
    insert(input, 'zü');
    expect(heard).toEqual(['(z¨)', 'z¨', 'zü']);
  });

  test('text typed after a filter keeps filtering from it while composing', () => {
    const { input, listed } = setup();
    insert(input, 'z');
    compose(input, 'z¨');
    expect(listed()).toEqual(['Zürich']);
  });

  test("composing over a selected value's label keeps the items, not the empty list's", () => {
    const mounted = view(
      { items: ['東京', '大阪'], emptyItems: ['Recent'], defaultValue: '東京' },
      markup,
    );
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    const api = mounted.api as ReturnType<typeof create>['api'];
    const listed = () => api.listbox.entries().map(entry => entry.label);
    expect(listed()).toEqual(['東京', '大阪']);
    compose(input, '東京お');
    expect(listed()).toEqual(['東京', '大阪']);
  });

  test("an Android keyboard composing each word filters as it's typed", () => {
    rstest
      .spyOn(navigator, 'userAgent', 'get')
      .mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/131.0 Mobile');
    const { input, heard, listed } = setup(['Belgium', 'Brazil', 'France']);
    for (const text of ['b', 'br', 'bra']) compose(input, text);
    expect(listed()).toEqual(['Brazil']);
    expect(heard).toEqual(['b', 'br', 'bra']);
  });

  test("Hangul composing each syllable filters as it's typed", () => {
    const { input, heard, listed } = setup(['한국', '하노이', '東京']);
    for (const text of ['ㅎ', '하', '한']) compose(input, text);
    expect(listed()).toEqual(['한국']);
    expect(heard).toEqual(['ㅎ', '하', '한']);
  });

  // Ours: the review focus case (plan Task 9): Enter that ends a composition picks nothing.
  test('while an input method composes, the filter holds and its Enter picks nothing', () => {
    const onValueChange = rstest.fn();
    const mounted = view({ items: ['Zürich', '東京'], autoHighlight: true, onValueChange }, markup);
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    insert(input, 'z');
    // A highlighted match, so an Enter that weren't held would pick it.
    expect((mounted.state as { highlighted: string | null }).highlighted).toBe('Zürich');
    compose(input, 'zとうk');
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
    );
    expect(onValueChange).not.toHaveBeenCalled();
    expect((mounted.state as { open: boolean }).open).toBe(true);
  });
});

describe('highlight', () => {
  const markup = `<root>
  <label>Status</label>
  <input>
  <content><list></list></content>
</root>`;

  function combo(options: ComboboxOptions) {
    const mounted = view(options, markup);
    (mounted.part('input') as HTMLElement).focus();
    return mounted as View & { state: { highlighted: string | null } };
  }
  const storeOf = (mounted: View) =>
    (mounted.api as ReturnType<typeof create>['api']).internal.store;
  const apiOf = (mounted: View) => mounted.api as ReturnType<typeof create>['api'];

  test('"always" highlights the selected item when the list opens, and arrows move from it', async () => {
    const view = combo({
      items: ['Backlog', 'Todo', 'Done'],
      defaultValue: 'Todo',
      autoHighlight: 'always',
    });
    await view.keys('ArrowDown');
    await settle();
    expect(view.state.highlighted).toBe('Todo');
    await view.keys('ArrowDown');
    expect(view.state.highlighted).toBe('Done');
  });

  test('arrows still reach unchosen items once a multiple combobox is at maxSelected', async () => {
    const view = combo({
      items: ['Backlog', 'Todo', 'Done'],
      multiple: true,
      maxSelected: 2,
      defaultValue: ['Backlog', 'Todo'],
    });
    await view.keys('ArrowDown');
    await settle();
    expect(view.state.highlighted).toBe('Backlog');
    await view.keys('ArrowDown', 'ArrowDown');
    expect(view.state.highlighted).toBe('Done');
  });

  test('"always" highlights the first item when nothing is selected', async () => {
    const view = combo({ items: ['Backlog', 'Todo', 'Done'], autoHighlight: 'always' });
    await view.keys('ArrowDown');
    await settle();
    expect(view.state.highlighted).toBe('Backlog');
  });

  test('"selected" highlights the selected item when the list opens, and arrows move from it', async () => {
    const view = combo({
      items: ['Backlog', 'Todo', 'Done'],
      defaultValue: 'Todo',
      autoHighlight: 'selected',
    });
    apiOf(view).setOpen(true);
    await settle();
    expect(view.state.highlighted).toBe('Todo');
    await view.keys('ArrowDown');
    expect(view.state.highlighted).toBe('Done');
  });

  test('"selected" highlights nothing of its own when nothing is selected', async () => {
    const view = combo({ items: ['Backlog', 'Todo', 'Done'], autoHighlight: 'selected' });
    apiOf(view).setOpen(true);
    await settle();
    expect(view.state.highlighted).toBeNull();
    apiOf(view).setOpen(false);
    await settle();
    await view.keys('ArrowDown');
    await settle();
    expect(view.state.highlighted).toBe('Backlog');
  });

  test('results that arrive while open take the highlight autoHighlight placed', async () => {
    const view = combo({ items: ['Apple'], autoHighlight: true });
    await view.type('b');
    await settle();
    storeOf(view).set({ items: ['Banana', 'Blueberry'] });
    await settle();
    expect(view.state.highlighted).toBe('Banana');
  });

  test('items appended while open leave a highlight the user moved', async () => {
    const view = combo({ items: ['Banana', 'Blueberry'], autoHighlight: true });
    await view.type('b');
    await settle();
    await view.keys('ArrowDown');
    expect(view.state.highlighted).toBe('Blueberry');
    storeOf(view).set({ items: ['Banana', 'Blueberry', 'Boysenberry'] });
    await settle();
    expect(view.state.highlighted).toBe('Blueberry');
  });

  test("results that keep the first match's item still move the highlight to the new first match", async () => {
    const view = combo({ items: ['Apple', 'Apricot'], autoHighlight: true });
    await view.type('ap');
    await settle();
    expect(view.state.highlighted).toBe('Apple');
    storeOf(view).set({ items: ['Apex', 'Apple'] });
    await settle();
    expect(view.state.highlighted).toBe('Apex');
  });

  test('a highlight the user moved back to the first match stays as results arrive', async () => {
    const view = combo({ items: ['Banana', 'Blueberry'], autoHighlight: true });
    await view.type('b');
    await settle();
    await view.keys('ArrowDown');
    await view.keys('ArrowUp');
    expect(view.state.highlighted).toBe('Banana');
    storeOf(view).set({ items: ['Bacon', 'Banana', 'Blueberry'] });
    await settle();
    expect(view.state.highlighted).toBe('Banana');
  });

  test('turning autoHighlight on after typing highlights the best match', async () => {
    const view = combo({ items: ['Apple', 'Banana', 'Blueberry'], autoHighlight: false });
    await view.type('b');
    await settle();
    expect(view.state.highlighted).toBeNull();
    view.rerender({ autoHighlight: true });
    await settle();
    expect(view.state.highlighted).toBe('Banana');
  });

  test('autoHighlight highlights the match for a controlled query once it arrives', async () => {
    let view: ReturnType<typeof combo> | undefined;
    view = combo({
      items: ['Apple', 'Banana', 'Blueberry'],
      autoHighlight: true,
      query: '',
      onQueryChange: next => queueMicrotask(() => view?.rerender({ query: next })),
    });
    await view.type('b');
    await settle();
    expect(view.state.highlighted).toBe('Banana');
    await view.type('l');
    await settle();
    expect(view.state.highlighted).toBe('Blueberry');
  });
});

describe('Enter while the list is kept closed', () => {
  const markup = '<chips><input aria-label="Tags"></input></chips><content><list></list></content>';

  function enter(input: HTMLElement) {
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    return event;
  }

  test('Enter adds typed text as a chip while the app keeps the list closed', async () => {
    const mounted = view(
      {
        multiple: true,
        allowCustomValue: true,
        defaultValue: [],
        onOpenChange: (open, details) => open && details.cancel(),
      },
      markup,
    );
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    await mounted.type('alpha');
    const state = () => mounted.state as { open: boolean; value: unknown; query: string };
    expect(state().open).toBe(false);
    const event = enter(input);
    expect(state().value).toEqual(['alpha']);
    expect(state().query).toBe('');
    expect(event.defaultPrevented).toBe(true);
  });

  test('Enter in an empty closed chip field is left to the form', () => {
    const mounted = view({ multiple: true, allowCustomValue: true, defaultValue: [] }, markup);
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    expect(enter(input).defaultPrevented).toBe(false);
  });

  test('Enter adds the typed text, not a suggestion nobody saw, while the list is kept closed', async () => {
    const mounted = view(
      {
        multiple: true,
        allowCustomValue: true,
        autoHighlight: true,
        items: ['alpha', 'alps'],
        defaultValue: [],
        onOpenChange: (open, details) => open && details.cancel(),
      },
      markup,
    );
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    await mounted.type('al');
    expect((mounted.state as { open: boolean }).open).toBe(false);
    enter(input);
    expect((mounted.state as { value: unknown }).value).toEqual(['al']);
  });
});

describe('focus out', () => {
  function combo(options: ComboboxOptions) {
    const mounted = view(options, '<root><input><content><list></list></content></root>');
    (mounted.part('input') as HTMLElement).focus();
    return mounted;
  }

  function stealFocus() {
    const thief = document.body.appendChild(document.createElement('button'));
    thief.focus();
  }

  test('focus moved elsewhere by code closes the list with focus-out', async () => {
    const reasons: string[] = [];
    const mounted = combo({
      items: ['Backlog', 'Done'],
      onOpenChange: (_open, details) => reasons.push(details.reason),
    });
    await mounted.keys('ArrowDown');
    expect((mounted.state as { open: boolean }).open).toBe(true);
    stealFocus();
    expect((mounted.state as { open: boolean }).open).toBe(false);
    expect(reasons.at(-1)).toBe('focus-out');
  });

  test('canceling a focus-out close keeps the list open', async () => {
    const mounted = combo({
      items: ['Backlog', 'Done'],
      onOpenChange: (open, details) => {
        if (!open && details.reason === 'focus-out') details.cancel();
      },
    });
    await mounted.keys('ArrowDown');
    stealFocus();
    expect((mounted.state as { open: boolean }).open).toBe(true);
  });
});

// From packages/core/test/combobox-popup-input.test.ts (fc8889a2). Ours: the trigger is a flat
// slot, and the sheet case is skipped (no sheets or `header`).
describe('input in the popup', () => {
  const items =
    '<list><item value="jp" label="Japan">Japan</item><item value="de" label="Germany">Germany</item></list>';

  function search(input: HTMLInputElement, text: string) {
    input.value = text;
    input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }

  test('deleting the search in a popup keeps the selection after focus leaves', async () => {
    const onValueChange = rstest.fn();
    const mounted = view(
      { defaultValue: 'jp', onValueChange },
      `<root><trigger aria-label="Country"></trigger><content><input as="input" aria-label="Search"></input>${items}</content></root>`,
    );
    await mounted.click(mounted.part('trigger') as HTMLElement);
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    search(input, 'ger');
    search(input, '');
    expect((mounted.state as { value: unknown }).value).toBe('jp');
    document.body.appendChild(document.createElement('button')).focus();
    expect((mounted.state as { open: boolean }).open).toBe(false);
    expect((mounted.state as { value: unknown }).value).toBe('jp');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('deleting the text in an input outside the popup clears the selection', () => {
    const mounted = view(
      { defaultValue: 'jp' },
      `<root><input as="input" aria-label="Country"></input><content>${items}</content></root>`,
    );
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    search(input, '');
    document.body.appendChild(document.createElement('button')).focus();
    expect((mounted.state as { value: unknown }).value).toBe(null);
  });
});

describe('native label', () => {
  const combo = () =>
    view(
      { items: ['Backlog', 'Done'] },
      '<root><input aria-label="Status"><content><list></list></content></root>',
    );
  const isOpen = (mounted: View) => (mounted.state as { open: boolean }).open;

  test('a click on a native label for the input leaves the list closed', async () => {
    const mounted = combo();
    const input = mounted.part('input') as HTMLInputElement;
    const label = document.body.appendChild(document.createElement('label'));
    label.htmlFor = input.id;
    label.textContent = 'Status';
    await mounted.click(label);
    expect(isOpen(mounted)).toBe(false);
    await mounted.click(input);
    expect(isOpen(mounted)).toBe(true);
  });

  test('a click on the input inside a native label still opens the list', async () => {
    const mounted = combo();
    const input = mounted.part('input') as HTMLInputElement;
    const label = document.createElement('label');
    input.before(label);
    label.append('Status ', input);
    await mounted.click(input);
    expect(isOpen(mounted)).toBe(true);
  });
});

describe('filter rank', () => {
  const items = ['JavaScript', 'Lava', 'Java'];
  const ranked = (item: ListItemData, text: string) => {
    const score = fuzzyScore(item.label ?? '', text);
    return score >= 0.6 ? score : 0;
  };

  function comboboxOrder(options: ComboboxOptions) {
    const mounted = view(options, '<root><input><content><list></list></content></root>');
    const api = mounted.api as ReturnType<typeof create>['api'];
    api.internal.store.set({ open: true, dirty: true, query: 'java' });
    return api.listbox.entries().map(entry => entry.value);
  }

  test("Combobox sorts items by a filter function's score, best first", () => {
    expect(comboboxOrder({ items, filter: ranked })).toEqual(['Java', 'JavaScript']);
  });

  test('Combobox keeps the source order for the built-in filters', () => {
    expect(comboboxOrder({ items })).toEqual(['JavaScript', 'Java']);
  });
});

describe('loading more', () => {
  const page = (query: string, length: number) => Array.from({ length }, (_, i) => `${query} ${i}`);

  test('a new search whose first page is as long as the last ask asks again in a combobox', () => {
    const onLoadMore = rstest.fn();
    const options = { filter: false as const, onLoadMore };
    const instance = create({ ...options, items: page('the', 12) });
    instance.api.setOpen(true);
    instance.api.setQuery('the');
    instance.api.internal.listbox.move('last');
    instance.setOptions({ ...options, items: page('the', 22) });
    instance.api.setQuery('for');
    instance.setOptions({ ...options, items: page('for', 12) });
    instance.api.internal.listbox.move('last');
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });
});

describe('chips', () => {
  const labels = [
    { value: 'perf', label: 'Performance' },
    { value: 'sec', label: 'Security' },
    { value: 'docs', label: 'Docs' },
  ];
  const markup = `<root>
  <chips>
    <chip value="perf"><chip-remove aria-label="Remove"></chip-remove></chip>
    <chip value="sec"><chip-remove aria-label="Remove"></chip-remove></chip>
    <chip value="docs"><chip-remove aria-label="Remove"></chip-remove></chip>
    <input aria-label="Labels">
  </chips>
  <content><list></list></content>
</root>`;
  const chips = (options: ComboboxOptions = {}) =>
    view(
      { multiple: true, items: labels, defaultValue: ['perf', 'sec', 'docs'], ...options },
      markup,
    );
  const chip = (mounted: View, key: string) => mounted.part('chip', key) as HTMLElement;
  const values = (mounted: View) => (mounted.state as { value: string[] }).value;

  test('a chip is a group named by its label', () => {
    const mounted = chips({ defaultValue: ['perf'] });
    expect(chip(mounted, 'perf').getAttribute('role')).toBe('group');
    expect(chip(mounted, 'perf').getAttribute('aria-label')).toBe('Performance');
  });

  test('the chips are a horizontal toolbar, and pressing a chip removes nothing', async () => {
    const mounted = chips();
    const bar = mounted.part('chips') as HTMLElement;
    expect(bar.getAttribute('role')).toBe('toolbar');
    expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
    await mounted.click(chip(mounted, 'sec'));
    expect(values(mounted)).toEqual(['perf', 'sec', 'docs']);
  });

  test('a chip-remove press removes its chip, says so, and focus stays in the input', async () => {
    const mounted = chips();
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    await mounted.click(mounted.part('chip-remove', 'sec') as HTMLElement);
    expect(values(mounted)).toEqual(['perf', 'docs']);
    expect(mounted.announced).toContain('Security removed');
    expect(document.activeElement).toBe(input);
  });

  test('the arrow toward the chips walks them, Backspace removes one and Escape goes back', async () => {
    const mounted = chips();
    const input = mounted.part('input') as HTMLInputElement;
    input.focus();
    await mounted.keys('ArrowLeft');
    expect(document.activeElement).toBe(chip(mounted, 'docs'));
    await mounted.keys('ArrowLeft');
    expect(document.activeElement).toBe(chip(mounted, 'sec'));
    await mounted.keys('ArrowRight');
    expect(document.activeElement).toBe(chip(mounted, 'docs'));
    await mounted.keys('ArrowRight');
    expect(document.activeElement).toBe(input);
    await mounted.keys('ArrowLeft', 'Escape');
    expect(document.activeElement).toBe(input);
    await mounted.keys('ArrowLeft', 'ArrowLeft', 'Backspace');
    expect(values(mounted)).toEqual(['perf', 'docs']);
    expect(document.activeElement).toBe(chip(mounted, 'perf'));
  });

  test('a read-only combobox keeps its chips', async () => {
    const mounted = chips({ readOnly: true });
    expect(chip(mounted, 'perf').hasAttribute('data-disabled')).toBe(true);
    await mounted.click(mounted.part('chip-remove', 'perf') as HTMLElement);
    expect(values(mounted)).toEqual(['perf', 'sec', 'docs']);
  });

  test('chips past those that fit are hidden, and the arrows skip them', async () => {
    const mounted = chips();
    const api = mounted.api as ReturnType<typeof create>['api'];
    api.internal.setVisibleChips(1);
    await settle();
    expect(chip(mounted, 'perf').hidden).toBe(false);
    expect(chip(mounted, 'sec').hidden).toBe(true);
    expect(chip(mounted, 'docs').hidden).toBe(true);
    (mounted.part('input') as HTMLElement).focus();
    await mounted.keys('ArrowLeft');
    expect(document.activeElement).toBe(chip(mounted, 'perf'));
  });
});

describe('chips overflow', () => {
  test('the overflow part shows how many chips collapsed, and hides while all fit', async () => {
    const mounted = view(
      { multiple: true, items: ['a', 'b', 'c'], defaultValue: ['a', 'b', 'c'] },
      '<root><chips><chip value="a"></chip><chip value="b"></chip><chip value="c"></chip><chips-overflow text></chips-overflow><input aria-label="Tags"></chips></root>',
    );
    const overflow = mounted.part('chips-overflow') as HTMLElement;
    expect(overflow.hidden).toBe(true);
    (mounted.api as ReturnType<typeof create>['api']).internal.setVisibleChips(1);
    await settle();
    expect(overflow.hidden).toBe(false);
    expect(overflow.textContent).toBe('+2 more');
  });
});

describe('chips named by a field', () => {
  // Ours: a stand-in for upstream's Field, which names the input through its `aria-labelledby`.
  async function mountInField(own: Record<string, string> = {}) {
    const label = document.body.appendChild(document.createElement('label'));
    label.id = 'field-label';
    label.textContent = 'Tags';
    const attrs = Object.entries(own)
      .map(([name, text]) => ` ${name}="${text}"`)
      .join('');
    const mounted = view(
      { multiple: true, defaultValue: ['a'], items: [{ value: 'a', label: 'Alpha' }] },
      `<root><chips${attrs}><input aria-labelledby="${label.id}"></chips></root>`,
    );
    const input = mounted.part('input') as HTMLInputElement;
    await settle();
    return { chips: mounted.part('chips') as HTMLElement, input, label };
  }

  test("inside a Field, the chips toolbar takes the name the field's label gives the input", async () => {
    const { chips, input, label } = await mountInField();
    expect(input.getAttribute('aria-labelledby')).toBe(label.id);
    expect(chips.getAttribute('aria-labelledby')).toBe(label.id);
  });

  test('a name the author gave the chips toolbar stays', async () => {
    const { chips } = await mountInField({ 'aria-labelledby': 'own-name' });
    expect(chips.getAttribute('aria-labelledby')).toBe('own-name');
  });

  test('an aria-label the author gave the chips toolbar stays its name', async () => {
    const { chips } = await mountInField({ 'aria-label': 'Selected tags' });
    expect(chips.hasAttribute('aria-labelledby')).toBe(false);
  });

  // UI SDK 57c49f91 (no upstream test): the input's own `aria-label`, outside a field.
  test("the chips toolbar takes the input's own aria-label, and drops it with the input's", async () => {
    const mounted = view(
      { multiple: true, items: ['a'] },
      '<root><chips><input aria-label="Tags"></chips></root>',
    );
    const chips = mounted.part('chips') as HTMLElement;
    const input = mounted.part('input') as HTMLInputElement;
    await settle();
    expect(chips.getAttribute('aria-label')).toBe('Tags');
    expect(chips.hasAttribute('aria-labelledby')).toBe(false);
    input.removeAttribute('aria-label');
    await settle();
    expect(chips.hasAttribute('aria-label')).toBe(false);
  });

  test('a native label for the input names the chips toolbar too', async () => {
    const mounted = view({ multiple: true, items: ['a'] }, '<root><chips><input></chips></root>');
    const input = mounted.part('input') as HTMLInputElement;
    const label = document.body.appendChild(document.createElement('label'));
    label.id = 'native-label';
    label.htmlFor = input.id;
    input.focus();
    await mounted.type('a');
    expect((mounted.part('chips') as HTMLElement).getAttribute('aria-labelledby')).toBe(label.id);
  });
});

describe('chips that fit', () => {
  const base = { available: 300, gap: 4, overflow: 40, reserve: 60 };

  test('all fit without room for the overflow part', () => {
    expect(chipsThatFit({ ...base, widths: [70, 70, 80] })).toBe(3);
  });

  test("those that fit beside the overflow part and the input, when some don't", () => {
    expect(chipsThatFit({ ...base, widths: [70, 70, 80, 60] })).toBe(2);
    expect(chipsThatFit({ ...base, widths: [250, 20] })).toBe(0);
  });

  test('a chip never measured shows when everything before it fits, so it can be measured', () => {
    expect(chipsThatFit({ ...base, widths: [70, undefined] })).toBe(2);
    expect(chipsThatFit({ ...base, widths: [70, 70, 80, undefined] })).toBe(2);
  });
});

// 3b12e0fd's case in packages/core/test/list-reveal.test.ts, on Combobox (Command scrolls by keys
// alone): typed text highlights its first match before the framework renders the filtered list.
test('new text scrolls its first match into view where the filtered list shows it, not where it sat before', async () => {
  const labels = Array.from({ length: 40 }, (_, index) =>
    index < 30 ? `Page ${index}` : `Chart ${index}`,
  );
  const mounted = view(
    { items: labels, autoHighlight: true },
    `<root><input aria-label="Search"></input><content><list>${labels
      .map(label => `<item value="${label}">${label}</item>`)
      .join('')}</list></content></root>`,
  );
  const input = mounted.part('input') as HTMLInputElement;
  input.focus();
  (mounted.api as ReturnType<typeof create>['api']).setOpen(true);
  await settle();
  const list = mounted.part('list') as HTMLElement;
  const items = labels.map(label => mounted.part('item', label) as HTMLElement);
  // The items the page lays out, which a framework renders after the text changes.
  let rendered = items;
  Object.defineProperties(list, {
    scrollTop: { value: 700, writable: true },
    clientHeight: { value: 100 },
    scrollHeight: { get: () => rendered.length * 20 },
  });
  list.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  for (const item of items) {
    Object.defineProperty(item, 'offsetHeight', { value: 20 });
    item.getBoundingClientRect = () =>
      new DOMRect(0, rendered.indexOf(item) * 20 - list.scrollTop, 100, 20);
  }
  rstest
    .spyOn(window, 'getComputedStyle')
    .mockImplementation(() => ({ overflowY: 'auto' }) as CSSStyleDeclaration);
  input.value = 'chart';
  input.dispatchEvent(
    new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'chart' }),
  );
  rendered = items.filter(item => item.textContent?.startsWith('Chart'));
  list.scrollTop = Math.min(list.scrollTop, rendered.length * 20 - 100);
  await new Promise(resolve => requestAnimationFrame(resolve));
  expect((mounted.state as { highlighted: string | null }).highlighted).toBe('Chart 30');
  expect(list.scrollTop).toBe(0);
});

// From packages/core/test/highlight-index-pinned.test.ts (f88f7b2d). A virtualizer scrolls to
// `details.index`, which counts the data's rows. A select-all or create option pinned before them
// has no row of its own. Ours: the pinned option is a slot in the markup.
describe('the index onHighlight reports', () => {
  const items = [
    { value: 'backlog', label: 'Backlog' },
    { value: 'todo', label: 'Todo' },
    { value: 'done', label: 'Done' },
  ];
  const rows = items.map(item => `<item value="${item.value}">${item.label}</item>`).join('');

  function mountList(pinned: 'select-all' | 'create') {
    const heard: [unknown, number][] = [];
    const mounted = view(
      {
        items,
        multiple: pinned === 'select-all',
        onHighlight: (value, { index }) => heard.push([value, index]),
      },
      `<root><input aria-label="Status"></input><content><${pinned}></${pinned}><list>${rows}</list></content></root>`,
    );
    const api = mounted.api as ReturnType<typeof create>['api'];
    if (pinned === 'create') api.internal.setCreateProps({ onCreate: () => undefined });
    api.setOpen(true);
    return { api, heard };
  }

  test("a select-all option before the rows doesn't move a row's index", async () => {
    const { api, heard } = mountList('select-all');
    await settle();
    api.highlight('done');
    expect(heard.at(-1)).toEqual(['done', 2]);
    api.internal.listbox.highlight(selectAllKey());
    expect(heard.at(-1)?.[1]).toBe(-1);
  });

  test("a create option before the rows doesn't move a row's index", async () => {
    const { api, heard } = mountList('create');
    api.setQuery('o');
    await settle();
    api.highlight('todo');
    expect(heard.at(-1)).toEqual(['todo', 1]);
    api.internal.listbox.highlight('\u0000create');
    expect(heard.at(-1)?.[1]).toBe(-1);
  });
});

// From UI SDK 640cd8e7 (packages/core/test/combobox-exit-query.test.ts). Ours: `vi` is `rstest`,
// and the mounts unmount in `afterEach`.
describe('combobox exit query', () => {
  const markup = '<input aria-label="Framework"></input><content><list></list></content>';
  const items = ['Angular', 'Astro', 'Next.js', 'Nuxt'];

  const frames = () => new Promise(resolve => setTimeout(resolve, 50));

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

  async function typedInto(options: Omit<ComboboxOptions, 'items'>, text: string) {
    const mounted = view({ ...options, items }, markup);
    (mounted.part('input') as HTMLInputElement).focus();
    await mounted.type(text);
    const end = exitPending(mounted.part('content') as Element);
    const listed = () => mounted.api.internal.listbox.entries().map(e => e.label);
    return { view: mounted, end, listed };
  }

  test("a single combobox's list keeps the typed filter while it animates out", async () => {
    const { view, end, listed } = await typedInto({}, 'n');
    expect(listed()).toEqual(['Angular', 'Next.js', 'Nuxt']);
    await view.keys('Escape');
    expect(view.state.open).toBe(false);
    expect(view.state.query).toBe('');
    expect(view.state.mounted).toBe(true);
    expect(listed()).toEqual(['Angular', 'Next.js', 'Nuxt']);
    end();
    await frames();
    expect(view.state.mounted).toBe(false);
    expect(listed()).toEqual(items);
  });

  test("a multiple combobox's list keeps the typed filter while it animates out", async () => {
    const { view, end, listed } = await typedInto({ multiple: true }, 'n');
    await view.keys('Escape');
    expect(view.state.query).toBe('');
    expect(listed()).toEqual(['Angular', 'Next.js', 'Nuxt']);
    end();
    await frames();
    expect(listed()).toEqual(items);
  });

  test('choosing an item closes the list on the typed filter, not the chosen label', async () => {
    const { view, end, listed } = await typedInto({}, 'n');
    view.api.internal.choose('Nuxt');
    expect(view.state.open).toBe(false);
    expect(view.state.query).toBe('Nuxt');
    expect(listed()).toEqual(['Angular', 'Next.js', 'Nuxt']);
    end();
    await frames();
    expect(listed()).toEqual(items);
  });

  test('emptyItems stay hidden while a filtered list animates out', async () => {
    const { view, end, listed } = await typedInto({ emptyItems: ['Recent'] }, 'n');
    await view.keys('Escape');
    expect(listed()).toEqual(['Angular', 'Next.js', 'Nuxt']);
    end();
    await frames();
    expect(listed()).toEqual(['Recent']);
  });

  test('typing while the list animates out filters by the new text at once', async () => {
    const { view, listed } = await typedInto({}, 'n');
    await view.keys('Escape');
    await view.type('as');
    expect(view.state.open).toBe(true);
    expect(listed()).toEqual(['Astro']);
  });
});
