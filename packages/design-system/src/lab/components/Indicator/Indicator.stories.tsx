import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Indicator } from './index';

const colors = ['info', 'brand', 'danger', 'warning', 'success', 'ai'] as const;

const DESCRIPTION = [
  'The lab Indicator above, the DS `Indicator` story below.',
  'The twin re-exports the DS component (a styled `span`, no Ark and no behavior), so markup, classes and look are the same code.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Indicator',
  component: Indicator,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    size: { control: 'select', options: ['sm', 'md'] },
    color: { control: 'select', options: colors },
  },
} satisfies Meta<typeof Indicator>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** The default dot, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = ({ ...args }) => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Indicator {...args} data-testid='lab-indicator' />
    </div>
    {/* DS: Basic (from components/Indicator/Indicator.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Indicator />
    </div>
  </DS.VStack>
);

/** Both sizes against every colour, lab above and DS below. */
export const AllVariants: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16} align='start'>
        <HStack gap={24} align='center'>
          <span className='sb-annotation w-32 text-center'>sm</span>
          <span className='sb-annotation w-32 text-center'>md</span>
        </HStack>
        {colors.map(color => (
          <HStack key={color} gap={24} align='center'>
            <div className='flex w-32 justify-center'>
              <Indicator size='sm' color={color} />
            </div>
            <div className='flex w-32 justify-center'>
              <Indicator size='md' color={color} />
            </div>
            <span className='sb-annotation'>{color}</span>
          </HStack>
        ))}
      </VStack>
    </div>
    {/* DS: AllVariants (from components/Indicator/Indicator.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16} align='start'>
        <DS.HStack gap={24} align='center'>
          <span className='sb-annotation w-32 text-center'>sm</span>
          <span className='sb-annotation w-32 text-center'>md</span>
        </DS.HStack>
        {colors.map(color => (
          <DS.HStack key={color} gap={24} align='center'>
            <div className='flex w-32 justify-center'>
              <DS.Indicator size='sm' color={color} />
            </div>
            <div className='flex w-32 justify-center'>
              <DS.Indicator size='md' color={color} />
            </div>
            <span className='sb-annotation'>{color}</span>
          </DS.HStack>
        ))}
      </DS.VStack>
    </div>
  </DS.VStack>
);
