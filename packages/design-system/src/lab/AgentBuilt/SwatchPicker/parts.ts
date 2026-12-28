import { createParts } from '@wallarm-org/behaviors/react';

import { swatchPicker } from './swatchPickerPrimitive';

export const SwatchPickerParts = createParts(swatchPicker, {
  root: 'div',
  label: 'span',
  grid: 'div',
  row: 'div',
  swatch: 'div',
});
