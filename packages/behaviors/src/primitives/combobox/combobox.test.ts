// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/core/test/{combobox,combobox-composition,combobox-highlight,combobox-enter-closed,
// combobox-focus-out,combobox-native-label}.test.ts and the combobox half of filter-rank.test.ts
// (titles upstream's). Ours: a headless instance is `combobox.create` connected; upstream's
// controller getters read the store (`getValue` → `value`, `getQuery` → `query`); writes are
// positional (`hide('escape-key')`, `clear(event)`, R337); the create part's props reach the api
// through `setCreateProps` (no `instance.part`); `rerenderOf(view).setOptions` is `rerender`;
// `type` is `typeText`; the enter-closed cases mount no `chips` part (it comes with `multiple`'s
// parts). Left for the `multiple` step: "a multiple combobox keeps its text when new items
// arrive" and "with multiple, text typed while it was pending stays". controlled-lists.test.ts
// has no combobox case (its snapshots are our `controlled` keys and `sync`).
import { afterEach, describe, expect, rstest, test } from '@rstest/core';
import type { ListItemData } from '../../collections/listData';
import { mount } from '../../testing/mount';
import { fuzzyScore } from '../../text/fuzzy';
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
    await view.typeText('b');
    await settle();
    storeOf(view).set({ items: ['Banana', 'Blueberry'] });
    await settle();
    expect(view.state.highlighted).toBe('Banana');
  });

  test('items appended while open leave a highlight the user moved', async () => {
    const view = combo({ items: ['Banana', 'Blueberry'], autoHighlight: true });
    await view.typeText('b');
    await settle();
    await view.keys('ArrowDown');
    expect(view.state.highlighted).toBe('Blueberry');
    storeOf(view).set({ items: ['Banana', 'Blueberry', 'Boysenberry'] });
    await settle();
    expect(view.state.highlighted).toBe('Blueberry');
  });

  test("results that keep the first match's item still move the highlight to the new first match", async () => {
    const view = combo({ items: ['Apple', 'Apricot'], autoHighlight: true });
    await view.typeText('ap');
    await settle();
    expect(view.state.highlighted).toBe('Apple');
    storeOf(view).set({ items: ['Apex', 'Apple'] });
    await settle();
    expect(view.state.highlighted).toBe('Apex');
  });

  test('a highlight the user moved back to the first match stays as results arrive', async () => {
    const view = combo({ items: ['Banana', 'Blueberry'], autoHighlight: true });
    await view.typeText('b');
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
    await view.typeText('b');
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
    await view.typeText('b');
    await settle();
    expect(view.state.highlighted).toBe('Banana');
    await view.typeText('l');
    await settle();
    expect(view.state.highlighted).toBe('Blueberry');
  });
});

describe('Enter while the list is kept closed', () => {
  const markup = '<input aria-label="Tags"></input><content><list></list></content>';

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
    await mounted.typeText('alpha');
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
    await mounted.typeText('al');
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
