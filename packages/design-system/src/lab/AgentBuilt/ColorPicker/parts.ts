import { createParts } from '@wallarm-org/behaviors/react';

import { colorPicker } from './colorPickerPrimitive';

export const ColorPickerParts = createParts(colorPicker, {
  root: 'div',
  swatch: 'span',
  area: 'div',
  'area-thumb': 'div',
  'hex-input': 'input',
});
