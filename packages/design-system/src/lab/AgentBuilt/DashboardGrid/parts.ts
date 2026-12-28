import { createParts } from '@wallarm-org/behaviors/react';

import { dashboardGrid } from './dashboardGridPrimitive';

export const DashboardGridParts = createParts(dashboardGrid, {
  root: 'div',
  widget: 'section',
  handle: 'button',
  resize: 'button',
  hint: 'span',
});
