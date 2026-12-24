import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import * as DSOverflowList from '../../../components/OverflowList';
import { VStack } from '../../../components/Stack';
import { Tag } from '../../../components/Tag';
import * as DS from '../../../index';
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
const TAGS = ['XSS', 'BOLA', 'SQL Injection', 'Scanner', 'CSRF', 'XXE', 'RCE', 'LFI', 'IDOR'];
const ATTACK_TYPES = ['RCE', 'XSS', 'SQL Injection', 'CSRF'];
const label = 'text-xs text-text-secondary mb-8';
/** All nine tags fit in 640px, so the overflow chip never appears. */
export const Basic: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-640'>
        <OverflowList
          className='gap-4'
          items={TAGS}
          itemRenderer={(item: string) => <Tag key={item}>{item}</Tag>}
        />
      </div>
    </div>
    {/* DS: Basic (from components/OverflowList/OverflowList.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-640'>
        <DSOverflowList.OverflowList
          className='gap-4'
          items={TAGS}
          itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
        />
      </div>
    </div>
  </DS.VStack>
);

/** The same nine in 200px: two show and "+7 more" takes the rest. */
export const Collapsed: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-200'>
        <OverflowList
          className='gap-4'
          items={TAGS}
          itemRenderer={(item: string) => <Tag key={item}>{item}</Tag>}
        />
      </div>
    </div>
    {/* DS: Collapsed (from components/OverflowList/OverflowList.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-200'>
        <DSOverflowList.OverflowList
          className='gap-4'
          items={TAGS}
          itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
        />
      </div>
    </div>
  </DS.VStack>
);

/** `collapseFrom='start'` puts the chip first and keeps the last items in view. */
export const CollapseFromStart: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-240'>
        <OverflowList
          data-testid='tags'
          className='gap-4'
          collapseFrom='start'
          items={TAGS}
          itemRenderer={(item: string) => <Tag key={item}>{item}</Tag>}
        />
      </div>
    </div>
    {/* DS: CollapseFromStart (from components/OverflowList/OverflowList.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-240'>
        <DSOverflowList.OverflowList
          data-testid='tags'
          className='gap-4'
          collapseFrom='start'
          items={TAGS}
          itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
        />
      </div>
    </div>
  </DS.VStack>
);

/** `minVisibleItems={1}`: one tag stays however tight the column is. */
export const MinVisibleItems: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-160 overflow-hidden rounded-2 border border-border-primary p-12'>
        <OverflowList
          className='gap-4'
          minVisibleItems={1}
          items={TAGS}
          itemRenderer={(item: string) => <Tag key={item}>{item}</Tag>}
        />
      </div>
    </div>
    {/* DS: MinVisibleItems (from components/OverflowList/OverflowList.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-160 overflow-hidden rounded-2 border border-border-primary p-12'>
        <DSOverflowList.OverflowList
          className='gap-4'
          minVisibleItems={1}
          items={TAGS}
          itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
        />
      </div>
    </div>
  </DS.VStack>
);

/** Drag the box's right edge: tags fold into "+N more" and come back as it grows. */
export const ResizableContainer: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div
        data-testid='resizable-wrapper'
        className='overflow-hidden rounded-2 border border-border-primary p-12'
        style={{ width: 500, minWidth: 80, maxWidth: 800, resize: 'horizontal' }}
      >
        <OverflowList
          className='gap-4'
          data-testid='tags'
          items={TAGS}
          itemRenderer={(item: string) => <Tag key={item}>{item}</Tag>}
        />
      </div>
    </div>
    {/* DS: ResizableContainer (from components/OverflowList/OverflowList.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div
        data-testid='resizable-wrapper'
        className='overflow-hidden rounded-2 border border-border-primary p-12'
        style={{ width: 500, minWidth: 80, maxWidth: 800, resize: 'horizontal' }}
      >
        <DSOverflowList.OverflowList
          className='gap-4'
          data-testid='tags'
          items={TAGS}
          itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
        />
      </div>
    </div>
  </DS.VStack>
);

/** Click "+N more": the popover counts every attack type and fades the ones in the row. */
export const WithHeader: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-120'>
        <OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={(item: string) => <Tag key={item}>{item}</Tag>}
          overflowRenderer={() => (
            <OverflowListMore>
              <OverflowListMoreTrigger />
              <OverflowListMoreContent>
                <OverflowListMoreHeader>
                  <OverflowListMoreCount of='total' /> attack types
                </OverflowListMoreHeader>
                <OverflowListMoreItems />
              </OverflowListMoreContent>
            </OverflowListMore>
          )}
        />
      </div>
    </div>
    {/* DS: WithHeader (from components/OverflowList/OverflowList.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-120'>
        <DSOverflowList.OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
          overflowRenderer={() => (
            <DSOverflowList.OverflowListMore>
              <DSOverflowList.OverflowListMoreTrigger />
              <DSOverflowList.OverflowListMoreContent>
                <DSOverflowList.OverflowListMoreHeader>
                  <DSOverflowList.OverflowListMoreCount of='total' /> attack types
                </DSOverflowList.OverflowListMoreHeader>
                <DSOverflowList.OverflowListMoreItems />
              </DSOverflowList.OverflowListMoreContent>
            </DSOverflowList.OverflowListMore>
          )}
        />
      </div>
    </div>
  </DS.VStack>
);

/** Click "+N": the popover lists only the folded items. */
export const HiddenOnly: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-120'>
        <OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={(item: string) => <Tag key={item}>{item}</Tag>}
          overflowRenderer={() => (
            <OverflowListMore>
              <OverflowListMoreTrigger>
                +<OverflowListMoreCount />
              </OverflowListMoreTrigger>
              <OverflowListMoreContent>
                <OverflowListMoreItems show='hidden' />
              </OverflowListMoreContent>
            </OverflowListMore>
          )}
        />
      </div>
    </div>
    {/* DS: HiddenOnly (from components/OverflowList/OverflowList.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-120'>
        <DSOverflowList.OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
          overflowRenderer={() => (
            <DSOverflowList.OverflowListMore>
              <DSOverflowList.OverflowListMoreTrigger>
                +<DSOverflowList.OverflowListMoreCount />
              </DSOverflowList.OverflowListMoreTrigger>
              <DSOverflowList.OverflowListMoreContent>
                <DSOverflowList.OverflowListMoreItems show='hidden' />
              </DSOverflowList.OverflowListMoreContent>
            </DSOverflowList.OverflowListMore>
          )}
        />
      </div>
    </div>
  </DS.VStack>
);

/** Click "+N more": the popover opens over the row, from its left edge. */
export const CoverPlacement: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-120'>
        <OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={(item: string) => <Tag key={item}>{item}</Tag>}
          overflowRenderer={() => <OverflowListMore placement='cover' />}
        />
      </div>
    </div>
    {/* DS: CoverPlacement (from components/OverflowList/OverflowList.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-120'>
        <DSOverflowList.OverflowList
          className='gap-4'
          data-testid='attacks'
          items={ATTACK_TYPES}
          itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
          overflowRenderer={() => <DSOverflowList.OverflowListMore placement='cover' />}
        />
      </div>
    </div>
  </DS.VStack>
);
