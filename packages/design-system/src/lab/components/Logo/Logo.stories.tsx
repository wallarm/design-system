import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Logo, type LogoProps } from './index';

const DESCRIPTION = [
  'The lab Logo above, the DS `Logo` story below.',
  'The twin re-exports the DS component (a static `svg`, no Ark and no behavior), so markup, classes and look are the same code.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Logo',
  component: Logo,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    type: { control: 'select', options: ['icon', 'wordmark', 'full'] },
    color: { control: 'select', options: ['default', 'white', 'full-white'] },
    size: { control: 'select', options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] },
  },
} satisfies Meta<typeof Logo>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';
const sizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const;
const types = ['icon', 'wordmark', 'full'] as const;

/** Every knob live, lab above and DS below. */
export const Basic: StoryFn<LogoProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Logo {...args} data-testid='logo' />
    </div>
    {/* DS: Basic (from components/Logo/Logo.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Logo {...args} />
    </div>
  </DS.VStack>
);

Basic.args = { type: 'full', color: 'default', size: 'lg' };

/** The three forms at one height, lab above and DS below. */
export const Types: StoryFn<LogoProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={96} justify='between' fullWidth>
        {types.map(type => (
          <Logo key={type} {...args} type={type} data-testid={`logo-${type}`} />
        ))}
      </HStack>
    </div>
    {/* DS: Types (from components/Logo/Logo.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={96} justify='between' fullWidth>
        <DS.Logo {...args} type='icon' />
        <DS.Logo {...args} type='wordmark' />
        <DS.Logo {...args} type='full' />
      </DS.HStack>
    </div>
  </DS.VStack>
);

Types.args = { size: 'xl', color: 'default' };

/** Each colour style on the surface it is for, lab above and DS below. */
export const Styles: StoryFn<LogoProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16}>
        <div className='rounded-8 px-16 py-8'>
          <HStack gap={96} justify='between' fullWidth>
            {types.map(type => (
              <Logo key={type} {...args} type={type} color='default' />
            ))}
          </HStack>
        </div>
        <div className='rounded-8 bg-slate-900 px-16 py-8'>
          <HStack gap={96} justify='between' fullWidth>
            {types.map(type => (
              <Logo key={type} {...args} type={type} color='white' />
            ))}
          </HStack>
        </div>
        <div className='rounded-8 bg-slate-900 px-16 py-8'>
          <HStack gap={96} justify='between' fullWidth>
            {types.map(type => (
              <Logo key={type} {...args} type={type} color='full-white' />
            ))}
          </HStack>
        </div>
      </VStack>
    </div>
    {/* DS: Styles (from components/Logo/Logo.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16}>
        <div className='rounded-8 px-16 py-8'>
          <DS.HStack gap={96} justify='between' fullWidth>
            <DS.Logo {...args} type='icon' color='default' />
            <DS.Logo {...args} type='wordmark' color='default' />
            <DS.Logo {...args} type='full' color='default' />
          </DS.HStack>
        </div>
        <div className='rounded-8 bg-slate-900 px-16 py-8'>
          <DS.HStack gap={96} justify='between' fullWidth>
            <DS.Logo {...args} type='icon' color='white' />
            <DS.Logo {...args} type='wordmark' color='white' />
            <DS.Logo {...args} type='full' color='white' />
          </DS.HStack>
        </div>
        <div className='rounded-8 bg-slate-900 px-16 py-8'>
          <DS.HStack gap={96} justify='between' fullWidth>
            <DS.Logo {...args} type='icon' color='full-white' />
            <DS.Logo {...args} type='wordmark' color='full-white' />
            <DS.Logo {...args} type='full' color='full-white' />
          </DS.HStack>
        </div>
      </DS.VStack>
    </div>
  </DS.VStack>
);

Styles.args = { size: 'xl' };

/** `xs` to `2xl` for each form, lab above and DS below. */
export const Sizes: StoryFn<LogoProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={96} justify='between' fullWidth>
        {types.map(type => (
          <VStack key={type} gap={16} align='start'>
            {sizes.map(size => (
              <Logo key={size} {...args} type={type} size={size} />
            ))}
          </VStack>
        ))}
      </HStack>
    </div>
    {/* DS: Sizes (from components/Logo/Logo.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={96} justify='between' fullWidth>
        <DS.VStack gap={16} align='start'>
          <DS.Logo {...args} type='icon' size='xs' />
          <DS.Logo {...args} type='icon' size='sm' />
          <DS.Logo {...args} type='icon' size='md' />
          <DS.Logo {...args} type='icon' size='lg' />
          <DS.Logo {...args} type='icon' size='xl' />
          <DS.Logo {...args} type='icon' size='2xl' />
        </DS.VStack>
        <DS.VStack gap={16} align='start'>
          <DS.Logo {...args} type='wordmark' size='xs' />
          <DS.Logo {...args} type='wordmark' size='sm' />
          <DS.Logo {...args} type='wordmark' size='md' />
          <DS.Logo {...args} type='wordmark' size='lg' />
          <DS.Logo {...args} type='wordmark' size='xl' />
          <DS.Logo {...args} type='wordmark' size='2xl' />
        </DS.VStack>
        <DS.VStack gap={16} align='start'>
          <DS.Logo {...args} type='full' size='xs' />
          <DS.Logo {...args} type='full' size='sm' />
          <DS.Logo {...args} type='full' size='md' />
          <DS.Logo {...args} type='full' size='lg' />
          <DS.Logo {...args} type='full' size='xl' />
          <DS.Logo {...args} type='full' size='2xl' />
        </DS.VStack>
      </DS.HStack>
    </div>
  </DS.VStack>
);

Sizes.args = { color: 'default' };
