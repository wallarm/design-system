import { type MouseEvent, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import * as DSCodeSnippet from '../../../components/CodeSnippet';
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
} from '../../../icons';
import * as DS from '../../../index';
import {
  ApprovalCard,
  ApprovalCardActions,
  ApprovalCardContent,
  type ApprovalCardStatus,
} from '../ApprovalCard';
import { AssistantMessage, AssistantMessageContent } from '../AssistantMessage';
import { Button } from '../Button';
import { ChainOfThought, ChainOfThoughtStep } from '../ChainOfThought';
import { ChatInput, ChatInputSubmit, ChatInputTextarea } from '../ChatInput';
import {
  ChatPermissions,
  ChatPermissionsContent,
  ChatPermissionsItem,
  type ChatPermissionsItemCheckedChangeDetails,
  ChatPermissionsTrigger,
} from '../ChatPermissions';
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
  'The lab half composes the lab Button, DropdownMenu, Separator, Select, Drawer, ChatInput, MessageActions, Copyable, ChainOfThought, InlineCodeSnippet, ApprovalCard, UserMessage, AssistantMessage and ChatPermissions.',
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
/** Wally's glyph and "Ask Wally" with History, a More menu, a separator and Close. Lab above, DS below. */
export const HeaderDefault: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-200 w-480'>
        <Chat data-testid='chat' background='none'>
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
          <ChatBody />
        </Chat>
      </div>
    </div>
    {/* DS: HeaderDefault (from components/Chat/Chat.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-200 w-480'>
        <DS.Chat data-testid='chat' background='none'>
          <DS.ChatHeader>
            <DS.ChatHeaderTitle />
            <DS.ChatHeaderActions>
              <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                <History />
              </DS.Button>
              <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                <DS.DropdownMenuTrigger asChild>
                  <DS.Button variant='ghost' color='neutral' size='small' aria-label='More actions'>
                    <Ellipsis />
                  </DS.Button>
                </DS.DropdownMenuTrigger>
                <DS.DropdownMenuContent>
                  <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                  <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                </DS.DropdownMenuContent>
              </DS.DropdownMenu>
              <DS.Separator orientation='vertical' />
              <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                <X />
              </DS.Button>
            </DS.ChatHeaderActions>
          </DS.ChatHeader>
          <DS.ChatBody />
        </DS.Chat>
      </div>
    </div>
  </DS.VStack>
);

const dsThreads = DS.createListCollection({
  items: [
    { value: 'blocked', label: 'Blocked requests on /login' },
    { value: 'rules', label: 'Rule tuning for API v2' },
  ],
});

/** A ghost thread `Select` after the "/" joint, and a New chat action leading the toolbar. */
export const HeaderWithThreadSelect: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: HeaderWithThreadSelect (from components/Chat/Chat.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-200 w-480'>
        <DS.Chat data-testid='chat' background='none'>
          <DS.ChatHeader>
            <DS.ChatHeaderTitle>
              <DS.Select collection={dsThreads} defaultValue={['blocked']}>
                <DS.SelectButton variant='ghost' size='small' placeholder='New chat' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsThreads.items.map(item => (
                      <DS.SelectOption key={item.value} item={item}>
                        <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
            </DS.ChatHeaderTitle>
            <DS.ChatHeaderActions>
              <DS.Button variant='ghost' color='neutral' size='small' aria-label='New chat'>
                <Plus />
              </DS.Button>
              <DS.Separator orientation='vertical' />
              <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                <History />
              </DS.Button>
              <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                <DS.DropdownMenuTrigger asChild>
                  <DS.Button variant='ghost' color='neutral' size='small' aria-label='More actions'>
                    <Ellipsis />
                  </DS.Button>
                </DS.DropdownMenuTrigger>
                <DS.DropdownMenuContent>
                  <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                  <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                </DS.DropdownMenuContent>
              </DS.DropdownMenu>
              <DS.Separator orientation='vertical' />
              <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                <X />
              </DS.Button>
            </DS.ChatHeaderActions>
          </DS.ChatHeader>
          <DS.ChatBody />
        </DS.Chat>
      </div>
    </div>
  </DS.VStack>
);

/** The empty state: the live 120 px Wally, a heading and Large suggestion pills over `strong`. */
export const Greeting: StoryFn<typeof meta> = () => {
  const [picked, setPicked] = useState<string>();
  const handleSuggestionClick = (event: MouseEvent<HTMLButtonElement>) =>
    setPicked(event.currentTarget.value);
  // DS: Greeting (from components/Chat/Chat.stories.tsx)
  const [dsPicked, setDsPicked] = useState<string>();
  const handleDsSuggestionClick = (event: MouseEvent<HTMLButtonElement>) =>
    setDsPicked(event.currentTarget.value);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat' background='strong'>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat' background='strong'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody>
              <DS.ChatGreeting title='How can I help you today?'>
                <DS.ChatSuggestions placement='greeting' label='Suggestions'>
                  {SUGGESTIONS.map((text, index) => (
                    <DS.ChatSuggestion
                      key={text}
                      data-testid={`chat--suggestion-${index}`}
                      value={text}
                      onClick={handleDsSuggestionClick}
                    >
                      {text}
                    </DS.ChatSuggestion>
                  ))}
                </DS.ChatSuggestions>
              </DS.ChatGreeting>
              {dsPicked && (
                <p data-testid='chat--picked' className='sr-only'>
                  Picked: {dsPicked}
                </p>
              )}
            </DS.ChatBody>
          </DS.Chat>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Both placements: `footer` right-aligns Medium pills, `greeting` centers Large pills. */
export const Suggestions: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24} align='start'>
        <div className='h-640 w-480'>
          <Chat data-testid='chat-footer-suggestions'>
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
    {/* DS: Suggestions (from components/Chat/Chat.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24} align='start'>
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat-footer-suggestions'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody />
            <DS.ChatFooter>
              <DS.ChatSuggestions label='Suggestions'>
                {SUGGESTIONS.map((text, index) => (
                  <DS.ChatSuggestion
                    key={text}
                    data-testid={`chat-footer-suggestions--suggestion-${index}`}
                  >
                    {text}
                  </DS.ChatSuggestion>
                ))}
              </DS.ChatSuggestions>
            </DS.ChatFooter>
          </DS.Chat>
        </div>
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat-greeting-suggestions' background='strong'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody>
              <DS.ChatGreeting title='How can I help you today?'>
                <DS.ChatSuggestions placement='greeting'>
                  {SUGGESTIONS.map((text, index) => (
                    <DS.ChatSuggestion
                      key={text}
                      data-testid={`chat-greeting-suggestions--suggestion-${index}`}
                    >
                      {text}
                    </DS.ChatSuggestion>
                  ))}
                </DS.ChatSuggestions>
              </DS.ChatGreeting>
            </DS.ChatBody>
          </DS.Chat>
        </div>
      </DS.HStack>
    </div>
  </DS.VStack>
);

const BACKGROUNDS: ChatBackground[] = ['strong', 'subtle', 'none'];

const DS_BACKGROUNDS: DS.ChatBackground[] = ['strong', 'subtle', 'none'];

/** The three `background` values side by side: `strong`, `subtle` (default) and `none`. */
export const Backgrounds: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24} align='start'>
        {BACKGROUNDS.map(background => (
          <div key={background} className='h-640 w-360'>
            <Chat data-testid={`chat-${background}`} background={background}>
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
                  <Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                    <X />
                  </Button>
                </ChatHeaderActions>
              </ChatHeader>
              <ChatBody />
            </Chat>
          </div>
        ))}
      </HStack>
    </div>
    {/* DS: Backgrounds (from components/Chat/Chat.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24} align='start'>
        {DS_BACKGROUNDS.map(background => (
          <div key={background} className='h-640 w-360'>
            <DS.Chat data-testid={`chat-${background}`} background={background}>
              <DS.ChatHeader>
                <DS.ChatHeaderTitle />
                <DS.ChatHeaderActions>
                  <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                    <History />
                  </DS.Button>
                  <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                    <DS.DropdownMenuTrigger asChild>
                      <DS.Button
                        variant='ghost'
                        color='neutral'
                        size='small'
                        aria-label='More actions'
                      >
                        <Ellipsis />
                      </DS.Button>
                    </DS.DropdownMenuTrigger>
                    <DS.DropdownMenuContent>
                      <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                      <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                    </DS.DropdownMenuContent>
                  </DS.DropdownMenu>
                  <DS.Separator orientation='vertical' />
                  <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                    <X />
                  </DS.Button>
                </DS.ChatHeaderActions>
              </DS.ChatHeader>
              <DS.ChatBody />
            </DS.Chat>
          </div>
        ))}
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** `data-analytics-id` on a `ChatSuggestion` lands on its `<button>`; header actions carry their own. */
export const Analytics: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Analytics (from components/Chat/Chat.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-640 w-480'>
        <DS.Chat data-testid='chat'>
          <DS.ChatHeader>
            <DS.ChatHeaderTitle />
            <DS.ChatHeaderActions>
              <DS.Button
                variant='ghost'
                color='neutral'
                size='small'
                aria-label='Close chat'
                data-analytics-id='AI_CHAT_CLOSE'
              >
                <X />
              </DS.Button>
            </DS.ChatHeaderActions>
          </DS.ChatHeader>
          <DS.ChatBody />
          <DS.ChatFooter>
            <DS.ChatSuggestions label='Suggestions'>
              {SUGGESTIONS.map((text, index) => (
                <DS.ChatSuggestion
                  key={text}
                  data-testid={`chat--suggestion-${index}`}
                  data-analytics-id='AI_CHAT_SUGGESTION'
                  data-analytics-props={JSON.stringify({ index })}
                >
                  {text}
                </DS.ChatSuggestion>
              ))}
            </DS.ChatSuggestions>
          </DS.ChatFooter>
        </DS.Chat>
      </div>
    </div>
  </DS.VStack>
);

/** The app-header button: the 24 px Wally glyph in a ghost small lab `Button` with an "Ask Wally" tooltip. */
export const Trigger: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ChatTrigger data-testid='chat-trigger' />
    </div>
    {/* DS: Trigger (from components/Chat/Chat.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ChatTrigger data-testid='chat-trigger' />
    </div>
  </DS.VStack>
);

/** `ChatTrigger` under the lab `DrawerTrigger asChild`: the drawer owns the open state and `aria-expanded`. */
export const TriggerWithDrawer: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer defaultWidth={480}>
        <DrawerTrigger asChild>
          <ChatTrigger data-testid='chat-trigger' data-analytics-id='AI_CHAT_OPEN' />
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
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: TriggerWithDrawer (from components/Chat/Chat.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer width={480}>
        <DS.DrawerTrigger asChild>
          <DS.ChatTrigger data-testid='chat-trigger' data-analytics-id='AI_CHAT_OPEN' />
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.Chat data-testid='chat'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody />
          </DS.Chat>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

// ---------------------------------------------------------------------------
// Composed panels: every AI part together, with mock data only.
// ---------------------------------------------------------------------------

const QUESTION = 'Why were requests to /api/login blocked last night?';
const ANSWER_TEXT =
  'Wallarm blocked 1,204 SQL injection attempts against /api/login, mostly from 203.0.113.0/24.';
const FOLLOW_UPS = ['Deny 203.0.113.0/24', 'Show the matched rule'];

// The user's question with its timestamp and Copy (one element, not a component).
// Wally's finished answer content: reasoning, markdown and the actions row.
/** The full empty panel: the greeting with Large pills over `strong`, and the composer in the footer. */
export const EmptyPanel: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const handleSubmit = () => setValue('');
  // DS: EmptyPanel (from components/Chat/Chat.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const handleDsSubmit = () => setDsValue('');

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat' background='strong'>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat' background='strong'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody>
              <DS.ChatGreeting title='How can I help you today?'>
                <DS.ChatSuggestions placement='greeting' label='Suggestions'>
                  {SUGGESTIONS.map((text, index) => (
                    <DS.ChatSuggestion key={text} data-testid={`chat--suggestion-${index}`}>
                      {text}
                    </DS.ChatSuggestion>
                  ))}
                </DS.ChatSuggestions>
              </DS.ChatGreeting>
            </DS.ChatBody>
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

/** A finished turn: the question, Wally's answer with reasoning and actions, follow-ups above the composer. */
export const Conversation: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const handleSubmit = () => setValue('');
  // DS: Conversation (from components/Chat/Chat.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const handleDsSubmit = () => setDsValue('');

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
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
            <ChatBody>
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
              <AssistantMessage data-testid='chat--assistant-message-0'>
                <ChainOfThought>
                  <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s'>
                    <p>
                      Look up blocked requests to /api/login for last night, then group them by
                      source.
                    </p>
                  </ChainOfThoughtStep>
                  <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                  <ChainOfThoughtStep
                    icon={<Database />}
                    label='Queried attack events'
                    metric='1,204'
                  />
                </ChainOfThought>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody>
              <DS.UserMessage data-testid='chat--user-message-0'>
                <DS.UserMessageBubble>{QUESTION}</DS.UserMessageBubble>
                <DS.MessageActions>
                  <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</DS.MessageTimestamp>
                  <DS.Copyable text={QUESTION}>
                    <DS.MessageAction aria-label='Copy'>
                      <DS.CopyableIcon />
                    </DS.MessageAction>
                  </DS.Copyable>
                </DS.MessageActions>
              </DS.UserMessage>
              <DS.AssistantMessage data-testid='chat--assistant-message-0'>
                <DS.ChainOfThought>
                  <DS.ChainOfThoughtStep icon={<Brain />} label='Thought for 5s'>
                    <p>
                      Look up blocked requests to /api/login for last night, then group them by
                      source.
                    </p>
                  </DS.ChainOfThoughtStep>
                  <DS.ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                  <DS.ChainOfThoughtStep
                    icon={<Database />}
                    label='Queried attack events'
                    metric='1,204'
                  />
                </DS.ChainOfThought>
                <DS.AssistantMessageContent>
                  <h3>SQL injection on the login endpoint</h3>
                  <p>
                    Wallarm blocked 1,204 SQL injection attempts, almost all against{' '}
                    <DSCodeSnippet.InlineCodeSnippet code='/api/login' size='sm' />.
                  </p>
                  <ul>
                    <li>
                      Most came from{' '}
                      <DSCodeSnippet.InlineCodeSnippet code='203.0.113.0/24' size='sm' />.
                    </li>
                    <li>The peak was at 03:00 UTC.</li>
                    <li>No request reached the application.</li>
                  </ul>
                </DS.AssistantMessageContent>
                <DS.MessageActions visible>
                  <DS.Copyable text={ANSWER_TEXT}>
                    <DS.MessageAction aria-label='Copy' data-testid='chat--answer-copy'>
                      <DS.CopyableIcon />
                    </DS.MessageAction>
                  </DS.Copyable>
                  <DS.MessageAction aria-label='Good response'>
                    <ThumbsUp />
                  </DS.MessageAction>
                  <DS.MessageAction aria-label='Bad response'>
                    <ThumbsDown />
                  </DS.MessageAction>
                  <DS.MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</DS.MessageTimestamp>
                </DS.MessageActions>
              </DS.AssistantMessage>
            </DS.ChatBody>
            <DS.ChatFooter>
              <DS.ChatSuggestions label='Suggestions'>
                {FOLLOW_UPS.map((text, index) => (
                  <DS.ChatSuggestion key={text} data-testid={`chat--suggestion-${index}`}>
                    {text}
                  </DS.ChatSuggestion>
                ))}
              </DS.ChatSuggestions>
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

/** A reply in flight: `aria-busy`, a shimmering running step, and Stop. Stop (or Esc) ends the run. */
export const Streaming: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [isRunning, setIsRunning] = useState(true);
  const handleSubmit = () => setValue('');
  const handleStop = () => setIsRunning(false);
  // DS: Streaming (from components/Chat/Chat.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const [dsIsRunning, setDsIsRunning] = useState(true);
  const handleDsSubmit = () => setDsValue('');
  const handleDsStop = () => setDsIsRunning(false);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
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
            <ChatBody aria-busy={isRunning}>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody aria-busy={dsIsRunning}>
              <DS.UserMessage data-testid='chat--user-message-0'>
                <DS.UserMessageBubble>{QUESTION}</DS.UserMessageBubble>
                <DS.MessageActions>
                  <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</DS.MessageTimestamp>
                  <DS.Copyable text={QUESTION}>
                    <DS.MessageAction aria-label='Copy'>
                      <DS.CopyableIcon />
                    </DS.MessageAction>
                  </DS.Copyable>
                </DS.MessageActions>
              </DS.UserMessage>
              <DS.AssistantMessage data-testid='chat--assistant-message-0' aria-busy={dsIsRunning}>
                <DS.ChainOfThought>
                  <DS.ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                  <DS.ChainOfThoughtStep
                    icon={<Database />}
                    label={dsIsRunning ? 'Querying attack events...' : 'Stopped'}
                    status={dsIsRunning ? 'running' : 'done'}
                  />
                </DS.ChainOfThought>
                <DS.AssistantMessageContent>
                  <p>Wallarm blocked 1,204 SQL injection attempts, almost all against</p>
                </DS.AssistantMessageContent>
              </DS.AssistantMessage>
            </DS.ChatBody>
            <DS.ChatFooter>
              <DS.ChatInput
                value={dsValue}
                onValueChange={setDsValue}
                onSubmit={handleDsSubmit}
                isRunning={dsIsRunning}
                onStop={handleDsStop}
              >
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

/** Human-in-the-loop: the pending `ApprovalCard` docked above the composer; Allow or Reject resolves it. */
export const ApprovalDocked: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<ApprovalCardStatus>('pending');
  const pending = status === 'pending';
  const handleSubmit = () => setValue('');
  const handleApprove = () => setStatus('approved');
  const handleReject = () => setStatus('rejected');
  // DS: ApprovalDocked (from components/Chat/Chat.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const [dsStatus, setDsStatus] = useState<DS.ApprovalCardStatus>('pending');
  const dsPending = dsStatus === 'pending';
  const handleDsSubmit = () => setDsValue('');
  const handleDsApprove = () => setDsStatus('approved');
  const handleDsReject = () => setDsStatus('rejected');

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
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
            <ChatBody aria-busy={pending}>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody aria-busy={dsPending}>
              <DS.UserMessage data-testid='chat--user-message-0'>
                <DS.UserMessageBubble>{QUESTION}</DS.UserMessageBubble>
                <DS.MessageActions>
                  <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</DS.MessageTimestamp>
                  <DS.Copyable text={QUESTION}>
                    <DS.MessageAction aria-label='Copy'>
                      <DS.CopyableIcon />
                    </DS.MessageAction>
                  </DS.Copyable>
                </DS.MessageActions>
              </DS.UserMessage>
              <DS.AssistantMessage data-testid='chat--assistant-message-0'>
                <DS.ChainOfThought>
                  <DS.ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                  <DS.ChainOfThoughtStep
                    icon={<ShieldBan />}
                    label='Proposed a denylist entry'
                    status={dsPending ? 'running' : 'done'}
                  />
                </DS.ChainOfThought>
                {!dsPending && (
                  <DS.AssistantMessageContent>
                    <p>
                      {dsStatus === 'approved'
                        ? 'Done. 203.0.113.0/24 is now denied on all applications.'
                        : 'Okay, I left the denylist unchanged.'}
                    </p>
                  </DS.AssistantMessageContent>
                )}
              </DS.AssistantMessage>
            </DS.ChatBody>
            <DS.ChatFooter>
              <DS.ApprovalCard status={dsStatus}>
                <DS.ApprovalCardContent>
                  <p>
                    Add <DSCodeSnippet.InlineCodeSnippet code='203.0.113.0/24' size='sm' /> to the
                    denylist on all applications
                  </p>
                </DS.ApprovalCardContent>
                <DS.ApprovalCardActions>
                  <DS.Button data-testid='chat--approve' onClick={handleDsApprove}>
                    Allow
                  </DS.Button>
                  <DS.Button
                    variant='secondary'
                    color='neutral'
                    data-testid='chat--reject'
                    onClick={handleDsReject}
                  >
                    Reject
                  </DS.Button>
                </DS.ApprovalCardActions>
              </DS.ApprovalCard>
              <DS.ChatInput
                value={dsValue}
                onValueChange={setDsValue}
                onSubmit={handleDsSubmit}
                isRunning={dsPending}
              >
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

/** After the decision the docked card collapses to a one-line status and the answer completes. */
export const ApprovalResolved: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const handleSubmit = () => setValue('');
  // DS: ApprovalResolved (from components/Chat/Chat.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const handleDsSubmit = () => setDsValue('');

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat'>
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
            <ChatBody>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody>
              <DS.UserMessage data-testid='chat--user-message-0'>
                <DS.UserMessageBubble>{QUESTION}</DS.UserMessageBubble>
                <DS.MessageActions>
                  <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</DS.MessageTimestamp>
                  <DS.Copyable text={QUESTION}>
                    <DS.MessageAction aria-label='Copy'>
                      <DS.CopyableIcon />
                    </DS.MessageAction>
                  </DS.Copyable>
                </DS.MessageActions>
              </DS.UserMessage>
              <DS.AssistantMessage data-testid='chat--assistant-message-0'>
                <DS.ChainOfThought>
                  <DS.ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                  <DS.ChainOfThoughtStep icon={<ShieldBan />} label='Proposed a denylist entry' />
                </DS.ChainOfThought>
                <DS.AssistantMessageContent>
                  <p>Done. 203.0.113.0/24 is now denied on all applications.</p>
                </DS.AssistantMessageContent>
              </DS.AssistantMessage>
            </DS.ChatBody>
            <DS.ChatFooter>
              {/* Content and actions render only while pending; a resolved card shows just its status row. */}
              <DS.ApprovalCard status='approved' />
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

const TOOLS = [
  { name: 'search_attacks', description: 'Search attacks and blocked requests' },
  { name: 'get_api_inventory', description: 'Read the discovered API endpoints' },
  { name: 'propose_add_to_denylist', description: 'Propose adding IPs to the denylist' },
];

/** The per-conversation tool permissions inside the composer. */
export const Permissions: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [allowed, setAllowed] = useState<Record<string, boolean>>({
    search_attacks: true,
    get_api_inventory: true,
    propose_add_to_denylist: false,
  });
  const handleSubmit = () => setValue('');
  const handlePermissionChange = (
    checked: boolean,
    { name }: ChatPermissionsItemCheckedChangeDetails,
  ) => setAllowed(prev => ({ ...prev, [name]: checked }));
  // DS: Permissions (from components/Chat/Chat.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const [dsAllowed, setDsAllowed] = useState<Record<string, boolean>>({
    search_attacks: true,
    get_api_inventory: true,
    propose_add_to_denylist: false,
  });
  const handleDsSubmit = () => setDsValue('');
  const handleDsPermissionChange = ({
    checked,
    name,
  }: DS.ChatPermissionsItemCheckedChangeDetails) =>
    setDsAllowed(prev => ({ ...prev, [name]: checked }));

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <Chat data-testid='chat' background='strong'>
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
        <div className='h-640 w-480'>
          <DS.Chat data-testid='chat' background='strong'>
            <DS.ChatHeader>
              <DS.ChatHeaderTitle />
              <DS.ChatHeaderActions>
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                  <History />
                </DS.Button>
                <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                  <DS.DropdownMenuTrigger asChild>
                    <DS.Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='More actions'
                    >
                      <Ellipsis />
                    </DS.Button>
                  </DS.DropdownMenuTrigger>
                  <DS.DropdownMenuContent>
                    <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                    <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                  </DS.DropdownMenuContent>
                </DS.DropdownMenu>
                <DS.Separator orientation='vertical' />
                <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                  <X />
                </DS.Button>
              </DS.ChatHeaderActions>
            </DS.ChatHeader>
            <DS.ChatBody>
              <DS.ChatGreeting title='How can I help you today?' />
            </DS.ChatBody>
            <DS.ChatFooter>
              <DS.ChatInput value={dsValue} onValueChange={setDsValue} onSubmit={handleDsSubmit}>
                <DS.ChatInputTextarea />
                <DS.ChatPermissions>
                  <DS.ChatPermissionsTrigger />
                  <DS.ChatPermissionsContent>
                    {TOOLS.map(tool => (
                      <DS.ChatPermissionsItem
                        key={tool.name}
                        name={tool.name}
                        data-testid={`chat--permission-${tool.name}`}
                        title={tool.name}
                        description={tool.description}
                        checked={dsAllowed[tool.name]}
                        onCheckedChange={handleDsPermissionChange}
                      />
                    ))}
                  </DS.ChatPermissionsContent>
                </DS.ChatPermissions>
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
 * The real host: `ChatTrigger` opens a 480px lab `Drawer` (`defaultWidth`, DS `width`) with the conversation; Close is a
 * `DrawerClose`. Esc in the textarea while running stops the reply instead of closing the drawer.
 */
export const InDrawer: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [isRunning, setIsRunning] = useState(true);
  const handleSubmit = () => setValue('');
  const handleStop = () => setIsRunning(false);
  // DS: InDrawer (from components/Chat/Chat.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const [dsIsRunning, setDsIsRunning] = useState(true);
  const handleDsSubmit = () => setDsValue('');
  const handleDsStop = () => setDsIsRunning(false);

  return (
    <DS.VStack gap={32}>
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
                <AssistantMessage data-testid='chat--assistant-message-0' aria-busy={isRunning}>
                  <ChainOfThought>
                    <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s'>
                      <p>
                        Look up blocked requests to /api/login for last night, then group them by
                        source.
                      </p>
                    </ChainOfThoughtStep>
                    <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
                    <ChainOfThoughtStep
                      icon={<Database />}
                      label='Queried attack events'
                      metric='1,204'
                    />
                  </ChainOfThought>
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
                  {!isRunning && (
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
                  )}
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
        <DS.Drawer width={480}>
          <DS.DrawerTrigger asChild>
            <DS.ChatTrigger data-testid='chat-trigger' />
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.Chat data-testid='chat'>
              <DS.ChatHeader>
                <DS.ChatHeaderTitle />
                <DS.ChatHeaderActions>
                  <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                    <History />
                  </DS.Button>
                  <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
                    <DS.DropdownMenuTrigger asChild>
                      <DS.Button
                        variant='ghost'
                        color='neutral'
                        size='small'
                        aria-label='More actions'
                      >
                        <Ellipsis />
                      </DS.Button>
                    </DS.DropdownMenuTrigger>
                    <DS.DropdownMenuContent>
                      <DS.DropdownMenuItem>Rename chat</DS.DropdownMenuItem>
                      <DS.DropdownMenuItem>Delete chat</DS.DropdownMenuItem>
                    </DS.DropdownMenuContent>
                  </DS.DropdownMenu>
                  <DS.Separator orientation='vertical' />
                  <DS.DrawerClose asChild>
                    <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                      <X />
                    </DS.Button>
                  </DS.DrawerClose>
                </DS.ChatHeaderActions>
              </DS.ChatHeader>
              <DS.ChatBody aria-busy={dsIsRunning}>
                <DS.UserMessage data-testid='chat--user-message-0'>
                  <DS.UserMessageBubble>{QUESTION}</DS.UserMessageBubble>
                  <DS.MessageActions>
                    <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>
                      2m ago
                    </DS.MessageTimestamp>
                    <DS.Copyable text={QUESTION}>
                      <DS.MessageAction aria-label='Copy'>
                        <DS.CopyableIcon />
                      </DS.MessageAction>
                    </DS.Copyable>
                  </DS.MessageActions>
                </DS.UserMessage>
                <DS.AssistantMessage
                  data-testid='chat--assistant-message-0'
                  aria-busy={dsIsRunning}
                >
                  <DS.ChainOfThought>
                    <DS.ChainOfThoughtStep icon={<Brain />} label='Thought for 5s'>
                      <p>
                        Look up blocked requests to /api/login for last night, then group them by
                        source.
                      </p>
                    </DS.ChainOfThoughtStep>
                    <DS.ChainOfThoughtStep
                      icon={<Search />}
                      label='Searched for blocked requests'
                    />
                    <DS.ChainOfThoughtStep
                      icon={<Database />}
                      label='Queried attack events'
                      metric='1,204'
                    />
                  </DS.ChainOfThought>
                  <DS.AssistantMessageContent>
                    <h3>SQL injection on the login endpoint</h3>
                    <p>
                      Wallarm blocked 1,204 SQL injection attempts, almost all against{' '}
                      <DSCodeSnippet.InlineCodeSnippet code='/api/login' size='sm' />.
                    </p>
                    <ul>
                      <li>
                        Most came from{' '}
                        <DSCodeSnippet.InlineCodeSnippet code='203.0.113.0/24' size='sm' />.
                      </li>
                      <li>The peak was at 03:00 UTC.</li>
                      <li>No request reached the application.</li>
                    </ul>
                  </DS.AssistantMessageContent>
                  {!dsIsRunning && (
                    <DS.MessageActions visible>
                      <DS.Copyable text={ANSWER_TEXT}>
                        <DS.MessageAction aria-label='Copy' data-testid='chat--answer-copy'>
                          <DS.CopyableIcon />
                        </DS.MessageAction>
                      </DS.Copyable>
                      <DS.MessageAction aria-label='Good response'>
                        <ThumbsUp />
                      </DS.MessageAction>
                      <DS.MessageAction aria-label='Bad response'>
                        <ThumbsDown />
                      </DS.MessageAction>
                      <DS.MessageTimestamp dateTime='2026-10-21T09:42:00Z'>
                        1m ago
                      </DS.MessageTimestamp>
                    </DS.MessageActions>
                  )}
                </DS.AssistantMessage>
              </DS.ChatBody>
              <DS.ChatFooter>
                <DS.ChatInput
                  value={dsValue}
                  onValueChange={setDsValue}
                  onSubmit={handleDsSubmit}
                  isRunning={dsIsRunning}
                  onStop={handleDsStop}
                >
                  <DS.ChatInputTextarea />
                  <DS.ChatInputSubmit />
                </DS.ChatInput>
              </DS.ChatFooter>
            </DS.Chat>
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </DS.VStack>
  );
};
