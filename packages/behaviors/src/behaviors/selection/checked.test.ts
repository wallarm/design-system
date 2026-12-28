import { describe, expect, it } from '@rstest/core';

import { groupChecked, nextChecked, toggleAll } from './checked';

describe('nextChecked', () => {
  it('indeterminate toggles to true', () => {
    expect(nextChecked('indeterminate')).toBe(true);
  });

  it('flips true and false', () => {
    expect(nextChecked(true)).toBe(false);
    expect(nextChecked(false)).toBe(true);
  });
});

describe('groupChecked', () => {
  const all = ['a', 'b', 'c'];

  it('groupChecked all/none/some', () => {
    expect(groupChecked(all, ['c', 'a', 'b'])).toBe(true);
    expect(groupChecked(all, [])).toBe(false);
    expect(groupChecked(all, ['b'])).toBe('indeterminate');
  });

  it('ignores values outside the group, and an empty group is unchecked', () => {
    expect(groupChecked(all, ['x'])).toBe(false);
    expect(groupChecked(all, ['a', 'b', 'c', 'x'])).toBe(true);
    expect(groupChecked([], ['x'])).toBe(false);
  });
});

describe('toggleAll', () => {
  const all = ['a', 'b', 'c'];

  it('toggleAll from some selects all', () => {
    expect(toggleAll(all, ['b'])).toEqual(['b', 'a', 'c']);
  });

  it('from none selects all, from all clears the group', () => {
    expect(toggleAll(all, [])).toEqual(['a', 'b', 'c']);
    expect(toggleAll(all, ['a', 'b', 'c'])).toEqual([]);
  });

  it('keeps values outside the group', () => {
    expect(toggleAll(all, ['x', 'a'])).toEqual(['x', 'a', 'b', 'c']);
    expect(toggleAll(all, ['x', 'a', 'b', 'c'])).toEqual(['x']);
  });
});
