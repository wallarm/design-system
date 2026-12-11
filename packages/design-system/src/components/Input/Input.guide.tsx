// Do / Don't instances for the docs site (Input.guide.md). Not stories and not published.
import { Field, FieldLabel } from '../Field';
import { Input } from './Input';

export const LabelAbove = () => (
  <div className='w-280'>
    <Field>
      <FieldLabel>Application name</FieldLabel>
      <Input placeholder='Checkout API' />
    </Field>
  </div>
);

export const PlaceholderAsLabel = () => (
  <div className='w-280'>
    <Input placeholder='Application name' />
  </div>
);
