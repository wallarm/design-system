import { createParts } from '../../react/createParts';
import { switchPrimitive } from './switchPrimitive';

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
 */
export const { Root, Control, Thumb, Label, Description, Input } = parts;
/** `select(state, api)` of the enclosing switch Root (e.g. its `checked`). */
export const useSwitchState = parts.useRoot;
