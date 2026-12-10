import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Logo/Logo.stories';
import { HStack, VStack } from '../../../components/Stack';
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

// The DS stories, rendered as components next to the lab version; the controls reach both.
const Ds = DsStories as unknown as Record<
  Exclude<keyof typeof DsStories, 'default'>,
  FC<LogoProps>
>;

const label = 'text-xs text-text-secondary mb-8';
const sizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const;
const types = ['icon', 'wordmark', 'full'] as const;

/** Every knob live, lab above and DS below. */
export const Basic: StoryFn<LogoProps> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Logo {...args} data-testid='logo' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic {...args} />
    </div>
  </VStack>
);

Basic.args = { type: 'full', color: 'default', size: 'lg' };

/** The three forms at one height, lab above and DS below. */
export const Types: StoryFn<LogoProps> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={96} justify='between' fullWidth>
        {types.map(type => (
          <Logo key={type} {...args} type={type} data-testid={`logo-${type}`} />
        ))}
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Types {...args} />
    </div>
  </VStack>
);

Types.args = { size: 'xl', color: 'default' };

/** Each colour style on the surface it is for, lab above and DS below. */
export const Styles: StoryFn<LogoProps> = args => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Styles {...args} />
    </div>
  </VStack>
);

Styles.args = { size: 'xl' };

/** `xs` to `2xl` for each form, lab above and DS below. */
export const Sizes: StoryFn<LogoProps> = args => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Sizes {...args} />
    </div>
  </VStack>
);

Sizes.args = { color: 'default' };
