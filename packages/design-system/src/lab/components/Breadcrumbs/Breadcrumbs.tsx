import type { FC } from 'react';

import {
  type BreadcrumbsProps,
  BreadcrumbsTrail,
} from '../../../components/Breadcrumbs/BreadcrumbsTrail';
import { BreadcrumbsFold } from './BreadcrumbsFold';

export type { BreadcrumbsProps };

export const Breadcrumbs: FC<BreadcrumbsProps> = props => (
  <BreadcrumbsTrail {...props} Fold={BreadcrumbsFold} />
);

Breadcrumbs.displayName = 'Breadcrumbs';
