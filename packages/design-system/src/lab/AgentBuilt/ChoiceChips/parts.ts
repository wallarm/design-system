import { createParts } from '@wallarm-org/behaviors/react';
import { choiceChips } from './choiceChipsPrimitive';

export const ChoiceChipsParts = createParts(choiceChips, {
  root: 'div',
  chip: 'button',
  count: 'span',
  clear: 'button',
});
