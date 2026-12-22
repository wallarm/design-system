// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A text field's value changes in ways no event reports: frameworks write `value` for controlled
// inputs, apps clear a chat box after sending, and a form reset puts every default back. Parts that
// show whether a field is filled, or size a textarea to its text, hear all of them through here.
// Ours: `writeValue` lives in `kernel/writeValue` and `afterReset` in `behaviors/form`; no
// `writeFromScript`, which only custom elements need.

import type { TextControl } from '../../kernel/writeValue';
import { afterReset } from './form';

/**
 * What changed a text field's value: typing, a write from code, or a form reset.
 * @experimental
 */
export type ValueSource = 'input' | 'write' | 'reset';

const watchers = new WeakMap<TextControl, Set<(source: ValueSource) => void>>();

// The setter on the element's prototype, under whatever own `value` a framework added.
function prototypeValue(el: TextControl): PropertyDescriptor {
  return Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value') as PropertyDescriptor;
}

/**
 * The document a control listens on: its own, or the page's while it's still in a template's inert
 * document, before it's in the page, where its form will be.
 * @experimental
 */
export function pageDocument(el: Element): Document {
  const doc = el.ownerDocument;
  return doc.defaultView ? doc : (globalThis.document ?? doc);
}

function notify(el: TextControl, source: ValueSource) {
  for (const listener of watchers.get(el) ?? []) listener(source);
}

/**
 * Calls `listener` whenever the element's value may have changed: typing, writes to `value` from
 * code, and form resets. Returns a cleanup.
 * @experimental
 */
export function watchValue(el: TextControl, listener: (source: ValueSource) => void): () => void {
  let listeners = watchers.get(el);
  if (!listeners) {
    listeners = new Set();
    watchers.set(el, listeners);
    intercept(el);
  }
  const own = listeners;
  own.add(listener);
  return () => {
    own.delete(listener);
    if (own.size) return;
    watchers.delete(el);
    release(el);
  };
}

const restores = new WeakMap<TextControl, () => void>();
// Each element's wrapper, and how to take it off.
const wrapped = new WeakMap<TextControl, { wrapper: PropertyDescriptor; unwrap: () => void }>();

// Wraps `value` with an own property that reports writes, around whatever was there, like React's
// tracker. The cleanup puts that back, unless a testing library or other layer wrapped it since:
// then binding again reuses ours.
function intercept(el: TextControl) {
  let layer = wrapped.get(el);
  // With no own `value` left, a layer took ours off with its own.
  if (!layer || !Object.getOwnPropertyDescriptor(el, 'value')) {
    const own = Object.getOwnPropertyDescriptor(el, 'value');
    const base = own ?? prototypeValue(el);
    const wrapper: PropertyDescriptor = {
      configurable: true,
      enumerable: base.enumerable ?? false,
      get() {
        return base.get?.call(el);
      },
      set(value: string) {
        base.set?.call(el, value);
        notify(el, 'write');
      },
    };
    Object.defineProperty(el, 'value', wrapper);
    layer = {
      wrapper,
      unwrap: () => {
        if (own) Object.defineProperty(el, 'value', own);
        else delete (el as { value?: string }).value;
      },
    };
    wrapped.set(el, layer);
  }
  const { wrapper, unwrap } = layer;
  const onInput = () => notify(el, 'input');
  const onReset = (event: Event) => {
    if (event.target === el.form) afterReset(event, () => notify(el, 'reset'));
  };
  const doc = pageDocument(el);
  el.addEventListener('input', onInput);
  doc.addEventListener('reset', onReset, true);
  restores.set(el, () => {
    el.removeEventListener('input', onInput);
    doc.removeEventListener('reset', onReset, true);
    if (Object.getOwnPropertyDescriptor(el, 'value')?.set === wrapper.set) {
      unwrap();
      wrapped.delete(el);
    }
  });
}

function release(el: TextControl) {
  restores.get(el)?.();
  restores.delete(el);
}
