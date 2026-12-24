import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { WallyIcon, type WallyIconProps } from './index';

const DESCRIPTION = [
  'The lab WallyIcon above, the DS `WallyIcon` story below.',
  'The twin re-exports the DS component (a static `svg`, no Ark and no behavior), so markup, classes and look are the same code.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/WallyIcon',
  component: WallyIcon,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    variant: { control: 'select', options: ['simple', 'circle'] },
    size: { control: 'select', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
  },
} satisfies Meta<typeof WallyIcon>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

/** Wally at the defaults, lab above and DS below. */
export const Basic: StoryFn<WallyIconProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <WallyIcon {...args} data-testid='wally-icon' />
    </div>
    {/* DS: Basic (from components/WallyIcon/WallyIcon.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.WallyIcon {...args} />
    </div>
  </DS.VStack>
);

Basic.args = { variant: 'simple', size: 'md' };

/** The bare mark and the badge, lab above and DS below. */
export const Styles: StoryFn<WallyIconProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={32} justify='around' align='start'>
        <VStack gap={8} align='center'>
          <span className='sb-annotation'>simple</span>
          <WallyIcon {...args} variant='simple' data-testid='wally-icon-simple' />
        </VStack>
        <VStack gap={8} align='center'>
          <span className='sb-annotation'>circle</span>
          <WallyIcon {...args} variant='circle' data-testid='wally-icon-circle' />
        </VStack>
      </HStack>
    </div>
    {/* DS: Styles (from components/WallyIcon/WallyIcon.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={32} justify='around' align='start'>
        <DS.VStack gap={8} align='center'>
          <span className='sb-annotation'>simple</span>
          <DS.WallyIcon {...args} variant='simple' />
        </DS.VStack>
        <DS.VStack gap={8} align='center'>
          <span className='sb-annotation'>circle</span>
          <DS.WallyIcon {...args} variant='circle' />
        </DS.VStack>
      </DS.HStack>
    </div>
  </DS.VStack>
);

Styles.args = { size: 'xl' };

/** `xs` to `xl` in both variants, lab above and DS below. */
export const Sizes: StoryFn<WallyIconProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={48} justify='center' align='stretch'>
        <VStack gap={16} align='center'>
          {sizes.map(size => (
            <WallyIcon key={size} {...args} variant='simple' size={size} />
          ))}
        </VStack>
        <VStack gap={16} align='center'>
          {sizes.map(size => (
            <WallyIcon
              key={size}
              {...args}
              variant='circle'
              size={size}
              data-testid={`wally-icon-circle-${size}`}
            />
          ))}
        </VStack>
      </HStack>
    </div>
    {/* DS: Sizes (from components/WallyIcon/WallyIcon.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={48} justify='center' align='stretch'>
        <DS.VStack gap={16} align='center'>
          <DS.WallyIcon {...args} variant='simple' size='xs' />
          <DS.WallyIcon {...args} variant='simple' size='sm' />
          <DS.WallyIcon {...args} variant='simple' size='md' />
          <DS.WallyIcon {...args} variant='simple' size='lg' />
          <DS.WallyIcon {...args} variant='simple' size='xl' />
        </DS.VStack>
        <DS.VStack gap={16} align='center'>
          <DS.WallyIcon {...args} variant='circle' size='xs' />
          <DS.WallyIcon {...args} variant='circle' size='sm' />
          <DS.WallyIcon {...args} variant='circle' size='md' />
          <DS.WallyIcon {...args} variant='circle' size='lg' />
          <DS.WallyIcon {...args} variant='circle' size='xl' />
        </DS.VStack>
      </DS.HStack>
    </div>
  </DS.VStack>
);
