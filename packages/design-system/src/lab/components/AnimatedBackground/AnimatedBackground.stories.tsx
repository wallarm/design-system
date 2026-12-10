import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/AnimatedBackground/AnimatedBackground.stories';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/Card';
import { AnimatedBackground } from './index';

const DESCRIPTION = [
  'The lab AnimatedBackground above, the DS `AnimatedBackground` story below.',
  'The twin re-exports the DS component (a canvas or a CSS mesh, no Ark and no behavior), so markup, classes and look are the same code.',
  'Each half is a screen-tall painted-contained box, so the game HUD (`fixed`) stays in its own half.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/AnimatedBackground',
  component: AnimatedBackground,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof AnimatedBackground>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'px-24 py-8 text-xs text-text-secondary';
// `contain: paint` makes the box the containing block of the fixed game HUD inside it.
const half = 'relative h-screen w-screen overflow-hidden [contain:paint]';

/** The default sweep across the dot grid, lab above and DS below. */
export const Pixel: StoryFn<typeof meta> = () => (
  <div>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={half}>
        <AnimatedBackground className='h-screen w-screen' data-testid='animated-background' />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className={half}>
        <Ds.Pixel />
      </div>
    </div>
  </div>
);

/** A card above the grid with `excludeCardSize` and `game` on, lab above and DS below. */
export const PixelWithCard: StoryFn<typeof meta> = () => (
  <div>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={half}>
        <AnimatedBackground
          className='h-screen w-screen'
          game
          excludeCardSize={{ width: 300, height: 200 }}
          data-testid='animated-background'
        >
          <Card className='w-[300px] h-[200px]'>
            <CardHeader>
              <CardTitle>Sign In</CardTitle>
            </CardHeader>
            <CardContent>
              <p className='text-sm text-text-secondary'>
                Decorative background renders behind interactive content.
              </p>
            </CardContent>
          </Card>
        </AnimatedBackground>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className={half}>
        <Ds.PixelWithCard />
      </div>
    </div>
  </div>
);

/** `variant='blur'`: the drifting mesh gradient, lab above and DS below. */
export const Blur: StoryFn<typeof meta> = () => (
  <div>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={half}>
        <AnimatedBackground
          variant='blur'
          className='h-screen w-screen'
          data-testid='animated-background'
        />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className={half}>
        <Ds.Blur />
      </div>
    </div>
  </div>
);

/** The mesh gradient with content over it, lab above and DS below. */
export const BlurWithCard: StoryFn<typeof meta> = () => (
  <div>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={half}>
        <AnimatedBackground
          variant='blur'
          className='h-screen w-screen'
          data-testid='animated-background'
        >
          <Card className='w-[300px] h-[200px]'>
            <CardHeader>
              <CardTitle>Wally Chat</CardTitle>
            </CardHeader>
            <CardContent>
              <p className='text-sm text-text-secondary'>
                Liquid gradient background renders behind chat content.
              </p>
            </CardContent>
          </Card>
        </AnimatedBackground>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className={half}>
        <Ds.BlurWithCard />
      </div>
    </div>
  </div>
);
