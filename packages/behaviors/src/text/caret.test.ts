// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { describe, expect, rs, test } from '@rstest/core';

import { trustSent } from '../kernel/trusted';
import { textDiff, textFieldAdapter } from './caret';
import type { EditorChange } from './textEditor';

describe('textFieldAdapter', () => {
  // UI SDK test/caret-composition.test.ts.
  test('a committed composition reports the whole commit, as Chrome fires no input after it', () => {
    const field = document.body.appendChild(document.createElement('input'));
    field.value = 'hi @';
    const adapter = textFieldAdapter(field);
    const changes: EditorChange[] = [];
    const off = adapter.subscribe(change => changes.push(change));
    const compose = (value: string) => {
      field.dispatchEvent(new InputEvent('beforeinput', { isComposing: true }));
      field.value = value;
      field.dispatchEvent(new InputEvent('input', { isComposing: true }));
    };
    field.dispatchEvent(new CompositionEvent('compositionstart'));
    compose('hi @やまだ');
    compose('hi @山田');
    field.dispatchEvent(new CompositionEvent('compositionend'));
    expect(changes.filter(change => change.type === 'input')).toEqual([
      {
        type: 'input',
        range: { start: 4, end: 4 },
        inserted: '山田',
        user: true,
      },
    ]);
    off();
    field.remove();
  });

  test('replace puts the caret after the insertion', () => {
    const field = document.body.appendChild(document.createElement('textarea'));
    field.value = 'hello /fi world';
    field.focus();
    field.setSelectionRange(9, 9);
    const adapter = textFieldAdapter(field);
    adapter.replace({ start: 6, end: 9 }, '/find ');
    expect(field.value).toBe('hello /find  world');
    expect(field.selectionStart).toBe(12);
    field.remove();
  });

  test("a program's edit reports user false", async () => {
    const field = document.body.appendChild(document.createElement('input'));
    const adapter = textFieldAdapter(field);
    const changes: unknown[] = [];
    const off = adapter.subscribe(change => change.type === 'input' && changes.push(change));
    field.value = 'ab';
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve));
    expect(changes).toEqual([
      { type: 'input', range: { start: 0, end: 0 }, inserted: 'ab', user: false },
    ]);
    off();
    field.remove();
  });

  // UI SDK test/text-field-stopped-input.test.ts.
  test("an edit whose input event a listener stops is read later, still as a program's", async () => {
    const sent = new WeakSet<Event>();
    trustSent(sent);
    const dispatch = EventTarget.prototype.dispatchEvent;
    rs.spyOn(EventTarget.prototype, 'dispatchEvent').mockImplementation(function (
      this: EventTarget,
      event: Event,
    ) {
      sent.add(event);
      return dispatch.call(this, event);
    });
    const field = document.body.appendChild(document.createElement('input'));
    const adapter = textFieldAdapter(field);
    const users: boolean[] = [];
    const off = adapter.subscribe(change => change.type === 'input' && users.push(change.user));
    field.addEventListener('input', event => event.stopPropagation());
    field.value = '@';
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
    adapter.replace({ start: 1, end: 1 }, 'ada ');
    await new Promise(resolve => setTimeout(resolve));
    expect(users).toEqual([true, false]);
    off();
    field.remove();
    rs.restoreAllMocks();
    // Ours: the swap is module state; put the plain check back for the next test.
    trustSent(new WeakSet());
  });
});

describe('textDiff', () => {
  test('textDiff finds the one edit', () => {
    expect(textDiff('hello world', 'hello brave world')).toEqual({
      range: { start: 6, end: 6 },
      inserted: 'brave ',
    });
  });
});
