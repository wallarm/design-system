// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Text fields in a toolbar keep the arrows that move their caret.
// `fieldKeepsKey` from UI SDK's foundation/focus/collection.ts, `fieldKeeps` and `placeCaret`
// from components/toolbar/toolbar-fields.ts.

/**
 * What `fieldKeepsKey` reads of a text field: its selection, its length and how it moves.
 * @experimental
 */
export interface FieldCaret {
  /** `selectionStart`; `null` for a field without a caret (a checkbox). */
  start: number | null;
  /** `selectionEnd`. */
  end: number | null;
  /** The length of its value. */
  length: number;
  /** Laid out right to left, so Left and Right swap. */
  rtl: boolean;
  /** Up and Down are its own: multi-line text and number fields. */
  usesUpDown: boolean;
}

/**
 * Whether a text field keeps a key for its caret instead of letting a roving group move focus.
 * Left and Right leave the field only from the end they point at, with nothing selected, so its
 * text can still be edited. Home and End always move the caret. Up and Down belong to fields that
 * use them. Pure.
 * @experimental
 */
export function fieldKeepsKey(key: string, field: FieldCaret): boolean {
  if (key === 'Home' || key === 'End') return true;
  if (key === 'ArrowUp' || key === 'ArrowDown') return field.usesUpDown;
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
  // Fields without a caret, like checkboxes, never keep arrows.
  if (field.start === null || field.end === null) return false;
  if (field.start !== field.end) return true;
  const backward = key === (field.rtl ? 'ArrowRight' : 'ArrowLeft');
  return backward ? field.start > 0 : field.end < field.length;
}

const isTextField = (el: Element): el is HTMLInputElement | HTMLTextAreaElement =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

/**
 * Whether the focused field `el` keeps this key press for its caret (see `fieldKeepsKey`). False
 * for anything but an `<input>` or a `<textarea>`.
 * @experimental
 */
export function fieldKeeps(event: KeyboardEvent, el: Element): boolean {
  if (!isTextField(el)) return false;
  // Inputs without a caret, like checkboxes and number fields, have no selection.
  return fieldKeepsKey(event.key, {
    start: el.selectionStart,
    end: el.selectionEnd,
    length: el.value.length,
    rtl: getComputedStyle(el).direction === 'rtl',
    usesUpDown: el instanceof HTMLTextAreaElement || el.type === 'number',
  });
}

/**
 * Puts the caret of a text field that focus moved into at the end the move pointed to, so the
 * same arrow pressed again moves on. Does nothing for other elements.
 * @experimental
 */
export function placeCaret(el: Element, forward: boolean): void {
  if (!isTextField(el) || el.selectionStart === null) return;
  const at = forward ? el.value.length : 0;
  el.setSelectionRange(at, at);
}
