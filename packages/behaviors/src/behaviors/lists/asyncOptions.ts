// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Options loaded for what the user typed, like a search on the server. It waits until typing
// pauses, cancels a request the next one replaces, so only the latest answer lands, and keeps the
// last items while the next load runs. Framework-free: pass `items`, `status` and `setQuery` to a
// list with `filter: false`. One change from UI SDK: a failed page is requested again by the next
// `loadMore`, not skipped, and a failed page 0 of new text replaces the old text's items (R105);
// `loadMore` retries a failed page 0 even when `hasMore` is false.
import type { ListStatus } from './loadMore';

/**
 * Whether options are loading, loaded or failed.
 * @experimental
 */
export type AsyncOptionsStatus = ListStatus;

/**
 * What async options hold.
 * @experimental
 */
export interface AsyncOptionsState<Item> {
  /** The text the items are for, or are loading for. */
  query: string;
  /** The loaded items. The previous ones stay while the next load runs. */
  items: Item[];
  /** Whether a load is waiting for typing to pause or running, or the last one failed. */
  status: AsyncOptionsStatus;
  /** Why the last load failed. */
  error?: unknown;
  /** Whether `loadMore()` has another page to load. */
  hasMore: boolean;
}

/**
 * What `load` receives besides the text.
 * @experimental
 */
export interface AsyncOptionsContext {
  /** Aborted when a newer load replaces this one. Pass it to `fetch`. */
  signal: AbortSignal;
  /** Which page to load: 0 first, then 1, 2… from `loadMore()`. */
  page: number;
}

/**
 * The options `createAsyncOptions` takes.
 * @experimental
 */
export interface AsyncOptionsOptions {
  /** Milliseconds typing must pause before a load starts. Defaults to 200. */
  debounce?: number;
  /** The text to load for at first. Defaults to `''`. */
  query?: string;
  /** Whether to load for the first text right away, before anyone types. */
  immediate?: boolean;
  /**
   * How many characters the trimmed text needs before anything loads. Shorter text clears the
   * items and loads nothing (`idle`). Defaults to 0. @experimental
   */
  minLength?: number;
}

/**
 * Loads the items for a text: an array, or `{ items, hasMore }` for pages. Nothing (`null`,
 * `undefined`) is no items.
 * @stable
 */
export type AsyncOptionsLoad<Item> = (
  query: string,
  context: AsyncOptionsContext,
) => Promise<Item[] | { items: Item[]; hasMore?: boolean } | null | undefined>;

/** @experimental */
export interface AsyncOptions<Item> {
  /** The current items, text and status. A new object after each change. */
  getState: () => AsyncOptionsState<Item>;
  /** Runs `listener` after every change. Returns an unsubscribe. */
  subscribe: (listener: () => void) => () => void;
  /**
   * Loads for new text once typing pauses, replacing any load still running. Text an input method
   * is still composing, with `details.composing`, waits until it's committed. Text a choice or a
   * close puts in the field, by `details.reason`, loads the full list. Pass a combobox's
   * `onQueryChange` details straight through.
   */
  setQuery: (query: string, details?: { composing?: boolean; reason?: string }) => void;
  /** Loads the current text again, now, from page 0. */
  reload: () => void;
  /** Loads the next page and appends it, when `load` said there's more. After a failed page 0 it retries page 0. */
  loadMore: () => void;
  /** Stops any pending or running load. */
  cancel(): void;
}

// Reasons whose text is a search: typing, code, and Autocomplete's arrow keys.
const searches = new Set(['input-change', 'imperative', 'list-navigation']);

/**
 * Loads options for a text, latest first.
 * @experimental
 */
export function createAsyncOptions<Item>(
  load: AsyncOptionsLoad<Item>,
  { debounce = 200, query = '', immediate = false, minLength = 0 }: AsyncOptionsOptions = {},
): AsyncOptions<Item> {
  let state: AsyncOptionsState<Item> = {
    query,
    items: [],
    status: 'idle',
    error: undefined,
    hasMore: false,
  };
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  // The page before the one `loadMore` asks for: the last that landed, or the one before a failure.
  let page = 0;

  function set(patch: Partial<AsyncOptionsState<Item>>) {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  }

  function stop() {
    clearTimeout(timer);
    timer = undefined;
    controller?.abort();
    controller = undefined;
  }

  const tooShort = (text: string) => text.trim().length < minLength;

  function clear(text: string) {
    stop();
    set({ query: text, items: [], status: 'idle', error: undefined, hasMore: false });
  }

  function run(next: number) {
    if (tooShort(state.query)) {
      clear(state.query);
      return;
    }
    controller?.abort();
    const current = new AbortController();
    controller = current;
    set({ status: 'loading', error: undefined });
    load(state.query, { signal: current.signal, page: next }).then(
      result => {
        if (current.signal.aborted) return;
        controller = undefined;
        page = next;
        // A loader that resolves to nothing leaves no items, not a list still loading.
        const items = Array.isArray(result) ? result : (result?.items ?? []);
        set({
          items: next === 0 ? items : [...state.items, ...items],
          status: 'idle',
          hasMore: !Array.isArray(result) && !!result?.hasMore,
        });
      },
      error => {
        if (current.signal.aborted) return;
        controller = undefined;
        // Page 0 of new text failing makes `loadMore` ask for page 0 again, not the old text's next.
        page = next - 1;
        set({ status: 'error', error });
      },
    );
  }

  if (immediate) run(0);

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setQuery(text, details) {
      if (details?.composing) return;
      // A chosen label isn't a search: the list shows everything, as with static items.
      const next = details?.reason && !searches.has(details.reason) ? '' : text;
      if (next === state.query && (state.status === 'loading' || timer !== undefined)) return;
      if (tooShort(next)) {
        clear(next);
        return;
      }
      stop();
      // Loading from the first key press: while typing pauses, the last items aren't an answer to
      // the new text, so nothing says "no match".
      set({ query: next, status: 'loading', error: undefined });
      timer = setTimeout(() => {
        timer = undefined;
        run(0);
      }, debounce);
    },
    reload() {
      stop();
      run(0);
    },
    loadMore() {
      if (state.status === 'loading') return;
      // A failed page 0 is retried whatever `hasMore` says: it still holds the old text's answer.
      if (state.status === 'error' && page === -1) return run(0);
      if (!state.hasMore) return;
      run(page + 1);
    },
    cancel() {
      stop();
      if (state.status === 'loading') set({ status: 'idle' });
    },
  };
}
