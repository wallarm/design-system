import { switchPrimitive } from '../../../primitives/switch/switchPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(switchPrimitive, {
  root: 'label',
  control: 'span',
  thumb: 'span',
  label: 'span',
  description: 'p',
  input: 'input',
});

/**
 * Unstyled Switch parts on the behaviors kernel; published from `./react` as `Switch<Part>` (see
 * `react/primitives.ts`).
 * @stable
 */
export const { Root, Control, Thumb, Label, Description, Input } = parts;
/**
 * `select(state, api)` of the enclosing switch Root (e.g. its `checked`).
 * @stable
 */
export const useSwitchState = parts.useRoot;
