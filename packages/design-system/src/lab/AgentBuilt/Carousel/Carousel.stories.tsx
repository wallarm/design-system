import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  Carousel,
  CarouselIndicator,
  CarouselIndicators,
  CarouselNext,
  CarouselPrevious,
  CarouselRotation,
  CarouselSlide,
  CarouselViewport,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/Carousel',
  component: Carousel,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'An APG carousel: slides with previous and next buttons, a row of dots and, with `autoplay`, a rotation button. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own. Previous and next wrap around; autoplay pauses while the carousel is hovered or focused, and slide changes are announced only while rotation is off.',
      },
    },
  },
} satisfies Meta<typeof Carousel>;

export default meta;

const TIPS = [
  {
    value: 'rules',
    title: 'Tune your rules',
    text: 'Mitigation controls block attacks before they reach the API.',
  },
  {
    value: 'nodes',
    title: 'Check your nodes',
    text: 'A node that stopped sending stats shows up in red on the Nodes page.',
  },
  {
    value: 'triggers',
    title: 'Set up triggers',
    text: 'Triggers notify you when an attack count crosses a threshold.',
  },
];

/** Use for a few highlights the user may page through, such as onboarding tips. */
export const Basic: StoryFn<typeof meta> = () => (
  <Carousel aria-label='Getting started' data-testid='carousel' className='max-w-[560px]'>
    <CarouselPrevious />
    <CarouselViewport>
      {TIPS.map((tip, at) => (
        <CarouselSlide key={tip.value} value={tip.value} aria-label={`${at + 1} of ${TIPS.length}`}>
          <h3 className='text-base font-medium'>{tip.title}</h3>
          <p className='text-sm text-text-secondary'>{tip.text}</p>
        </CarouselSlide>
      ))}
    </CarouselViewport>
    <CarouselNext />
    <CarouselIndicators>
      {TIPS.map(tip => (
        <CarouselIndicator key={tip.value} value={tip.value} aria-label={`Show ${tip.title}`} />
      ))}
    </CarouselIndicators>
  </Carousel>
);

/** `autoplay` moves on every `interval` ms. The rotation button stops it; hover and focus pause it. */
export const Autoplay: StoryFn<typeof meta> = () => (
  <Carousel
    aria-label='Highlights'
    autoplay
    interval={3000}
    data-testid='carousel'
    className='max-w-[560px]'
  >
    <CarouselPrevious />
    <CarouselViewport>
      {TIPS.map((tip, at) => (
        <CarouselSlide key={tip.value} value={tip.value} aria-label={`${at + 1} of ${TIPS.length}`}>
          <h3 className='text-base font-medium'>{tip.title}</h3>
          <p className='text-sm text-text-secondary'>{tip.text}</p>
        </CarouselSlide>
      ))}
    </CarouselViewport>
    <CarouselNext />
    <CarouselIndicators>
      {TIPS.map(tip => (
        <CarouselIndicator key={tip.value} value={tip.value} aria-label={`Show ${tip.title}`} />
      ))}
    </CarouselIndicators>
    <CarouselRotation />
  </Carousel>
);

/** Controlled: `value` and `onValueChange` keep the shown slide outside. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('nodes');
  const handleValueChange = (next: string) => setValue(next);
  return (
    <div className='flex max-w-[560px] flex-col gap-12'>
      <Carousel
        aria-label='Tips'
        value={value}
        onValueChange={handleValueChange}
        data-testid='carousel'
      >
        <CarouselPrevious />
        <CarouselViewport>
          {TIPS.map((tip, at) => (
            <CarouselSlide
              key={tip.value}
              value={tip.value}
              aria-label={`${at + 1} of ${TIPS.length}`}
            >
              <h3 className='text-base font-medium'>{tip.title}</h3>
              <p className='text-sm text-text-secondary'>{tip.text}</p>
            </CarouselSlide>
          ))}
        </CarouselViewport>
        <CarouselNext />
        <CarouselIndicators>
          {TIPS.map(tip => (
            <CarouselIndicator key={tip.value} value={tip.value} aria-label={`Show ${tip.title}`} />
          ))}
        </CarouselIndicators>
      </Carousel>
      <p className='text-sm text-text-secondary' data-testid='carousel--state'>
        Shown: {value}
      </p>
    </div>
  );
};
