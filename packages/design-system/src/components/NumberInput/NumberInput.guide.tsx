// Do / Don't instances for the docs site (NumberInput.guide.md). Not stories and not published.
import { Field } from '../Field/Field';
import { FieldLabel } from '../Field/FieldLabel';
import { NumberInput } from './NumberInput';

export const UnitInLabel = () => (
  <Field>
    <FieldLabel>Request timeout, seconds</FieldLabel>
    <NumberInput defaultValue='30' min={1} max={300} />
  </Field>
);

export const NoUnit = () => (
  <Field>
    <FieldLabel>Request timeout</FieldLabel>
    <NumberInput defaultValue='30' min={1} max={300} />
  </Field>
);
