import { createParts } from '@wallarm-org/behaviors/react';

import { speedDial } from './speedDialPrimitive';

export const SpeedDialParts = createParts(speedDial, {
  root: 'div',
  trigger: 'button',
  actions: 'div',
  action: 'button',
});
