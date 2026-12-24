import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';
const steps = [1, 2, 3, 4, 5];
/** The rail on its own, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Timeline data-testid='timeline'>
        {steps.map((step: number) => (
          <TimelineItem key={step}>
            <TimelineConnector>
              <TimelineIndicator>{step}</TimelineIndicator>
              <TimelineSeparator />
            </TimelineConnector>
          </TimelineItem>
        ))}
      </Timeline>
    </div>
    {/* DS: Basic (from components/Timeline/Timeline.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Timeline data-testid='timeline'>
        <DS.TimelineItem>
          <DS.TimelineConnector>
            <DS.TimelineIndicator>1</DS.TimelineIndicator>
            <DS.TimelineSeparator />
          </DS.TimelineConnector>
        </DS.TimelineItem>
        <DS.TimelineItem>
          <DS.TimelineConnector>
            <DS.TimelineIndicator>2</DS.TimelineIndicator>
            <DS.TimelineSeparator />
          </DS.TimelineConnector>
        </DS.TimelineItem>
        <DS.TimelineItem>
          <DS.TimelineConnector>
            <DS.TimelineIndicator>3</DS.TimelineIndicator>
            <DS.TimelineSeparator />
          </DS.TimelineConnector>
        </DS.TimelineItem>
        <DS.TimelineItem>
          <DS.TimelineConnector>
            <DS.TimelineIndicator>4</DS.TimelineIndicator>
            <DS.TimelineSeparator />
          </DS.TimelineConnector>
        </DS.TimelineItem>
        <DS.TimelineItem>
          <DS.TimelineConnector>
            <DS.TimelineIndicator>5</DS.TimelineIndicator>
            <DS.TimelineSeparator />
          </DS.TimelineConnector>
        </DS.TimelineItem>
      </DS.Timeline>
    </div>
  </DS.VStack>
);

/** Content beside the rail. */
export const WithContent: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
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
    {/* DS: WithContent (from components/Timeline/Timeline.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='max-w-[360px]'>
        <DS.Timeline>
          <DS.TimelineItem>
            <DS.TimelineConnector>
              <DS.TimelineIndicator>1</DS.TimelineIndicator>
              <DS.TimelineSeparator />
            </DS.TimelineConnector>
            <DS.TimelineContent>
              <DS.TimelineTitle>Order placed</DS.TimelineTitle>
              <DS.TimelineDescription>The order was placed by the customer.</DS.TimelineDescription>
            </DS.TimelineContent>
          </DS.TimelineItem>
          <DS.TimelineItem>
            <DS.TimelineConnector>
              <DS.TimelineIndicator>2</DS.TimelineIndicator>
              <DS.TimelineSeparator />
            </DS.TimelineConnector>
            <DS.TimelineContent>
              <DS.TimelineTitle>Order confirmed</DS.TimelineTitle>
              <DS.TimelineDescription>Payment received, order confirmed.</DS.TimelineDescription>
            </DS.TimelineContent>
          </DS.TimelineItem>
          <DS.TimelineItem>
            <DS.TimelineConnector>
              <DS.TimelineIndicator>3</DS.TimelineIndicator>
              <DS.TimelineSeparator />
            </DS.TimelineConnector>
            <DS.TimelineContent>
              <DS.TimelineTitle>Order shipped</DS.TimelineTitle>
              <DS.TimelineDescription>
                The package left the warehouse and is on its way. This step has the longest
                description of the three, to show the connecting line stretching to match a taller
                row.
              </DS.TimelineDescription>
            </DS.TimelineContent>
          </DS.TimelineItem>
        </DS.Timeline>
      </div>
    </div>
  </DS.VStack>
);

/** The actor of an entry, composed in `TimelineContent` with the lab Avatar. */
export const WithAgent: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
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
    {/* DS: WithAgent (from components/Timeline/Timeline.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='max-w-[360px]'>
        <DS.Timeline data-testid='timeline'>
          <DS.TimelineItem>
            <DS.TimelineConnector>
              <DS.TimelineIndicator>1</DS.TimelineIndicator>
              <DS.TimelineSeparator />
            </DS.TimelineConnector>
            <DS.TimelineContent>
              <DS.TimelineTitle>Rule proposed</DS.TimelineTitle>
              <DS.HStack gap={4}>
                <DS.TimelineDescription>Proposed by</DS.TimelineDescription>
                <DS.AgentItem agent='trim' data-testid='timeline-agent'>
                  <DS.AvatarContent>
                    <DS.AvatarName>Trim</DS.AvatarName>
                  </DS.AvatarContent>
                </DS.AgentItem>
              </DS.HStack>
            </DS.TimelineContent>
          </DS.TimelineItem>
          <DS.TimelineItem>
            <DS.TimelineConnector>
              <DS.TimelineIndicator>2</DS.TimelineIndicator>
              <DS.TimelineSeparator />
            </DS.TimelineConnector>
            <DS.TimelineContent>
              <DS.TimelineTitle>Rule approved</DS.TimelineTitle>
              <DS.HStack gap={4}>
                <DS.TimelineDescription>Approved by</DS.TimelineDescription>
                <DS.Avatar size='sm' data-testid='timeline-person'>
                  <DS.AvatarFallback name='Artem Miskevich' />
                  <DS.AvatarContent>
                    <DS.AvatarName>Artem Miskevich</DS.AvatarName>
                  </DS.AvatarContent>
                </DS.Avatar>
              </DS.HStack>
            </DS.TimelineContent>
          </DS.TimelineItem>
          <DS.TimelineItem>
            <DS.TimelineConnector>
              <DS.TimelineIndicator>3</DS.TimelineIndicator>
              <DS.TimelineSeparator />
            </DS.TimelineConnector>
            <DS.TimelineContent>
              <DS.TimelineTitle>Rule applied</DS.TimelineTitle>
              <DS.HStack gap={4}>
                <DS.Text size='xs' color='secondary'>
                  Verified by
                </DS.Text>
                <DS.AgentItem agent='radar' size={16} data-testid='timeline-agent-xs'>
                  <DS.AvatarContent>
                    <DS.AvatarName>Radar</DS.AvatarName>
                  </DS.AvatarContent>
                </DS.AgentItem>
              </DS.HStack>
            </DS.TimelineContent>
          </DS.TimelineItem>
        </DS.Timeline>
      </div>
    </div>
  </DS.VStack>
);

/** Content with no rail at all. */
export const WithoutConnector: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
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
    {/* DS: WithoutConnector (from components/Timeline/Timeline.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Timeline>
        <DS.TimelineItem>
          <DS.TimelineContent>
            <DS.TimelineTitle>Order placed</DS.TimelineTitle>
            <DS.TimelineDescription>The order was placed by the customer.</DS.TimelineDescription>
          </DS.TimelineContent>
        </DS.TimelineItem>
        <DS.TimelineItem>
          <DS.TimelineContent>
            <DS.TimelineTitle>Order confirmed</DS.TimelineTitle>
            <DS.TimelineDescription>Payment received, order confirmed.</DS.TimelineDescription>
          </DS.TimelineContent>
        </DS.TimelineItem>
        <DS.TimelineItem>
          <DS.TimelineContent>
            <DS.TimelineTitle>Order shipped</DS.TimelineTitle>
            <DS.TimelineDescription>
              The package left the warehouse and is on its way. This step has the longest
              description of the three, to show the connecting line stretching to match a taller
              row.
            </DS.TimelineDescription>
          </DS.TimelineContent>
        </DS.TimelineItem>
      </DS.Timeline>
    </div>
  </DS.VStack>
);
