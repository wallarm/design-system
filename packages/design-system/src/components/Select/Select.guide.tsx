// Do / Don't instances for the docs site (Select.guide.md). Not stories and not published.
import { createListCollection } from '@ark-ui/react/collection';

import { Select } from './Select';
import { SelectContent } from './SelectContent';
import { SelectInput } from './SelectInput';
import { SelectOption } from './SelectOption';
import { SelectOptionIndicator } from './SelectOptionIndicator';
import { SelectOptionText } from './SelectOptionText';
import { SelectPositioner } from './SelectPositioner';

const modes = createListCollection({
  items: [
    { label: 'Off', value: 'off' },
    { label: 'Monitoring', value: 'monitoring' },
    { label: 'Safe blocking', value: 'safe-blocking' },
    { label: 'Blocking', value: 'blocking' },
  ],
});

export const SpecificPlaceholder = () => (
  <div className='w-280'>
    <Select collection={modes}>
      <SelectInput placeholder='Select a filtering mode' />
      <SelectPositioner>
        <SelectContent>
          {modes.items.map(mode => (
            <SelectOption key={mode.value} item={mode}>
              <SelectOptionText>{mode.label}</SelectOptionText>
              <SelectOptionIndicator />
            </SelectOption>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Select>
  </div>
);

export const GenericPlaceholder = () => (
  <div className='w-280'>
    <Select collection={modes}>
      <SelectInput />
      <SelectPositioner>
        <SelectContent>
          {modes.items.map(mode => (
            <SelectOption key={mode.value} item={mode}>
              <SelectOptionText>{mode.label}</SelectOptionText>
              <SelectOptionIndicator />
            </SelectOption>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Select>
  </div>
);
