import { createParts } from '@wallarm-org/behaviors/react';

import { reorderTree } from './reorderTreePrimitive';

export const ReorderTreeParts = createParts(reorderTree, {
  root: 'div',
  hint: 'span',
  item: 'div',
  toggle: 'span',
  handle: 'span',
});
