import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Badge } from '../../components/Badge';
import { Heading } from '../../components/Heading';
import * as DsStories from '../../components/Skeleton/Skeleton.stories';
import { HStack, VStack } from '../../components/Stack';
import { Tag, TagClose } from '../../components/Tag';
import { Text } from '../../components/Text';
import { CircleDashed, Globe } from '../../icons';
import { Button } from '../Button';
import { SegmentedTabs, SegmentedTabsList, SegmentedTabsTrigger } from '../SegmentedTabs';
import { Skeleton } from './index';

const DESCRIPTION = [
  'The lab Skeleton above, the DS `Skeleton` story below.',
  'The twin re-exports the DS component (an `aria-hidden` div with the `animate-skeleton` shimmer, no Ark and no behavior), so markup, classes and look are the same code.',
  'The real content beside the placeholders is on the lab Button and SegmentedTabs.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Skeleton',
  component: Skeleton,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** One sized box, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Skeleton data-testid='skeleton' width='200px' height='20px' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** Standalone boxes sized to the real components beside them, lab above and DS below. */
export const Shapes: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24} align='start'>
        <div className='flex flex-col items-end gap-24 w-[400px]'>
          <Skeleton data-testid='skeleton-title' width='256px' height='40px' />
          <Skeleton width='256px' height='24px' />
          <HStack gap={4}>
            <Skeleton width='48px' height='20px' />
            <Skeleton width='48px' height='20px' />
            <Skeleton width='48px' height='20px' />
            <Skeleton width='48px' height='20px' />
          </HStack>
          <Skeleton width='36px' height='36px' />
          <HStack align='center' gap={4}>
            <Skeleton data-testid='skeleton-circle' width='20px' height='24px' rounded='full' />
            <Skeleton width='88px' height='24px' />
            <Skeleton width='32px' height='24px' />
          </HStack>
          <Skeleton width='100px' height='36px' rounded={8} />
          <Skeleton width='284px' height='36px' rounded={12} />
        </div>

        <div className='flex flex-col gap-24 w-[400px]'>
          <Heading size='4xl'>Advanced API Security</Heading>
          <Text size='md'>Advanced API Security</Text>
          <div className='flex flex-row gap-4'>
            <Tag>
              Tag
              <TagClose />
            </Tag>
            <Tag>
              Tag
              <TagClose />
            </Tag>
            <Tag>
              Tag
              <TagClose />
            </Tag>
            <Badge>+5</Badge>
          </div>
          <Button variant='outline' color='neutral' size='large' aria-label='Settings'>
            <CircleDashed />
          </Button>
          <div className='flex flex-row items-center gap-4'>
            <Globe className='size-[20px] text-text-secondary' />
            <Text size='md'>34.74.73.20</Text>
            <Badge>AWS</Badge>
          </div>
          <div className='flex w-100'>
            <Button variant='primary' color='brand' size='large'>
              <CircleDashed />
              Button
            </Button>
          </div>
          <div className='flex w-284'>
            <SegmentedTabs defaultValue='item1'>
              <SegmentedTabsList>
                <SegmentedTabsTrigger value='item1'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item2'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item3'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item4'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item5'>Item</SegmentedTabsTrigger>
              </SegmentedTabsList>
            </SegmentedTabs>
          </div>
        </div>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Shapes />
    </div>
  </VStack>
);

/** The real content wrapped in a loading Skeleton that takes its exact box, lab above and DS below. */
export const Wrap: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24} align='start'>
        <div className='flex flex-col items-end gap-24 w-[400px]'>
          <Skeleton data-testid='skeleton-heading'>
            <Heading size='4xl'>Advanced API Security</Heading>
          </Skeleton>
          <Skeleton>
            <Text size='md'>Advanced API Security</Text>
          </Skeleton>
          <HStack gap={4}>
            <Skeleton>
              <Tag>
                Tag
                <TagClose />
              </Tag>
            </Skeleton>
            <Skeleton>
              <Tag>
                Tag
                <TagClose />
              </Tag>
            </Skeleton>
            <Skeleton>
              <Tag>
                Tag
                <TagClose />
              </Tag>
            </Skeleton>
            <Skeleton>
              <Badge>+5</Badge>
            </Skeleton>
          </HStack>
          <Skeleton rounded={8}>
            <Button variant='outline' color='neutral' size='large' aria-label='Settings'>
              <CircleDashed />
            </Button>
          </Skeleton>
          <HStack align='center' gap={4}>
            <Skeleton rounded='full'>
              <Globe className='size-[20px] text-text-secondary' />
            </Skeleton>
            <Skeleton>
              <Text size='md'>34.74.73.20</Text>
            </Skeleton>
            <Skeleton>
              <Badge>AWS</Badge>
            </Skeleton>
          </HStack>
          <Skeleton rounded={8}>
            <Button variant='primary' color='brand' size='large'>
              <CircleDashed />
              Button
            </Button>
          </Skeleton>
          <Skeleton data-testid='skeleton-tabs' rounded={12}>
            <SegmentedTabs defaultValue='item1'>
              <SegmentedTabsList>
                <SegmentedTabsTrigger value='item1'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item2'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item3'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item4'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item5'>Item</SegmentedTabsTrigger>
              </SegmentedTabsList>
            </SegmentedTabs>
          </Skeleton>
        </div>

        <div className='flex flex-col gap-24 w-[400px]'>
          <Heading size='4xl'>Advanced API Security</Heading>
          <Text size='md'>Advanced API Security</Text>
          <div className='flex flex-row gap-4'>
            <Tag>
              Tag
              <TagClose />
            </Tag>
            <Tag>
              Tag
              <TagClose />
            </Tag>
            <Tag>
              Tag
              <TagClose />
            </Tag>
            <Badge>+5</Badge>
          </div>
          <Button variant='outline' color='neutral' size='large' aria-label='Settings'>
            <CircleDashed />
          </Button>
          <div className='flex flex-row items-center gap-4'>
            <Globe className='size-[20px] text-text-secondary' />
            <Text size='md'>34.74.73.20</Text>
            <Badge>AWS</Badge>
          </div>
          <div className='flex w-100'>
            <Button variant='primary' color='brand' size='large'>
              <CircleDashed />
              Button
            </Button>
          </div>
          <div className='flex w-284'>
            <SegmentedTabs defaultValue='item1'>
              <SegmentedTabsList>
                <SegmentedTabsTrigger value='item1'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item2'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item3'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item4'>Item</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='item5'>Item</SegmentedTabsTrigger>
              </SegmentedTabsList>
            </SegmentedTabs>
          </div>
        </div>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Wrap />
    </div>
  </VStack>
);

/** `transparent` (the default) beside `transparent={false}`, lab above and DS below. */
export const Transparent: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex flex-col gap-8 p-8 rounded-8 bg-orange-100'>
        <div className='flex items-center justify-end gap-24'>
          <span className='sb-annotation'>transparent</span>
          <Skeleton data-testid='skeleton' width='200px' height='20px' />
        </div>
        <div className='flex items-center justify-end gap-24'>
          <span className='sb-annotation'>filled</span>
          <Skeleton data-testid='skeleton' width='200px' height='20px' transparent={false} />
        </div>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Transparent />
    </div>
  </VStack>
);
