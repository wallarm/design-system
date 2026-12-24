// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { describe, expect, test } from '@rstest/core';

import { createUndoStack, matchesShortcut } from '../index';

const key = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', {
    key,
    cancelable: true,
    bubbles: true,
    ...init,
  });

describe('createUndoStack', () => {
  // UI SDK test/rebuilt-blocks.test.ts.
  test('undo and redo walk the recorded states, and mod+z matches per platform', () => {
    const stack = createUndoStack({ a: 1 });
    stack.record({ a: 2 });
    stack.record({ a: 3 });
    expect(stack.undo()).toEqual({ a: 2 });
    expect(stack.redo()).toEqual({ a: 3 });
    expect(stack.canRedo()).toBe(false);
    expect(matchesShortcut(key('z', { metaKey: true }), 'mod+z', true)).toBe(true);
    expect(matchesShortcut(key('z', { ctrlKey: true }), 'mod+z', false)).toBe(true);
    expect(matchesShortcut(key('z', { ctrlKey: true, shiftKey: true }), 'mod+z', false)).toBe(
      false,
    );
  });

  test('records of one group within groupDelay join one entry', () => {
    const stack = createUndoStack('', { groupDelay: 500 });
    stack.record('h', { group: 'typing', time: 0 });
    stack.record('he', { group: 'typing', time: 200 });
    stack.record('hel', { group: 'typing', time: 600 });
    // A pause of 500 ms or more starts an entry.
    stack.record('hell', { group: 'typing', time: 1200 });
    // Another group starts an entry too.
    stack.record('hel', { group: 'delete', time: 1300 });
    expect(stack.undo()).toBe('hell');
    expect(stack.undo()).toBe('hel');
    expect(stack.undo()).toBe('');
    expect(stack.undo()).toBeUndefined();
    expect(stack.canUndo()).toBe(false);
  });

  test('limit caps the stack', () => {
    const stack = createUndoStack(0, { limit: 2 });
    for (const state of [1, 2, 3, 4]) stack.record(state);
    expect(stack.undo()).toBe(3);
    expect(stack.undo()).toBe(2);
    expect(stack.undo()).toBeUndefined();
  });
});
