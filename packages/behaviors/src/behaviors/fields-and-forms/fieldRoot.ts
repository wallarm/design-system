// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A field's root can keep a slot of its own, like an element it takes with
// `as-child`, so a bound root counts as a field whatever its slot says.
// Ours: the roots are a `WeakMap` to each root's re-sync (the field's `update` calls it after an
// `ids` change, and a closing element after it closes or opens, upstream `onFieldClosed`), not a
// `WeakSet`, and one realm record (R290), so a second copy of behaviors on the page finds the
// first copy's fields. The closed elements are a realm record too.
import { shared } from '../../kernel/narrow';

const fieldRoots = shared(
  'wds.fieldRoots@1',
  (value): value is WeakMap<Element, () => void> => value instanceof WeakMap,
  () => new WeakMap<Element, () => void>(),
);

// Elements a field around them doesn't reach into, like a combobox's popup,
// whose search input isn't the field's control, with what each hold lets
// through (UI SDK 0129097e).
const closed = shared(
  'wds.fieldClosed@1',
  (value): value is WeakMap<Element, Set<(control: Element) => boolean>> =>
    value instanceof WeakMap,
  () => new WeakMap<Element, Set<(control: Element) => boolean>>(),
);

function holdRoot(el: HTMLElement, resync: () => void): () => void {
  fieldRoots.set(el, resync);
  return () => fieldRoots.delete(el);
}

/** Whether `node` is closed to the fields around it for `control`, inside it or itself. */
function closedToFields(node: Element, control: Element): boolean {
  const holds = closed.get(node);
  return !!holds && ![...holds].some(lets => lets(control));
}

function fieldOf(el: Element): Element | null {
  const slotted = el.closest('[data-slot="field"]');
  for (let node: Element | null = el; node && node !== slotted; node = node.parentElement) {
    if (fieldRoots.has(node)) {
      return node;
    }
    if (closedToFields(node, el)) {
      return null;
    }
  }
  return slotted;
}

// The field around `el` may have taken a control inside it before it closed.
// A microtask later, since a framework can bind before the element is in the page.
function refind(el: HTMLElement) {
  queueMicrotask(() => {
    const root = el.parentElement && fieldOf(el.parentElement);
    if (root) fieldRoots.get(root)?.();
  });
}

/** Keeps the fields around `el` from reaching the controls inside it, but those `lets` passes. */
function closeToFields(
  el: HTMLElement,
  lets: (control: Element) => boolean = () => false,
): () => void {
  const hold = (control: Element) => lets(control);
  const holds = closed.get(el) ?? new Set();
  closed.set(el, holds.add(hold));
  refind(el);
  return () => {
    holds.delete(hold);
    if (!holds.size && closed.get(el) === holds) {
      closed.delete(el);
    }
    refind(el);
  };
}

export { closedToFields, closeToFields, fieldOf, fieldRoots, holdRoot };
