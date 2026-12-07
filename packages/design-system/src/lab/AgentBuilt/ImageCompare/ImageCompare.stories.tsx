import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { ChevronsLeftRight } from '../../../icons';
import { cn } from '../../../recipes';
import { RESPONSE_AFTER, RESPONSE_BEFORE, TRAFFIC_AFTER, TRAFFIC_BEFORE } from './fixtures';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/ImageCompare',
  component: ImageCompare,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Two images stacked with a divider between them: drag it, or focus it and use the arrows, to show more of one or the other. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on the shipped slider parts rather than a primitive of its own: the root is the slider root with `role="group"`, the after image is its track, the before image its range (clipped at the value) and the handle its `role="slider"` thumb. The value is how much of the before image shows, 0 to 100, default 50. Arrows move 1, Page Up / Page Down 10, Home and End go to the ends. LTR only.',
      },
    },
  },
} satisfies Meta<typeof ImageCompare>;

export default meta;

const LABEL = 'absolute top-12 rounded-8 bg-bg-surface-1 px-8 py-4 text-xs font-medium shadow-sm';

/** Use to show what a rule changed, such as attack traffic on a host before and after it was blocked. */
export const Basic: StoryFn<typeof meta> = () => (
  <div className='max-w-640'>
    <ImageCompare
      aria-label='Login attack traffic, before and after the rule'
      data-testid='image-compare'
    >
      <ImageCompareAfter>
        <img src={TRAFFIC_AFTER} alt='Attack traffic after the brute-force rule, all blocked' />
        <span className={cn(LABEL, 'right-12')}>After rule</span>
      </ImageCompareAfter>
      <ImageCompareBefore>
        <img src={TRAFFIC_BEFORE} alt='Attack traffic before the brute-force rule, none blocked' />
        <span className={cn(LABEL, 'left-12')}>Before rule</span>
      </ImageCompareBefore>
      <ImageCompareHandle aria-label='Divider'>
        <ChevronsLeftRight />
      </ImageCompareHandle>
    </ImageCompare>
  </div>
);

/** `defaultValue` sets where the divider starts; here most of the blocked response shows first. */
export const DefaultValue: StoryFn<typeof meta> = () => (
  <div className='max-w-640'>
    <ImageCompare
      aria-label='Search response, before and after the virtual patch'
      defaultValue={30}
      data-testid='image-compare'
    >
      <ImageCompareAfter>
        <img src={RESPONSE_AFTER} alt='The SQL injection request blocked with 403' />
      </ImageCompareAfter>
      <ImageCompareBefore>
        <img src={RESPONSE_BEFORE} alt='The SQL injection request returning customer rows' />
      </ImageCompareBefore>
      <ImageCompareHandle aria-label='Divider'>
        <ChevronsLeftRight />
      </ImageCompareHandle>
    </ImageCompare>
  </div>
);

/** Controlled: `value` and `onValueChange` keep the position outside, here read back under the images. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(25);
  const handleValueChange = (next: number) => setValue(next);
  return (
    <div className='flex max-w-640 flex-col gap-12'>
      <ImageCompare
        aria-label='Login attack traffic, before and after the rule'
        value={value}
        onValueChange={handleValueChange}
        data-testid='image-compare'
      >
        <ImageCompareAfter>
          <img src={TRAFFIC_AFTER} alt='Attack traffic after the brute-force rule, all blocked' />
        </ImageCompareAfter>
        <ImageCompareBefore>
          <img
            src={TRAFFIC_BEFORE}
            alt='Attack traffic before the brute-force rule, none blocked'
          />
        </ImageCompareBefore>
        <ImageCompareHandle aria-label='Divider'>
          <ChevronsLeftRight />
        </ImageCompareHandle>
      </ImageCompare>
      <p className='text-sm text-text-secondary' data-testid='image-compare--summary'>
        Showing {value}% before the rule
      </p>
    </div>
  );
};

/** `disabled` keeps the divider where it is: no drag, no keys and no tab stop. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className='max-w-640'>
    <ImageCompare
      aria-label='Search response, before and after the virtual patch'
      disabled
      data-testid='image-compare'
    >
      <ImageCompareAfter>
        <img src={RESPONSE_AFTER} alt='The SQL injection request blocked with 403' />
      </ImageCompareAfter>
      <ImageCompareBefore>
        <img src={RESPONSE_BEFORE} alt='The SQL injection request returning customer rows' />
      </ImageCompareBefore>
      <ImageCompareHandle aria-label='Divider'>
        <ChevronsLeftRight />
      </ImageCompareHandle>
    </ImageCompare>
  </div>
);
