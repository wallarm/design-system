import type { PrimitiveContext } from '../../kernel/types';
import { announce } from '../platform/announce';
import { createLoadMore, type ListStatus, type LoadMore } from './loadMore';

/** Paging options of a list whose root scrolls (Listbox, flat Tree); UI SDK names, as on Select. */
export interface ListPagingOptions {
  /**
   * Loads the next page: called once per page when a key or `focus()` moves onto the last enabled
   * row, End or ArrowDown presses against it, or the root's scroller (or one inside it) nears its
   * end. Again at the same count and last row only after an `error`.
   */
  onLoadMore?: () => void;
  /** The paged list's status: `loading` sets `aria-busy` on the root. Default `idle`. */
  status?: ListStatus;
}

export interface ListPaging {
  loadMore: LoadMore;
  /** Focus moved onto `key`, or a key pressed against it at the end: pages when it's the last row. */
  reach(key: string): void;
  /** The root slot's `bind`: the capture scroll listener, held only while `onLoadMore` is given. */
  bind(el: HTMLElement): () => void;
  /** The root slot's `update`: adds or drops the listener as `onLoadMore` comes and goes. */
  update(): void;
}

/**
 * One `createLoadMore` gate over a list's root (R101), with the R108 announcements. The state
 * keeps `status` as `listStatus`, synced by the primitive, so the root's `aria-busy` renders again.
 */
export function createListPaging<
  O extends ListPagingOptions,
  S extends { listStatus: ListStatus | undefined },
>(
  ctx: PrimitiveContext<O, S>,
  list: {
    /** How many rows the list has, growing by a page. */
    count: () => number;
    /** The last row focus can move to. */
    last: () => string | undefined;
    /** Whether the list pages now (a flat Tree); defaults to yes. */
    pages?(): boolean;
  },
): ListPaging {
  const onLoadMore = () => ((list.pages?.() ?? true) ? ctx.options().onLoadMore : undefined);
  const loadMore = createLoadMore({
    count: list.count,
    status: () => ctx.options().status,
    onLoadMore,
    last: list.last,
  });
  let root: HTMLElement | undefined;
  let unbind: (() => void) | undefined;
  const update = () => {
    const want = root !== undefined && onLoadMore() !== undefined;
    if (want === (unbind !== undefined)) return;
    if (unbind) {
      unbind();
      unbind = undefined;
    } else if (root) unbind = loadMore.bind(root);
  };

  // R108: a page loading or failing is announced, politely; the status at mount says nothing.
  ctx.onConnect(() => {
    let last = ctx.store.get().listStatus;
    return ctx.store.subscribe(() => {
      const { listStatus } = ctx.store.get();
      if (listStatus === last) return;
      last = listStatus;
      if (listStatus === 'loading') announce('Loading');
      else if (listStatus === 'error') announce('Couldn’t load more.');
    });
  });

  return {
    loadMore,
    reach(key) {
      if (onLoadMore() && key === list.last()) loadMore.reached();
    },
    bind(el) {
      root = el;
      update();
      return () => {
        unbind?.();
        unbind = undefined;
        root = undefined;
      };
    },
    update,
  };
}
