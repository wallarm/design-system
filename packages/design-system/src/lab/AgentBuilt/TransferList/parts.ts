import { createParts } from '@wallarm-org/behaviors/react';
import { transferList } from './transferListPrimitive';

export const TransferListParts = createParts(transferList, {
  root: 'div',
  actions: 'div',
  'move-button': 'button',
});
