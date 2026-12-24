import type { FC } from 'react';

import { BreadcrumbsFold } from './BreadcrumbsFold';
import { type BreadcrumbsProps, BreadcrumbsTrail } from './BreadcrumbsTrail';

export type { BreadcrumbsProps };

/**
 * Breadcrumbs component for showing navigation hierarchy.
 *
 * Used to show the user's location within a website or application and allow
 * easy navigation back to parent pages.
 *
 * A trail wider than its container folds by itself: the middle levels, starting from the one
 * after the first, move into a "…" menu until the rest fits. The first level and the current
 * page always stay; only the first run of plain levels folds, so a scope switcher keeps its
 * place in the hierarchy. Place a `BreadcrumbsEllipsis` yourself to fold by hand instead: the
 * root then folds nothing, also after you take the "…" away to show every level.
 *
 * @example
 * ```tsx
 * <Breadcrumbs>
 *   <BreadcrumbsItem href="/home">
 *     <Home size="md" />
 *     Home
 *   </BreadcrumbsItem>
 *   <BreadcrumbsItem href="/products">Products</BreadcrumbsItem>
 *   <BreadcrumbsItem current>Current Page</BreadcrumbsItem>
 * </Breadcrumbs>
 * ```
 */
export const Breadcrumbs: FC<BreadcrumbsProps> = props => (
  <BreadcrumbsTrail {...props} Fold={BreadcrumbsFold} />
);

Breadcrumbs.displayName = 'Breadcrumbs';
