// Do / Don't instances for the docs site (TimeInput.guide.md). Not stories and not published.
import { Time } from '../../index';
import { Field } from '../Field/Field';
import { FieldLabel } from '../Field/FieldLabel';
import { TimeInput } from './TimeInput';

export const TimeOfDay = () => (
  <Field>
    <FieldLabel>Run daily at</FieldLabel>
    <TimeInput defaultValue={new Time(2, 30)} />
  </Field>
);

export const DurationAsTime = () => (
  <Field>
    <FieldLabel>Request timeout</FieldLabel>
    <TimeInput defaultValue={new Time(0, 30)} />
  </Field>
);
