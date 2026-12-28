import { createParts } from '@wallarm-org/behaviors/react';

import { knob } from './knobPrimitive';

export const KnobParts = createParts(knob, {
  root: 'div',
  tick: 'span',
  indicator: 'span',
  value: 'span',
});
