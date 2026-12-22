import { numberInput } from '../../../primitives/numberInput/numberInputPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(numberInput, {
  root: 'div',
  control: 'div',
  input: 'input',
  'increment-trigger': 'button',
  'decrement-trigger': 'button',
});

/**
 * Unstyled NumberInput parts on the behaviors kernel; published from `./react` as `NumberInput<Part>`.
 * @stable
 */
export const { Root, Control, Input, IncrementTrigger, DecrementTrigger } = parts;
/**
 * `select(state, api)` of the enclosing NumberInput Root (e.g. its `value`, `focused`).
 * @experimental
 */
export const useNumberInputState = parts.useRoot;
