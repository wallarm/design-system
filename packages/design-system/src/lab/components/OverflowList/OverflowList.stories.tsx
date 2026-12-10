import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/OverflowList/OverflowList.stories';
import { VStack } from '../../../components/Stack';
import { Tag } from '../../../components/Tag';
import {
  OverflowList,
  OverflowListMore,
  OverflowListMoreContent,
  OverflowListMoreCount,
  OverflowListMoreHeader,
  OverflowListMoreItems,
  OverflowListMoreTrigger,
} from './index';

const DESCRIPTION = [
  'The lab OverflowList (the behaviors `bindOverflowFit` and the lab Popover) above, today’s `OverflowList` below, in the same state.',
  'Look and behavior are meant to be the same: the items that fit show, the rest fold into "+N more", and the split follows the width.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/OverflowList',
  component: OverflowList,
  parameters: { layout: 'padded', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof OverflowList<string>>;

export default meta;

type Story = StoryFn<typeof meta>;

const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const TAGS = ['XSS', 'BOLA', 'SQL Injection', 'Scanner', 'CSRF', 'XXE', 'RCE', 'LFI', 'IDOR'];
const ATTACK_TYPES = ['RCE', 'XSS', 'SQL Injection', 'CSRF'];
const label = 'text-xs text-text-secondary mb-8';

const renderTag = (item: string) => <Tag key={item}>{item}</Tag>;
const renderWithHeader = () => (
  <OverflowListMore>
    <OverflowListMoreTrigger />
    <OverflowListMoreContent>
      <OverflowListMoreHeader>
        <OverflowListMoreCount of='total' /> attack types
      </OverflowListMoreHeader>
      <OverflowListMoreItems />
    </OverflowListMoreContent>
  </OverflowListMore>
);
const renderHiddenOnly = () => (
  <OverflowListMore>
    <OverflowListMoreTrigger>
      +<OverflowListMoreCount />
    </OverflowListMoreTrigger>
    <OverflowListMoreContent>
      <OverflowListMoreItems show='hidden' />
    </OverflowListMoreContent>
  </OverflowListMore>
);
const renderCover = () => <OverflowListMore placement='cover' />;

/** All nine tags fit in 640px, so the overflow chip never appears. */
export const Basic: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-640'>
        <OverflowList className='gap-4' items={TAGS} itemRenderer={renderTag} />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** The same nine in 200px: two show and "+7 more" takes the rest. */
export const Collapsed: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-200'>
        <OverflowList className='gap-4' items={TAGS} itemRenderer={renderTag} />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Collapsed />
    </div>
  </VStack>
);

/** `collapseFrom='start'` puts the chip first; the first items still show, as in DS. */
export const CollapseFromStart: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-240'>
        <OverflowList
          className='gap-4'
          collapseFrom='start'
          items={TAGS}
          itemRenderer={renderTag}
        />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.CollapseFromStart />
    </div>
  </VStack>
);

/** `minVisibleItems={1}`: one tag stays however tight the column is. */
export const MinVisibleItems: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-160 overflow-hidden rounded-2 border border-border-primary p-12'>
        <OverflowList className='gap-4' minVisibleItems={1} items={TAGS} itemRenderer={renderTag} />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.MinVisibleItems />
    </div>
  </VStack>
);

/** Drag the box's right edge: tags fold into "+N more" and come back as it grows. */
export const ResizableContainer: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div
        data-testid='resizable-wrapper'
        className='overflow-hidden rounded-2 border border-border-primary p-12'
        style={{ width: 500, minWidth: 80, maxWidth: 800, resize: 'horizontal' }}
      >
        <OverflowList className='gap-4' data-testid='tags' items={TAGS} itemRenderer={renderTag} />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.ResizableContainer />
    </div>
  </VStack>
);

/** Click "+N more": the popover counts every attack type and fades the ones in the row. */
export const WithHeader: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-120'>
        <OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={renderTag}
          overflowRenderer={renderWithHeader}
        />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithHeader />
    </div>
  </VStack>
);

/** Click "+N": the popover lists only the folded items. */
export const HiddenOnly: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-120'>
        <OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={renderTag}
          overflowRenderer={renderHiddenOnly}
        />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.HiddenOnly />
    </div>
  </VStack>
);

/** Click "+N more": the popover opens over the row, from its left edge. */
export const CoverPlacement: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-120'>
        <OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={renderTag}
          overflowRenderer={renderCover}
        />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.CoverPlacement />
    </div>
  </VStack>
);
