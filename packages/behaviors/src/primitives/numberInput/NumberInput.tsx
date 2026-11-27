import { createParts } from '../../react/createParts';
import { numberInput } from './numberInputPrimitive';

const parts = createParts(numberInput, {
  root: 'div',
  control: 'div',
  input: 'input',
  'increment-trigger': 'button',
  'decrement-trigger': 'button',
});

/** Unstyled NumberInput parts on the behaviors kernel; published from `./react` as `NumberInput<Part>`. */
export const { Root, Control, Input, IncrementTrigger, DecrementTrigger } = parts;
/** `select(state, api)` of the enclosing NumberInput Root (e.g. its `value`, `focused`). */
export const useNumberInputState = parts.useRoot;
