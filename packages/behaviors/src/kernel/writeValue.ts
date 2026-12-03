// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A text field's value written from code, the way typing would or quietly (`writeValue`), and the
// `input` / `change` a component sends from its form control after a user change (`dispatchChange`).

/** @experimental */
export type TextControl = HTMLInputElement | HTMLTextAreaElement;

// The setter on the element's prototype. Writing through it skips whatever an
// own `value` property does, like React's tracker, so React still sees the
// next `input` event as a change and calls `onChange`.
function prototypeValue(el: TextControl) {
  return Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
}

/**
 * Writes a text control's value. From code by default, and only when it
 * differs: no event fires, like for a hidden input that mirrors a component's
 * value. `asUser` writes it the way typing would: past the tracker, so a
 * framework sees a change, then `input` fires so frameworks, form libraries and
 * fields hear it. Both go through the prototype setter (R258), so an `input`
 * event the caller sends later still reaches a React `onChange`.
 * @experimental
 */
export function writeValue(el: TextControl, value: string, options?: { asUser?: boolean }) {
  if (options?.asUser) {
    prototypeValue(el)?.set?.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  } else if (el.value !== value) {
    prototypeValue(el)?.set?.call(el, value);
  }
}

/**
 * Native `input` and `change` events from the element that takes part in the
 * form, after a user changes the value, so form listeners and fields hear it.
 * Controls with a continuous value send `input` as it changes and `change`
 * when the interaction ends, like a native range or text input.
 * @experimental
 */
export function dispatchChange(
  el: HTMLElement | undefined,
  types: readonly ('input' | 'change')[] = ['input', 'change'],
) {
  if (!el) {
    return;
  }
  // Controlled components render the new value first.
  queueMicrotask(() => {
    if (!el.isConnected) {
      return;
    }
    if (types.includes('input')) {
      el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }
    if (types.includes('change')) {
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
}
