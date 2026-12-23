// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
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
  const at = (index: number) => {
    const entry = entries[index];
    if (!entry) throw new RangeError(`No entry ${index}`);
    return entry;
  };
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
          let child = firstParent.firstElementChild;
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

/**
 * Keyed items in document order: sorted once, and kept after that. Items that
 * join take their places in the kept list by binary search, and items that
 * leave drop out, so a branch expanding in a long tree costs its own items,
 * not the whole list. Only a move sorts again. Menus, roving groups, toggle
 * groups and listboxes share it, so a key press reads a cached list instead
 * of sorting every item. `elements()` sorts on every call instead, so
 * components without a collection don't ship this.
 * @internal
 */
function createOrder<Entry extends { key: string; el: HTMLElement }>(): {
  list(): readonly Entry[];
  add(entry: Entry): () => void;
  get(key: string): Entry | undefined;
  size(): number;
} {
  const entries = new Map<string, Entry>();
  let order: readonly Entry[] | undefined;
  // Entries added since `order` was kept, and whether any left.
  let joined: Entry[] = [];
  let left = false;
  let moves: MutationObserver | undefined;
  const watched = new Set<Node>();
  const current = (entry: Entry) => entries.get(entry.key) === entry;

  // Watches the parents of `added` up to where they meet the list, so a move
  // among them sorts again.
  function watch(added: readonly Entry[], list: readonly Entry[]) {
    moves ??= new MutationObserver(() => (order = undefined));
    const last = list[list.length - 1]?.el;
    for (const { el } of added) {
      for (let node = el.parentNode; node && !watched.has(node); node = node.parentNode) {
        watched.add(node);
        moves.observe(node, { childList: true });
        if (node.contains(last ?? null)) {
          break;
        }
      }
    }
  }

  function sorted() {
    const connected: Entry[] = [];
    for (const entry of entries.values()) {
      if (entry.el.isConnected) {
        connected.push(entry);
      }
    }
    const list = inDocumentOrder(connected);
    // Vue adds items before it inserts them, so only a complete list is kept.
    if (list.length < entries.size) {
      return list;
    }
    if (typeof MutationObserver !== 'undefined') {
      moves?.disconnect();
      watched.clear();
      watch(list, list);
    }
    order = list;
    return list;
  }

  // `kept` with the entries that joined since in their places, and without
  // those that left. Undefined when a sort is cheaper, or an entry that
  // joined isn't in the page yet.
  function updated(kept: readonly Entry[]) {
    const added = joined.filter(current);
    if (added.some(entry => !entry.el.isConnected)) {
      return;
    }
    const list = kept.filter(current);
    if (added.length * Math.log2(list.length + 2) > list.length) {
      return;
    }
    for (const entry of added) {
      let low = 0;
      let high = list.length;
      while (low < high) {
        const middle = (low + high) >> 1;
        const there = list[middle];
        if (there && isAfter(there.el, entry.el)) {
          low = middle + 1;
        } else {
          high = middle;
        }
      }
      list.splice(low, 0, entry);
    }
    if (moves) {
      watch(added, list);
    }
    return list;
  }

  return {
    /** The entries in the page, in document order. Shared until one is added, removed or moved. */
    list() {
      // Moves this observer hasn't heard about yet count too, like one that
      // another observer handles first.
      if (moves?.takeRecords().length) {
        order = undefined;
      }
      if (order && (joined.length || left)) {
        order = updated(order);
      }
      joined = [];
      left = false;
      return order ?? sorted();
    },
    /** Adds an entry, or replaces the one with its key. Returns its removal. */
    add(entry: Entry) {
      if (order && entries.has(entry.key)) {
        left = true;
      }
      entries.set(entry.key, entry);
      if (order) {
        joined.push(entry);
      }
      return () => {
        if (!current(entry)) {
          return;
        }
        entries.delete(entry.key);
        left = true;
        if (!entries.size) {
          moves?.disconnect();
          watched.clear();
          order = undefined;
        }
      };
    },
    get: (key: string) => entries.get(key),
    size: () => entries.size,
  };
}

export { createOrder, documentOrder, inDocumentOrder, isAfter };
