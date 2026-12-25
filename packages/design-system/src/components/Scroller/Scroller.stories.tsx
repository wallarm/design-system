import type { MouseEvent } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../Button';
import { Scroller, ScrollerViewport, ScrollerPrevious, ScrollerNext } from './index';
const meta = {
  title: 'Layout/Scroller',
  component: Scroller,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Scroller>;
export default meta;
/** Native horizontal scrolling with pointer shortcuts and edge fades. */
export const Basic: StoryFn<typeof Scroller> = () => (
  <Scroller data-testid='scroller' className='w-320'>
    <ScrollerPrevious />
    <ScrollerViewport tabIndex={-1}>
      <div className='flex w-max gap-8'>
        {Array.from({ length: 12 }, (_, i) => (
          <Button key={i} data-testid={`item-${i}`} size='small' variant='secondary'>
            Filter {i + 1}
          </Button>
        ))}
      </div>
    </ScrollerViewport>
    <ScrollerNext />
  </Scroller>
);
/** Short rows have no visible paging controls or fade. */
export const NoOverflow: StoryFn<typeof Scroller> = () => (
  <Scroller data-testid='scroller' className='w-320'>
    <ScrollerPrevious />
    <ScrollerViewport tabIndex={-1}>
      <div className='flex gap-8'>
        <Button size='small'>One</Button>
        <Button size='small'>Two</Button>
      </div>
    </ScrollerViewport>
    <ScrollerNext />
  </Scroller>
);
NoOverflow.storyName = 'No Overflow';
/** The initial selection is revealed without moving the page. */
export const SelectedItem: StoryFn<typeof Scroller> = () => (
  <Scroller data-testid='scroller' className='w-320'>
    <ScrollerPrevious />
    <ScrollerViewport tabIndex={-1}>
      <div className='flex w-max gap-8'>
        {Array.from({ length: 12 }, (_, i) => (
          <Button
            key={i}
            data-testid={`item-${i}`}
            aria-pressed={i === 9}
            size='small'
            variant='secondary'
            onClick={(event: MouseEvent<HTMLButtonElement>) =>
              event.currentTarget.setAttribute('aria-pressed', 'true')
            }
          >
            Filter {i + 1}
          </Button>
        ))}
      </div>
    </ScrollerViewport>
    <ScrollerNext />
  </Scroller>
);
SelectedItem.storyName = 'Selected Item';
/** Plain content gives the viewport a named keyboard entry point. */
export const PlainContent: StoryFn<typeof Scroller> = () => (
  <Scroller data-testid='scroller' className='w-320'>
    <ScrollerPrevious />
    <ScrollerViewport tabIndex={0} role='group' aria-label='Service regions'>
      <div className='flex w-max gap-8'>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className='w-120 rounded-8 border border-border-primary-light p-16'>
            Region {i + 1}
          </div>
        ))}
      </div>
    </ScrollerViewport>
    <ScrollerNext />
  </Scroller>
);
PlainContent.storyName = 'Plain Content';
/** Masks preserve the panel surface in both themes. */
export const OnSurface: StoryFn<typeof Scroller> = () => (
  <div className='rounded-12 bg-bg-surface-2 p-24'>
    <Scroller data-testid='scroller' className='w-320'>
      <ScrollerPrevious />
      <ScrollerViewport tabIndex={-1}>
        <div className='flex w-max gap-8'>
          {Array.from({ length: 12 }, (_, i) => (
            <Button key={i} size='small' variant='ghost'>
              Region {i + 1}
            </Button>
          ))}
        </div>
      </ScrollerViewport>
      <ScrollerNext />
    </Scroller>
  </div>
);
OnSurface.storyName = 'On Surface';
/** Fade size can be adjusted through the shared utilities. */
export const CustomFade: StoryFn<typeof Scroller> = () => (
  <Scroller data-testid='scroller' className='w-320'>
    <ScrollerViewport className='scroll-fade-24! scroll-fade-clear-0!' tabIndex={-1}>
      <div className='flex w-max gap-8'>
        {Array.from({ length: 12 }, (_, i) => (
          <Button key={i} size='small'>
            Filter {i + 1}
          </Button>
        ))}
      </div>
    </ScrollerViewport>
  </Scroller>
);
CustomFade.storyName = 'Custom Fade';
/** Consumer analytics attributes belong to the exported interactive parts. */
export const Analytics: StoryFn<typeof Scroller> = () => (
  <Scroller data-testid='scroller' className='w-320'>
    <ScrollerPrevious data-analytics-id='filters-back' />
    <ScrollerViewport tabIndex={-1} data-analytics-id='filters-viewport'>
      <div className='flex w-max gap-8'>
        {Array.from({ length: 12 }, (_, i) => (
          <Button key={i} size='small'>
            Filter {i + 1}
          </Button>
        ))}
      </div>
    </ScrollerViewport>
    <ScrollerNext
      data-analytics-id='filters-forward'
      data-analytics-props='{"surface":"filters"}'
    />
  </Scroller>
);
