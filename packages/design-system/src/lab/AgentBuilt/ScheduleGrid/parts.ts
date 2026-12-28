import { createParts } from '@wallarm-org/behaviors/react';

import { scheduleGrid } from './scheduleGridPrimitive';

export const ScheduleGridParts = createParts(scheduleGrid, {
  root: 'div',
  row: 'div',
  columnHeader: 'div',
  rowHeader: 'div',
  cell: 'div',
});
