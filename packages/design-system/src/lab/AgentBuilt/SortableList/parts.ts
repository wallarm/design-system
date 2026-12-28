import { createParts } from '@wallarm-org/behaviors/react';

import { sortableList } from './sortableListPrimitive';

export const SortableListParts = createParts(sortableList, {
  root: 'div',
  description: 'span',
  item: 'div',
  handle: 'span',
});
