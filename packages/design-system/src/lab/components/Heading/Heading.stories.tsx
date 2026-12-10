import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Heading/Heading.stories';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { Heading } from './index';

const DESCRIPTION = [
  'The lab Heading above, the DS `Heading` story below.',
  'Heading has no Ark in it (a Radix `Slot` for `asChild`), so the twin is the DS component re-exported: the same markup, classes and props by construction.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Heading',
  component: Heading,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Heading>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

const SIZES = [
  { size: '7xl', metrics: '72 / 72' },
  { size: '6xl', metrics: '60 / 60' },
  { size: '5xl', metrics: '48 / 48' },
  { size: '4xl', metrics: '36 / 40' },
  { size: '3xl', metrics: '30 / 36' },
  { size: '2xl', metrics: '24 / 32' },
  { size: 'xl', metrics: '20 / 28' },
  { size: 'lg', metrics: '18 / 24' },
  { size: 'md', metrics: '16 / 24' },
  { size: 'sm', metrics: '14 / 20' },
] as const;

/** The default step, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Heading data-testid='heading'>Default Heading</Heading>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** The full ramp with its metrics. */
export const Sizes: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24} align='start'>
        {SIZES.map(({ size, metrics }) => (
          <VStack key={size} gap={4} align='start'>
            <Text size='xs' color='secondary'>
              size=&apos;{size}&apos; · {metrics}
            </Text>
            <Heading size={size}>The quick brown fox</Heading>
          </VStack>
        ))}
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Sizes />
    </div>
  </VStack>
);

/** The four weights. */
export const Weights: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start'>
        <Heading size='3xl' weight='light'>
          Light Weight Heading
        </Heading>
        <Heading size='3xl' weight='regular'>
          Regular Weight Heading
        </Heading>
        <Heading size='3xl' weight='medium'>
          Medium Weight Heading
        </Heading>
        <Heading size='3xl' weight='bold'>
          Bold Weight Heading
        </Heading>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Weights />
    </div>
  </VStack>
);

/** `asChild` moves the styling onto your own element. */
export const AsChild: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Heading size='4xl' weight='bold' asChild>
        <h2>Custom H2 Element with AsChild</h2>
      </Heading>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.AsChild />
    </div>
  </VStack>
);

/** `as` across the heading levels. */
export const PolymorphicElements: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start'>
        <Heading as='h1' size='4xl'>
          H1 Heading
        </Heading>
        <Heading as='h2' size='3xl'>
          H2 Heading
        </Heading>
        <Heading as='h3' size='2xl'>
          H3 Heading
        </Heading>
        <Heading as='h4' size='xl'>
          H4 Heading
        </Heading>
        <Heading as='h5' size='lg'>
          H5 Heading
        </Heading>
        <Heading as='h6' size='md'>
          H6 Heading
        </Heading>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.PolymorphicElements />
    </div>
  </VStack>
);

/** A heading rendered inline. */
export const AsSpan: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Text>
        This is a paragraph with{' '}
        <Heading as='span' size='lg' weight='bold'>
          inline heading text
        </Heading>{' '}
        using span element.
      </Text>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.AsSpan />
    </div>
  </VStack>
);

/** A heading with no document level. */
export const AsDiv: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Heading as='div' size='2xl' weight='medium'>
        This heading is rendered as a div element
      </Heading>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.AsDiv />
    </div>
  </VStack>
);
