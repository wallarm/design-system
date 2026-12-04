// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: `itemTextPart` lands in a later step (R339); `createLoadMore` is `behaviors/loadMore.ts`,
// an earlier port of the same function.
// What the lists people search share beyond filtering: result counts said to
// screen readers once typing pauses, and whether opening moves real focus into
// the list for touch screen readers, which ignore aria-activedescendant.
import { announce } from '../behaviors/announce';
import { sourceOf } from '../kernel/modality';
import { trusted } from '../kernel/trusted';
import type { Store } from '../kernel/types';
import type { ListFilter } from './listboxEngine';

/**
 * What a list announces to screen readers: how many items match after typing, or a removed value.
 * @experimental
 */
type ListAnnouncement =
  | {
      type: 'results';
      /** How many items match. */
      count: number;
      /** The text they match. */
      query: string;
      /** Whether results are still loading. */
      loading: boolean;
    }
  | {
      type: 'removed';
      /** The label of the value that was removed. */
      label: string;
    };

/** What a list announces by default, in English: "3 results", "No results", "Loading" or "Pear removed". */
function describeList(change: ListAnnouncement): string {
  if (change.type === 'removed') {
    return `${change.label} removed`;
  }
  if (change.loading) {
    return 'Loading';
  }
  if (!change.count) {
    return 'No results';
  }
  return change.count === 1 ? '1 result' : `${change.count} results`;
}

// How a filter marks matches, or undefined for one that can't say, like a function.
function matchMode(
  filter: ListFilter | 'fuzzy' | undefined,
): 'contains' | 'startsWith' | 'fuzzy' | undefined {
  return filter === 'contains' || filter === 'startsWith' || filter === 'fuzzy'
    ? filter
    : undefined;
}

// Whether opening from this event should move real focus into the list.
// VoiceOver on iOS ignores aria-activedescendant, so a screen reader's tap,
// which arrives as a click with no pointer or key behind it, gets real focus.
const opensIntoList = (event?: Event): boolean =>
  !!event && trusted(event) && sourceOf(event) === 'virtual';

// How long typing must pause before result counts are announced.
const ANNOUNCE_DELAY = 500;

// Says how many items match once typing pauses, through the page's shared
// announcer, unless the component renders a status part, which says it
// instead. `shown` is whether the list is on screen. Results that were
// loading are said again once they arrive.
function announceResults({
  store,
  query,
  count,
  loading,
  shown,
  silent,
  empty,
  announcement,
}: {
  store: Pick<Store<object>, 'subscribe'>;
  query: () => string;
  count: () => number;
  loading: () => boolean;
  shown: () => boolean;
  silent: () => boolean;
  empty: () => boolean;
  announcement: () => ((change: ListAnnouncement) => string | null | undefined) | undefined;
}): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let previousQuery = query();
  let previousLoading = loading();
  let waiting = false;
  const say = () => {
    timer = undefined;
    // An empty field shows everything, or suggestions, which aren't results to count.
    if (!shown() || silent() || !query().trim()) {
      return;
    }
    const change: ListAnnouncement = {
      type: 'results',
      count: count(),
      query: query(),
      loading: loading(),
    };
    // An empty part is a live region of its own, which says no match in the author's words.
    if (!change.count && !change.loading && empty()) {
      waiting = false;
      return;
    }
    const message = (announcement() ?? describeList)(change);
    if (message) {
      announce(message);
    }
    // Results still loading are said again once they arrive.
    waiting = change.loading;
  };
  const unsubscribe = store.subscribe(() => {
    const next = query();
    const nowLoading = loading();
    const typed = next !== previousQuery;
    const arrived = previousLoading && !nowLoading && waiting;
    previousQuery = next;
    previousLoading = nowLoading;
    if (!typed && !arrived) {
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(say, ANNOUNCE_DELAY);
  });
  // Ours: returns a cleanup, so the component subscribes while connected.
  return () => {
    unsubscribe();
    clearTimeout(timer);
  };
}

export { announceResults, describeList, type ListAnnouncement, matchMode, opensIntoList };
