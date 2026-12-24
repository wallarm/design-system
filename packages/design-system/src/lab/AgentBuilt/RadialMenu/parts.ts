import { createParts } from '@wallarm-org/behaviors/react';

import { radialMenu } from './radialMenuPrimitive';

export const RadialMenuParts = createParts(radialMenu, {
  root: 'div',
  trigger: 'button',
  content: 'div',
  item: 'button',
});
