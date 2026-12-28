import { createContext } from 'react';

import { collapsible } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

// The DS outline's collapsible item on the behaviors `collapsible` primitive: the item, the
// header's button and the content, under the DS data-slots (the button had none).
export const ItemParts = createParts(collapsible, {
  root: { as: 'div', slot: 'tree-item' },
  trigger: { as: 'button', slot: 'tree-item-trigger' },
  panel: { as: 'div', slot: 'tree-item-content' },
});

/**
 * Hands a consumer `id` on `TreeItemContent` to its item, which gives it to the panel through the
 * root's `ids`: a part's own `id` would break the trigger's `aria-controls`.
 */
export const ContentIdContext = createContext<((id: string | undefined) => void) | undefined>(
  undefined,
);
