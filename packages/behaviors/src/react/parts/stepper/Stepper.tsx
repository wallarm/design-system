import { stepper } from '../../../primitives/stepper/stepperPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(stepper, {
  root: 'div',
  list: 'div',
  item: 'div',
  trigger: 'button',
  indicator: 'span',
  separator: 'span',
  content: 'div',
  previous: 'button',
  next: 'button',
});

/**
 * Unstyled Stepper parts on the behaviors kernel; published from `./react` as `Stepper<Part>`.
 * @stable
 */
export const { Root, List, Item, Trigger, Indicator, Separator, Content, Previous, Next } = parts;
/**
 * `select(state, api)` of the enclosing Stepper Root (e.g. `api.current()`); `undefined` outside one.
 * @stable
 */
export const useStepperState = parts.useRoot;
