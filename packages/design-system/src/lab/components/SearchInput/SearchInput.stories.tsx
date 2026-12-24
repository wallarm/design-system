import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { fn } from 'storybook/test';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { SearchInput } from './index';

const DESCRIPTION = [
  'The lab SearchInput (lab InputGroup and Input, behaviors `InputClear`) above, the DS `SearchInput` story below.',
  'Same classes and look. The clear button keeps its place while hidden (`keepMounted="inert"`); a press calls `onClear()`, then `onChange` with an empty string, and puts focus back in the field. Escape in a filled field clears it too, like a native search field.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/SearchInput',
  component: SearchInput,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof SearchInput>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** Empty, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  // DS: Basic (from components/SearchInput/SearchInput.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchInput data-testid='search-input' value={value} onChange={setValue} />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.SearchInput value={dsValue} onChange={setDsValue} />
      </div>
    </DS.VStack>
  );
};

/** With a value, the clear button shows. */
export const WithValue: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('attacks');
  // DS: WithValue (from components/SearchInput/SearchInput.stories.tsx)
  const [dsValue, setDsValue] = useState('attacks');
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchInput data-testid='search-input' value={value} onChange={setValue} />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.SearchInput value={dsValue} onChange={setDsValue} onClear={fn()} />
      </div>
    </DS.VStack>
  );
};

/** Disabled: dimmed, the clear button hidden even with a value. */
export const Disabled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('locked query');
  // DS: Disabled (from components/SearchInput/SearchInput.stories.tsx)
  const [dsValue, setDsValue] = useState('locked query');
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchInput value={value} onChange={setValue} disabled />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.SearchInput value={dsValue} onChange={setDsValue} disabled />
      </div>
    </DS.VStack>
  );
};
