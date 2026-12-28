import { createParts } from '@wallarm-org/behaviors/react';

import { kanban } from './kanbanPrimitive';

export const KanbanParts = createParts(kanban, {
  root: 'div',
  instructions: 'span',
  column: 'div',
  'column-title': 'h3',
  card: 'div',
});
