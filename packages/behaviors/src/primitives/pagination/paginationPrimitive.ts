import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';
import { paginationRange } from './paginationRange';

/** @experimental */
export type PaginationReason =
  | 'item-press'
  | 'previous-press'
  | 'next-press'
  | 'page-size-reset'
  | 'imperative';

/**
 * One entry of the shown range (Zag's shape): a page, or a gap.
 * @stable
 */
export type PaginationEntry = { type: 'page'; value: number } | { type: 'ellipsis' };

/** @stable */
export interface PaginationOptions {
  /** The current page, from 1. Shown as given: an out-of-range page marks no item current (Zag). */
  page?: number;
  /** Defaults to 1. */
  defaultPage?: number;
  /** Called before the change; `details.pageSize` is the page size in effect. */
  onPageChange?: (
    page: number,
    details: ChangeDetails<PaginationReason> & { pageSize: number },
  ) => void;
  /** How many items there are. Defaults to 1; 0 gives no pages. */
  total?: number;
  /** Items per page; pass it with `onPageSizeChange` to control it. */
  pageSize?: number;
  /** Defaults to 10. */
  defaultPageSize?: number;
  /** Called before the page size changes; `details.cancel()` keeps it. */
  onPageSizeChange?: (pageSize: number, details: ChangeDetails<PaginationReason>) => void;
  /** Pages shown on each side of the current one. Defaults to 1. */
  siblings?: number;
  /** Pages always shown at each end. Defaults to 1. */
  boundaries?: number;
}

/** @experimental */
export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
  siblings: number;
  boundaries: number;
}

/** @experimental */
export interface PaginationApi {
  getPage(): number;
  /** `ceil(total / pageSize)`; 0 when there are no items. */
  getPageCount(): number;
  getPageSize(): number;
  items(): PaginationEntry[];
  /** Changes to `page` when it is within `[1, pageCount]`; returns whether it is now in effect. */
  setPage(page: number, reason?: PaginationReason, event?: Event): boolean;
  next(event?: Event): void;
  previous(event?: Event): void;
  setPageSize(size: number, reason?: PaginationReason, event?: Event): void;
  /** Records the page size in effect; `commitPageSize` compares with it. The root binds it. */
  seePageSize(): void;
  /**
   * Zag's page size watch: when the page size differs from the one last seen and the page is out
   * of `[1, pageCount]`, changes it to 1 (`page-size-reset`). The root runs it after each commit.
   */
  commitPageSize(): void;
}

const pageCountOf = (state: PaginationState) => Math.ceil(state.total / state.pageSize);
// Zag's `clampPage`: a step lands within 1 and the page count.
const clamp = (page: number, pageCount: number) => Math.min(Math.max(page, 1), pageCount);
const present = (flag: boolean) => (flag ? '' : undefined);

/** The shown range of `state` (the page unclamped, as Zag's `getRange`). */
export function paginationEntries(state: PaginationState): PaginationEntry[] {
  return paginationRange({
    page: state.page,
    pageCount: pageCountOf(state),
    siblings: state.siblings,
    boundaries: state.boundaries,
  }).map(item => (typeof item === 'number' ? { type: 'page', value: item } : { type: 'ellipsis' }));
}

/**
 * Pagination (as Zag): a `nav` of page buttons and Previous/Next steps, every one a native tab
 * stop, with no keyboard model of its own. The page is never clamped for display; steps are guarded
 * and clamped; a page size change resets an out-of-range page to 1 after its commit.
 * @experimental
 */
export const pagination = definePrimitive({
  name: 'pagination',
  state: (options: PaginationOptions): PaginationState => ({
    page: options.page ?? options.defaultPage ?? 1,
    pageSize: options.pageSize ?? options.defaultPageSize ?? 10,
    total: 1,
    siblings: 1,
    boundaries: 1,
  }),
  sync: options => ({
    total: options.total ?? 1,
    siblings: options.siblings ?? 1,
    boundaries: options.boundaries ?? 1,
  }),
  controlled: ['page', 'pageSize'],
  options: { page: 'number', pageSize: 'number' },
  api: (ctx): PaginationApi => {
    const change = createChange(ctx);
    const { store } = ctx;
    let seen = store.get().pageSize;
    // Zag's `onPageChange` details carry the page size in effect.
    const changePage = (page: number, reason: PaginationReason, event?: Event) => {
      const details = { reason, event, pageSize: store.get().pageSize };
      return change('page', page, details);
    };
    return {
      getPage: () => store.get().page,
      getPageCount: () => pageCountOf(store.get()),
      getPageSize: () => store.get().pageSize,
      items: () => paginationEntries(store.get()),
      setPage: (page, reason: PaginationReason = 'imperative', event?: Event) => {
        if (page < 1 || page > pageCountOf(store.get())) return false;
        return changePage(page, reason, event);
      },
      next: event => {
        const state = store.get();
        const count = pageCountOf(state);
        if (state.page < count) changePage(clamp(state.page + 1, count), 'next-press', event);
      },
      previous: event => {
        const state = store.get();
        if (state.page > 1)
          changePage(clamp(state.page - 1, pageCountOf(state)), 'previous-press', event);
      },
      setPageSize: (size, reason: PaginationReason = 'imperative', event?: Event) => {
        change('pageSize', size, { reason, event });
      },
      seePageSize: () => {
        seen = store.get().pageSize;
      },
      commitPageSize: () => {
        const state = store.get();
        if (state.pageSize === seen) return;
        seen = state.pageSize;
        if (state.page < 1 || state.page > pageCountOf(state)) changePage(1, 'page-size-reset');
      },
    };
  },
  agent: {
    actions: {
      setPage: (api, page: number) => api.setPage(page, 'imperative'),
      setPageSize: (api, size: number) => api.setPageSize(size, 'imperative'),
      next: api => api.next(),
      previous: api => api.previous(),
    },
    // After UI SDK cede51f3: another page can hold what an agent's step names.
    reveals: true,
  },
  slots: {
    root: {
      // Zag's page size watch, after the commit (never on mount, and not on a total change).
      track: state => state.pageSize,
      bind: (_el, ctx) => ctx.api.seePageSize(),
      update: (_el, ctx) => ctx.api.commitPageSize(),
    },
    list: {},
    item: {
      props: slotProps<{ value: number }>({ value: true }),
      attrs: (state, view) => {
        const { value } = view.props;
        const count = pageCountOf(state);
        const selected = value === state.page;
        return {
          type: 'button',
          'data-index': value,
          'aria-current': selected ? 'page' : undefined,
          'data-selected': present(selected),
          'aria-label': count > 1 && value === count ? `last page, page ${value}` : `page ${value}`,
        };
      },
      press: (ctx, event) => {
        ctx.api.setPage(ctx.props.value, 'item-press', event);
      },
    },
    previous: {
      // `undefined` off the bound, so a consumer's `disabled` stands there (as Ark's asChild).
      attrs: state => ({
        type: 'button',
        'aria-label': 'previous page',
        disabled: state.page === 1 || undefined,
        'data-disabled': present(state.page === 1),
      }),
      press: (ctx, event) => ctx.api.previous(event),
    },
    next: {
      attrs: state => {
        const last = state.page >= pageCountOf(state);
        return {
          type: 'button',
          'aria-label': 'next page',
          disabled: last || undefined,
          'data-disabled': present(last),
        };
      },
      press: (ctx, event) => ctx.api.next(event),
    },
    ellipsis: {
      attrs: () => ({ 'aria-hidden': 'true' }),
    },
  },
});
