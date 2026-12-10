import { type FC, useEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { SplashScreen as DsSplashScreen } from '../../../components/SplashScreen';
import * as DsStories from '../../../components/SplashScreen/SplashScreen.stories';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { AnimatedBackground } from '../AnimatedBackground';
import { Button } from '../Button';
import { Input } from '../Input';
import { SplashScreen } from './index';

const DESCRIPTION = [
  'The lab SplashScreen above, the DS `SplashScreen` story below.',
  'The DS phases, classes, measuring and markup (imported); only the indeterminate bar is the lab Progress, on the behaviors `progress` primitive, with the DS markup (`role=progressbar` named "loading...").',
  'The full-screen stories (`ShrinkToCard`, `MeasuredHeight`) show the lab version alone, as the DS ones do it (two seconds of splash over the `AnimatedBackground`, then the card); their DS versions are under Loading/SplashScreen.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/SplashScreen',
  component: SplashScreen,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof SplashScreen>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
const card = { width: 480, height: 600, borderRadius: 12 };
const measured = { width: 480, borderRadius: 12 };

/** The splash as it looks while the app boots, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='center'>
    <div data-testid='lab' className='flex h-200 w-400 flex-col'>
      <p className={label}>Lab</p>
      <SplashScreen data-testid='splash' />
    </div>
    <div data-testid='ark' className='flex h-200 w-400 flex-col'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** Flipping `visible` fades the splash out and unmounts it; both versions follow one switch. */
export const Toggle: StoryFn<typeof meta> = () => {
  const [visible, setVisible] = useState(true);
  const handleToggle = () => setVisible(shown => !shown);
  return (
    <VStack align='center'>
      <div data-testid='lab' className='flex h-200 w-400 items-center justify-center'>
        <SplashScreen visible={visible} data-testid='splash' />
      </div>
      <div data-testid='ark' className='flex h-200 w-400 items-center justify-center'>
        <DsSplashScreen visible={visible} />
      </div>
      <Button type='button' onClick={handleToggle} data-testid='splash-toggle'>
        {visible ? 'Hide' : 'Show'}
      </Button>
    </VStack>
  );
};

/** Shows for two seconds, then morphs into a card and reveals its children. Lab only (full screen). */
export const ShrinkToCard: StoryFn<typeof meta> = () => {
  const [visible, setVisible] = useState(true);
  // As in the DS story: the splash hides two seconds after it shows.
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, [visible]);
  const handleReplay = () => setVisible(true);
  return (
    <div className='relative h-screen w-screen'>
      <AnimatedBackground />
      <div className='absolute inset-0 flex items-center justify-center'>
        <SplashScreen
          visible={visible}
          shrinkTarget={card}
          className='bg-bg-page-bg shadow-lg'
          data-testid='splash'
        >
          <div className='flex h-full flex-col items-center justify-center gap-4 p-8'>
            <h2 className='text-lg font-semibold text-text-primary'>Welcome</h2>
            <p className='text-center text-sm text-text-secondary'>
              Content revealed after splash animation.
            </p>
            <Button type='button' onClick={handleReplay}>
              Replay
            </Button>
          </div>
        </SplashScreen>
      </div>
    </div>
  );
};

ShrinkToCard.parameters = { layout: 'fullscreen' };

/** It measures its content height when `shrinkTarget.height` is left out. Lab only (full screen). */
export const MeasuredHeight: StoryFn<typeof meta> = () => {
  const [visible, setVisible] = useState(true);
  // As in the DS story: the splash hides two seconds after it shows.
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, [visible]);
  const handleSignIn = () => setVisible(true);
  return (
    <div className='relative h-screen w-screen'>
      <AnimatedBackground />
      <div className='absolute inset-0 flex items-center justify-center'>
        <SplashScreen
          visible={visible}
          shrinkTarget={measured}
          className='bg-bg-page-bg shadow-lg'
          data-testid='splash'
        >
          <div className='flex h-full w-full flex-col items-center justify-center gap-16 p-24'>
            <Text size='xl'>Sign In</Text>
            <div className='flex w-full flex-col gap-12'>
              <Input placeholder='Email' />
              <Input placeholder='Password' type='password' />
            </div>
            <Button variant='primary' color='brand' className='w-full' onClick={handleSignIn}>
              Sign In
            </Button>
          </div>
        </SplashScreen>
      </div>
    </div>
  );
};

MeasuredHeight.parameters = { layout: 'fullscreen' };
