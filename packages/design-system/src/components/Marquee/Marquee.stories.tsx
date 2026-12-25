import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { integrations } from './fixtures';
import { Marquee, MarqueeContent, MarqueeItem, MarqueeToggle } from './index';

const meta = {
  title: 'Data Display/Marquee',
  component: Marquee,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'For short, non-critical decorative content. Include a toggle beside other content. Items render up to 32 times: keep them light and stateless. Explicit child id, data-testid and data-analytics-id attributes repeat in inert copies; scope tests to the real --list. A decorative aria-hidden band must contain no focusable children.',
      },
    },
  },
} satisfies Meta<typeof Marquee>;
export default meta;
/** Pause or play a band of short integration names. */
export const Basic: StoryFn<typeof meta> = () => (
  <Marquee aria-label='Supported integrations' className='w-384' data-testid='marquee'>
    <MarqueeContent>
      {integrations.map(name => (
        <MarqueeItem key={name} className='rounded-8 border border-border-primary p-16'>
          {name}
        </MarqueeItem>
      ))}
    </MarqueeContent>
    <MarqueeToggle data-analytics-id='integrations-motion' />
  </Marquee>
);
/** The same gap separates items and the ends of the loop. */
export const Gaps: StoryFn<typeof meta> = () => (
  <div className='space-y-24'>
    {(['sm', 'md', 'lg'] satisfies Array<'sm' | 'md' | 'lg'>).map(gap => (
      <Marquee
        key={gap}
        gap={gap}
        paused
        aria-label={`${gap} spacing`}
        className='w-384'
        data-testid={gap}
      >
        <MarqueeContent>
          {integrations.map(name => (
            <MarqueeItem key={name} className='rounded-8 border border-border-primary p-16'>
              {name}
            </MarqueeItem>
          ))}
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>
    ))}
  </div>
);
/** Reverse the direction without changing the speed. */
export const Reverse: StoryFn<typeof meta> = () => (
  <div className='space-y-24'>
    {[false, true].map(reverse => (
      <Marquee
        key={String(reverse)}
        reverse={reverse}
        aria-label={reverse ? 'Reverse integrations' : 'Forward integrations'}
        className='w-384'
        data-testid={reverse ? 'reverse' : 'forward'}
      >
        <MarqueeContent>
          {integrations.map(name => (
            <MarqueeItem key={name} className='rounded-8 border border-border-primary p-16'>
              {name}
            </MarqueeItem>
          ))}
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>
    ))}
  </div>
);
/** Speed is measured in pixels per second, independent of content length. */
export const Speed: StoryFn<typeof meta> = () => (
  <div className='space-y-24'>
    {[20, 40, 80].map(speed => (
      <Marquee
        key={speed}
        speed={speed}
        aria-label={`${speed} pixels per second`}
        className='w-384'
        data-testid={`speed-${speed}`}
      >
        <MarqueeContent>
          {integrations.map(name => (
            <MarqueeItem key={name} className='rounded-8 border border-border-primary p-16'>
              {name}
            </MarqueeItem>
          ))}
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>
    ))}
  </div>
);
/** Omit the mask for a hard edge. Paused for a deterministic preview. */
export const WithoutFade: StoryFn<typeof meta> = () => (
  <Marquee
    fade={false}
    paused
    aria-label='Supported integrations'
    className='w-384'
    data-testid='marquee'
  >
    <MarqueeContent>
      {integrations.map(name => (
        <MarqueeItem key={name} className='rounded-8 border border-border-primary p-16'>
          {name}
        </MarqueeItem>
      ))}
    </MarqueeContent>
    <MarqueeToggle />
  </Marquee>
);
WithoutFade.storyName = 'Without Fade';
/** Keyboard focus pauses and reveals the real link. Explicit child test ids repeat in inert copies; scope them to marquee--list. */
export const WithLinks: StoryFn<typeof meta> = () => (
  <Marquee aria-label='Integration documentation' className='w-384' data-testid='marquee'>
    <MarqueeContent>
      {integrations.map(name => (
        <MarqueeItem key={name}>
          <a
            href={`#${name}`}
            data-testid={`link-${name}`}
            className='block rounded-8 border border-border-primary p-16'
          >
            {name}
          </a>
        </MarqueeItem>
      ))}
    </MarqueeContent>
    <MarqueeToggle />
  </Marquee>
);
WithLinks.storyName = 'With Links';
/** The application can control the pause state. */
export const WithToggle: StoryFn<typeof meta> = () => {
  const [paused, setPaused] = useState(true);
  return (
    <Marquee
      paused={paused}
      onPausedChange={setPaused}
      aria-label='Supported integrations'
      className='w-384'
      data-testid='marquee'
    >
      <MarqueeContent>
        {integrations.map(name => (
          <MarqueeItem key={name} className='rounded-8 border border-border-primary p-16'>
            {name}
          </MarqueeItem>
        ))}
      </MarqueeContent>
      <MarqueeToggle />
    </Marquee>
  );
};
WithToggle.storyName = 'With Toggle';
/** A stable frame for visual comparison. */
export const Paused: StoryFn<typeof meta> = () => (
  <Marquee paused aria-label='Supported integrations' className='w-384' data-testid='marquee'>
    <MarqueeContent>
      {integrations.map(name => (
        <MarqueeItem key={name} className='rounded-8 border border-border-primary p-16'>
          {name}
        </MarqueeItem>
      ))}
    </MarqueeContent>
    <MarqueeToggle />
  </Marquee>
);
/** Pure decoration has no focusable children and conveys no information. Beside other content, provide a separate pause mechanism. */
export const Decorative: StoryFn<typeof meta> = () => (
  <Marquee aria-hidden className='w-384' data-testid='marquee'>
    <MarqueeContent>
      {integrations.map(name => (
        <MarqueeItem key={name} className='rounded-8 border border-border-primary p-16'>
          {name}
        </MarqueeItem>
      ))}
    </MarqueeContent>
  </Marquee>
);
