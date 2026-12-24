import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

/** An inline fragment in running text, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Code {...args} data-testid='code'>
        const example = 'code'
      </Code>
    </div>
    {/* DS: Basic (from components/Code/Code.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Code {...args}>const example = 'code'</DS.Code>
    </div>
  </DS.VStack>
);

const SIZES = [
  { size: 'xs', metrics: '10 / 12' },
  { size: 's', metrics: '12 / 16' },
  { size: 'm', metrics: '14 / 20' },
  { size: 'l', metrics: '16 / 20' },
] as const;

/** The ramp, size / leading in px. */
export const Sizes: StoryFn<typeof meta> = args => (
  <DS.VStack gap={32}>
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
    {/* DS: Sizes (from components/Code/Code.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={24} align='start'>
        {SIZES.map(({ size, metrics }) => (
          <DS.VStack key={size} gap={4} align='start'>
            <DS.Text size='xs' color='secondary'>
              size=&apos;{size}&apos; · {metrics}
            </DS.Text>
            <DS.Code {...args} size={size}>
              console.log('hello world');
            </DS.Code>
          </DS.VStack>
        ))}
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Light, regular, medium and bold. */
export const Weights: StoryFn<typeof meta> = args => (
  <DS.VStack gap={32}>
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
    {/* DS: Weights (from components/Code/Code.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start'>
        <DS.Code {...args} size='m' weight='light'>
          const light = 'Light weight code';
        </DS.Code>
        <DS.Code {...args} size='m' weight='regular'>
          const regular = 'Regular weight code';
        </DS.Code>
        <DS.Code {...args} size='m' weight='medium'>
          const medium = 'Medium weight code';
        </DS.Code>
        <DS.Code {...args} size='m' weight='bold'>
          const bold = 'Bold weight code';
        </DS.Code>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Primary and secondary. */
export const Colors: StoryFn<typeof meta> = args => (
  <DS.VStack gap={32}>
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
    {/* DS: Colors (from components/Code/Code.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start'>
        <DS.Code {...args} color='primary'>
          const light = 'Primary color code';
        </DS.Code>
        <DS.Code {...args} color='secondary'>
          const regular = 'Secondary color code';
        </DS.Code>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Code that wraps, with the ramp's tight leading. */
export const Multiline: StoryFn<typeof meta> = args => (
  <DS.VStack gap={32}>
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
    {/* DS: Multiline (from components/Code/Code.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Code {...args} size='m'>
        {`function example() {
  const message = 'Hello, World!';
  console.log(message);
  return message;
}`}
      </DS.Code>
    </div>
  </DS.VStack>
);

/** `italic` with any size and weight. */
export const Italic: StoryFn<typeof meta> = args => (
  <DS.VStack gap={32}>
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
    {/* DS: Italic (from components/Code/Code.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start'>
        <DS.Code {...args} size='s' italic>
          {'// Italic small code comment'}
        </DS.Code>
        <DS.Code {...args} size='m' italic>
          {'// Italic medium code comment'}
        </DS.Code>
        <DS.Code {...args} size='l' italic>
          {'// Italic large code comment'}
        </DS.Code>
        <DS.Code {...args} size='s' weight='bold' italic>
          {'// Bold italic small'}
        </DS.Code>
        <DS.Code {...args} size='m' weight='bold' italic>
          {'// Bold italic medium'}
        </DS.Code>
        <DS.Code {...args} size='l' weight='bold' italic>
          {'// Bold italic large'}
        </DS.Code>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** The styling on your own `code` element. */
export const AsChild: StoryFn<typeof meta> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Code {...args} size='m' weight='medium' asChild>
        <code data-testid='code'>{'<CustomCodeElement />'}</code>
      </Code>
    </div>
    {/* DS: AsChild (from components/Code/Code.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Code {...args} size='m' weight='medium' asChild>
        <code>{'<CustomCodeElement />'}</code>
      </DS.Code>
    </div>
  </DS.VStack>
);
