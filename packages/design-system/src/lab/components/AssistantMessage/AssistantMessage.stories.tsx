import { type FC, useEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/AssistantMessage/AssistantMessage.stories';
import { COT_TEXT, HOSTILE, WALLY_ANSWER } from '../../../components/AssistantMessage/mocks';
import { VStack } from '../../../components/Stack';
import {
  Brain,
  Database,
  Ellipsis,
  RefreshCcw,
  Search,
  ThumbsDown,
  ThumbsUp,
} from '../../../icons';
import { ApprovalCard, ApprovalCardActions, ApprovalCardContent } from '../ApprovalCard';
import { Button } from '../Button';
import { ChainOfThought, ChainOfThoughtStep } from '../ChainOfThought';
import { CodeSnippetAdapterProvider, InlineCodeSnippet, loadPrismAdapter } from '../CodeSnippet';
import { Copyable, CopyableIcon } from '../Copyable';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { MessageAction, MessageActions, MessageTimestamp } from '../MessageActions';
import {
  AssistantMessage,
  AssistantMessageContent,
  AssistantMessageError,
  AssistantMessageLoader,
  AssistantMessageMarkdown,
  type AssistantMessageMarkdownComponents,
  AssistantMessageMarkdownLink,
} from './index';

const DESCRIPTION = [
  'The lab AssistantMessage above, the DS `AssistantMessage` story below.',
  'The message, content, loader, error and table are the DS files re-exported; `AssistantMessageMarkdown` is the DS renderer with the lab parts as defaults: the code block and inline code on the lab CodeSnippet, links on the lab Link, `hr` on the lab Separator.',
  'The composed parts are lab twins: ChainOfThought, ApprovalCard, Button, Copyable, DropdownMenu and MessageActions.',
  'What differs: a markdown link carries the kernel `data-slot="button"`, not `assistant-message-markdown-link`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/AssistantMessage',
  component: AssistantMessage,
  subcomponents: {
    AssistantMessageContent,
    AssistantMessageLoader,
    AssistantMessageError,
    AssistantMessageMarkdown,
  },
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
} satisfies Meta<typeof AssistantMessage>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
const ANSWER_TEXT = 'Blocked 1,204 SQL injection attempts on /api/login in the last 24 hours.';

/** A rendered markdown answer: a heading, paragraphs and a list with inline code. Lab above, DS below. */
export const AnswerProse: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='prose'>
        <AssistantMessageContent>
          <h3>Blocked attacks, last 24 hours</h3>
          <p>
            Wallarm blocked 1,204 SQL injection attempts, almost all against{' '}
            <InlineCodeSnippet code='/api/login' size='sm' />.
          </p>
          <ul>
            <li>
              Most came from <InlineCodeSnippet code='203.0.113.0/24' size='sm' />.
            </li>
            <li>The peak was at 03:00 UTC.</li>
            <li>No request reached the application.</li>
          </ul>
          <p>Want me to add a rule that denies the whole subnet?</p>
        </AssistantMessageContent>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.AnswerProse />
    </div>
  </VStack>
);

/** The reasoning above the answer: collapsed in the first message, open in the second. Lab above, DS below. */
export const WithReasoning: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex flex-col gap-24'>
        <AssistantMessage data-testid='collapsed'>
          <ChainOfThought>
            <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s'>
              <p>
                The user wants blocked attacks for a day. Query the events, then group them by path.
              </p>
            </ChainOfThoughtStep>
            <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
            <ChainOfThoughtStep icon={<Database />} label='Queried attack events' />
          </ChainOfThought>
          <AssistantMessageContent>
            <h3>Blocked attacks, last 24 hours</h3>
            <p>
              Wallarm blocked 1,204 SQL injection attempts, almost all against{' '}
              <InlineCodeSnippet code='/api/login' size='sm' />.
            </p>
            <ul>
              <li>
                Most came from <InlineCodeSnippet code='203.0.113.0/24' size='sm' />.
              </li>
              <li>The peak was at 03:00 UTC.</li>
              <li>No request reached the application.</li>
            </ul>
            <p>Want me to add a rule that denies the whole subnet?</p>
          </AssistantMessageContent>
        </AssistantMessage>
        <AssistantMessage data-testid='expanded'>
          <ChainOfThought>
            <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s' defaultOpen>
              <p>
                The user wants blocked attacks for a day. Query the events, then group them by path.
              </p>
            </ChainOfThoughtStep>
            <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
            <ChainOfThoughtStep icon={<Database />} label='Queried attack events' />
          </ChainOfThought>
          <AssistantMessageContent>
            <h3>Blocked attacks, last 24 hours</h3>
            <p>
              Wallarm blocked 1,204 SQL injection attempts, almost all against{' '}
              <InlineCodeSnippet code='/api/login' size='sm' />.
            </p>
            <ul>
              <li>
                Most came from <InlineCodeSnippet code='203.0.113.0/24' size='sm' />.
              </li>
              <li>The peak was at 03:00 UTC.</li>
              <li>No request reached the application.</li>
            </ul>
            <p>Want me to add a rule that denies the whole subnet?</p>
          </AssistantMessageContent>
        </AssistantMessage>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithReasoning />
    </div>
  </VStack>
);

/** The latest answer forces its actions on with `visible`. Lab above, DS below. */
export const WithActionsVisible: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='with-actions'>
        <ChainOfThought>
          <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s'>
            <p>
              The user wants blocked attacks for a day. Query the events, then group them by path.
            </p>
          </ChainOfThoughtStep>
          <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
          <ChainOfThoughtStep icon={<Database />} label='Queried attack events' />
        </ChainOfThought>
        <AssistantMessageContent>
          <h3>Blocked attacks, last 24 hours</h3>
          <p>
            Wallarm blocked 1,204 SQL injection attempts, almost all against{' '}
            <InlineCodeSnippet code='/api/login' size='sm' />.
          </p>
          <ul>
            <li>
              Most came from <InlineCodeSnippet code='203.0.113.0/24' size='sm' />.
            </li>
            <li>The peak was at 03:00 UTC.</li>
            <li>No request reached the application.</li>
          </ul>
          <p>Want me to add a rule that denies the whole subnet?</p>
        </AssistantMessageContent>
        <MessageActions visible>
          <Copyable text={ANSWER_TEXT}>
            <MessageAction aria-label='Copy'>
              <CopyableIcon />
            </MessageAction>
          </Copyable>
          <MessageAction aria-label='Good response'>
            <ThumbsUp />
          </MessageAction>
          <MessageAction aria-label='Bad response'>
            <ThumbsDown />
          </MessageAction>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <MessageAction aria-label='More actions'>
                <Ellipsis />
              </MessageAction>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Regenerate</DropdownMenuItem>
              <DropdownMenuItem>Report a problem</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
        </MessageActions>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithActionsVisible />
    </div>
  </VStack>
);

/** Reasoning, a full-width `ApprovalCard`, the answer and its actions. Lab above, DS below. */
export const WithApproval: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='with-approval'>
        <ChainOfThought>
          <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s'>
            <p>
              The user wants blocked attacks for a day. Query the events, then group them by path.
            </p>
          </ChainOfThoughtStep>
          <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
          <ChainOfThoughtStep icon={<Database />} label='Queried attack events' />
        </ChainOfThought>
        <ApprovalCard>
          <ApprovalCardContent>
            Add 203.0.113.0/24 to the denylist on all applications
          </ApprovalCardContent>
          <ApprovalCardActions>
            <Button>Allow</Button>
            <Button variant='secondary' color='neutral'>
              Reject
            </Button>
          </ApprovalCardActions>
        </ApprovalCard>
        <AssistantMessageContent>
          <h3>Blocked attacks, last 24 hours</h3>
          <p>
            Wallarm blocked 1,204 SQL injection attempts, almost all against{' '}
            <InlineCodeSnippet code='/api/login' size='sm' />.
          </p>
          <ul>
            <li>
              Most came from <InlineCodeSnippet code='203.0.113.0/24' size='sm' />.
            </li>
            <li>The peak was at 03:00 UTC.</li>
            <li>No request reached the application.</li>
          </ul>
          <p>Want me to add a rule that denies the whole subnet?</p>
        </AssistantMessageContent>
        <MessageActions visible>
          <Copyable text={ANSWER_TEXT}>
            <MessageAction aria-label='Copy'>
              <CopyableIcon />
            </MessageAction>
          </Copyable>
          <MessageAction aria-label='Good response'>
            <ThumbsUp />
          </MessageAction>
          <MessageAction aria-label='Bad response'>
            <ThumbsDown />
          </MessageAction>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <MessageAction aria-label='More actions'>
                <Ellipsis />
              </MessageAction>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Regenerate</DropdownMenuItem>
              <DropdownMenuItem>Report a problem</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
        </MessageActions>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithApproval />
    </div>
  </VStack>
);

/** The actions row stays transparent until the message is hovered or holds focus. Lab above, DS below. */
export const WithActionsOnHover: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='hover-actions'>
        <AssistantMessageContent>
          <h3>Blocked attacks, last 24 hours</h3>
          <p>
            Wallarm blocked 1,204 SQL injection attempts, almost all against{' '}
            <InlineCodeSnippet code='/api/login' size='sm' />.
          </p>
          <ul>
            <li>
              Most came from <InlineCodeSnippet code='203.0.113.0/24' size='sm' />.
            </li>
            <li>The peak was at 03:00 UTC.</li>
            <li>No request reached the application.</li>
          </ul>
          <p>Want me to add a rule that denies the whole subnet?</p>
        </AssistantMessageContent>
        <MessageActions>
          <Copyable text={ANSWER_TEXT}>
            <MessageAction aria-label='Copy'>
              <CopyableIcon />
            </MessageAction>
          </Copyable>
          <MessageAction aria-label='Good response'>
            <ThumbsUp />
          </MessageAction>
          <MessageAction aria-label='Bad response'>
            <ThumbsDown />
          </MessageAction>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <MessageAction aria-label='More actions'>
                <Ellipsis />
              </MessageAction>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Regenerate</DropdownMenuItem>
              <DropdownMenuItem>Report a problem</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
        </MessageActions>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithActionsOnHover />
    </div>
  </VStack>
);

/** `aria-busy` while the answer streams, with the running step. Lab above, DS below. */
export const Streaming: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='streaming' aria-busy>
        <ChainOfThought>
          <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
          <ChainOfThoughtStep
            icon={<Database />}
            label='Querying attack events...'
            status='running'
          />
        </ChainOfThought>
        <AssistantMessageContent>
          <p>Wallarm blocked 1,204 SQL injection attempts, almost all against</p>
        </AssistantMessageContent>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Streaming />
    </div>
  </VStack>
);

/** Only the "Working..." loader before the first output. Lab above, DS below. */
export const Loading: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='loading' aria-busy>
        <AssistantMessageLoader />
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Loading />
    </div>
  </VStack>
);

/** A failed answer with the app's own Retry button (the lab Button). Lab above, DS below. */
export const ErrorState: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='error'>
        <AssistantMessageContent>
          <p>Wallarm blocked 1,204 SQL injection attempts, almost all against</p>
        </AssistantMessageContent>
        <AssistantMessageError
          action={
            <Button
              variant='ghost'
              color='neutral'
              size='small'
              data-testid='error--error--retry'
              data-analytics-id='WALLY_ANSWER_RETRY'
            >
              <RefreshCcw />
              Retry
            </Button>
          }
        >
          The connection was lost before the answer finished.
        </AssistantMessageError>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.ErrorState />
    </div>
  </VStack>
);

/** `data-analytics-*` lands on the real nodes. Lab above, DS below. */
export const Analytics: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='analytics' data-analytics-id='WALLY_ANSWER'>
        <AssistantMessageContent data-analytics-id='WALLY_ANSWER_CONTENT'>
          <p>{ANSWER_TEXT}</p>
        </AssistantMessageContent>
        <MessageActions visible>
          <Copyable text={ANSWER_TEXT}>
            <MessageAction aria-label='Copy' data-analytics-id='WALLY_ANSWER_COPY'>
              <CopyableIcon />
            </MessageAction>
          </Copyable>
        </MessageActions>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Analytics />
    </div>
  </VStack>
);

/** Every GFM element through the lab renderer, highlighted by the lazy Prism adapter. Lab above, DS below. */
export const Markdown: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
        <AssistantMessage data-testid='markdown'>
          <AssistantMessageContent>
            <AssistantMessageMarkdown text={WALLY_ANSWER} />
          </AssistantMessageContent>
        </AssistantMessage>
      </CodeSnippetAdapterProvider>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Markdown />
    </div>
  </VStack>
);

/** A timer grows the snapshot with `streaming`; Replay streams it again. Lab above, DS below. */
export const MarkdownStreaming: StoryFn<typeof meta> = () => {
  const [length, setLength] = useState(0);
  const streaming = length < WALLY_ANSWER.length;

  useEffect(() => {
    if (length >= WALLY_ANSWER.length) return;
    const id = setTimeout(() => setLength(Math.min(length + 6, WALLY_ANSWER.length)), 40);
    return () => clearTimeout(id);
  }, [length]);

  const handleClick = () => {
    setLength(0);
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex flex-col items-start gap-16'>
          <CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
            <AssistantMessage data-testid='markdown-streaming' aria-busy={streaming}>
              <AssistantMessageContent>
                <AssistantMessageMarkdown
                  text={WALLY_ANSWER.slice(0, length)}
                  streaming={streaming}
                />
              </AssistantMessageContent>
            </AssistantMessage>
          </CodeSnippetAdapterProvider>
          <Button
            variant='outline'
            color='neutral'
            size='small'
            disabled={streaming}
            data-testid='markdown-streaming--replay'
            onClick={handleClick}
          >
            <RefreshCcw />
            Replay
          </Button>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.MarkdownStreaming />
      </div>
    </VStack>
  );
};

/** `variant='chain-of-thought'` inside a step: muted, non-copyable inline code, 12px links. Lab above, DS below. */
export const MarkdownInChainOfThought: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='cot-markdown'>
        <ChainOfThought>
          <ChainOfThoughtStep label='Thought for 5s' icon={<Brain />} defaultOpen>
            <AssistantMessageMarkdown variant='chain-of-thought' text={COT_TEXT} />
          </ChainOfThoughtStep>
        </ChainOfThought>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.MarkdownInChainOfThought />
    </div>
  </VStack>
);

/** Untrusted text: raw HTML as typed, unsafe links as text, images as alt text. Lab above, DS below. */
export const MarkdownUnsafeContent: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='unsafe-markdown'>
        <AssistantMessageContent>
          <AssistantMessageMarkdown text={HOSTILE} />
        </AssistantMessageContent>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.MarkdownUnsafeContent />
    </div>
  </VStack>
);

/** Module scope: a new map on every render would re-render every block. */
const MARKDOWN_COMPONENTS: Partial<AssistantMessageMarkdownComponents> = {
  a: props => <AssistantMessageMarkdownLink {...props} data-analytics-id='wally.answer.link' />,
  img: ({ src, alt }) =>
    new URL(src, window.location.href).origin === window.location.origin ? (
      <img src={src} alt={alt} className='size-32' />
    ) : (
      alt
    ),
};

/** `components` overrides elements: links get an analytics id, same-origin images render. Lab above, DS below. */
export const MarkdownCustomElements: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AssistantMessage data-testid='custom-markdown'>
        <AssistantMessageContent>
          <AssistantMessageMarkdown
            components={MARKDOWN_COMPONENTS}
            text={
              'Read the [rule guide](https://docs.wallarm.com/user-guides/rules/) first.\n\n![Wallarm logo](./favicon.svg)\n\n![tracker](https://evil.example/p.gif)'
            }
          />
        </AssistantMessageContent>
      </AssistantMessage>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.MarkdownCustomElements />
    </div>
  </VStack>
);
