import { describe, expect, it } from '@rstest/core';

import { inOrder, moveIndex, orientationOf, radioStep, rovingStop, stepFor } from './collection';

const item = (
  key: string,
  extra: { disabled?: boolean; focusable?: boolean; preferred?: boolean } = {},
) => ({ key, disabled: false, focusable: true, preferred: false, ...extra });

describe('the tab stop', () => {
  it('a remembered item keeps it while it can take focus', () => {
    expect(rovingStop([item('a'), item('b')], 'b')).toBe('b');
    expect(rovingStop([item('a'), item('b', { focusable: false })], 'b')).toBe('a');
    expect(rovingStop([item('a')], 'gone')).toBe('a');
  });

  it('otherwise the first preferred enabled item, then the first enabled one', () => {
    expect(rovingStop([item('a'), item('b', { preferred: true })])).toBe('b');
    expect(rovingStop([item('a'), item('b', { preferred: true, disabled: true })])).toBe('a');
    expect(rovingStop([item('a', { disabled: true }), item('b')])).toBe('b');
  });

  it('a group where every item is disabled keeps a focusable one, unless none can take focus', () => {
    expect(rovingStop([item('a', { disabled: true }), item('b', { disabled: true })])).toBe('a');
    expect(rovingStop([item('a', { disabled: true, focusable: false })])).toBeNull();
  });
});

describe('stepFor', () => {
  it('maps the arrows along the axis, swapped right to left', () => {
    expect(stepFor('ArrowRight', 'horizontal', false)).toBe(1);
    expect(stepFor('ArrowLeft', 'horizontal', false)).toBe(-1);
    expect(stepFor('ArrowRight', 'horizontal', true)).toBe(-1);
    expect(stepFor('ArrowDown', 'vertical', false)).toBe(1);
    expect(stepFor('ArrowUp', 'vertical', false)).toBe(-1);
  });

  it('ignores the other axis, and Home and End jump to the ends', () => {
    expect(stepFor('ArrowDown', 'horizontal', false)).toBeUndefined();
    expect(stepFor('ArrowLeft', 'vertical', false)).toBeUndefined();
    expect(stepFor('Home', 'horizontal', false)).toBe('first');
    expect(stepFor('End', 'vertical', false)).toBe('last');
  });

  it('works on both axes with "both", like radios', () => {
    expect(stepFor('ArrowDown', 'both', false)).toBe(1);
    expect(stepFor('ArrowRight', 'both', false)).toBe(1);
    expect(stepFor('ArrowLeft', 'both', true)).toBe(1);
    expect(stepFor('ArrowUp', 'both', false)).toBe(-1);
    expect(stepFor('Home', 'both', false)).toBe('first');
    expect(stepFor('a', 'both', false)).toBeUndefined();
    expect(radioStep('ArrowRight', true)).toBe(-1);
  });
});

describe('moveIndex', () => {
  it('wraps with loop and stops at the ends without', () => {
    expect(moveIndex(2, 1, 3, true)).toBe(0);
    expect(moveIndex(0, -1, 3, true)).toBe(2);
    expect(moveIndex(2, 1, 3, false)).toBe(2);
    expect(moveIndex(0, -1, 3, false)).toBe(0);
  });

  it('jumps to the first and last', () => {
    expect(moveIndex(1, 'first', 4, false)).toBe(0);
    expect(moveIndex(1, 'last', 4, false)).toBe(3);
  });
});

describe('helpers', () => {
  it('orientationOf falls back for anything but the two values', () => {
    expect(orientationOf('vertical', 'horizontal')).toBe('vertical');
    expect(orientationOf('diagonal', 'horizontal')).toBe('horizontal');
  });

  it('inOrder sorts by the order and keeps unknown values last', () => {
    expect(inOrder(['c', 'x', 'a'], ['a', 'b', 'c'])).toEqual(['a', 'c', 'x']);
  });
});
