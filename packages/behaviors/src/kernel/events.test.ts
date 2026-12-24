// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, test } from '@rstest/core';

import { isComposing } from '../index';
import { ignoredKey, isEditing } from './events';

const enter = (init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key: 'Enter', ...init });
// Safari's last Enter of a composition is told apart only by keyCode 229, which `isComposing` reads.
const enterCoded = (keyCode: number, type = 'keydown') =>
  // oxlint-disable-next-line typescript/no-deprecated -- keyCode is the case under test
  new KeyboardEvent(type, { key: 'Enter', keyCode });

describe('isComposing', () => {
  test("an Enter during composition, and Safari's last one, belong to the input method", () => {
    expect(isComposing(enter({ isComposing: true }))).toBe(true);
    expect(isComposing(enterCoded(229))).toBe(true);
    expect(isComposing(enter())).toBe(false);
    expect(isComposing(enterCoded(13))).toBe(false);
  });

  test("reads React's events through nativeEvent", () => {
    expect(isComposing({ nativeEvent: enter({ isComposing: true }) })).toBe(true);
    expect(isComposing({ nativeEvent: enterCoded(229) })).toBe(true);
    expect(isComposing({ nativeEvent: enter() })).toBe(false);
  });

  test("reads an input event for a half-typed word, from the DOM or React's onChange", () => {
    expect(isComposing(new InputEvent('input', { isComposing: true }))).toBe(true);
    expect(isComposing(new InputEvent('input'))).toBe(false);
    const nativeEvent: Event = new InputEvent('input', { isComposing: true });
    expect(isComposing({ nativeEvent })).toBe(true);
  });
});

describe('isEditing', () => {
  test('isEditing is true for inputs, textareas, selects and contenteditable', () => {
    const editable = document.createElement('div');
    editable.contentEditable = 'true';
    // jsdom has no isContentEditable.
    Object.defineProperty(editable, 'isContentEditable', { value: true });
    for (const el of [
      document.createElement('input'),
      document.createElement('textarea'),
      document.createElement('select'),
      editable,
    ]) {
      expect(isEditing(el)).toBe(true);
    }
    expect(isEditing(document.createElement('div'))).toBe(false);
    expect(isEditing(document.createElement('button'))).toBe(false);
    expect(isEditing(null)).toBe(false);
    expect(isEditing(window)).toBe(false);
  });
});

describe('ignoredKey', () => {
  test("a composing key and autofill's keyless keydown are ignored; other events are not", () => {
    expect(ignoredKey(enter({ isComposing: true }))).toBe(true);
    expect(ignoredKey(enterCoded(229, 'keyup'))).toBe(true);
    expect(ignoredKey(new Event('keydown'))).toBe(true);
    expect(ignoredKey(enter())).toBe(false);
    expect(ignoredKey(new InputEvent('input', { isComposing: true }))).toBe(false);
  });
});
