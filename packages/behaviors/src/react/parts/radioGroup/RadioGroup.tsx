import { radioGroup } from '../../../primitives/radioGroup/radioGroupPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(radioGroup, {
  root: 'div',
  item: 'label',
  'item-control': 'div',
  'item-text': 'span',
  description: 'p',
  'item-input': 'input',
  indicator: 'div',
});

/**
 * Unstyled RadioGroup parts on the behaviors kernel; published from `./react` as
 * `RadioGroup<Part>` (see `react/primitives.ts`). Every part but Root takes its item's `value`
 * (and `disabled`).
 * @stable
 */
export const { Root, Item, ItemControl, ItemText, Description, ItemInput, Indicator } = parts;
/**
 * `select(state, api)` of the enclosing RadioGroup Root (e.g. its `value`, for an indicator).
 * @stable
 */
export const useRadioGroupState = parts.useRoot;
