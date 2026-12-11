import { createContext, useContext, useLayoutEffect } from 'react';

export type HeadCellOverride = 'sort' | 'menu';

/**
 * Provided by `TableHeadCell` around a consumer `header` only. A
 * `<TableSortTrigger>` / `<TableColumnMenu>` rendered there registers itself,
 * and the head cell drops its default sort trigger / column menu. The defaults
 * the head cell renders itself sit outside the provider and never register.
 */
export const HeadCellOverrideContext = createContext<
  ((kind: HeadCellOverride) => () => void) | null
>(null);

/**
 * Registers a consumer-rendered header part with its head cell. A layout
 * effect: the head cell re-renders without its default before the browser
 * paints, so the default never shows.
 */
export const useHeadCellOverride = (kind: HeadCellOverride): void => {
  const register = useContext(HeadCellOverrideContext);
  useLayoutEffect(() => register?.(kind), [register, kind]);
};
