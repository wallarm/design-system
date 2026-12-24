import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Button } from '../Button';
import { WallySkeleton } from './index';

const DESCRIPTION = [
  'The lab WallySkeleton above, the DS `WallySkeleton` story below.',
  'The twin is the DS file with the Chat parts imported by file, so the Chat index (and the Ark Tooltip behind ChatTrigger) stays out; markup, classes and look are the same.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/WallySkeleton',
  component: WallySkeleton,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof WallySkeleton>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** The loading panel at 480 px, lab above and DS below. */
export const Default: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-640 w-480 max-w-full'>
        <WallySkeleton data-testid='wally-loading' />
      </div>
    </div>
    {/* DS: Default (from components/WallySkeleton/WallySkeleton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-640 w-480 max-w-full'>
        <DS.WallySkeleton data-testid='wally-loading' />
      </div>
    </div>
  </DS.VStack>
);

/** The loading panel at 320 px, lab above and DS below. */
export const Narrow: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-640 w-320 max-w-full'>
        <WallySkeleton data-testid='wally-loading' />
      </div>
    </div>
    {/* DS: Narrow (from components/WallySkeleton/WallySkeleton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-640 w-320 max-w-full'>
        <DS.WallySkeleton data-testid='wally-loading' />
      </div>
    </div>
  </DS.VStack>
);

/** Continue loading remounts the skeleton; the image stays the same. Lab above, DS below. */
export const Handoff: StoryFn<typeof meta> = () => {
  const [stage, setStage] = useState(0);
  const handleNext = () => setStage(current => current + 1);
  // DS: Handoff (from components/WallySkeleton/WallySkeleton.stories.tsx)
  const [dsStage, setDsStage] = useState(0);
  const handleDsStage = () => setDsStage(current => current + 1);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex flex-col gap-12'>
          <Button data-testid='next-stage' onClick={handleNext}>
            Continue loading
          </Button>
          <div className='h-640 w-480 max-w-full'>
            <WallySkeleton key={stage} data-testid='wally-loading' />
          </div>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex flex-col gap-12'>
          <DS.Button data-testid='next-stage' onClick={handleDsStage}>
            Continue loading
          </DS.Button>
          <div className='h-640 w-480 max-w-full'>
            <DS.WallySkeleton key={dsStage} data-testid='wally-loading' />
          </div>
        </div>
      </div>
    </DS.VStack>
  );
};
