// Do / Don't instances for the docs site (FilterDropdown.guide.md). Not stories and not published.
import { createListCollection } from '@ark-ui/react/collection';

import { HStack } from '../Stack';
import { FilterDropdown } from './FilterDropdown';
import { FilterDropdownAllOption } from './FilterDropdownAllOption';
import { FilterDropdownContent } from './FilterDropdownContent';
import { FilterDropdownOption } from './FilterDropdownOption';
import { FilterDropdownTrigger } from './FilterDropdownTrigger';

const environments = [
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'development', label: 'Development' },
];

const types = [
  { value: 'lua', label: 'Lua' },
  { value: 'wasm', label: 'WASM' },
  { value: 'plugin', label: 'Plugin' },
];

export const NamedAll = () => (
  <HStack>
    <FilterDropdown
      label='Environment'
      allLabel='All environments'
      collection={createListCollection({ items: environments })}
    >
      <FilterDropdownTrigger />
      <FilterDropdownContent>
        <FilterDropdownAllOption />
        {environments.map(item => (
          <FilterDropdownOption key={item.value} item={item} />
        ))}
      </FilterDropdownContent>
    </FilterDropdown>
    <FilterDropdown
      label='Type'
      allLabel='All types'
      collection={createListCollection({ items: types })}
    >
      <FilterDropdownTrigger />
      <FilterDropdownContent>
        <FilterDropdownAllOption />
        {types.map(item => (
          <FilterDropdownOption key={item.value} item={item} />
        ))}
      </FilterDropdownContent>
    </FilterDropdown>
  </HStack>
);

export const BareAll = () => (
  <HStack>
    <FilterDropdown label='Environment' collection={createListCollection({ items: environments })}>
      <FilterDropdownTrigger />
      <FilterDropdownContent>
        <FilterDropdownAllOption />
        {environments.map(item => (
          <FilterDropdownOption key={item.value} item={item} />
        ))}
      </FilterDropdownContent>
    </FilterDropdown>
    <FilterDropdown label='Type' collection={createListCollection({ items: types })}>
      <FilterDropdownTrigger />
      <FilterDropdownContent>
        <FilterDropdownAllOption />
        {types.map(item => (
          <FilterDropdownOption key={item.value} item={item} />
        ))}
      </FilterDropdownContent>
    </FilterDropdown>
  </HStack>
);
