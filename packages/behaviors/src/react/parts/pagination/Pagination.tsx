import type { ComponentProps, ReactNode } from 'react';
import {
  type PaginationEntry,
  pagination,
  paginationEntries,
} from '../../../primitives/pagination/paginationPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(pagination, {
  root: 'nav',
  list: 'ul',
  item: 'button',
  previous: 'button',
  next: 'button',
  ellipsis: 'div',
});
const ListPart = parts.List;

/**
 * Unstyled Pagination parts on the behaviors kernel; published from `./react` as `Pagination<Part>`.
 * @stable
 */
export const { Root, Item, Previous, Next, Ellipsis } = parts;
/**
 * `select(state, api)` of the enclosing Pagination Root (e.g. `api.items()`); `undefined` outside one.
 * @stable
 */
export const usePaginationState = parts.useRoot;

/** @experimental */
export type ListProps = Omit<ComponentProps<typeof ListPart>, 'children'> & {
  /** Content, or a render prop called for each entry of the shown range (the DS `PaginationList`'s). */
  children?: ReactNode | ((entry: PaginationEntry, index: number) => ReactNode);
};

/**
 * The `ul`. A function child renders each entry of the range; it gives each its `li` and key.
 * @stable
 */
export function List({ children, ...props }: ListProps) {
  const entries = usePaginationState(paginationEntries);
  return (
    <ListPart {...props}>
      {typeof children === 'function' ? entries?.map(children) : children}
    </ListPart>
  );
}
List.displayName = 'PaginationList';
