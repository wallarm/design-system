import { createParts } from '@wallarm-org/behaviors/react';

import { transferList } from './transferListPrimitive';

export const TransferListParts = createParts(transferList, {
  root: 'div',
  list: 'div',
  option: 'div',
  actions: 'div',
  'move-button': 'button',
});
