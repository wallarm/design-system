import { createParts } from '../../react/createParts';
import { otpInput } from './otpInputPrimitive';

const parts = createParts(otpInput, {
  root: 'div',
  control: 'div',
  input: 'input',
  'hidden-input': 'input',
});

/** Unstyled OTP input parts on the behaviors kernel; published from `./react` as `OtpInput<Part>`. */
export const { Root, Control, Input, HiddenInput } = parts;
/** `select(state, api)` of the enclosing OtpInput Root (e.g. its `value`). */
export const useOtpInputState = parts.useRoot;
