import { createParts } from '@wallarm-org/behaviors/react';

import { activityHeatmap } from './activityHeatmapPrimitive';

export const ActivityHeatmapParts = createParts(activityHeatmap, {
  root: 'div',
  row: 'div',
  cell: 'div',
  blank: 'div',
  tooltip: 'div',
});
