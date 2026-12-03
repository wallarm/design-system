import { otpInput } from '../../../primitives/otpInput/otpInputPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(otpInput, {
  root: 'div',
  control: 'div',
  input: 'input',
  'hidden-input': 'input',
});

/**
 * Unstyled OTP input parts on the behaviors kernel; published from `./react` as `OtpInput<Part>`.
 * @stable
 */
export const { Root, Control, Input, HiddenInput } = parts;
/**
 * `select(state, api)` of the enclosing OtpInput Root (e.g. its `value`).
 * @experimental
 */
export const useOtpInputState = parts.useRoot;
