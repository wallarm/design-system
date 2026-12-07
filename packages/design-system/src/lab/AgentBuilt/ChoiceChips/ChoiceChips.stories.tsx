import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { ChoiceChips, ChoiceChipsChip, ChoiceChipsClear, ChoiceChipsCount } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/ChoiceChips',
  component: ChoiceChips,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Filter chips: toggle buttons where any set can be on, with a count in each chip and a Clear button that shows while something is selected. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own (an APG toolbar). One tab stop; arrows, Home and End move over the chips and Clear, Space and Enter toggle. `onValueChange(value, details)` reports each change with `item-press` or `clear-press`.',
      },
    },
  },
} satisfies Meta<typeof ChoiceChips>;

export default meta;

const SEVERITIES = [
  { id: 'high', label: 'High', count: 12 },
  { id: 'medium', label: 'Medium', count: 4 },
  { id: 'low', label: 'Low', count: 0 },
];

/** Use to filter a list by a few known values, such as attacks by severity, with the hit count in each chip. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['high']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className='flex flex-col gap-8'>
      <ChoiceChips
        aria-label='Severity'
        value={value}
        onValueChange={handleValueChange}
        data-testid='choice-chips'
      >
        {SEVERITIES.map(item => (
          <ChoiceChipsChip key={item.id} value={item.id}>
            {item.label}
            <ChoiceChipsCount>{item.count}</ChoiceChipsCount>
          </ChoiceChipsChip>
        ))}
        <ChoiceChipsClear />
      </ChoiceChips>
      <p className='text-sm text-text-secondary' data-testid='choice-chips--value'>
        Showing: {value.length ? value.join(', ') : 'all severities'}
      </p>
    </div>
  );
};

/** With nothing selected, Clear is not rendered and the chips are the only stops for the arrows. */
export const NothingSelected: StoryFn<typeof meta> = () => (
  <ChoiceChips aria-label='Protocol' data-testid='choice-chips'>
    <ChoiceChipsChip value='rest'>REST</ChoiceChipsChip>
    <ChoiceChipsChip value='graphql'>GraphQL</ChoiceChipsChip>
    <ChoiceChipsChip value='grpc'>gRPC</ChoiceChipsChip>
    <ChoiceChipsClear />
  </ChoiceChips>
);

/** Several chips on at once; the chips wrap onto new lines when the row runs out of room. */
export const ManySelected: StoryFn<typeof meta> = () => (
  <div className='max-w-360'>
    <ChoiceChips
      aria-label='Attack type'
      defaultValue={['sqli', 'xss', 'rce']}
      data-testid='choice-chips'
    >
      <ChoiceChipsChip value='sqli'>SQL injection</ChoiceChipsChip>
      <ChoiceChipsChip value='xss'>XSS</ChoiceChipsChip>
      <ChoiceChipsChip value='rce'>RCE</ChoiceChipsChip>
      <ChoiceChipsChip value='ssrf'>SSRF</ChoiceChipsChip>
      <ChoiceChipsChip value='bola'>BOLA</ChoiceChipsChip>
      <ChoiceChipsChip value='brute'>Brute force</ChoiceChipsChip>
      <ChoiceChipsClear>Clear all</ChoiceChipsClear>
    </ChoiceChips>
  </div>
);

/** In right to left, the chips start on the right and ArrowLeft moves forward. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl'>
    <ChoiceChips aria-label='Severity' defaultValue={['medium']} data-testid='choice-chips'>
      {SEVERITIES.map(item => (
        <ChoiceChipsChip key={item.id} value={item.id}>
          {item.label}
          <ChoiceChipsCount>{item.count}</ChoiceChipsCount>
        </ChoiceChipsChip>
      ))}
      <ChoiceChipsClear />
    </ChoiceChips>
  </div>
);
