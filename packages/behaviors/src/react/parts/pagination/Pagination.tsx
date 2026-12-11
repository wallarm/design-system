// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import type { ComponentProps, ReactNode } from 'react';
import { pagination } from '../../../primitives/pagination/paginationPrimitive';
import type { PaginationRangeItem } from '../../../primitives/pagination/paginationRange';
import { createParts, type PartProps, usePart } from '../../createParts';

const parts = createParts(pagination, {
  root: 'nav',
  list: 'ul',
  item: 'li',
  // Written below: an anchor with `getHref`, else a button.
  link: 'button',
  previous: 'button',
  next: 'button',
  first: 'button',
  last: 'button',
  ellipsis: 'span',
});
const ListPart = parts.List;
const EllipsisPart = parts.Ellipsis;

/**
 * Unstyled Pagination parts on the behaviors kernel; published from `./react` as `Pagination<Part>`.
 * Root is the `nav` (name it with `aria-label`), Item the `li` around each link, step or ellipsis.
 * @stable
 */
export const { Root, Item } = parts;
/**
 * `select(state, api)` of the enclosing Pagination Root (e.g. `api.items()`); `undefined` outside one.
 * @stable
 */
export const usePaginationState = parts.useRoot;

/**
 * What a function child of `List` receives.
 * @stable
 */
export interface PaginationListState {
  /** The current page, from 1. */
  page: number;
  pageCount: number;
  /** The pages to show, with `ellipsis-start` / `ellipsis-end` for each gap. Key entries by the item. */
  items: PaginationRangeItem[];
}

/** @stable */
export type ListProps = Omit<ComponentProps<typeof ListPart>, 'children'> & {
  /** Content, or a function of the range: render an `Item` for each entry. */
  children?: ReactNode | ((state: PaginationListState) => ReactNode);
};

/**
 * The `ul` of pages and steps. Its children can be a function of `{ items, page, pageCount }`.
 * @stable
 */
export function List({ children, ...props }: ListProps) {
  const state = usePaginationState((_state, api) => ({
    page: api.getPage(),
    pageCount: api.getPageCount(),
    items: api.items(),
  }));
  return (
    <ListPart {...props}>
      {typeof children === 'function' ? state && children(state) : children}
    </ListPart>
  );
}
List.displayName = 'PaginationList';

// Links and steps are anchors with `getHref`, and buttons without.
const useTag = () => (usePaginationState(state => !!state.getHref) ? 'a' : 'button');

/** @stable */
export type LinkProps = PartProps<'a'> & {
  /** The page it goes to, from 1. */
  page: number;
};

/**
 * A page: `aria-current="page"` and `data-current` on the current one. Shows its number unless it
 * has children.
 * @stable
 */
export function Link({ page, children = page, ...props }: LinkProps) {
  return usePart(pagination, 'link', { page }, { ...props, children } as PartProps<'a'>, useTag());
}
Link.displayName = 'PaginationLink';

/** @stable */
export type StepProps = PartProps<'a'>;

const step = /*! @__NO_SIDE_EFFECTS__ */ (
  slot: 'previous' | 'next' | 'first' | 'last',
  displayName: string,
) => {
  // At its end it gets `aria-disabled="true"` and `data-disabled`; a button stays focusable.
  const Step = (props: StepProps) => usePart(pagination, slot, {}, props, useTag());
  Step.displayName = displayName;
  return Step;
};

/** Goes to the previous page. Give it text or an `aria-label`. @stable */
export const Previous = step('previous', 'PaginationPrevious');
/** Goes to the next page. @stable */
export const Next = step('next', 'PaginationNext');
/** Goes to the first page. @stable */
export const First = step('first', 'PaginationFirst');
/** Goes to the last page. @stable */
export const Last = step('last', 'PaginationLast');

/**
 * A gap in the range, hidden from screen readers (the links around it say which pages there are).
 * Shows "…" unless it has children.
 * @stable
 */
export function Ellipsis({ children = '…', ...props }: ComponentProps<typeof EllipsisPart>) {
  return <EllipsisPart {...props}>{children}</EllipsisPart>;
}
Ellipsis.displayName = 'PaginationEllipsis';
