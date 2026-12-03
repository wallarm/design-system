// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: `createOrder` is left out; nothing here keeps a sorted list yet.
// Document order. Parts register in any order: Vue registers them before it
// inserts them, and custom elements upgrade in any order. So lists sort when
// they're used, with these, and keep the result until it changes.

const following = 4;

/**
 * Whether `later` comes after `node` in the document.
 * @internal
 */
const isAfter = (node: Node, later: Node) => !!(node.compareDocumentPosition(later) & following);

/**
 * Compares two nodes for a sort into document order.
 * @internal
 */
const documentOrder = (a: Node, b: Node) => (isAfter(a, b) ? -1 : 1);

const walkFrom = 16;
const walkPerEntry = 32;

// Entries in document order. The browser compares two siblings by walking
// the siblings before one of them, so sorting a long list by comparing costs
// far more than its length. A long list is ordered by one walk of the subtree
// holding it instead, which stops at the last entry. Entries the walk can't reach, like
// ones in separate shadow roots, are compared.
/** @internal */
function inDocumentOrder<Entry extends { el: HTMLElement }>(entries: Entry[]) {
  const count = entries.length;
  if (count <= 1) {
    return entries;
  }
  // Ours: indexed reads are checked (`noUncheckedIndexedAccess`); every index here is in range.
  const at = (index: number) => entries[index] as Entry;
  const firstParent = at(0).el.parentNode;
  if (firstParent) {
    let sameParent = true;
    let contiguous = true;
    for (let index = 1; index < count; index++) {
      const el = at(index).el;
      if (el.parentNode !== firstParent) {
        sameParent = false;
        break;
      }
      if (contiguous && at(index - 1).el.nextElementSibling !== el) {
        contiguous = false;
      }
    }
    if (sameParent) {
      if (contiguous) {
        return entries;
      }
      if ('firstElementChild' in firstParent) {
        const byElement = new Map<Element, Entry>();
        for (let index = 0; index < count; index++) {
          byElement.set(at(index).el, at(index));
        }
        const sorted: Entry[] = [];
        let budget = count * walkPerEntry;
        for (
          let child = (firstParent as ParentNode).firstElementChild;
          child && budget--;
          child = child.nextElementSibling
        ) {
          const entry = byElement.get(child);
          if (entry && sorted.push(entry) === count) {
            return sorted;
          }
        }
      }
    }
  }
  let container = count < walkFrom ? null : firstParent;
  while (container) {
    let containsAll = true;
    for (let index = 0; index < count; index++) {
      if (!container.contains(at(index).el)) {
        containsAll = false;
        break;
      }
    }
    if (containsAll) {
      break;
    }
    container = container.parentNode;
  }
  if (container) {
    const byElement = new Map<Node, Entry>();
    for (let index = 0; index < count; index++) {
      byElement.set(at(index).el, at(index));
    }
    const sorted: Entry[] = [];
    const walker = at(0).el.ownerDocument.createTreeWalker(container, 1);
    let budget = count * walkPerEntry;
    for (let node: Node | null = container; node && budget--; node = walker.nextNode()) {
      const entry = byElement.get(node);
      if (entry && sorted.push(entry) === count) {
        return sorted;
      }
    }
  }
  return entries.sort((a, b) => documentOrder(a.el, b.el));
}

export { documentOrder, inDocumentOrder, isAfter };
