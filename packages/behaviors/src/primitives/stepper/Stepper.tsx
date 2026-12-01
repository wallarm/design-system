import { createParts } from '../../react/createParts';
import { stepper } from './stepperPrimitive';

const parts = createParts(stepper, {
  root: 'div',
  list: 'div',
  item: 'div',
  trigger: 'button',
  indicator: 'div',
  separator: 'div',
  content: 'div',
  'prev-trigger': 'button',
  'next-trigger': 'button',
});

/** Unstyled Stepper parts on the behaviors kernel; published from `./react` as `Stepper<Part>`. */
export const {
  Root,
  List,
  Item,
  Trigger,
  Indicator,
  Separator,
  Content,
  PrevTrigger,
  NextTrigger,
} = parts;
/** `select(state, api)` of the enclosing Stepper Root (e.g. `api.current()`); `undefined` outside one. */
export const useStepperState = parts.useRoot;
