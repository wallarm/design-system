import { createParts } from '../../react/createParts';
import { radioGroup } from './radioGroupPrimitive';

/**
 * Unstyled RadioGroup parts on the behaviors kernel; published from `./react` as
 * `RadioGroup<Part>` (see `react/primitives.ts`). Every part but Root takes its item's `value`
 * (and `disabled`).
 */
export const { Root, Item, ItemControl, ItemText, Description, ItemInput } = createParts(
  radioGroup,
  {
    root: 'div',
    item: 'label',
    'item-control': 'div',
    'item-text': 'span',
    description: 'p',
    'item-input': 'input',
  },
);
