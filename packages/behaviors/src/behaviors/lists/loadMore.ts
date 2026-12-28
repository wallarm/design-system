// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Asks for the next page of a list once per page: when the highlight reaches the last row, or a
// scroller comes near its end. Framework-free. Three changes from UI SDK: `bind` takes an `accept`
// filter, a count that drops (a new query) re-arms the gate, and the optional `last` makes a new
// list that lands on the same count with another last row (a new query's page 0) ask again. Ours
// too: `edge: 'start'` asks at the top, like a table's previous page, and `bind` takes the document
// for a list the page scrolls.

/**
 * Where a paged list stands: `loading` while a page loads, `error` when the last one failed.
 * @stable
 */
export type ListStatus = 'idle' | 'loading' | 'error';

/**
 * How `createLoadMore` reads the list. Each is read on every call, so props can change without a rebind.
 * @experimental
 */
export interface LoadMoreOptions {
  /** How many rows the list shows now, after filtering. */
  count: () => number;
  /** The list's status. `undefined` counts as `idle`. */
  status: () => ListStatus | undefined;
  /** Loads the next page. Nothing pages while it returns `undefined`. */
  onLoadMore: () => (() => void) | undefined;
  /**
   * The key of the list's last row. With it, a list at the asked count whose last row changed is
   * a new list, and pages again. Without it only the count tells pages apart, as in UI SDK.
   */
  last?: () => string | undefined;
  /**
   * The list's search text. A new search starts over at a first page that can be as long as the
   * last ask, so a changed query asks again at the same count.
   */
  query?: () => string;
  /**
   * Which end of the list asks for more: `start` asks near the top, like older messages or a
   * table's previous page (keep what's in view still with the virtualizer's `prepend`), and `last`
   * then reads the first row's key. Read once. @defaultValue 'end'
   */
  edge?: 'start' | 'end';
}

/** @experimental */
export interface LoadMore {
  /**
   * The user reached the end of the list. Calls `onLoadMore` unless the list is loading, or it
   * already asked at this count, last row and query (after an `error` it asks again, to retry).
   */
  reached: () => void;
  /**
   * Calls `reached` whenever something inside `el` scrolls within 40px of its end (its start with
   * `edge: 'start'`), until the returned function runs; the document hears the page's own scroll. `accept` picks which scrollers count, like only the top panel of a
   * nested list. Nothing runs on bind, so a first page that doesn't scroll pages by highlight only.
   */
  bind(el: HTMLElement | Document, accept?: (target: HTMLElement) => boolean): () => void;
}

// Within the height of a row or so of the end.
const THRESHOLD = 40;

/**
 * Gates a list's `onLoadMore` so it runs once per page. Feed it from the highlight landing on the
 * last row (`reached`) and from scrolling (`bind`).
 * @experimental
 */
export function createLoadMore({
  count,
  status,
  onLoadMore,
  last,
  query,
  edge = 'end',
}: LoadMoreOptions): LoadMore {
  let requestedAt = -1;
  let requestedLast: string | undefined;
  let requestedFor = '';

  function reached() {
    const now = count();
    // A shorter list is a new query: its pages start over, even if it grows back to the old count.
    if (now < requestedAt) requestedAt = -1;
    const load = onLoadMore();
    const current = status();
    if (!load || current === 'loading') return;
    const end = last?.();
    const search = query?.() ?? '';
    // A new search starts over at a first page that can be as long as the last ask.
    if (
      now === requestedAt &&
      end === requestedLast &&
      search === requestedFor &&
      current !== 'error'
    ) {
      return;
    }
    requestedAt = now;
    requestedLast = end;
    requestedFor = search;
    load();
  }

  // Scroll events don't bubble, so one listener in the capture phase hears every scroller inside.
  function bind(el: HTMLElement | Document, accept?: (target: HTMLElement) => boolean) {
    const onScroll = (event: Event) => {
      // The page's own scroll fires on the document.
      const target =
        event.target instanceof Document ? event.target.scrollingElement : event.target;
      if (!(target instanceof HTMLElement) || (accept && !accept(target))) return;
      const near =
        edge === 'start'
          ? target.scrollTop <= THRESHOLD
          : target.scrollTop + target.clientHeight >= target.scrollHeight - THRESHOLD;
      if (near) reached();
    };
    el.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => el.removeEventListener('scroll', onScroll, { capture: true });
  }

  return { reached, bind };
}
