import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DsStories from '../../../components/Timeline/Timeline.stories';
import { AgentItem, Avatar, AvatarContent, AvatarFallback, AvatarName } from '../Avatar';
import {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from './index';

const DESCRIPTION = [
  'The lab Timeline (behaviors `timeline` primitive) above, the DS `Timeline` story below.',
  'Same markup, classes and ARIA: an `ol` with `role="list"` of `li`s, no event focusable (the twin passes `interactive={false}`; the primitive’s UI SDK default is one tab stop with arrows), the indicator an outline `NumericBadge` whose number is read (the primitive’s marker with `decorative={false}`), the separator the lab Separator. The primitive adds `data-first`/`data-last`, `data-orientation` and `--timeline-index` on items.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Timeline',
  component: Timeline,
  subcomponents: {
    TimelineItem,
    TimelineConnector,
    TimelineIndicator,
    TimelineSeparator,
    TimelineContent,
    TimelineTitle,
    TimelineDescription,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Timeline>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
const steps = [1, 2, 3, 4, 5];

const renderStep = (step: number) => (
  <TimelineItem key={step}>
    <TimelineConnector>
      <TimelineIndicator>{step}</TimelineIndicator>
      <TimelineSeparator />
    </TimelineConnector>
  </TimelineItem>
);

/** The rail on its own, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Timeline data-testid='timeline'>{steps.map(renderStep)}</Timeline>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** Content beside the rail. */
export const WithContent: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab' className='max-w-[360px]'>
      <p className={label}>Lab</p>
      <Timeline>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>1</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
          <TimelineContent>
            <TimelineTitle>Order placed</TimelineTitle>
            <TimelineDescription>The order was placed by the customer.</TimelineDescription>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>2</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
          <TimelineContent>
            <TimelineTitle>Order confirmed</TimelineTitle>
            <TimelineDescription>Payment received, order confirmed.</TimelineDescription>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>3</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
          <TimelineContent>
            <TimelineTitle>Order shipped</TimelineTitle>
            <TimelineDescription>
              The package left the warehouse and is on its way. This step has the longest
              description of the three, to show the connecting line stretching to match a taller
              row.
            </TimelineDescription>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.WithContent />
    </div>
  </VStack>
);

/** The actor of an entry, composed in `TimelineContent` with the lab Avatar. */
export const WithAgent: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab' className='max-w-[360px]'>
      <p className={label}>Lab</p>
      <Timeline data-testid='timeline'>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>1</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
          <TimelineContent>
            <TimelineTitle>Rule proposed</TimelineTitle>
            <HStack gap={4}>
              <TimelineDescription>Proposed by</TimelineDescription>
              <AgentItem agent='trim' data-testid='timeline-agent'>
                <AvatarContent>
                  <AvatarName>Trim</AvatarName>
                </AvatarContent>
              </AgentItem>
            </HStack>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>2</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
          <TimelineContent>
            <TimelineTitle>Rule approved</TimelineTitle>
            <HStack gap={4}>
              <TimelineDescription>Approved by</TimelineDescription>
              <Avatar size='sm' data-testid='timeline-person'>
                <AvatarFallback name='Artem Miskevich' />
                <AvatarContent>
                  <AvatarName>Artem Miskevich</AvatarName>
                </AvatarContent>
              </Avatar>
            </HStack>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineConnector>
            <TimelineIndicator>3</TimelineIndicator>
            <TimelineSeparator />
          </TimelineConnector>
          <TimelineContent>
            <TimelineTitle>Rule applied</TimelineTitle>
            <HStack gap={4}>
              <Text size='xs' color='secondary'>
                Verified by
              </Text>
              <AgentItem agent='radar' size={16} data-testid='timeline-agent-xs'>
                <AvatarContent>
                  <AvatarName>Radar</AvatarName>
                </AvatarContent>
              </AgentItem>
            </HStack>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.WithAgent />
    </div>
  </VStack>
);

/** Content with no rail at all. */
export const WithoutConnector: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Timeline>
        <TimelineItem>
          <TimelineContent>
            <TimelineTitle>Order placed</TimelineTitle>
            <TimelineDescription>The order was placed by the customer.</TimelineDescription>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineContent>
            <TimelineTitle>Order confirmed</TimelineTitle>
            <TimelineDescription>Payment received, order confirmed.</TimelineDescription>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem>
          <TimelineContent>
            <TimelineTitle>Order shipped</TimelineTitle>
            <TimelineDescription>
              The package left the warehouse and is on its way. This step has the longest
              description of the three, to show the connecting line stretching to match a taller
              row.
            </TimelineDescription>
          </TimelineContent>
        </TimelineItem>
      </Timeline>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.WithoutConnector />
    </div>
  </VStack>
);
