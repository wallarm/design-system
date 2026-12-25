import { useRef } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from '../components/ScrollArea';
import { useScrollEdges } from '../hooks/useScrollEdges';
import { cn } from '../utils/cn';

const meta = {
  title: 'Layout/Scroll Fade',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Fade overflowing edges on the scrolling element. Keep the frame outside the mask. Native timelines follow scroll distance; data attributes provide a single-axis fallback.',
      },
    },
  },
} satisfies Meta;

export default meta;

/** Vertical edges follow the scroll position, including the attribute fallback. */
export const Vertical: StoryFn<typeof meta> = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { hasOverflow, atStart, atEnd } = useScrollEdges(ref, { axis: 'y' });
  return (
    <div className='rounded-8 border border-border-primary bg-bg-surface-1'>
      <div
        ref={ref}
        data-testid='fade'
        data-overflow={hasOverflow || undefined}
        data-at-start={atStart || undefined}
        data-at-end={atEnd || undefined}
        className='h-240 w-320 scroll-fade overflow-y-auto overscroll-contain'
      >
        {Array.from({ length: 50 }, (_, index) => (
          <a
            key={index}
            href='#scroll-fade'
            data-testid={`row-${index}`}
            className='flex h-32 items-center px-12 text-sm text-text-primary focus-visible:ring-2 focus-visible:ring-focus-primary focus-visible:ring-inset'
          >
            Endpoint {index + 1}
          </a>
        ))}
      </div>
    </div>
  );
};

/** Content that fits has no fade. */
export const Fits: StoryFn<typeof meta> = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { hasOverflow, atStart, atEnd } = useScrollEdges(ref, { axis: 'y' });
  return (
    <div className='rounded-8 border border-border-primary bg-bg-surface-1'>
      <div
        ref={ref}
        data-testid='fade'
        data-overflow={hasOverflow || undefined}
        data-at-start={atStart || undefined}
        data-at-end={atEnd || undefined}
        className='h-240 w-320 scroll-fade overflow-y-auto overscroll-contain'
      >
        {Array.from({ length: 3 }, (_, index) => (
          <a
            key={index}
            href='#scroll-fade'
            data-testid={`row-${index}`}
            className='flex h-32 items-center px-12 text-sm text-text-primary focus-visible:ring-2 focus-visible:ring-focus-primary focus-visible:ring-inset'
          >
            Endpoint {index + 1}
          </a>
        ))}
      </div>
    </div>
  );
};

/** Inline edges follow the scroll position. */
export const Horizontal: StoryFn<typeof meta> = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { hasOverflow, atStart, atEnd } = useScrollEdges(ref, { axis: 'x' });
  return (
    <div className='rounded-8 border border-border-primary bg-bg-surface-1'>
      <div
        ref={ref}
        data-testid='fade'
        data-overflow={hasOverflow || undefined}
        data-at-start={atStart || undefined}
        data-at-end={atEnd || undefined}
        className='flex w-320 scroll-fade-x gap-8 overflow-x-auto overscroll-x-contain'
      >
        {Array.from({ length: 20 }, (_, index) => (
          <a
            key={index}
            href='#scroll-fade'
            data-testid={`row-${index}`}
            className='flex h-48 w-120 shrink-0 items-center justify-center text-sm text-text-primary focus-visible:ring-2 focus-visible:ring-focus-primary focus-visible:ring-inset'
          >
            Endpoint {index + 1}
          </a>
        ))}
      </div>
    </div>
  );
};

/** Disable the top edge while retaining the bottom fade. */
export const OneEdge: StoryFn<typeof meta> = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { hasOverflow, atStart, atEnd } = useScrollEdges(ref, { axis: 'y' });
  return (
    <div className='rounded-8 border border-border-primary bg-bg-surface-1'>
      <div
        ref={ref}
        data-testid='fade'
        data-overflow={hasOverflow || undefined}
        data-at-start={atStart || undefined}
        data-at-end={atEnd || undefined}
        className='h-240 w-320 scroll-fade overflow-y-auto overscroll-contain scroll-fade-t-0'
      >
        {Array.from({ length: 50 }, (_, index) => (
          <a
            key={index}
            href='#scroll-fade'
            data-testid={`row-${index}`}
            className='flex h-32 items-center px-12 text-sm text-text-primary focus-visible:ring-2 focus-visible:ring-focus-primary focus-visible:ring-inset'
          >
            Endpoint {index + 1}
          </a>
        ))}
      </div>
    </div>
  );
};

OneEdge.storyName = 'One Edge';

/** Reserve a transparent strip for controls outside the viewport. */
export const ClearZone: StoryFn<typeof meta> = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { hasOverflow, atStart, atEnd } = useScrollEdges(ref, { axis: 'x' });
  return (
    <div className='rounded-8 border border-border-primary bg-bg-surface-1'>
      <div
        ref={ref}
        data-testid='fade'
        data-overflow={hasOverflow || undefined}
        data-at-start={atStart || undefined}
        data-at-end={atEnd || undefined}
        className='flex w-320 scroll-fade-x gap-8 overflow-x-auto overscroll-x-contain scroll-fade-48 scroll-fade-clear-28'
      >
        {Array.from({ length: 20 }, (_, index) => (
          <a
            key={index}
            href='#scroll-fade'
            data-testid={`row-${index}`}
            className='flex h-48 w-120 shrink-0 items-center justify-center text-sm text-text-primary focus-visible:ring-2 focus-visible:ring-focus-primary focus-visible:ring-inset'
          >
            Endpoint {index + 1}
          </a>
        ))}
      </div>
    </div>
  );
};

ClearZone.storyName = 'Clear Zone';

/** Independent block and inline timelines fade a wide grid. */
export const BothAxes: StoryFn<typeof meta> = () => (
  <div className='rounded-8 border border-border-primary bg-bg-surface-1'>
    <div data-testid='fade' className='h-240 w-320 scroll-fade-xy overflow-auto overscroll-contain'>
      {Array.from({ length: 30 }, (_, index) => (
        <div
          key={index}
          className='flex h-32 w-640 items-center justify-between px-12 text-sm text-text-primary'
        >
          <span>Endpoint {index + 1}</span>
          <span>Allowed requests</span>
          <span>200 OK</span>
        </div>
      ))}
    </div>
  </div>
);
BothAxes.storyName = 'Both Axes';

/** Any step of the spacing scale; the default fade is 40 pixels, about one row of a list. */
export const Sizes: StoryFn<typeof meta> = () => (
  <div className='flex gap-24'>
    {['scroll-fade-12', 'scroll-fade-24', 'scroll-fade-40'].map(size => (
      <div key={size} className='rounded-8 border border-border-primary bg-bg-surface-1'>
        <div data-testid={size} className={cn('h-240 w-160 scroll-fade overflow-y-auto', size)}>
          {Array.from({ length: 30 }, (_, index) => (
            <div key={index} className='flex h-32 items-center px-12 text-sm text-text-primary'>
              Endpoint {index + 1}
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

/** An opaque inset protects a sticky header from the top fade. */
export const StickyHeader: StoryFn<typeof meta> = () => (
  <div className='rounded-8 border border-border-primary bg-bg-surface-1'>
    <div
      data-testid='fade'
      className='h-240 w-320 scroll-fade overflow-y-auto scroll-fade-inset-t-32'
    >
      <div className='sticky top-0 flex h-32 items-center bg-bg-surface-2 px-12 text-sm font-medium text-text-primary'>
        Endpoints
      </div>
      {Array.from({ length: 30 }, (_, index) => (
        <div key={index} className='flex h-32 items-center px-12 text-sm text-text-primary'>
          Endpoint {index + 1}
        </div>
      ))}
    </div>
  </div>
);
StickyHeader.storyName = 'Sticky Header';

/** ScrollArea supplies measured overflow distances in every browser. */
export const InsideScrollArea: StoryFn<typeof meta> = () => (
  <div className='h-240 w-320 rounded-8 border border-border-primary bg-bg-surface-1'>
    <ScrollArea data-testid='area'>
      <ScrollAreaViewport className='scroll-fade'>
        <ScrollAreaContent>
          {Array.from({ length: 30 }, (_, index) => (
            <div key={index} className='flex h-32 items-center px-12 text-sm text-text-primary'>
              Endpoint {index + 1}
            </div>
          ))}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar orientation='vertical' />
    </ScrollArea>
  </div>
);
InsideScrollArea.storyName = 'Inside Scroll Area';

/** Static fades are for clipped decorations; the consumer chooses transition timing. */
export const Always: StoryFn<typeof meta> = () => (
  <div data-testid='fade' className='flex w-320 scroll-fade-x overflow-hidden scroll-fade-always'>
    {Array.from({ length: 8 }, (_, index) => (
      <div
        key={index}
        className='flex h-48 w-120 shrink-0 items-center px-12 text-sm text-text-primary'
      >
        Endpoint {index + 1}
      </div>
    ))}
  </div>
);

/** A nested viewport keeps its own default size even when its parent disables an edge. */
export const Nested: StoryFn<typeof meta> = () => (
  <div
    data-testid='outer'
    className='h-320 w-400 scroll-fade overflow-y-auto scroll-fade-always p-32 scroll-fade-48 scroll-fade-t-0'
  >
    <div data-testid='inner' className='h-160 scroll-fade overflow-y-auto scroll-fade-always'>
      {Array.from({ length: 30 }, (_, index) => (
        <div key={index} className='flex h-32 items-center px-12 text-sm text-text-primary'>
          Endpoint {index + 1}
        </div>
      ))}
    </div>
  </div>
);
