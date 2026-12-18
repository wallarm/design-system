// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: upstream's `deriveState` is a store subscription made in `onConnect`, plus `onOptions`,
// and the refresh it returns runs from the engine's `onRegister` (our store has no live keys and
// no derivations); `sameValue` is a local shallow compare.
// The listing: what each option of a list shows from the list as a whole, by
// its key, kept in the component's state. Whether the query hides an option
// and whether it's selected depend on state every option shares, like the
// query and the value. An option selects on its own entry instead of on
// those, so typing, choosing and opening reach only the options whose entry
// changed, not every option.
import type { PrimitiveContext } from '../kernel/types';
import type { Listbox } from './listboxEngine';

/** Each option's entry, by key, from `Listbox.listing`. */
type Listing = Readonly<Record<string, string>>;

const noListing: Listing = {};

const sameValue = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((item, index) => Object.is(item, b[index]));

// Keeps `listing` in state current. It looks again only when the list or
// `selection`'s inputs changed. Call it first, in `api`, so the listing is
// current before any part looks. Returns a refresh, for the engine's `onRegister`.
function keepListing<State extends { listing: Listing }>(
  ctx: Pick<PrimitiveContext<unknown, State>, 'store' | 'onConnect' | 'onOptions'>,
  listbox: Listbox,
  selection?: {
    // What an option adds to its entry, like "s" while it's selected.
    entry: (key: string, value: unknown) => string;
    // When every non-empty `entry` is `"s"` on these keys, avoids scanning the whole list.
    selectedKeys?: () => readonly string[] | undefined;
    // The state that decides it.
    inputs: () => readonly unknown[];
  },
): () => void {
  const { store } = ctx;
  let last: { inputs: readonly unknown[]; listing: Listing } | undefined;
  const derive = () => {
    const state = store.get();
    const inputs = [...listbox.listingInputs(), ...(selection?.inputs() ?? [])];
    if (!last || !sameValue(inputs, last.inputs)) {
      const next = listbox.listing(selection?.entry, selection?.selectedKeys?.(), state.listing);
      last = {
        inputs,
        listing: sameEntries(state.listing, next) ? state.listing : next,
      };
    }
    if (last.listing !== state.listing) {
      // A cast, since TypeScript can't tell `{ listing }` is a partial of a generic `State`.
      store.set({ listing: last.listing } as Partial<State>);
    }
  };
  derive();
  ctx.onConnect(() => {
    const unsubscribe = store.subscribe(derive);
    const unlisten = ctx.onOptions(derive);
    derive();
    return () => {
      unsubscribe();
      unlisten();
    };
  });
  return derive;
}

// Entries are strings, so a key only one side has, even one named like an
// inherited property such as `constructor`, never compares equal.
function sameEntries(a: Listing, b: Listing) {
  for (const key in a) {
    if (a[key] !== b[key]) {
      return false;
    }
  }
  for (const key in b) {
    if (typeof a[key] !== 'string') {
      return false;
    }
  }
  return true;
}

export { keepListing, type Listing, noListing };
