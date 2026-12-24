// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, SlotDefinition } from '../../kernel/types';
import { clampPage, type PaginationRangeItem, paginationRange } from './paginationRange';

/**
 * Why the page (or the page size) wants to change. `page-size-reset` is ours: a page size change
 * left the page past the end, so it goes back to 1.
 * @stable
 */
export type PaginationReason =
  | 'item-press'
  | 'previous-press'
  | 'next-press'
  | 'first-press'
  | 'last-press'
  | 'page-size-reset'
  | 'imperative';

/**
 * What every write method of the api takes, passed on to the change callback.
 * @stable
 */
export interface PaginationChangeOptions {
  reason?: PaginationReason;
  event?: Event;
}

/**
 * `onPageChange`'s details; `pageSize` (ours) is the page size in effect.
 * @stable
 */
export type PaginationChangeDetails = ChangeDetails<PaginationReason> & { pageSize: number };

/** @stable */
export interface PaginationOptions {
  /** The current page, from 1. Pass it to control the pagination. A page past the end reads as the last. */
  page?: number;
  /** The page it starts on, when uncontrolled. Defaults to 1. */
  defaultPage?: number;
  /**
   * Runs when the page wants to change: a page link (`item-press`), a step (`previous-press`,
   * `next-press`, `first-press`, `last-press`), the api (`imperative`) or a page size change
   * (`page-size-reset`). `details.cancel()` keeps the page, and stops a link from navigating.
   */
  onPageChange?: (page: number, details: PaginationChangeDetails) => void;
  /** How many pages there are. Or pass `total` and `pageSize`. Defaults to 1. */
  pageCount?: number;
  /** How many items there are, for the page count from `pageSize` (at least one page). */
  total?: number;
  /** How many items fit on a page, with `total`. Pass it with `onPageSizeChange` to control it. */
  pageSize?: number;
  /** The page size it starts with, when uncontrolled. Defaults to 10. */
  defaultPageSize?: number;
  /**
   * Runs before the page size changes; `details.cancel()` keeps it. When the new size leaves the
   * page past the end, the page then goes to 1 (`page-size-reset`).
   */
  onPageSizeChange?: (pageSize: number, details: ChangeDetails<PaginationReason>) => void;
  /** How many pages show on each side of the current one. Defaults to 1. */
  siblings?: number;
  /** How many pages always show at each end. Defaults to 1. */
  boundaries?: number;
  /**
   * The URL of a page. With it, links and steps are anchors: they navigate, open elsewhere with a
   * modifier key, and work before JavaScript loads. Without it, they're buttons.
   */
  getHref?: (page: number) => string;
  /** Whether every page and step does nothing, as a step at its end. The api still pages it. */
  disabled?: boolean;
}

/** @stable */
export interface PaginationState {
  /** The page as given (the parts read it clamped, `api.getPage()`). */
  page: number;
  pageSize: number;
  /** The `pageCount` option. */
  pages: number | undefined;
  total: number | undefined;
  siblings: number;
  boundaries: number;
  getHref: ((page: number) => string) | undefined;
  disabled: boolean;
  /** A step link the browser is about to follow keeps its href until it has. */
  held: { step: PaginationStep; page: number } | null;
}

/** @experimental */
export type PaginationStep = 'previous' | 'next' | 'first' | 'last';

/** @stable */
export interface PaginationApi {
  /** The current page, from 1, within the page count. */
  getPage(): number;
  /** `pageCount`, else `ceil(total / pageSize)`; at least 1. */
  getPageCount(): number;
  getPageSize(): number;
  /** The pages to show, with `ellipsis-start` / `ellipsis-end` for each gap; the same array until it changes. */
  items(): PaginationRangeItem[];
  /** Goes to a page, clamped to the range. Returns false when canceled or already there. */
  setPage(page: number, options?: PaginationChangeOptions): boolean;
  /** Returns false on the last page. */
  next(options?: PaginationChangeOptions): boolean;
  /** Returns false on the first page. */
  previous(options?: PaginationChangeOptions): boolean;
  first(options?: PaginationChangeOptions): boolean;
  last(options?: PaginationChangeOptions): boolean;
  /** Changes the page size; returns false when canceled. */
  setPageSize(size: number, options?: PaginationChangeOptions): boolean;
  /** A press on a page link or a step; the parts call it. @internal */
  press(
    slot: 'link' | PaginationStep,
    target: { page: number; disabled?: boolean },
    event: Event | undefined,
    el: HTMLElement | undefined,
  ): void;
  /** Records the page size in effect; `commitPageSize` compares with it. The root binds it. @internal */
  seePageSize(): void;
  /** After a commit that changed the page size: a page past the end goes to 1 (`page-size-reset`). @internal */
  commitPageSize(): void;
}

// `pageCount`, else `ceil(total / pageSize)`; at least 1.
const pageCountOf = (state: PaginationState) =>
  state.pages !== undefined
    ? Math.max(1, Math.floor(state.pages) || 1)
    : state.total !== undefined && state.pageSize > 0
      ? Math.max(1, Math.ceil(state.total / state.pageSize))
      : 1;

const currentPage = (state: PaginationState) => clampPage(state.page, pageCountOf(state));
const present = (flag: boolean) => (flag ? '' : undefined);

// Where a step part points. A step link the browser is about to follow keeps its target; the api
// steps from the current page whatever is held.
function stepTarget(state: PaginationState, step: PaginationStep, holds = true) {
  if (holds && state.held?.step === step) return { page: state.held.page, disabled: false };
  const page = currentPage(state);
  const count = pageCountOf(state);
  const target = { previous: page - 1, next: page + 1, first: 1, last: count }[step];
  const atEnd = step === 'previous' || step === 'first' ? page === 1 : page === count;
  return { page: clampPage(target, count), disabled: atEnd };
}

// What a step part does: nothing at its end or while the pagination is disabled.
function paginationStep(state: PaginationState, step: PaginationStep) {
  const target = stepTarget(state, step);
  return state.disabled ? { ...target, disabled: true } : target;
}

// An anchor with `getHref`, else a button. An anchor that does nothing has no `href`, so it goes
// nowhere; it keeps focus with `tabindex="-1"` if it had it, and is named a link.
function partAttrs(state: PaginationState, page: number, disabled: boolean) {
  const disabledAttrs = {
    'aria-disabled': disabled ? 'true' : undefined,
    'data-disabled': present(disabled),
  };
  if (!state.getHref) return { type: 'button', ...disabledAttrs };
  if (disabled) return { role: 'link', tabIndex: -1, ...disabledAttrs };
  return { href: state.getHref(page) };
}

// A modified or middle click on a link opens the page elsewhere: the browser's, not a page change.
const opensElsewhere = (event: Event | undefined, el: HTMLElement | undefined) =>
  !!el?.matches('a[href]') &&
  event instanceof MouseEvent &&
  (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0);

const stepSlot = (step: PaginationStep): SlotDefinition<PaginationState, PaginationApi> => ({
  focus: 'native',
  // A router's link through `asChild` gets no `type="button"`.
  typeOnButtonHost: true,
  attrs: state => {
    const target = paginationStep(state, step);
    return partAttrs(state, target.page, target.disabled);
  },
  press: (ctx, event) => ctx.api.press(step, paginationStep(ctx.store.get(), step), event, ctx.el),
});

/**
 * Pagination (as UI SDK's): a `nav` with a list of page links and Previous, Next, First and Last
 * steps, buttons or, with `getHref`, anchors, each a native tab stop. A page past the end reads as
 * the last; a step at its end is `aria-disabled` and stays focusable. Ours: a page size (`pageSize`,
 * `setPageSize`) whose change resets a page past the end to 1 after its commit.
 * @stable
 */
export const pagination = definePrimitive({
  name: 'pagination',
  options: {
    page: 'number',
    pageSize: 'number',
    pageCount: 'number',
    total: 'number',
    siblings: 'number',
    boundaries: 'number',
    getHref: 'value',
    disabled: 'boolean',
  },
  state: (options: PaginationOptions): PaginationState => ({
    page: options.page ?? options.defaultPage ?? 1,
    pageSize: options.pageSize ?? options.defaultPageSize ?? 10,
    pages: undefined,
    total: undefined,
    siblings: 1,
    boundaries: 1,
    getHref: undefined,
    disabled: false,
    held: null,
  }),
  sync: options => ({
    pages: options.pageCount,
    total: options.total,
    siblings: options.siblings ?? 1,
    boundaries: options.boundaries ?? 1,
    getHref: options.getHref,
    disabled: !!options.disabled,
  }),
  controlled: ['page', 'pageSize'],
  api: (ctx): PaginationApi => {
    const change = createChange(ctx);
    const { store } = ctx;
    let seen = store.get().pageSize;
    let cached: { key: string; items: PaginationRangeItem[] } | undefined;

    function items() {
      const state = store.get();
      const page = currentPage(state);
      const pageCount = pageCountOf(state);
      const key = `${page}:${pageCount}:${state.siblings}:${state.boundaries}`;
      if (cached?.key !== key) {
        cached = { key, items: paginationRange({ ...state, page, pageCount }) };
      }
      return cached.items;
    }

    function go(page: number, reason: PaginationReason, event?: Event) {
      const state = store.get();
      const target = clampPage(page, pageCountOf(state));
      if (target === currentPage(state)) return false;
      return change('page', target, { reason, event, pageSize: state.pageSize });
    }

    const step =
      (kind: PaginationStep) =>
      ({ reason = 'imperative', event }: PaginationChangeOptions = {}) => {
        const target = stepTarget(store.get(), kind, false);
        return !target.disabled && go(target.page, reason, event);
      };

    return {
      getPage: () => currentPage(store.get()),
      getPageCount: () => pageCountOf(store.get()),
      getPageSize: () => store.get().pageSize,
      items,
      setPage: (page, { reason = 'imperative', event } = {}) => go(page, reason, event),
      next: step('next'),
      previous: step('previous'),
      first: step('first'),
      last: step('last'),
      setPageSize: (size, { reason = 'imperative', event } = {}) =>
        change('pageSize', size, { reason, event }),
      // A link pressed with a modifier opens elsewhere and leaves the page as it is. A canceled
      // change, or a step that does nothing, stops a link (or a router's) from navigating.
      press(slot, target, event, el) {
        if (target.disabled) return event?.preventDefault();
        if (opensElsewhere(event, el) || target.page === currentPage(store.get())) return;
        const reason: PaginationReason = slot === 'link' ? 'item-press' : `${slot}-press`;
        // The browser follows a link after the click, when React may already have rendered the
        // new page: Next would point one page further, or lose its href on the last page. So a
        // step link holds its href until then.
        if (slot !== 'link' && el?.matches('a[href]')) {
          store.set({ held: { step: slot, page: target.page } });
          setTimeout(() => store.set({ held: null }));
        }
        if (!go(target.page, reason, event)) event?.preventDefault();
      },
      seePageSize: () => {
        seen = store.get().pageSize;
      },
      // Zag's page size watch (the DS's): never on mount, and not on a total change.
      commitPageSize: () => {
        const state = store.get();
        if (state.pageSize === seen) return;
        seen = state.pageSize;
        if (state.page < 1 || state.page > pageCountOf(state)) {
          change('page', 1, { reason: 'page-size-reset', pageSize: state.pageSize });
        }
      },
    };
  },
  agent: {
    actions: {
      setPage: (api, page: number) => api.setPage(page),
      setPageSize: (api, size: number) => api.setPageSize(size),
      next: api => api.next(),
      previous: api => api.previous(),
      first: api => api.first(),
      last: api => api.last(),
    },
    // After UI SDK cede51f3: another page can hold what an agent's step names.
    reveals: true,
  },
  slots: {
    root: {
      attrs: state => ({ 'data-disabled': present(state.disabled) }),
      track: state => state.pageSize,
      bind: (_el, ctx) => ctx.api.seePageSize(),
      update: (_el, ctx) => ctx.api.commitPageSize(),
    },
    list: {},
    item: {},
    link: {
      focus: 'native',
      typeOnButtonHost: true,
      props: slotProps<{ page: number }>({ page: 'number' }),
      attrs: (state, view) => {
        const current = view.props.page === currentPage(state);
        return {
          ...partAttrs(state, view.props.page, state.disabled),
          'aria-current': current ? 'page' : undefined,
          'data-current': present(current),
        };
      },
      press: (ctx, event) =>
        ctx.api.press(
          'link',
          { page: ctx.props.page, disabled: ctx.store.get().disabled },
          event,
          ctx.el,
        ),
    },
    previous: stepSlot('previous'),
    next: stepSlot('next'),
    first: stepSlot('first'),
    last: stepSlot('last'),
    // Only the gap's look: the links on each side already say which pages there are.
    ellipsis: { attrs: () => ({ 'aria-hidden': 'true' }) },
  },
});
