import { type FC, Fragment, useEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Conversation/Conversation.stories';
import { VStack } from '../../../components/Stack';
import { AssistantMessage, AssistantMessageContent } from '../AssistantMessage';
import {
  Chat,
  ChatFooter,
  ChatHeader,
  ChatHeaderTitle,
  ChatSuggestion,
  ChatSuggestions,
} from '../Chat';
import { ChatInput, ChatInputSubmit, ChatInputTextarea } from '../ChatInput';
import { MessageActions, MessageTimestamp } from '../MessageActions';
import { UserMessage, UserMessageBubble } from '../UserMessage';
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from './index';

const DESCRIPTION = [
  'The lab Conversation above, the DS `AI/Conversation` story below.',
  '`Conversation`, `ConversationContent` and `ConversationEmptyState` are the DS files re-exported (no Ark), so the stick-to-bottom engine, markup and classes are the same by construction.',
  '`ConversationScrollButton` is the lab Button in a lab Tooltip: the tooltip anchors to the button node, so no Ark `ids` are needed.',
  'The lab half composes the lab Chat, ChatInput, MessageActions, UserMessage and AssistantMessage.',
  'What differs: the scroll button carries the kernel `data-slot="button"`, not `conversation-scroll-button`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Conversation',
  component: Conversation,
  subcomponents: { ConversationContent, ConversationEmptyState, ConversationScrollButton },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Conversation>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

const TOPICS = ['/api/login', '/api/orders', '/graphql', '/api/users', '/checkout', '/search'];

const HISTORY = TOPICS.map((path, index) => ({
  id: `u${index}`,
  question: `Why were requests to ${path} blocked?`,
  answer: [
    `Wallarm blocked ${120 * (index + 1)} attack attempts against ${path} in the last 24 hours.`,
    'Most of them were SQL injection probes from a single /24 network; none reached the application.',
  ],
}));

const ANSWER = [
  'Wallarm blocked 1,204 SQL injection attempts against /api/login last night.',
  'Almost all of them came from 203.0.113.0/24, peaking at 03:00 UTC.',
  'The matched rule is "SQLi in query parameters"; it has been in blocking mode since June.',
  'No request reached the application, and no credentials were exposed.',
  'You can deny the network in IP lists, or keep monitoring: the rate is already dropping.',
];

/**
 * A long history that opens at the latest message. Sending a message appends a turn and changes
 * `autoScrollKey`, so the view re-sticks even after the reader scrolled up. Lab above, DS below.
 */
export const Default: StoryFn<typeof meta> = () => {
  const [turns, setTurns] = useState(HISTORY);
  const [value, setValue] = useState('');
  const lastId = turns[turns.length - 1]?.id;

  const handleSubmit = (question: string) => {
    setTurns(previous => [
      ...previous,
      { id: `u${previous.length}`, question, answer: ANSWER.slice(0, 2) },
    ]);
    setValue('');
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
            <ChatHeader>
              <ChatHeaderTitle />
            </ChatHeader>
            <Conversation autoScrollKey={lastId}>
              <ConversationContent>
                {turns.map((turn, index) => (
                  <Fragment key={turn.id}>
                    <UserMessage data-testid={`conversation--user-message-${index}`}>
                      <UserMessageBubble>{turn.question}</UserMessageBubble>
                      <MessageActions>
                        <MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</MessageTimestamp>
                      </MessageActions>
                    </UserMessage>
                    <AssistantMessage data-testid={`conversation--assistant-message-${index}`}>
                      <AssistantMessageContent>
                        {turn.answer.map(paragraph => (
                          <p key={paragraph}>{paragraph}</p>
                        ))}
                      </AssistantMessageContent>
                      <MessageActions visible>
                        <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
                      </MessageActions>
                    </AssistantMessage>
                  </Fragment>
                ))}
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>
            <ChatFooter>
              <ChatInput value={value} onValueChange={setValue} onSubmit={handleSubmit}>
                <ChatInputTextarea />
                <ChatInputSubmit />
              </ChatInput>
            </ChatFooter>
          </Chat>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Default />
      </div>
    </VStack>
  );
};

/** `ConversationEmptyState` with greeting pills, over the `strong` background. Lab above, DS below. */
export const Empty: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');

  const handleSubmit = () => {
    setValue('');
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat' background='strong'>
            <ChatHeader>
              <ChatHeaderTitle />
            </ChatHeader>
            <Conversation>
              <ConversationContent>
                <ConversationEmptyState>
                  <ChatSuggestions placement='greeting' label='Suggestions'>
                    <ChatSuggestion data-testid='chat--suggestion-0'>
                      Why was this request blocked?
                    </ChatSuggestion>
                    <ChatSuggestion data-testid='chat--suggestion-1'>
                      Show top attacked endpoints
                    </ChatSuggestion>
                  </ChatSuggestions>
                </ConversationEmptyState>
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>
            <ChatFooter>
              <ChatInput value={value} onValueChange={setValue} onSubmit={handleSubmit}>
                <ChatInputTextarea />
                <ChatInputSubmit />
              </ChatInput>
            </ChatFooter>
          </Chat>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Empty />
      </div>
    </VStack>
  );
};

/**
 * A paragraph streams in every 600ms. The view follows the growing answer; scroll up and it stops
 * following and the scroll button appears. Lab above, DS below (each streams on its own timer).
 */
export const Streaming: StoryFn<typeof meta> = () => {
  const [count, setCount] = useState(1);
  const streaming = count < ANSWER.length;

  useEffect(() => {
    if (!streaming) return;
    const timer = setInterval(() => setCount(value => value + 1), 600);
    return () => clearInterval(timer);
  }, [streaming]);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
            <ChatHeader>
              <ChatHeaderTitle />
            </ChatHeader>
            <Conversation>
              <ConversationContent aria-busy={streaming}>
                {HISTORY.map((turn, index) => (
                  <Fragment key={turn.id}>
                    <UserMessage data-testid={`conversation--user-message-${index}`}>
                      <UserMessageBubble>{turn.question}</UserMessageBubble>
                      <MessageActions>
                        <MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</MessageTimestamp>
                      </MessageActions>
                    </UserMessage>
                    <AssistantMessage data-testid={`conversation--assistant-message-${index}`}>
                      <AssistantMessageContent>
                        {turn.answer.map(paragraph => (
                          <p key={paragraph}>{paragraph}</p>
                        ))}
                      </AssistantMessageContent>
                      <MessageActions visible>
                        <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
                      </MessageActions>
                    </AssistantMessage>
                  </Fragment>
                ))}
                <AssistantMessage
                  data-testid='conversation--streaming-message'
                  aria-busy={streaming}
                >
                  <AssistantMessageContent>
                    {ANSWER.slice(0, count).map(paragraph => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </AssistantMessageContent>
                </AssistantMessage>
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>
          </Chat>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Streaming />
      </div>
    </VStack>
  );
};

/**
 * `data-analytics-id` on `ConversationScrollButton` lands on its `<button>`. Scroll the log up to
 * reveal it. Keep analytics off the `Conversation` root — a click anywhere inside would resolve to it.
 * Lab above, DS below.
 */
export const Analytics: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-640 w-480'>
        <Chat data-testid='chat'>
          <ChatHeader>
            <ChatHeaderTitle />
          </ChatHeader>
          <Conversation>
            <ConversationContent>
              {HISTORY.map((turn, index) => (
                <Fragment key={turn.id}>
                  <UserMessage data-testid={`conversation--user-message-${index}`}>
                    <UserMessageBubble>{turn.question}</UserMessageBubble>
                    <MessageActions>
                      <MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</MessageTimestamp>
                    </MessageActions>
                  </UserMessage>
                  <AssistantMessage data-testid={`conversation--assistant-message-${index}`}>
                    <AssistantMessageContent>
                      {turn.answer.map(paragraph => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </AssistantMessageContent>
                    <MessageActions visible>
                      <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
                    </MessageActions>
                  </AssistantMessage>
                </Fragment>
              ))}
            </ConversationContent>
            <ConversationScrollButton data-analytics-id='WALLY_SCROLL_TO_LATEST' />
          </Conversation>
        </Chat>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Analytics />
    </div>
  </VStack>
);
