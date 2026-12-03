// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A field's root can keep a slot of its own, like an element it takes with
// `as-child`, so a bound root counts as a field whatever its slot says.
// Ours: the roots are a `WeakMap` to each root's re-sync (the field's `update` calls it after an
// `ids` change), not a `WeakSet`, and one realm record (R290), so a second copy of behaviors on
// the page finds the first copy's fields.
const fieldRoots = ((globalThis as Record<symbol, unknown>)[Symbol.for('wds.fieldRoots@1')] ??=
  new WeakMap()) as WeakMap<Element, () => void>;

function holdRoot(el: HTMLElement, resync: () => void): () => void {
  fieldRoots.set(el, resync);
  return () => fieldRoots.delete(el);
}

function fieldOf(el: Element): Element | null {
  const slotted = el.closest('[data-slot="field"]');
  for (let node: Element | null = el; node && node !== slotted; node = node.parentElement) {
    if (fieldRoots.has(node)) {
      return node;
    }
  }
  return slotted;
}

export { fieldOf, fieldRoots, holdRoot };
