// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The first block is `tests/docs/core/behaviors/create-inline-edit.spec.ts` (a Playwright spec
// over the docs example) as jsdom cases; the rest are ours, for the DS InlineEdit gaps.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { createStore } from '../../kernel/store';
import { createInlineEdit, type InlineEditOptions } from './inlineEdit';

interface State {
  editing: string | null;
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const key = (target: Element, init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

// A list of names: an item shows its name, and the edited one holds an input instead.
function playlist(names: Record<string, string>, extra: Partial<InlineEditOptions<State>> = {}) {
  const store = createStore<State>({ editing: null });
  const list = document.body.appendChild(document.createElement('ul'));
  const commit = rs.fn((id: string, text: string) => {
    if (!text) return false;
    names[id] = text;
    return true;
  });
  const edit = createInlineEdit(
    { store },
    { key: 'editing', value: id => names[id] ?? '', commit, ...extra },
  );
  const items = Object.keys(names).map(id => {
    const item = list.appendChild(document.createElement('li'));
    item.tabIndex = 0;
    item.dataset.id = id;
    item.addEventListener('keydown', event => edit.keydown(event, id));
    item.addEventListener('dblclick', event => edit.dblclick(event, id));
    return item;
  });
  let input: HTMLInputElement | undefined;
  const render = () => {
    const id = store.get().editing;
    for (const item of items) {
      if (item.dataset.id === id) {
        if (!input) {
          input = document.createElement('input');
          input.setAttribute('aria-label', 'Playlist name');
          input.addEventListener('keydown', event => edit.inputKeydown(event));
          input.addEventListener('focusout', event => edit.end('focus-out', event));
          item.replaceChildren(input);
          edit.bindInput(input);
        }
      } else {
        item.textContent = names[item.dataset.id ?? ''] ?? '';
      }
    }
    if (!id) input = undefined;
  };
  store.subscribe(render);
  render();
  return { edit, store, items, commit, input: () => input, list };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('createInlineEdit (UI SDK spec)', () => {
  it('Enter renames, Escape puts the name back, and typing starts over', async () => {
    const { items, input } = playlist({ a: 'Morning run', b: 'Deep focus' });
    const [first, second] = items as unknown as [HTMLElement, HTMLElement];
    first.focus();
    key(first, { key: 'Enter' });
    expect(document.activeElement).toBe(input());
    expect(input()?.value).toBe('Morning run');
    (input() as HTMLInputElement).value = 'Evening walk';
    key(input() as HTMLInputElement, { key: 'Enter' });
    expect(first).toHaveTextContent('Evening walk');
    await flush();
    expect(document.activeElement).toBe(first);

    second.focus();
    key(second, { key: 'L' });
    expect(input()?.value).toBe('L');
    key(input() as HTMLInputElement, { key: 'Escape' });
    expect(second).toHaveTextContent('Deep focus');
    await flush();
    expect(document.activeElement).toBe(second);

    second.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    (input() as HTMLInputElement).value = '';
    key(input() as HTMLInputElement, { key: 'Enter' });
    // An empty name isn't saved: editing goes on.
    expect(document.activeElement).toBe(input());
  });

  it('Tab saves, and a disabled id never starts', () => {
    const { items, input } = playlist(
      { a: 'Desk lamp', sku: 'DL-1' },
      { disabled: id => id === 'sku' },
    );
    const [name, sku] = items as unknown as [HTMLElement, HTMLElement];
    name.focus();
    key(name, { key: 'Enter' });
    (input() as HTMLInputElement).value = 'Floor lamp';
    const tab = key(input() as HTMLInputElement, { key: 'Tab' });
    expect(tab.defaultPrevented).toBe(true);
    expect(name).toHaveTextContent('Floor lamp');
    sku.focus();
    key(sku, { key: 'Enter' });
    expect(input()).toBe(undefined);
  });
});

describe('createInlineEdit (ours)', () => {
  it('an unchanged value ends without commit, unless commitUnchanged', () => {
    const { edit, commit } = playlist({ a: 'x' });
    edit.start('a');
    expect(edit.end()).toBe(true);
    expect(commit).not.toHaveBeenCalled();
    const again = playlist({ a: 'x' }, { commitUnchanged: true });
    again.edit.start('a');
    again.edit.end();
    expect(again.commit).toHaveBeenCalledWith('a', 'x', { reason: 'imperative', event: undefined });
  });

  it('an async commit is pending: another end and a focus-out wait, a cancel drops its answer', async () => {
    let resolve: (saved: boolean) => void = () => undefined;
    const commit = rs.fn(() => new Promise<boolean>(done => (resolve = done)));
    const { edit, store, input } = playlist({ a: 'x' }, { commit });
    edit.start('a');
    (input() as HTMLInputElement).value = 'y';
    const result = edit.end('enter-key');
    expect(edit.pending()).toBe(true);
    expect(edit.end('enter-key')).toBe(false);
    expect(edit.end('focus-out')).toBe(false);
    expect(commit).toHaveBeenCalledTimes(1);
    resolve(true);
    await expect(result).resolves.toBe(true);
    expect(store.get().editing).toBe(null);

    edit.start('a');
    (input() as HTMLInputElement).value = 'z';
    const late = edit.end();
    edit.cancel('escape-key');
    resolve(true);
    await expect(late).resolves.toBe(false);
    expect(store.get().editing).toBe(null);
  });

  it('a rejected commit keeps editing', async () => {
    const { edit, store, input } = playlist(
      { a: 'x' },
      { commit: () => Promise.reject(new Error('nope')) },
    );
    edit.start('a');
    (input() as HTMLInputElement).value = 'y';
    await expect(edit.end('enter-key')).resolves.toBe(false);
    expect(store.get().editing).toBe('a');
    expect(edit.pending()).toBe(false);
  });

  it('draft reads a value that is not text', () => {
    const values: Record<string, number> = { a: 1 };
    let draft = 1;
    const store = createStore<State>({ editing: null });
    const commit = rs.fn(() => true);
    const edit = createInlineEdit<State, number>(
      { store },
      { key: 'editing', value: id => values[id] ?? 0, draft: () => draft, commit },
    );
    edit.start('a');
    draft = 5;
    edit.end();
    expect(commit).toHaveBeenCalledWith('a', 5, { reason: 'imperative', event: undefined });
  });

  it('Escape a popup inside already took is left alone; stopEscape: false lets it bubble', () => {
    const onCancel = rs.fn();
    const { edit, input, list } = playlist({ a: 'x' }, { onCancel, stopEscape: false });
    edit.start('a');
    const field = input() as HTMLInputElement;
    const taken = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    taken.preventDefault();
    field.dispatchEvent(taken);
    expect(onCancel).not.toHaveBeenCalled();
    const heard = rs.fn();
    list.addEventListener('keydown', heard);
    key(field, { key: 'Escape' });
    expect(heard).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledWith('a', expect.objectContaining({ reason: 'escape-key' }));
  });

  it('preventEscape: false leaves the Escape unprevented, so a dialog around takes it', () => {
    const onCancel = rs.fn();
    const { edit, input } = playlist(
      { a: 'x' },
      { onCancel, stopEscape: false, preventEscape: false },
    );
    edit.start('a');
    const event = key(input() as HTMLInputElement, { key: 'Escape' });
    expect(event.defaultPrevented).toBe(false);
    expect(onCancel).toHaveBeenCalledWith('a', expect.objectContaining({ reason: 'escape-key' }));
  });

  it('submitOn decides what Enter and a focus-out do; tab: native leaves Tab alone', () => {
    let submitOn: 'enter' | 'blur' | 'both' | 'none' = 'enter';
    const onCancel = rs.fn();
    const { edit, store, input, commit } = playlist(
      { a: 'x' },
      { submitOn: () => submitOn, onCancel, tab: 'native' },
    );
    edit.start('a');
    (input() as HTMLInputElement).value = 'y';
    expect(key(input() as HTMLInputElement, { key: 'Tab' }).defaultPrevented).toBe(false);
    edit.end('focus-out');
    expect(onCancel).toHaveBeenCalledWith('a', expect.objectContaining({ reason: 'focus-out' }));
    expect(commit).not.toHaveBeenCalled();

    submitOn = 'none';
    edit.start('a');
    (input() as HTMLInputElement).value = 'y';
    expect(edit.end('focus-out')).toBe(false);
    expect(key(input() as HTMLInputElement, { key: 'Enter' }).defaultPrevented).toBe(false);
    expect(store.get().editing).toBe('a');

    submitOn = 'blur';
    expect(edit.end('focus-out')).toBe(true);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it('submitKey: Cmd/Ctrl+Enter saves a textarea', () => {
    const { edit, input, commit } = playlist(
      { a: 'x' },
      { submitKey: event => event.key === 'Enter' && (event.metaKey || event.ctrlKey) },
    );
    edit.start('a');
    (input() as HTMLInputElement).value = 'y';
    key(input() as HTMLInputElement, { key: 'Enter' });
    expect(commit).not.toHaveBeenCalled();
    key(input() as HTMLInputElement, { key: 'Enter', metaKey: true });
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it('returnFocus takes focus back when the element that started editing is gone', async () => {
    const store = createStore<State>({ editing: null });
    const preview = document.body.appendChild(document.createElement('button'));
    const next = document.createElement('button');
    const edit = createInlineEdit<State>(
      { store },
      { key: 'editing', value: () => 'x', commit: () => true, returnFocus: () => next },
    );
    preview.focus();
    edit.start('a');
    preview.remove();
    document.body.append(next);
    edit.cancel('escape-key');
    await flush();
    expect(document.activeElement).toBe(next);
  });

  it('returnFocus false leaves focus where it is, even on the element that started editing', async () => {
    const store = createStore<State>({ editing: null });
    const preview = document.body.appendChild(document.createElement('button'));
    const edit = createInlineEdit<State>(
      { store },
      { key: 'editing', value: () => 'x', commit: () => true, returnFocus: () => false },
    );
    preview.focus();
    edit.start('a');
    preview.blur();
    edit.cancel('escape-key');
    await flush();
    expect(document.activeElement).toBe(document.body);
  });
});

describe('createInlineEdit (re-entry)', () => {
  it('a commit that moves focus re-enters as a focus-out, which waits', () => {
    let edit: ReturnType<typeof playlist>['edit'] | undefined;
    const commit = rs.fn(() => {
      expect(edit?.end('focus-out')).toBe(false);
      return new Promise<boolean>(() => undefined);
    });
    const harness = playlist({ a: 'x' }, { commit });
    edit = harness.edit;
    edit.start('a');
    (harness.input() as HTMLInputElement).value = 'y';
    edit.end('enter-key');
    expect(commit).toHaveBeenCalledTimes(1);
  });
});
