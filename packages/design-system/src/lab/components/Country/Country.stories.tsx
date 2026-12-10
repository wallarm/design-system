import type { FC, ReactNode } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Country/Country.stories';
import { HStack, VStack } from '../../../components/Stack';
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

const Ds = DsStories as unknown as Record<'FlagOnly' | 'NameOnly' | 'Sizes' | 'Examples', FC> & {
  Basic: FC<Pick<CountryProps, 'code' | 'size'>>;
};
const label = 'text-xs text-text-secondary mb-8';

const side = (lab: ReactNode, ds: ReactNode) => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      {lab}
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      {ds}
    </div>
  </VStack>
);

const EXAMPLES: CountryCode[] = ['US', 'GB', 'DE', 'FR', 'JP', 'RU', 'CN', 'BR', 'AU', 'CA'];

/** Flag then name; `code` on the root reaches both through context. */
export const Basic: Story = args =>
  side(
    <Country code={args.code} size={args.size}>
      <CountryFlag />
      <CountryName />
    </Country>,
    <Ds.Basic code={args.code} size={args.size} />,
  );

/** `small` (16px flag, `xs` type) and `medium` (20px, `sm`). */
export const Sizes: Story = () =>
  side(
    <HStack align='center' gap={16}>
      <Country code='US' size='small'>
        <CountryFlag />
        <CountryName />
      </Country>
      <Country code='US' size='medium'>
        <CountryFlag />
        <CountryName />
      </Country>
    </HStack>,
    <Ds.Sizes />,
  );

/** The flag on its own. */
export const FlagOnly: Story = () =>
  side(
    <HStack gap={8}>
      {EXAMPLES.slice(0, 5).map(code => (
        <Country key={code} code={code}>
          <CountryFlag />
        </Country>
      ))}
    </HStack>,
    <Ds.FlagOnly />,
  );

/** The name on its own. */
export const NameOnly: Story = () =>
  side(
    <VStack gap={4}>
      {EXAMPLES.slice(0, 3).map(code => (
        <Country key={code} code={code}>
          <CountryName />
        </Country>
      ))}
    </VStack>,
    <Ds.NameOnly />,
  );

/** Ten countries: every flag cropped to the same circle. */
export const Examples: Story = () =>
  side(
    <VStack gap={8}>
      {EXAMPLES.map(code => (
        <Country key={code} code={code}>
          <CountryFlag />
          <CountryName />
        </Country>
      ))}
    </VStack>,
    <Ds.Examples />,
  );
