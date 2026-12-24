import { Fragment, useEffect, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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
  // DS: Default (from components/Conversation/Conversation.stories.tsx)
  const [dsTurns, setDsTurns] = useState(HISTORY);
  const [dsValue, setDsValue] = useState('');
  const dsLastId = dsTurns[dsTurns.length - 1]?.id;
  const handleDsSubmit = (question: string) => {
    setDsTurns(previous => [
      ...previous,
      { id: `u${previous.length}`, question, answer: ANSWER.slice(0, 2) },
    ]);
    setDsValue('');
  };

  return (
    <DS.VStack gap={32}>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
            </DS.ChatHeader>
            <DS.Conversation autoScrollKey={dsLastId}>
              <DS.ConversationContent>
                {dsTurns.map((turn, index) => (
                  <Fragment key={turn.id}>
                    <DS.UserMessage data-testid={`conversation--user-message-${index}`}>
                      <DS.UserMessageBubble>{turn.question}</DS.UserMessageBubble>
                      <DS.MessageActions>
                        <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>
                          2m ago
                        </DS.MessageTimestamp>
                      </DS.MessageActions>
                    </DS.UserMessage>
                    <DS.AssistantMessage data-testid={`conversation--assistant-message-${index}`}>
                      <DS.AssistantMessageContent>
                        {turn.answer.map(paragraph => (
                          <p key={paragraph}>{paragraph}</p>
                        ))}
                      </DS.AssistantMessageContent>
                      <DS.MessageActions visible>
                        <DS.MessageTimestamp dateTime='2026-10-21T09:42:00Z'>
                          1m ago
                        </DS.MessageTimestamp>
                      </DS.MessageActions>
                    </DS.AssistantMessage>
                  </Fragment>
                ))}
              </DS.ConversationContent>
              <DS.ConversationScrollButton />
            </DS.Conversation>
            <DS.ChatFooter>
              <DS.ChatInput value={dsValue} onValueChange={setDsValue} onSubmit={handleDsSubmit}>
                <DS.ChatInputTextarea />
                <DS.ChatInputSubmit />
              </DS.ChatInput>
            </DS.ChatFooter>
          </DS.Chat>
        </div>
      </div>
    </DS.VStack>
  );
};

/** `ConversationEmptyState` with greeting pills, over the `strong` background. Lab above, DS below. */
export const Empty: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');

  const handleSubmit = () => {
    setValue('');
  };
  // DS: Empty (from components/Conversation/Conversation.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const handleDsSubmit = () => {
    setDsValue('');
  };

  return (
    <DS.VStack gap={32}>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat' background='strong'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
            </DS.ChatHeader>
            <DS.Conversation>
              <DS.ConversationContent>
                <DS.ConversationEmptyState>
                  <DS.ChatSuggestions placement='greeting' label='Suggestions'>
                    <DS.ChatSuggestion data-testid='chat--suggestion-0'>
                      Why was this request blocked?
                    </DS.ChatSuggestion>
                    <DS.ChatSuggestion data-testid='chat--suggestion-1'>
                      Show top attacked endpoints
                    </DS.ChatSuggestion>
                  </DS.ChatSuggestions>
                </DS.ConversationEmptyState>
              </DS.ConversationContent>
              <DS.ConversationScrollButton />
            </DS.Conversation>
            <DS.ChatFooter>
              <DS.ChatInput value={dsValue} onValueChange={setDsValue} onSubmit={handleDsSubmit}>
                <DS.ChatInputTextarea />
                <DS.ChatInputSubmit />
              </DS.ChatInput>
            </DS.ChatFooter>
          </DS.Chat>
        </div>
      </div>
    </DS.VStack>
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
  // DS: Streaming (from components/Conversation/Conversation.stories.tsx)
  const [dsCount, setDsCount] = useState(1);
  const dsStreaming = dsCount < ANSWER.length;
  useEffect(() => {
    if (!dsStreaming) return;
    const timer = setInterval(() => setDsCount(value => value + 1), 600);
    return () => clearInterval(timer);
  }, [dsStreaming]);

  return (
    <DS.VStack gap={32}>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
            </DS.ChatHeader>
            <DS.Conversation>
              <DS.ConversationContent aria-busy={dsStreaming}>
                {HISTORY.map((turn, index) => (
                  <Fragment key={turn.id}>
                    <DS.UserMessage data-testid={`conversation--user-message-${index}`}>
                      <DS.UserMessageBubble>{turn.question}</DS.UserMessageBubble>
                      <DS.MessageActions>
                        <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>
                          2m ago
                        </DS.MessageTimestamp>
                      </DS.MessageActions>
                    </DS.UserMessage>
                    <DS.AssistantMessage data-testid={`conversation--assistant-message-${index}`}>
                      <DS.AssistantMessageContent>
                        {turn.answer.map(paragraph => (
                          <p key={paragraph}>{paragraph}</p>
                        ))}
                      </DS.AssistantMessageContent>
                      <DS.MessageActions visible>
                        <DS.MessageTimestamp dateTime='2026-10-21T09:42:00Z'>
                          1m ago
                        </DS.MessageTimestamp>
                      </DS.MessageActions>
                    </DS.AssistantMessage>
                  </Fragment>
                ))}
                <DS.AssistantMessage
                  data-testid='conversation--streaming-message'
                  aria-busy={dsStreaming}
                >
                  <DS.AssistantMessageContent>
                    {ANSWER.slice(0, dsCount).map(paragraph => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </DS.AssistantMessageContent>
                </DS.AssistantMessage>
              </DS.ConversationContent>
              <DS.ConversationScrollButton />
            </DS.Conversation>
          </DS.Chat>
        </div>
      </div>
    </DS.VStack>
  );
};

/**
 * `data-analytics-id` on `ConversationScrollButton` lands on its `<button>`. Scroll the log up to
 * reveal it. Keep analytics off the `Conversation` root — a click anywhere inside would resolve to it.
 * Lab above, DS below.
 */
export const Analytics: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Analytics (from components/Conversation/Conversation.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-640 w-480'>
        <DS.Chat data-testid='chat'>
          <DS.ChatHeader>
            <DS.ChatHeaderTitle />
          </DS.ChatHeader>
          <DS.Conversation>
            <DS.ConversationContent>
              {HISTORY.map((turn, index) => (
                <Fragment key={turn.id}>
                  <DS.UserMessage data-testid={`conversation--user-message-${index}`}>
                    <DS.UserMessageBubble>{turn.question}</DS.UserMessageBubble>
                    <DS.MessageActions>
                      <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>
                        2m ago
                      </DS.MessageTimestamp>
                    </DS.MessageActions>
                  </DS.UserMessage>
                  <DS.AssistantMessage data-testid={`conversation--assistant-message-${index}`}>
                    <DS.AssistantMessageContent>
                      {turn.answer.map(paragraph => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </DS.AssistantMessageContent>
                    <DS.MessageActions visible>
                      <DS.MessageTimestamp dateTime='2026-10-21T09:42:00Z'>
                        1m ago
                      </DS.MessageTimestamp>
                    </DS.MessageActions>
                  </DS.AssistantMessage>
                </Fragment>
              ))}
            </DS.ConversationContent>
            <DS.ConversationScrollButton data-analytics-id='WALLY_SCROLL_TO_LATEST' />
          </DS.Conversation>
        </DS.Chat>
      </div>
    </div>
  </DS.VStack>
);
