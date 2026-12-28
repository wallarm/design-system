import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

/** The default: a `circle` at `xl`, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Loader data-testid='loader' />
    </div>
    {/* DS: Basic (from components/Loader/Loader.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Loader />
    </div>
  </DS.VStack>
);

/** `circle` beside `sonner`, lab above and DS below. */
export const Types: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <Loader type='circle' data-testid='loader-circle' />
        <Loader type='sonner' data-testid='loader-sonner' />
      </HStack>
    </div>
    {/* DS: Types (from components/Loader/Loader.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack>
        <DS.Loader type='circle' />
        <DS.Loader type='sonner' />
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** `sm` to `3xl` for both types, lab above and DS below. */
export const Sizes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Sizes (from components/Loader/Loader.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <DS.HStack>
          <DS.Loader size='sm' />
          <DS.Loader size='md' />
          <DS.Loader size='lg' />
          <DS.Loader size='xl' />
          <DS.Loader size='2xl' />
          <DS.Loader size='3xl' />
        </DS.HStack>
        <DS.HStack>
          <DS.Loader type='sonner' size='sm' />
          <DS.Loader type='sonner' size='md' />
          <DS.Loader type='sonner' size='lg' />
          <DS.Loader type='sonner' size='xl' />
          <DS.Loader type='sonner' size='2xl' />
          <DS.Loader type='sonner' size='3xl' />
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** The icon colours for both types, lab above and DS below. */
export const Colors: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Colors (from components/Loader/Loader.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <DS.HStack>
          <DS.Loader color='primary' />
          <DS.Loader color='brand' />
          <DS.Loader color='danger' />
          <div className='flex gap-4 bg-slate-950'>
            <DS.Loader color='primary-alt' />
            <DS.Loader color='primary-alt-fixed' />
          </div>
        </DS.HStack>
        <DS.HStack>
          <DS.Loader type='sonner' color='primary' />
          <DS.Loader type='sonner' color='brand' />
          <DS.Loader type='sonner' color='danger' />
          <div className='flex gap-4 bg-slate-950'>
            <DS.Loader type='sonner' color='primary-alt' />
            <DS.Loader type='sonner' color='primary-alt-fixed' />
          </div>
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** With and without the track ring behind the circle, lab above and DS below. */
export const CircleBackground: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <Loader data-testid='loader-track' />
        <Loader background={false} data-testid='loader-no-track' />
      </HStack>
    </div>
    {/* DS: CircleBackground (from components/Loader/Loader.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack>
        <DS.Loader />
        <DS.Loader background={false} />
      </DS.HStack>
    </div>
  </DS.VStack>
);
