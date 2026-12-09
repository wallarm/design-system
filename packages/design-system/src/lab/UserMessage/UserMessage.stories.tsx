import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
// No lab MessageActions yet (plan wave 2): the DS row, whose MessageAction reaches Ark through the
// DS Tooltip. Swap to '../MessageActions' when that twin lands.
import { MessageAction, MessageActions, MessageTimestamp } from '../../components/MessageActions';
import { VStack } from '../../components/Stack';
import * as DsStories from '../../components/UserMessage/UserMessage.stories';
import { Copyable, CopyableIcon } from '../Copyable';
import { UserMessage, UserMessageBubble, UserMessageShowMore } from './index';

const DESCRIPTION = [
  'The lab UserMessage above, the DS `UserMessage` story below.',
  'The twin is the DS file re-exported (an article, a bubble and a native button toggle: no Ark, no role or keys for a behaviors primitive to own), so markup, classes and props are the same by construction.',
  'With Actions uses the lab Copyable and, until its twin lands, the DS MessageActions row.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/UserMessage',
  component: UserMessage,
  subcomponents: { UserMessageBubble, UserMessageShowMore },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  decorators: [
    Story => (
      <div className='w-420'>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof UserMessage>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

const LONG = Array.from(
  { length: 16 },
  (_, i) =>
    `Line ${i + 1}: check the blocked requests from 203.0.113.${i + 1} against the API inventory.`,
).join('\n');

/** A one-line question: the bubble hugs its text and is 44px tall. Lab above, DS below. */
export const Short: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <UserMessage data-testid='short'>
        <UserMessageBubble>Show me blocked attacks for the last 24 hours</UserMessageBubble>
      </UserMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Short />
    </div>
  </VStack>
);

/** Line breaks and indentation in the text are kept as typed. Lab above, DS below. */
export const Multiline: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <UserMessage data-testid='multiline'>
        <UserMessageBubble>
          {
            'Compare these two endpoints:\n  - POST /api/v1/login\n  - POST /api/v2/login\n\nWhich one gets more attacks?'
          }
        </UserMessageBubble>
      </UserMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Multiline />
    </div>
  </VStack>
);

/**
 * Text longer than 11 lines is clamped under a fade with Show more. Click it to expand;
 * the same button then reads Show less and collapses the text again. Lab above, DS below.
 */
export const LongCollapsed: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <UserMessage data-testid='long'>
        <UserMessageBubble>{LONG}</UserMessageBubble>
      </UserMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.LongCollapsed />
    </div>
  </VStack>
);

/** With the user actions row — timestamp, then Copy — revealed on hover or focus. Lab above, DS below. */
export const WithActions: StoryFn<typeof meta> = () => {
  const text = 'Show me blocked attacks for the last 24 hours';

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <UserMessage data-testid='with-actions'>
          <UserMessageBubble>{text}</UserMessageBubble>
          <MessageActions>
            <MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</MessageTimestamp>
            <Copyable text={text}>
              <MessageAction aria-label='Copy'>
                <CopyableIcon />
              </MessageAction>
            </Copyable>
          </MessageActions>
        </UserMessage>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.WithActions />
      </div>
    </VStack>
  );
};

/**
 * Pass your own `UserMessageShowMore` to `showMore` for custom labels or analytics:
 * `data-analytics-id` lands on the real `<button>`. Lab above, DS below.
 */
export const CustomShowMore: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <UserMessage data-testid='custom'>
        <UserMessageBubble
          showMore={
            <UserMessageShowMore
              showMoreLabel='Expand'
              showLessLabel='Collapse'
              data-analytics-id='WALLY_USER_MESSAGE_TOGGLE'
            />
          }
        >
          {LONG}
        </UserMessageBubble>
      </UserMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.CustomShowMore />
    </div>
  </VStack>
);
