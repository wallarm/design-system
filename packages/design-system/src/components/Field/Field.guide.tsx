// Do / Don't instances for the docs site (Field.guide.md). Not stories and not published.
import { Input } from '../Input';
import { Field } from './Field';
import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';

export const HelpfulError = () => (
  <div className='w-280'>
    <Field invalid>
      <FieldLabel>Domain</FieldLabel>
      <Input defaultValue='example' />
      <FieldError>Enter a full domain, like api.example.com.</FieldError>
    </Field>
  </div>
);

export const VagueError = () => (
  <div className='w-280'>
    <Field invalid>
      <FieldLabel>Domain</FieldLabel>
      <Input defaultValue='example' />
      <FieldError>Invalid value</FieldError>
    </Field>
  </div>
);
