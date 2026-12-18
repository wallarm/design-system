// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: `createLoadMore` is `behaviors/loadMore.ts`, an earlier port of the same function.
// `itemTextPart` takes its item's key as `value` (from `item.value`) and marks the item's label
// when no `text` is given; `markText` is its state without the memo, for a renderer that draws
// the marks itself; every `<mark>` it writes carries `data-matched` (R339).
// What the lists people search share beyond filtering: result counts said to
// screen readers once typing pauses, and whether opening moves real focus into
// the list for touch screen readers, which ignore aria-activedescendant.
import { announce } from '../behaviors/platform/announce';
import { slotProps } from '../kernel/definePrimitive';
import { sourceOf } from '../kernel/modality';
import { trusted } from '../kernel/trusted';
import type { SlotDefinition, Store } from '../kernel/types';
import { type MatchSegment, matchRanges, matchSegments } from '../text/match';
import type { Listbox, ListFilter } from './listboxEngine';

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

/**
 * What an item's text part reads: its text split where it matched what was typed.
 * @experimental
 */
type ListItemTextState = {
  /** The text in pieces, each marked when it matched. Joined, they're the whole text. */
  segments: MatchSegment[];
  /** Whether any piece matched. */
  matched: boolean;
};

/**
 * Props of an item's text part.
 * @experimental
 */
type ListItemTextProps = {
  /** The value of the item it's in; taken from the enclosing item when left out. */
  value?: string;
  /** @internal The text to mark, from the part's content; the item's label when left out. */
  text?: string;
  /** @internal Writes the marked text into the element, for a renderer that doesn't. */
  write?: boolean;
};

// How a filter marks matches, or undefined for one that can't say, like a function.
function matchMode(
  filter: ListFilter | 'fuzzy' | undefined,
): 'contains' | 'startsWith' | 'fuzzy' | undefined {
  return filter === 'contains' || filter === 'startsWith' || filter === 'fuzzy'
    ? filter
    : undefined;
}

// What an item's text part needs from its component: the text that filters
// the list now, how it matches, and the labels of its items.
type ItemTextApi = {
  listbox: Pick<Listbox, 'labelOf'>;
  internal: {
    matchQuery: () => string;
    matchMode: () => 'contains' | 'startsWith' | 'fuzzy' | undefined;
  };
};

const unmatched = (text: string): ListItemTextState => ({
  segments: [{ text, match: false }],
  matched: false,
});

/**
 * `text` split where the component's query matched it. Ours: no memo, for a renderer that reads it
 * in render.
 */
function markText(api: ItemTextApi, text: string): ListItemTextState {
  const mode = api.internal.matchMode();
  const query = mode ? api.internal.matchQuery() : '';
  const ranges = mode && query.trim() ? matchRanges(text, query, mode) : [];
  return ranges.length ? { segments: matchSegments(text, ranges), matched: true } : unmatched(text);
}

// An item's text, split where the query matched, so the parts can be marked.
// The same text and query give the same state object, so a part that reads it
// only renders again when its marks change.
function itemTextPart<State, Api extends ItemTextApi>(): SlotDefinition<
  State,
  Api,
  ListItemTextState,
  ListItemTextProps
> {
  const memo = new WeakMap<
    object,
    Map<string, { text: string; query: string; state: ListItemTextState }>
  >();
  // Ours: the text is the part's own, else its item's label.
  const textOf = (api: Api, props: ListItemTextProps) =>
    props.text ?? (props.value === undefined ? '' : (api.listbox.labelOf(props.value) ?? ''));
  const stateOf = (api: Api, key: string, text: string) => {
    const { matchQuery, matchMode: mode } = api.internal;
    const query = mode() ? matchQuery() : '';
    let cache = memo.get(api);
    if (!cache) {
      cache = new Map();
      memo.set(api, cache);
    }
    const last = cache.get(key);
    if (last && last.text === text && last.query === query) {
      return last.state;
    }
    const next = markText(api, text);
    const state = next.matched
      ? next
      : last && !last.state.matched && last.text === text
        ? last.state
        : next;
    cache.set(key, { text, query, state });
    return state;
  };
  const keyOf = (props: ListItemTextProps, key: string | undefined) => props.value ?? key ?? '';
  return {
    props: slotProps<ListItemTextProps>({
      value: { kind: 'string', from: 'item.value' },
      text: 'string',
      write: 'boolean',
    }),
    state: (_state, { api, key, props }) => stateOf(api, keyOf(props, key), textOf(api, props)),
    attrs: (_state, { api, key, props }) => ({
      'data-matched': stateOf(api, keyOf(props, key), textOf(api, props)).matched ? '' : undefined,
    }),
    bind(el, { api, key, props, store }) {
      if (!props.write) {
        return;
      }
      // A renderer that doesn't draw the marks has them written, rebuilt only when they change.
      let written: ListItemTextState | undefined;
      const write = () => {
        const next = stateOf(api, keyOf(props, key), textOf(api, props));
        if (next === written) {
          return;
        }
        written = next;
        el.replaceChildren(
          ...next.segments.map(({ text, match }) => {
            if (!match) {
              return text;
            }
            const mark = el.ownerDocument.createElement('mark');
            mark.setAttribute('data-matched', '');
            mark.textContent = text;
            return mark;
          }),
        );
      };
      write();
      const unsubscribe = store.subscribe(write);
      return () => {
        unsubscribe();
        el.textContent = textOf(api, props);
      };
    },
  };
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
  // Ours (R339): what was said last, so typing on with the same count, like "No results" for
  // every further letter, isn't said again. Forgotten once the list hides or the field empties.
  let said: string | undefined;
  const say = () => {
    timer = undefined;
    // An empty field shows everything, or suggestions, which aren't results to count.
    if (!shown() || silent() || !query().trim()) {
      said = undefined;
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
    if (message && message !== said) {
      announce(message);
    }
    said = message ?? undefined;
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

export {
  announceResults,
  describeList,
  itemTextPart,
  type ListAnnouncement,
  type ListItemTextProps,
  type ListItemTextState,
  markText,
  matchMode,
  opensIntoList,
};
