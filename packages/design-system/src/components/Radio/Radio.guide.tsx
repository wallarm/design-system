// Do / Don't instances for the docs site (Radio.guide.md). Not stories and not published.
import { Radio } from './Radio';
import { RadioGroup } from './RadioGroup';
import { RadioIndicator } from './RadioIndicator';
import { RadioLabel } from './RadioLabel';

export const OptionsInGroup = () => (
  <RadioGroup defaultValue='monitoring' aria-label='Filtering mode'>
    <Radio value='monitoring'>
      <RadioIndicator />
      <RadioLabel>Monitoring</RadioLabel>
    </Radio>
    <Radio value='blocking'>
      <RadioIndicator />
      <RadioLabel>Blocking</RadioLabel>
    </Radio>
  </RadioGroup>
);

export const LoneRadio = () => (
  <RadioGroup defaultValue='blocking' aria-label='Filtering mode'>
    <Radio value='blocking'>
      <RadioIndicator />
      <RadioLabel>Blocking</RadioLabel>
    </Radio>
  </RadioGroup>
);
