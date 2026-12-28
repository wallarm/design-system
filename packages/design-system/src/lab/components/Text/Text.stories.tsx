import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Text } from './index';

const DESCRIPTION = [
  'The lab Text above, the DS `Text` story below.',
  'The twin is the DS file re-exported (static typography, no Ark and no behavior), so markup, classes and props are the same by construction.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Text',
  component: Text,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Text>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** Size / leading in px, measured from the rendered component. */
const SIZES = [
  { size: 'xl', metrics: '18 / 28' },
  { size: 'lg', metrics: '16 / 24' },
  { size: 'md', metrics: '14 / 20' },
  { size: 'sm', metrics: '14 / 20' },
  { size: 'xs', metrics: '12 / 16' },
] as const;

/** The default step, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Text data-testid='lab-text'>Default body text</Text>
    </div>
    {/* DS: Basic (from components/Text/Text.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Text>Default body text</DS.Text>
    </div>
  </DS.VStack>
);

/** The size ramp, lab above and DS below. */
export const Sizes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24} align='start'>
        {SIZES.map(({ size, metrics }) => (
          <VStack key={size} gap={4} align='start'>
            <Text size='xs' color='secondary'>
              size=&apos;{size}&apos; · {metrics}
            </Text>
            <Text size={size} data-testid={`lab-size-${size}`}>
              The quick brown fox jumps over the lazy dog
            </Text>
          </VStack>
        ))}
      </VStack>
    </div>
    {/* DS: Sizes (from components/Text/Text.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={24} align='start'>
        {SIZES.map(({ size, metrics }) => (
          <DS.VStack key={size} gap={4} align='start'>
            <DS.Text size='xs' color='secondary'>
              size=&apos;{size}&apos; · {metrics}
            </DS.Text>
            <DS.Text size={size}>The quick brown fox jumps over the lazy dog</DS.Text>
          </DS.VStack>
        ))}
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** All four weights at one size, lab above and DS below. */
export const Weights: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start'>
        <Text size='lg' weight='light'>
          Light Weight Body Text
        </Text>
        <Text size='lg' weight='regular'>
          Regular Weight Body Text
        </Text>
        <Text size='lg' weight='medium'>
          Medium Weight Body Text
        </Text>
        <Text size='lg' weight='bold'>
          Bold Weight Body Text
        </Text>
      </VStack>
    </div>
    {/* DS: Weights (from components/Text/Text.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start'>
        <DS.Text size='lg' weight='light'>
          Light Weight Body Text
        </DS.Text>
        <DS.Text size='lg' weight='regular'>
          Regular Weight Body Text
        </DS.Text>
        <DS.Text size='lg' weight='medium'>
          Medium Weight Body Text
        </DS.Text>
        <DS.Text size='lg' weight='bold'>
          Bold Weight Body Text
        </DS.Text>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** The de-emphasis ladder, lab above and DS below. */
export const Colors: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start'>
        <Text color='primary'>Primary color text</Text>
        <Text color='primary-alt'>Primary alt color text</Text>
        <Text color='secondary'>Secondary color text</Text>
        <Text color='secondary-alt'>Secondary alt color text</Text>
        <Text color='tertiary-alt'>Tertiary alt color text</Text>
      </VStack>
    </div>
    {/* DS: Colors (from components/Text/Text.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start'>
        <DS.Text color='primary'>Primary color text</DS.Text>
        <DS.Text color='primary-alt'>Primary alt color text</DS.Text>
        <DS.Text color='secondary'>Secondary color text</DS.Text>
        <DS.Text color='secondary-alt'>Secondary alt color text</DS.Text>
        <DS.Text color='tertiary-alt'>Tertiary alt color text</DS.Text>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** `asChild` on a `span`, lab above and DS below. */
export const AsChild: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Text size='lg' weight='medium' asChild>
        <span data-testid='lab-as-child'>Custom Span Element with AsChild</span>
      </Text>
    </div>
    {/* DS: AsChild (from components/Text/Text.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Text size='lg' weight='medium' asChild>
        <span>Custom Span Element with AsChild</span>
      </DS.Text>
    </div>
  </DS.VStack>
);
