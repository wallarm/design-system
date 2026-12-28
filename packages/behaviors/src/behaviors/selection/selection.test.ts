import { describe, expect, it, rs } from '@rstest/core';

import { createStore } from '../../kernel/store';
import type { ChangeDetails, PrimitiveContext } from '../../kernel/types';
import { createSelection, type SelectionOptions } from './selection';

type Value = string | null | string[];
interface Options {
  value?: Value;
  onValueChange?: (value: Value, details: ChangeDetails) => void;
}
interface State {
  value: Value;
}

const ORDER = ['a', 'b', 'c', 'd'];

function setup(
  initial: Value,
  options: Options = {},
  extra: Partial<SelectionOptions<State>> = {},
) {
  const ctx: PrimitiveContext<Options, State> = {
    id: 's1',
    name: 'test',
    store: createStore<State>({ value: initial }),
    options: () => options,
    controlled: ['value'],
    onConnect: () => undefined,
    onOptions: () => () => undefined,
    onChange: () => () => undefined,
    parts: () => [],
  };
  const selection = createSelection(ctx, {
    key: 'value',
    mode: () => (Array.isArray(initial) ? 'multiple' : 'single'),
    order: () => ORDER,
    ...extra,
  });
  return { selection, value: () => ctx.store.get().value };
}

describe('createSelection', () => {
  it('single press selects', () => {
    const onValueChange = rs.fn();
    const { selection, value } = setup(null, { onValueChange });
    expect(selection.press('b')).toBe(true);
    expect(value()).toBe('b');
    expect(selection.isSelected('b')).toBe(true);
    expect(selection.keysOf()).toEqual(['b']);
    expect(onValueChange).toHaveBeenCalledWith(
      'b',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('single press on selected keeps it unless deselect', () => {
    const onValueChange = rs.fn();
    const kept = setup('a', { onValueChange });
    expect(kept.selection.press('a')).toBe(true);
    expect(kept.value()).toBe('a');
    expect(onValueChange).not.toHaveBeenCalled();

    const cleared = setup('a', {}, { deselect: () => true });
    expect(cleared.selection.press('a')).toBe(true);
    expect(cleared.value()).toBeNull();
    expect(cleared.selection.keysOf()).toEqual([]);
  });

  it('multiple press toggles', () => {
    const { selection, value } = setup([]);
    selection.press('a');
    selection.press('c');
    expect(value()).toEqual(['a', 'c']);
    selection.press('a');
    expect(value()).toEqual(['c']);
  });

  it('shift-press selects the range from the anchor', () => {
    const { selection, value } = setup([]);
    selection.press('b');
    selection.press('d', undefined, { shift: true });
    expect(value()).toEqual(['b', 'c', 'd']);
    // Extending again replaces the range, from the same anchor.
    selection.press('a', undefined, { shift: true });
    expect(value()).toEqual(['a', 'b']);
    // With meta the range adds to what was selected when the anchor was set.
    selection.press('d');
    selection.press('c', undefined, { shift: true, meta: true });
    expect(value()).toEqual(['a', 'b', 'd', 'c']);
  });

  it("toggleRange: a shift-press gives the range the item's new state (DS Table, Selection)", () => {
    const { selection, value } = setup([], {}, { toggleRange: () => true });
    selection.press('a');
    selection.press('c', undefined, { shift: true });
    expect(value()).toEqual(['a', 'b', 'c']);
    // 'b' is selected, so from the anchor 'c' to 'b' clears; 'a' stays.
    selection.press('b', undefined, { shift: true });
    expect(value()).toEqual(['a']);
  });

  it('toggleRange: a shift-press before any anchor toggles just the item, ignoring `from` (DS)', () => {
    const { selection, value } = setup([], {}, { toggleRange: () => true });
    selection.press('c', undefined, { shift: true, from: 'a' });
    expect(value()).toEqual(['c']);
  });

  it('shift-press with no anchor yet starts the range at `from`', () => {
    const { selection, value } = setup([]);
    selection.press('c', undefined, { shift: true, from: 'b' });
    expect(value()).toEqual(['b', 'c']);
    // Once set, the anchor wins over `from`.
    selection.press('d', undefined, { shift: true, from: 'c' });
    expect(value()).toEqual(['b', 'c', 'd']);
  });

  it('skips disabled keys in presses and ranges', () => {
    const { selection, value } = setup([], {}, { disabled: key => key === 'c' });
    expect(selection.press('c')).toBe(false);
    selection.press('b');
    selection.press('d', undefined, { shift: true });
    expect(value()).toEqual(['b', 'd']);
  });

  it('followFocus selects on focusMoved', () => {
    const off = setup('a');
    expect(off.selection.focusMoved('b')).toBe(false);
    expect(off.value()).toBe('a');

    const onValueChange = rs.fn();
    const on = setup('a', { onValueChange }, { followFocus: () => true });
    expect(on.selection.focusMoved('b')).toBe(true);
    expect(on.value()).toBe('b');
    expect(onValueChange).toHaveBeenCalledWith(
      'b',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
  });

  it('selectAll adds every enabled key with reason list-navigation', () => {
    const onValueChange = rs.fn();
    const { selection, value } = setup(['a'], { onValueChange }, { disabled: k => k === 'b' });
    expect(selection.selectAll(ORDER)).toBe(true);
    expect(value()).toEqual(['a', 'c', 'd']);
    expect(onValueChange).toHaveBeenCalledWith(
      ['a', 'c', 'd'],
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    // Single mode has no select-all.
    expect(setup(null).selection.selectAll(ORDER)).toBe(false);
  });

  it('cancel() in onValueChange keeps the old value', () => {
    const { selection, value } = setup('a', { onValueChange: (_v, details) => details.cancel() });
    expect(selection.press('b')).toBe(false);
    expect(value()).toBe('a');

    const multi = setup(['a'], { onValueChange: (_v, details) => details.cancel() });
    multi.selection.press('b');
    // A refused press sets no anchor, so the range starts at the pressed key.
    multi.selection.press('c', undefined, { shift: true });
    expect(multi.value()).toEqual(['a']);
  });

  it('controlled value pointing at an unknown key is kept as-is', () => {
    const onValueChange = rs.fn();
    const { selection, value } = setup('zzz', { value: 'zzz', onValueChange });
    expect(selection.isSelected('zzz')).toBe(true);
    expect(selection.keysOf()).toEqual(['zzz']);
    expect(ORDER.some(key => selection.isSelected(key))).toBe(false);
    // Pressing asks the parent; the store stays the parent's value.
    expect(selection.press('a')).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith('a', expect.anything());
    expect(value()).toBe('zzz');

    const multi = setup(['zzz'], { value: ['zzz'], onValueChange });
    multi.selection.press('a');
    expect(onValueChange).toHaveBeenLastCalledWith(['zzz', 'a'], expect.anything());
  });

  it('null value selects nothing', () => {
    const { selection } = setup(null);
    expect(selection.keysOf()).toEqual([]);
    expect(ORDER.some(key => selection.isSelected(key))).toBe(false);
  });

  it('every key disabled: presses and select-all do nothing', () => {
    const onValueChange = rs.fn();
    const { selection, value } = setup([], { onValueChange }, { disabled: () => true });
    expect(selection.press('a')).toBe(false);
    expect(selection.press('b', undefined, { shift: true })).toBe(false);
    expect(selection.selectAll(ORDER)).toBe(false);
    expect(value()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
