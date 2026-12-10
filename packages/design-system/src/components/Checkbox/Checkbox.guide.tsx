// Do / Don't instances for the docs site (Checkbox.guide.md). Not stories and not published.
import { Checkbox } from './Checkbox';
import { CheckboxIndicator } from './CheckboxIndicator';
import { CheckboxLabel } from './CheckboxLabel';

export const PositiveLabel = () => (
  <Checkbox defaultChecked>
    <CheckboxIndicator />
    <CheckboxLabel>Send a weekly report</CheckboxLabel>
  </Checkbox>
);

export const NegativeLabel = () => (
  <Checkbox defaultChecked>
    <CheckboxIndicator />
    <CheckboxLabel>Do not send a weekly report</CheckboxLabel>
  </Checkbox>
);
