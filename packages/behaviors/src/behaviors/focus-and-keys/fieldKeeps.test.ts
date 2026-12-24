// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The `fieldKeepsKey` cases are packages/core/test/roving.test.ts's "text fields in a roving group".
import { describe, expect, it } from '@rstest/core';

import { fieldKeeps, fieldKeepsKey, placeCaret } from './fieldKeeps';

describe('text fields in a roving group', () => {
  const field = (start: number, end = start, length = 5, rtl = false) => ({
    start,
    end,
    length,
    rtl,
    usesUpDown: false,
  });

  it('Left and Right leave only from the end they point at, with nothing selected', () => {
    expect(fieldKeepsKey('ArrowRight', field(5))).toBe(false);
    expect(fieldKeepsKey('ArrowRight', field(2))).toBe(true);
    expect(fieldKeepsKey('ArrowLeft', field(0))).toBe(false);
    expect(fieldKeepsKey('ArrowLeft', field(0, 3))).toBe(true);
  });

  it('right to left, the arrows swap', () => {
    expect(fieldKeepsKey('ArrowLeft', field(5, 5, 5, true))).toBe(false);
    expect(fieldKeepsKey('ArrowRight', field(0, 0, 5, true))).toBe(false);
    expect(fieldKeepsKey('ArrowRight', field(5, 5, 5, true))).toBe(true);
  });

  it('Home and End stay with the field, and Up and Down only with fields that use them', () => {
    expect(fieldKeepsKey('Home', field(0))).toBe(true);
    expect(fieldKeepsKey('End', field(5))).toBe(true);
    expect(fieldKeepsKey('ArrowUp', field(0))).toBe(false);
    expect(fieldKeepsKey('ArrowUp', { ...field(0), usesUpDown: true })).toBe(true);
  });

  it('fields without a caret never keep arrows', () => {
    expect(
      fieldKeepsKey('ArrowRight', {
        start: null,
        end: null,
        length: 0,
        rtl: false,
        usesUpDown: false,
      }),
    ).toBe(false);
  });
});

// Ours: the DOM readers on a real input.
describe('fieldKeeps and placeCaret', () => {
  it('read and place the caret of an input, and leave other elements alone', () => {
    const input = document.body.appendChild(document.createElement('input'));
    input.value = 'hello';
    placeCaret(input, false);
    expect(fieldKeeps(new KeyboardEvent('keydown', { key: 'ArrowLeft' }), input)).toBe(false);
    expect(fieldKeeps(new KeyboardEvent('keydown', { key: 'ArrowRight' }), input)).toBe(true);
    placeCaret(input, true);
    expect(input.selectionStart).toBe(5);
    expect(fieldKeeps(new KeyboardEvent('keydown', { key: 'ArrowRight' }), input)).toBe(false);
    const button = document.createElement('button');
    expect(fieldKeeps(new KeyboardEvent('keydown', { key: 'Home' }), button)).toBe(false);
    placeCaret(button, true);
    input.remove();
  });
});
