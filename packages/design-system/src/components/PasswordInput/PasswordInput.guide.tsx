// Do / Don't instances for the docs site (PasswordInput.guide.md). Not stories and not published.
import { Field } from '../Field/Field';
import { FieldLabel } from '../Field/FieldLabel';
import { Input } from '../Input';
import { PasswordInput } from './PasswordInput';

export const WithReveal = () => (
  <Field>
    <FieldLabel>Password</FieldLabel>
    <PasswordInput placeholder='Enter password' autoComplete='off' />
  </Field>
);

export const PlainMasked = () => (
  <Field>
    <FieldLabel>Password</FieldLabel>
    <Input type='password' placeholder='Enter password' autoComplete='off' />
  </Field>
);
