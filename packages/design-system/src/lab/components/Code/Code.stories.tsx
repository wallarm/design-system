import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Code/Code.stories';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { Code, type CodeProps } from './index';

const DESCRIPTION = [
  'The lab Code above, the DS `Code` story below.',
  'The twin is the DS file re-exported (a styled `p`, `asChild` through Radix `Slot`, no Ark), so markup, classes and look are the same by construction.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Code',
  component: Code,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: {},
  argTypes: {
    size: { control: 'select', options: ['xs', 's', 'm', 'l'] },
    weight: { control: 'select', options: ['light', 'regular', 'medium', 'bold'] },
    asChild: { control: 'boolean' },
  },
} satisfies Meta<typeof Code>;

export default meta;

// The DS stories, rendered as components next to the lab version; the controls reach both.
const Ds = DsStories as unknown as Record<
  Exclude<keyof typeof DsStories, 'default'>,
  FC<CodeProps>
>;

const label = 'text-xs text-text-secondary mb-8';

/** An inline fragment in running text, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Code {...args} data-testid='code'>
        const example = 'code'
      </Code>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Basic {...args} />
    </div>
  </VStack>
);

const SIZES = [
  { size: 'xs', metrics: '10 / 12' },
  { size: 's', metrics: '12 / 16' },
  { size: 'm', metrics: '14 / 20' },
  { size: 'l', metrics: '16 / 20' },
] as const;

/** The ramp, size / leading in px. */
export const Sizes: StoryFn<typeof meta> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24} align='start'>
        {SIZES.map(({ size, metrics }) => (
          <VStack key={size} gap={4} align='start'>
            <Text size='xs' color='secondary'>
              size=&apos;{size}&apos; · {metrics}
            </Text>
            <Code {...args} size={size} data-testid={`code-${size}`}>
              console.log('hello world');
            </Code>
          </VStack>
        ))}
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Sizes {...args} />
    </div>
  </VStack>
);

/** Light, regular, medium and bold. */
export const Weights: StoryFn<typeof meta> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start'>
        <Code {...args} size='m' weight='light'>
          const light = 'Light weight code';
        </Code>
        <Code {...args} size='m' weight='regular'>
          const regular = 'Regular weight code';
        </Code>
        <Code {...args} size='m' weight='medium'>
          const medium = 'Medium weight code';
        </Code>
        <Code {...args} size='m' weight='bold'>
          const bold = 'Bold weight code';
        </Code>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Weights {...args} />
    </div>
  </VStack>
);

/** Primary and secondary. */
export const Colors: StoryFn<typeof meta> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start'>
        <Code {...args} color='primary'>
          const light = 'Primary color code';
        </Code>
        <Code {...args} color='secondary'>
          const regular = 'Secondary color code';
        </Code>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Colors {...args} />
    </div>
  </VStack>
);

/** Code that wraps, with the ramp's tight leading. */
export const Multiline: StoryFn<typeof meta> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Code {...args} size='m'>
        {`function example() {
  const message = 'Hello, World!';
  console.log(message);
  return message;
}`}
      </Code>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Multiline {...args} />
    </div>
  </VStack>
);

/** `italic` with any size and weight. */
export const Italic: StoryFn<typeof meta> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start'>
        <Code {...args} size='s' italic>
          {'// Italic small code comment'}
        </Code>
        <Code {...args} size='m' italic>
          {'// Italic medium code comment'}
        </Code>
        <Code {...args} size='l' italic>
          {'// Italic large code comment'}
        </Code>
        <Code {...args} size='s' weight='bold' italic>
          {'// Bold italic small'}
        </Code>
        <Code {...args} size='m' weight='bold' italic>
          {'// Bold italic medium'}
        </Code>
        <Code {...args} size='l' weight='bold' italic>
          {'// Bold italic large'}
        </Code>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Italic {...args} />
    </div>
  </VStack>
);

/** The styling on your own `code` element. */
export const AsChild: StoryFn<typeof meta> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Code {...args} size='m' weight='medium' asChild>
        <code data-testid='code'>{'<CustomCodeElement />'}</code>
      </Code>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.AsChild {...args} />
    </div>
  </VStack>
);
