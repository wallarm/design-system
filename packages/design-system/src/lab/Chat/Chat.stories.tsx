import { type FC, type MouseEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
// The DS AssistantMessage files: a plain article and a prose div (no Ark) until the twin lands.
import { AssistantMessage } from '../../components/AssistantMessage/AssistantMessage';
import { AssistantMessageContent } from '../../components/AssistantMessage/AssistantMessageContent';
import * as DsStories from '../../components/Chat/Chat.stories';
import {
  ChatPermissions,
  ChatPermissionsContent,
  ChatPermissionsItem,
  type ChatPermissionsItemCheckedChangeDetails,
  ChatPermissionsTrigger,
} from '../../components/ChatPermissions';
import {
  Brain,
  Database,
  Ellipsis,
  History,
  Plus,
  Search,
  ShieldBan,
  ThumbsDown,
  ThumbsUp,
  X,
} from '../../icons';
import {
  ApprovalCard,
  ApprovalCardActions,
  ApprovalCardContent,
  type ApprovalCardStatus,
} from '../ApprovalCard';
import { Button } from '../Button';
import { ChainOfThought, ChainOfThoughtStep } from '../ChainOfThought';
import { ChatInput, ChatInputSubmit, ChatInputTextarea } from '../ChatInput';
import { InlineCodeSnippet } from '../CodeSnippet';
import { Copyable, CopyableIcon } from '../Copyable';
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '../Drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { MessageAction, MessageActions, MessageTimestamp } from '../MessageActions';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import { Separator } from '../Separator';
import { HStack, VStack } from '../Stack';
import { UserMessage, UserMessageBubble } from '../UserMessage';
import {
  Chat,
  type ChatBackground,
  ChatBody,
  ChatFooter,
  ChatGreeting,
  ChatHeader,
  ChatHeaderActions,
  ChatHeaderTitle,
  ChatSuggestion,
  ChatSuggestions,
  ChatTrigger,
} from './index';

const DESCRIPTION = [
  'The lab Chat above, the DS `AI/Chat` story below.',
  'Every part but `ChatTrigger` is the DS file re-exported (no Ark), so markup, classes and props are the same by construction.',
  '`ChatTrigger` is the lab Button in a lab Tooltip: the tooltip anchors to the button node, so a `DrawerTrigger asChild` needs no Ark `ids`.',
  'The lab half composes the lab Button, DropdownMenu, Separator, Select, Drawer, ChatInput, MessageActions, Copyable, ChainOfThought, InlineCodeSnippet, ApprovalCard and UserMessage;',
  '`AssistantMessage` and `ChatPermissions` stay the DS ones until their twins land.',
  'What differs: the trigger carries the kernel `data-slot="button"`, not `chat-trigger`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Chat',
  component: Chat,
  subcomponents: {
    ChatHeader,
    ChatHeaderTitle,
    ChatHeaderActions,
    ChatBody,
    ChatFooter,
    ChatGreeting,
    ChatSuggestions,
    ChatSuggestion,
    ChatTrigger,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Chat>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

const SUGGESTIONS = [
  'Why was this request blocked?',
  'Show top attacked endpoints',
  'Explain this rule',
];

const threads = createListCollection({
  items: [
    { value: 'blocked', label: 'Blocked requests on /login' },
    { value: 'rules', label: 'Rule tuning for API v2' },
  ],
});

// The DS stories' header: History, a More menu, a separator and Close (one element, not a component).
const HEADER = (
  <ChatHeader>
    <ChatHeaderTitle />
    <ChatHeaderActions>
      <Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
        <History />
      </Button>
      <DropdownMenu positioning={{ placement: 'bottom-end' }}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' color='neutral' size='small' aria-label='More actions'>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename chat</DropdownMenuItem>
          <DropdownMenuItem>Delete chat</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Separator orientation='vertical' />
      <Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
        <X />
      </Button>
    </ChatHeaderActions>
  </ChatHeader>
);

/** Wally's glyph and "Ask Wally" with History, a More menu, a separator and Close. Lab above, DS below. */
export const HeaderDefault: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-200 w-480'>
        <Chat data-testid='chat' background='none'>
          {HEADER}
          <ChatBody />
        </Chat>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.HeaderDefault />
    </div>
  </VStack>
);

/** A ghost thread `Select` after the "/" joint, and a New chat action leading the toolbar. */
export const HeaderWithThreadSelect: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-200 w-480'>
        <Chat data-testid='chat' background='none'>
          <ChatHeader>
            <ChatHeaderTitle>
              <Select collection={threads} defaultValue={['blocked']}>
                <SelectButton variant='ghost' size='small' placeholder='New chat' />
                <SelectPositioner>
                  <SelectContent>
                    {threads.items.map(item => (
                      <SelectOption key={item.value} item={item}>
                        <SelectOptionText>{item.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>
            </ChatHeaderTitle>
            <ChatHeaderActions>
              <Button variant='ghost' color='neutral' size='small' aria-label='New chat'>
                <Plus />
              </Button>
              <Separator orientation='vertical' />
              <Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                <History />
              </Button>
              <DropdownMenu positioning={{ placement: 'bottom-end' }}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' color='neutral' size='small' aria-label='More actions'>
                    <Ellipsis />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem>Rename chat</DropdownMenuItem>
                  <DropdownMenuItem>Delete chat</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Separator orientation='vertical' />
              <Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                <X />
              </Button>
            </ChatHeaderActions>
          </ChatHeader>
          <ChatBody />
        </Chat>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.HeaderWithThreadSelect />
    </div>
  </VStack>
);

/** The empty state: the live 120 px Wally, a heading and Large suggestion pills over `strong`. */
export const Greeting: StoryFn<typeof meta> = () => {
  const [picked, setPicked] = useState<string>();
  const handleSuggestionClick = (event: MouseEvent<HTMLButtonElement>) =>
    setPicked(event.currentTarget.value);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat' background='strong'>
            {HEADER}
            <ChatBody>
              <ChatGreeting title='How can I help you today?'>
                <ChatSuggestions placement='greeting' label='Suggestions'>
                  {SUGGESTIONS.map((text, index) => (
                    <ChatSuggestion
                      key={text}
                      data-testid={`chat--suggestion-${index}`}
                      value={text}
                      onClick={handleSuggestionClick}
                    >
                      {text}
                    </ChatSuggestion>
                  ))}
                </ChatSuggestions>
              </ChatGreeting>
              {picked && (
                <p data-testid='chat--picked' className='sr-only'>
                  Picked: {picked}
                </p>
              )}
            </ChatBody>
          </Chat>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Greeting />
      </div>
    </VStack>
  );
};

/** Both placements: `footer` right-aligns Medium pills, `greeting` centers Large pills. */
export const Suggestions: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24} align='start'>
        <div className='h-640 w-480'>
          <Chat data-testid='chat-footer-suggestions'>
            {HEADER}
            <ChatBody />
            <ChatFooter>
              <ChatSuggestions label='Suggestions'>
                {SUGGESTIONS.map((text, index) => (
                  <ChatSuggestion
                    key={text}
                    data-testid={`chat-footer-suggestions--suggestion-${index}`}
                  >
                    {text}
                  </ChatSuggestion>
                ))}
              </ChatSuggestions>
            </ChatFooter>
          </Chat>
        </div>
        <div className='h-640 w-480'>
          <Chat data-testid='chat-greeting-suggestions' background='strong'>
            {HEADER}
            <ChatBody>
              <ChatGreeting title='How can I help you today?'>
                <ChatSuggestions placement='greeting'>
                  {SUGGESTIONS.map((text, index) => (
                    <ChatSuggestion
                      key={text}
                      data-testid={`chat-greeting-suggestions--suggestion-${index}`}
                    >
                      {text}
                    </ChatSuggestion>
                  ))}
                </ChatSuggestions>
              </ChatGreeting>
            </ChatBody>
          </Chat>
        </div>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Suggestions />
    </div>
  </VStack>
);

const BACKGROUNDS: ChatBackground[] = ['strong', 'subtle', 'none'];

/** The three `background` values side by side: `strong`, `subtle` (default) and `none`. */
export const Backgrounds: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24} align='start'>
        {BACKGROUNDS.map(background => (
          <div key={background} className='h-640 w-360'>
            <Chat data-testid={`chat-${background}`} background={background}>
              {HEADER}
              <ChatBody />
            </Chat>
          </div>
        ))}
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Backgrounds />
    </div>
  </VStack>
);

/** `data-analytics-id` on a `ChatSuggestion` lands on its `<button>`; header actions carry their own. */
export const Analytics: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-640 w-480'>
        <Chat data-testid='chat'>
          <ChatHeader>
            <ChatHeaderTitle />
            <ChatHeaderActions>
              <Button
                variant='ghost'
                color='neutral'
                size='small'
                aria-label='Close chat'
                data-analytics-id='AI_CHAT_CLOSE'
              >
                <X />
              </Button>
            </ChatHeaderActions>
          </ChatHeader>
          <ChatBody />
          <ChatFooter>
            <ChatSuggestions label='Suggestions'>
              {SUGGESTIONS.map((text, index) => (
                <ChatSuggestion
                  key={text}
                  data-testid={`chat--suggestion-${index}`}
                  data-analytics-id='AI_CHAT_SUGGESTION'
                  data-analytics-props={JSON.stringify({ index })}
                >
                  {text}
                </ChatSuggestion>
              ))}
            </ChatSuggestions>
          </ChatFooter>
        </Chat>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Analytics />
    </div>
  </VStack>
);

/** The app-header button: the 24 px Wally glyph in a ghost small lab `Button` with an "Ask Wally" tooltip. */
export const Trigger: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ChatTrigger data-testid='chat-trigger' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Trigger />
    </div>
  </VStack>
);

/** `ChatTrigger` under the lab `DrawerTrigger asChild`: the drawer owns the open state and `aria-expanded`. */
export const TriggerWithDrawer: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer defaultWidth={480}>
        <DrawerTrigger asChild>
          <ChatTrigger data-testid='chat-trigger' data-analytics-id='AI_CHAT_OPEN' />
        </DrawerTrigger>
        <DrawerContent>
          <Chat data-testid='chat'>
            {HEADER}
            <ChatBody />
          </Chat>
        </DrawerContent>
      </Drawer>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.TriggerWithDrawer />
    </div>
  </VStack>
);

// ---------------------------------------------------------------------------
// Composed panels: every AI part together, with mock data only.
// ---------------------------------------------------------------------------

const QUESTION = 'Why were requests to /api/login blocked last night?';
const ANSWER_TEXT =
  'Wallarm blocked 1,204 SQL injection attempts against /api/login, mostly from 203.0.113.0/24.';
const FOLLOW_UPS = ['Deny 203.0.113.0/24', 'Show the matched rule'];

// The user's question with its timestamp and Copy (one element, not a component).
const USER_MESSAGE = (
  <UserMessage data-testid='chat--user-message-0'>
    <UserMessageBubble>{QUESTION}</UserMessageBubble>
    <MessageActions>
      <MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</MessageTimestamp>
      <Copyable text={QUESTION}>
        <MessageAction aria-label='Copy'>
          <CopyableIcon />
        </MessageAction>
      </Copyable>
    </MessageActions>
  </UserMessage>
);

// Wally's finished answer content: reasoning, markdown and the actions row.
const ANSWER_REASONING = (
  <ChainOfThought>
    <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s'>
      <p>Look up blocked requests to /api/login for last night, then group them by source.</p>
    </ChainOfThoughtStep>
    <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
    <ChainOfThoughtStep icon={<Database />} label='Queried attack events' metric='1,204' />
  </ChainOfThought>
);

const ANSWER_CONTENT = (
  <AssistantMessageContent>
    <h3>SQL injection on the login endpoint</h3>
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
  </AssistantMessageContent>
);

const ANSWER_ACTIONS = (
  <MessageActions visible>
    <Copyable text={ANSWER_TEXT}>
      <MessageAction aria-label='Copy' data-testid='chat--answer-copy'>
        <CopyableIcon />
      </MessageAction>
    </Copyable>
    <MessageAction aria-label='Good response'>
      <ThumbsUp />
    </MessageAction>
    <MessageAction aria-label='Bad response'>
      <ThumbsDown />
    </MessageAction>
    <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
  </MessageActions>
);

/** The full empty panel: the greeting with Large pills over `strong`, and the composer in the footer. */
export const EmptyPanel: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const handleSubmit = () => setValue('');

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat' background='strong'>
            {HEADER}
            <ChatBody>
              <ChatGreeting title='How can I help you today?'>
                <ChatSuggestions placement='greeting' label='Suggestions'>
                  {SUGGESTIONS.map((text, index) => (
                    <ChatSuggestion key={text} data-testid={`chat--suggestion-${index}`}>
                      {text}
                    </ChatSuggestion>
                  ))}
                </ChatSuggestions>
              </ChatGreeting>
            </ChatBody>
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
        <Ds.EmptyPanel />
      </div>
    </VStack>
  );
};

/** A finished turn: the question, Wally's answer with reasoning and actions, follow-ups above the composer. */
export const Conversation: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const handleSubmit = () => setValue('');

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
            {HEADER}
            <ChatBody>
              {USER_MESSAGE}
              <AssistantMessage data-testid='chat--assistant-message-0'>
                {ANSWER_REASONING}
                {ANSWER_CONTENT}
                {ANSWER_ACTIONS}
              </AssistantMessage>
            </ChatBody>
            <ChatFooter>
              <ChatSuggestions label='Suggestions'>
                {FOLLOW_UPS.map((text, index) => (
                  <ChatSuggestion key={text} data-testid={`chat--suggestion-${index}`}>
                    {text}
                  </ChatSuggestion>
                ))}
              </ChatSuggestions>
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
        <Ds.Conversation />
      </div>
    </VStack>
  );
};

/** A reply in flight: `aria-busy`, a shimmering running step, and Stop. Stop (or Esc) ends the run. */
export const Streaming: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [isRunning, setIsRunning] = useState(true);
  const handleSubmit = () => setValue('');
  const handleStop = () => setIsRunning(false);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
            {HEADER}
            <ChatBody aria-busy={isRunning}>
              {USER_MESSAGE}
              <AssistantMessage data-testid='chat--assistant-message-0' aria-busy={isRunning}>
                <ChainOfThought>
                  <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                  <ChainOfThoughtStep
                    icon={<Database />}
                    label={isRunning ? 'Querying attack events...' : 'Stopped'}
                    status={isRunning ? 'running' : 'done'}
                  />
                </ChainOfThought>
                <AssistantMessageContent>
                  <p>Wallarm blocked 1,204 SQL injection attempts, almost all against</p>
                </AssistantMessageContent>
              </AssistantMessage>
            </ChatBody>
            <ChatFooter>
              <ChatInput
                value={value}
                onValueChange={setValue}
                onSubmit={handleSubmit}
                isRunning={isRunning}
                onStop={handleStop}
              >
                <ChatInputTextarea />
                <ChatInputSubmit />
              </ChatInput>
            </ChatFooter>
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

/** Human-in-the-loop: the pending `ApprovalCard` docked above the composer; Allow or Reject resolves it. */
export const ApprovalDocked: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<ApprovalCardStatus>('pending');
  const pending = status === 'pending';
  const handleSubmit = () => setValue('');
  const handleApprove = () => setStatus('approved');
  const handleReject = () => setStatus('rejected');

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
            {HEADER}
            <ChatBody aria-busy={pending}>
              {USER_MESSAGE}
              <AssistantMessage data-testid='chat--assistant-message-0'>
                <ChainOfThought>
                  <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                  <ChainOfThoughtStep
                    icon={<ShieldBan />}
                    label='Proposed a denylist entry'
                    status={pending ? 'running' : 'done'}
                  />
                </ChainOfThought>
                {!pending && (
                  <AssistantMessageContent>
                    <p>
                      {status === 'approved'
                        ? 'Done. 203.0.113.0/24 is now denied on all applications.'
                        : 'Okay, I left the denylist unchanged.'}
                    </p>
                  </AssistantMessageContent>
                )}
              </AssistantMessage>
            </ChatBody>
            <ChatFooter>
              <ApprovalCard status={status}>
                <ApprovalCardContent>
                  <p>
                    Add <InlineCodeSnippet code='203.0.113.0/24' size='sm' /> to the denylist on all
                    applications
                  </p>
                </ApprovalCardContent>
                <ApprovalCardActions>
                  <Button data-testid='chat--approve' onClick={handleApprove}>
                    Allow
                  </Button>
                  <Button
                    variant='secondary'
                    color='neutral'
                    data-testid='chat--reject'
                    onClick={handleReject}
                  >
                    Reject
                  </Button>
                </ApprovalCardActions>
              </ApprovalCard>
              <ChatInput
                value={value}
                onValueChange={setValue}
                onSubmit={handleSubmit}
                isRunning={pending}
              >
                <ChatInputTextarea />
                <ChatInputSubmit />
              </ChatInput>
            </ChatFooter>
          </Chat>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.ApprovalDocked />
      </div>
    </VStack>
  );
};

/** After the decision the docked card collapses to a one-line status and the answer completes. */
export const ApprovalResolved: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const handleSubmit = () => setValue('');

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
            {HEADER}
            <ChatBody>
              {USER_MESSAGE}
              <AssistantMessage data-testid='chat--assistant-message-0'>
                <ChainOfThought>
                  <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                  <ChainOfThoughtStep icon={<ShieldBan />} label='Proposed a denylist entry' />
                </ChainOfThought>
                <AssistantMessageContent>
                  <p>Done. 203.0.113.0/24 is now denied on all applications.</p>
                </AssistantMessageContent>
              </AssistantMessage>
            </ChatBody>
            <ChatFooter>
              <ApprovalCard status='approved' />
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
        <Ds.ApprovalResolved />
      </div>
    </VStack>
  );
};

const TOOLS = [
  { name: 'search_attacks', description: 'Search attacks and blocked requests' },
  { name: 'get_api_inventory', description: 'Read the discovered API endpoints' },
  { name: 'propose_add_to_denylist', description: 'Propose adding IPs to the denylist' },
];

/** The per-conversation tool permissions inside the composer (the DS `ChatPermissions` until its twin). */
export const Permissions: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [allowed, setAllowed] = useState<Record<string, boolean>>({
    search_attacks: true,
    get_api_inventory: true,
    propose_add_to_denylist: false,
  });
  const handleSubmit = () => setValue('');
  const handlePermissionChange = ({ checked, name }: ChatPermissionsItemCheckedChangeDetails) =>
    setAllowed(prev => ({ ...prev, [name]: checked }));

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat' background='strong'>
            {HEADER}
            <ChatBody>
              <ChatGreeting title='How can I help you today?' />
            </ChatBody>
            <ChatFooter>
              <ChatInput value={value} onValueChange={setValue} onSubmit={handleSubmit}>
                <ChatInputTextarea />
                <ChatPermissions>
                  <ChatPermissionsTrigger />
                  <ChatPermissionsContent>
                    {TOOLS.map(tool => (
                      <ChatPermissionsItem
                        key={tool.name}
                        name={tool.name}
                        data-testid={`chat--permission-${tool.name}`}
                        title={tool.name}
                        description={tool.description}
                        checked={allowed[tool.name]}
                        onCheckedChange={handlePermissionChange}
                      />
                    ))}
                  </ChatPermissionsContent>
                </ChatPermissions>
                <ChatInputSubmit />
              </ChatInput>
            </ChatFooter>
          </Chat>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Permissions />
      </div>
    </VStack>
  );
};

/**
 * The real host: `ChatTrigger` opens a 480px lab `Drawer` (`defaultWidth`, DS `width`) with the conversation; Close is a
 * `DrawerClose`. Esc in the textarea while running stops the reply instead of closing the drawer.
 */
export const InDrawer: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [isRunning, setIsRunning] = useState(true);
  const handleSubmit = () => setValue('');
  const handleStop = () => setIsRunning(false);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Drawer defaultWidth={480}>
          <DrawerTrigger asChild>
            <ChatTrigger data-testid='chat-trigger' />
          </DrawerTrigger>
          <DrawerContent>
            <Chat data-testid='chat'>
              <ChatHeader>
                <ChatHeaderTitle />
                <ChatHeaderActions>
                  <Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                    <History />
                  </Button>
                  <DropdownMenu positioning={{ placement: 'bottom-end' }}>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant='ghost'
                        color='neutral'
                        size='small'
                        aria-label='More actions'
                      >
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem>Rename chat</DropdownMenuItem>
                      <DropdownMenuItem>Delete chat</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Separator orientation='vertical' />
                  <DrawerClose asChild>
                    <Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                      <X />
                    </Button>
                  </DrawerClose>
                </ChatHeaderActions>
              </ChatHeader>
              <ChatBody aria-busy={isRunning}>
                {USER_MESSAGE}
                <AssistantMessage data-testid='chat--assistant-message-0' aria-busy={isRunning}>
                  {ANSWER_REASONING}
                  {ANSWER_CONTENT}
                  {!isRunning && ANSWER_ACTIONS}
                </AssistantMessage>
              </ChatBody>
              <ChatFooter>
                <ChatInput
                  value={value}
                  onValueChange={setValue}
                  onSubmit={handleSubmit}
                  isRunning={isRunning}
                  onStop={handleStop}
                >
                  <ChatInputTextarea />
                  <ChatInputSubmit />
                </ChatInput>
              </ChatFooter>
            </Chat>
          </DrawerContent>
        </Drawer>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.InDrawer />
      </div>
    </VStack>
  );
};
