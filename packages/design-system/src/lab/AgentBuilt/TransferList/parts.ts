import { createParts } from '@wallarm-org/behaviors/react';
import { transferList } from './transferListPrimitive';

export const TransferListParts = createParts(transferList, {
  root: 'div',
  'move-button': 'button',
});
