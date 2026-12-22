import type { ReactNode } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Country, type CountryCode, CountryFlag, CountryName, type CountryProps } from './index';

const DESCRIPTION = [
  'The lab Country (the name on the lab OverflowTooltip, the root and the flag the DS files) above, today’s `Country` below, in the same state.',
  'Look and behavior are meant to be the same: a flag cropped to a circle, a name that truncates with a tooltip, an unknown code printed as itself.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Country',
  component: Country,
  subcomponents: { CountryFlag, CountryName },
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { code: 'US', size: 'medium' },
  argTypes: {
    code: { control: 'text' },
    size: { control: 'select', options: ['small', 'medium'] },
  },
} satisfies Meta<typeof Country>;

export default meta;

type Story = StoryFn<typeof Country>;
const label = 'text-xs text-text-secondary mb-8';
const EXAMPLES: CountryCode[] = ['US', 'GB', 'DE', 'FR', 'JP', 'RU', 'CN', 'BR', 'AU', 'CA'];

/** Flag then name; `code` on the root reaches both through context. */
export const Basic: Story = args => {
  // DS: Basic (from components/Country/Country.stories.tsx) with code={args.code} size={args.size}

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Country code={args.code} size={args.size}>
          <CountryFlag />
          <CountryName />
        </Country>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Country code={args.code} size={args.size}>
          <DS.CountryFlag />
          <DS.CountryName />
        </DS.Country>
      </div>
    </VStack>
  );
};

/** `small` (16px flag, `xs` type) and `medium` (20px, `sm`). */
export const Sizes: Story = () => {
  // DS: Sizes (from components/Country/Country.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <HStack align='center' gap={16}>
          <Country code='US' size='small'>
            <CountryFlag />
            <CountryName />
          </Country>
          <Country code='US' size='medium'>
            <CountryFlag />
            <CountryName />
          </Country>
        </HStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.HStack align='center' gap={16}>
          <DS.Country code='US' size='small'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='US' size='medium'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
        </DS.HStack>
      </div>
    </VStack>
  );
};

/** The flag on its own. */
export const FlagOnly: Story = () => {
  // DS: FlagOnly (from components/Country/Country.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <HStack gap={8}>
          {EXAMPLES.slice(0, 5).map(code => (
            <Country key={code} code={code}>
              <CountryFlag />
            </Country>
          ))}
        </HStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.HStack gap={8}>
          <DS.Country code='US'>
            <DS.CountryFlag />
          </DS.Country>
          <DS.Country code='GB'>
            <DS.CountryFlag />
          </DS.Country>
          <DS.Country code='DE'>
            <DS.CountryFlag />
          </DS.Country>
          <DS.Country code='FR'>
            <DS.CountryFlag />
          </DS.Country>
          <DS.Country code='JP'>
            <DS.CountryFlag />
          </DS.Country>
        </DS.HStack>
      </div>
    </VStack>
  );
};

/** The name on its own. */
export const NameOnly: Story = () => {
  // DS: NameOnly (from components/Country/Country.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={4}>
          {EXAMPLES.slice(0, 3).map(code => (
            <Country key={code} code={code}>
              <CountryName />
            </Country>
          ))}
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={4}>
          <DS.Country code='US'>
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='GB'>
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='DE'>
            <DS.CountryName />
          </DS.Country>
        </DS.VStack>
      </div>
    </VStack>
  );
};

/** Ten countries: every flag cropped to the same circle. */
export const Examples: Story = () => {
  // DS: Examples (from components/Country/Country.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={8}>
          {EXAMPLES.map(code => (
            <Country key={code} code={code}>
              <CountryFlag />
              <CountryName />
            </Country>
          ))}
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={8}>
          <DS.Country code='US'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='GB'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='DE'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='FR'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='JP'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='RU'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='CN'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='BR'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='AU'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
          <DS.Country code='CA'>
            <DS.CountryFlag />
            <DS.CountryName />
          </DS.Country>
        </DS.VStack>
      </div>
    </VStack>
  );
};
