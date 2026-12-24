import { describe, expect, it } from '@rstest/core';

import { createKeySelection } from './selectionModel';

const why = { reason: 'test' };

const setup = (selectable: (key: string) => boolean = () => true) => {
  let keys: string[] = [];
  const selection = createKeySelection<string>({
    keys: () => keys,
    set: next => {
      keys = next;
      return true;
    },
    order: () => ['a', 'b', 'c', 'd'],
    selectable,
  });
  return { selection, keys: () => keys };
};

describe('createKeySelection', () => {
  it('toggles a key and replaces the selection', () => {
    const { selection, keys } = setup();
    selection.toggle('a', why);
    selection.toggle('b', why);
    expect(keys()).toEqual(['a', 'b']);
    selection.toggle('a', why);
    expect(keys()).toEqual(['b']);
    selection.replace('c', why);
    expect(keys()).toEqual(['c']);
  });

  it('extends a range from the anchor, replacing the range when extended again', () => {
    const { selection, keys } = setup();
    selection.replace('a', why);
    selection.extend('c', { from: null, additive: true }, why);
    expect(keys()).toEqual(['a', 'b', 'c']);
    selection.extend('b', { from: null, additive: true }, why);
    expect(keys()).toEqual(['a', 'b']);
    expect(selection.anchor()).toBe('a');
  });

  it('refuses unselectable keys and resets the anchor', () => {
    const { selection, keys } = setup(key => key !== 'b');
    selection.toggle('b', why);
    expect(keys()).toEqual([]);
    selection.replace('a', why);
    selection.resetAnchor();
    expect(selection.anchor()).toBeNull();
  });

  it('toggles all selectable keys on and off', () => {
    const { selection, keys } = setup(key => key !== 'b');
    selection.toggleAll(why);
    expect(keys()).toEqual(['a', 'c', 'd']);
    selection.toggleAll(why);
    expect(keys()).toEqual([]);
  });
});

describe('createKeySelection toggle ranges (K7)', () => {
  const toggle = { from: null, additive: false, toggle: true };

  it("gives the range the pressed key's new state and keeps the rest, as DS Selection", () => {
    const { selection, keys } = setup(key => key !== 'c');
    selection.toggle('a', why);
    selection.extend('d', toggle, why);
    // 'c' can't be selected; the range skips it.
    expect(keys()).toEqual(['a', 'b', 'd']);
    expect(selection.anchor()).toBe('d');
    // 'b' was selected: from the anchor 'd' to 'b' clears, 'a' outside the range stays.
    selection.extend('b', toggle, why);
    expect(keys()).toEqual(['a']);
    expect(selection.anchor()).toBe('b');
  });

  it('with no anchor toggles only the pressed key, or the range from `from`', () => {
    const { selection, keys } = setup();
    selection.extend('b', toggle, why);
    expect(keys()).toEqual(['b']);
    selection.resetAnchor();
    selection.extend('d', { ...toggle, from: 'c' }, why);
    expect(keys()).toEqual(['b', 'c', 'd']);
  });

  it('a refused change moves no anchor', () => {
    let keys: string[] = ['a'];
    const selection = createKeySelection<string>({
      keys: () => keys,
      set: next => {
        if (next.includes('d')) return false;
        keys = next;
        return true;
      },
      order: () => ['a', 'b', 'c', 'd'],
      selectable: () => true,
    });
    selection.toggle('b', why);
    selection.extend('d', toggle, why);
    expect(keys).toEqual(['a', 'b']);
    expect(selection.anchor()).toBe('b');
  });
});
