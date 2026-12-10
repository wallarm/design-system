import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Loader/Loader.stories';
import { HStack, VStack } from '../../../components/Stack';
import { Loader } from './index';

const DESCRIPTION = [
  'The lab Loader above, the DS `Loader` story below.',
  'The twin re-exports the DS component (an `animate-spin` svg, no Ark and no behavior), so markup, classes and look are the same code.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Loader',
  component: Loader,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Loader>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** The default: a `circle` at `xl`, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Loader data-testid='loader' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** `circle` beside `sonner`, lab above and DS below. */
export const Types: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <Loader type='circle' data-testid='loader-circle' />
        <Loader type='sonner' data-testid='loader-sonner' />
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Types />
    </div>
  </VStack>
);

/** `sm` to `3xl` for both types, lab above and DS below. */
export const Sizes: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <HStack>
          <Loader size='sm' />
          <Loader size='md' />
          <Loader size='lg' />
          <Loader size='xl' />
          <Loader size='2xl' />
          <Loader size='3xl' />
        </HStack>
        <HStack>
          <Loader type='sonner' size='sm' />
          <Loader type='sonner' size='md' />
          <Loader type='sonner' size='lg' />
          <Loader type='sonner' size='xl' />
          <Loader type='sonner' size='2xl' />
          <Loader type='sonner' size='3xl' />
        </HStack>
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Sizes />
    </div>
  </VStack>
);

/** The icon colours for both types, lab above and DS below. */
export const Colors: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <HStack>
          <Loader color='primary' />
          <Loader color='brand' />
          <Loader color='danger' />
          <div className='flex gap-4 bg-slate-950'>
            <Loader color='primary-alt' />
            <Loader color='primary-alt-fixed' />
          </div>
        </HStack>
        <HStack>
          <Loader type='sonner' color='primary' />
          <Loader type='sonner' color='brand' />
          <Loader type='sonner' color='danger' />
          <div className='flex gap-4 bg-slate-950'>
            <Loader type='sonner' color='primary-alt' />
            <Loader type='sonner' color='primary-alt-fixed' />
          </div>
        </HStack>
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Colors />
    </div>
  </VStack>
);

/** With and without the track ring behind the circle, lab above and DS below. */
export const CircleBackground: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <Loader data-testid='loader-track' />
        <Loader background={false} data-testid='loader-no-track' />
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.CircleBackground />
    </div>
  </VStack>
);
