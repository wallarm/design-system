// Do / Don't instances for the docs site (InputOTP.guide.md). Not stories and not published.
import { Field } from '../Field/Field';
import { FieldLabel } from '../Field/FieldLabel';
import { Input } from '../Input';
import { OTPInput } from './OTPInput';

export const CodeInCells = () => (
  <Field>
    <FieldLabel>Verification code</FieldLabel>
    <OTPInput defaultValue={['4', '1', '7', '', '', '']} />
  </Field>
);

export const CodeInInput = () => (
  <Field>
    <FieldLabel>Verification code</FieldLabel>
    <Input defaultValue='417' />
  </Field>
);
