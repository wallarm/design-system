// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A popup opened from code while an agent looks into its component, like a
// list it opens to read the items, isn't modal, takes no focus and gives none
// back as it closes, so a person's focus stays where it was.
import { shared } from '../../kernel/narrow';

// Ours: the set is one realm record (R290), so a second copy of behaviors on the page sees the
// first copy's look, and `isLooking` reads it. Our select, menu and popover already open and close
// an agent's popup quietly by its source (R265), so none of them reads it yet.
const looking = shared(
  'wds.agent.looking@1',
  (value): value is Set<Element> => value instanceof Set,
  () => new Set<Element>(),
);

async function withoutFocus<T>(elements: Element[], run: () => Promise<T>): Promise<T> {
  const added = elements.filter(el => !looking.has(el));
  added.forEach(el => looking.add(el));
  try {
    return await run();
  } finally {
    added.forEach(el => looking.delete(el));
  }
}

const isLooking = (el: Element | null | undefined) => !!el && looking.has(el);

export { isLooking, withoutFocus };
