import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  APPROVAL_PENDING,
  CONVERSATION,
  EMPTY,
  ERROR_TURN,
  useMockWally,
} from '../../../components/WallyAssistant/mocks';
import { Ellipsis, History, Paperclip, Plus, X } from '../../../icons';
import * as DS from '../../../index';
import { Button } from '../Button';
import { Chat, ChatFooter, ChatHeader, ChatHeaderTitle, ChatTrigger } from '../Chat';
import { ChatInput, ChatInputSubmit, ChatInputTextarea } from '../ChatInput';
import { ChatPermissionsTrigger } from '../ChatPermissions';
import {
  ConversationContent,
  Conversation as ConversationRoot,
  ConversationScrollButton,
} from '../Conversation';
import { Copyable, CopyableIcon } from '../Copyable';
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from '../Drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { MessageAction } from '../MessageActions';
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
import { VStack } from '../Stack';
import {
  type ChatAssistantMessage,
  type ChatContextItem,
  type ChatFeedback,
  ChatMessageView,
  ChatPartView,
  type ChatSnapshot,
  type ChatToolPermission,
  type ChatViewConfig,
  ChatViewProvider,
  copyTextOf,
  deriveChatState,
  useChatLabels,
  useWallyComposerContext,
  WallyAssistant,
  WallyContextChip,
  WallyPermissionsMenu,
} from './index';

const DESCRIPTION = [
  'The lab WallyAssistant above, the DS `AI/WallyAssistant` story below, each on its own `useMockWally()` run.',
  'The panel, the data views and the parts that hold an Ark-built DS part are the DS files with their imports on the lab twins (Chat, ChatInput, Conversation, ChatPermissions, AssistantMessage, MessageActions, Copyable, ChainOfThought, ApprovalCard, Button, SplitButton, DropdownMenu, CodeSnippet, Separator); hooks, model, labels and the context chip are the DS files.',
  'The lab half composes the lab Button, Copyable, MessageAction, DropdownMenu, Select, Separator, Drawer and ChatTrigger.',
  'What differs is what the lab twins it uses already record (MIGRATION.md): the kernel `data-slot`s on their buttons and popovers, and the permission row value-first `onCheckedChange`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/WallyAssistant',
  component: WallyAssistant,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof WallyAssistant>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

// --- story data and config (the DS story's) ------------------------------------------------------

/** Fixed (UTC) clock text, so screenshots don't drift. */
const fixedTime = (iso: string) => new Date(iso).toISOString().slice(11, 16);

/** App-held feedback merged into an assistant message, one object per (message, feedback) pair. */
const merged = new WeakMap<
  ChatAssistantMessage,
  { feedback: ChatFeedback | null; message: ChatAssistantMessage }
>();
const withFeedback = (
  m: ChatAssistantMessage,
  feedback: ChatFeedback | null,
): ChatAssistantMessage => {
  const hit = merged.get(m);
  if (hit && hit.feedback === feedback) return hit.message;
  const message = { ...m, feedback };
  merged.set(m, { feedback, message });
  return message;
};

interface AttackSummary {
  total: number;
  blocked: number;
}

// A custom part's `data` is the app's own: check it before drawing it.
const isAttackSummary = (data: unknown): data is AttackSummary =>
  typeof data === 'object' &&
  data !== null &&
  'total' in data &&
  typeof data.total === 'number' &&
  'blocked' in data &&
  typeof data.blocked === 'number';

const OVERRIDES: ChatSnapshot = {
  ...CONVERSATION,
  messages: [
    ...CONVERSATION.messages,
    {
      role: 'user',
      id: 'u3',
      createdAt: '2026-10-21T09:02:00.000Z',
      parts: [{ type: 'text', id: 'u3:text', text: 'Summarize the attacks' }],
    },
    {
      role: 'assistant',
      id: 'u3:reply',
      createdAt: '2026-10-21T09:02:04.000Z',
      parts: [
        {
          type: 'chain-of-thought',
          id: 'u3:reply:cot:0',
          steps: [
            {
              id: 'search',
              kind: 'tool',
              name: 'search_attacks',
              icon: 'query',
              status: 'done',
              label: 'Searched attacks',
              metric: '3 sources',
            },
          ],
        },
        {
          type: 'custom',
          id: 'u3:reply:summary',
          kind: 'wallarm.attack-summary',
          data: { total: 1204, blocked: 1019 } satisfies AttackSummary,
        },
        {
          type: 'text',
          id: 'u3:reply:text',
          text: 'Most of it is SQL injection from `203.0.113.7`.',
        },
      ],
    },
  ],
};

const SOURCES = [
  { ip: '203.0.113.7', attacks: 185 },
  { ip: '198.51.100.4', attacks: 610 },
  { ip: '192.0.2.10', attacks: 409 },
];

const threads = createListCollection({
  items: [
    { value: 'attacks', label: 'Top attacks today' },
    { value: 'rules', label: 'Rule tuning for API v2' },
  ],
});

// --- stories ------------------------------------------------------------------------------------

const dsMerged = new WeakMap<
  DS.ChatAssistantMessage,
  { feedback: DS.ChatFeedback | null; message: DS.ChatAssistantMessage }
>();

const dsWithFeedback = (
  m: DS.ChatAssistantMessage,
  feedback: DS.ChatFeedback | null,
): DS.ChatAssistantMessage => {
  const hit = dsMerged.get(m);
  if (hit && hit.feedback === feedback) return hit.message;
  const message = { ...m, feedback };
  dsMerged.set(m, { feedback, message });
  return message;
};

/** No messages: the greeting with Large suggestion pills on the strong background. Lab above, DS below. */
export const Empty: StoryFn<typeof meta> = () => {
  const wally = useMockWally({ initial: EMPTY });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(EMPTY.permissions);
  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? withFeedback(m, feedback[m.id] ?? null) : m,
  );
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  // DS: Empty (from components/WallyAssistant/WallyAssistant.stories.tsx)
  const dsWally = useMockWally({ initial: EMPTY });
  const [dsFeedback, setDsFeedback] = useState<Record<string, DS.ChatFeedback | null>>({});
  const [dsPermissions, setDsPermissions] = useState(EMPTY.permissions);
  const dsMessages = dsWally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in dsFeedback ? dsWithFeedback(m, dsFeedback[m.id] ?? null) : m,
  );
  const handleDsFeedback = (message: DS.ChatAssistantMessage, value: DS.ChatFeedback | null) => {
    setDsFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handleDsPermissionChange = (permission: DS.ChatToolPermission, allowed: boolean) => {
    setDsPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <WallyAssistant
            data-testid='wally'
            {...wally.snapshot}
            messages={messages}
            permissions={permissions}
            formatTimestamp={fixedTime}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            onPermissionChange={handlePermissionChange}
          />
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-640 w-480'>
          <DS.WallyAssistant
            data-testid='wally'
            {...dsWally.snapshot}
            messages={dsMessages}
            permissions={dsPermissions}
            formatTimestamp={fixedTime}
            onSubmit={dsWally.send}
            onStop={dsWally.stop}
            onApprovalRespond={dsWally.respond}
            onFeedback={handleDsFeedback}
            onPermissionChange={handleDsPermissionChange}
          />
        </div>
      </div>
    </DS.VStack>
  );
};

/** Two finished turns: folded chain of thought, answers with Copy, thumbs and timestamps, follow-up pills and the permissions button. */
export const Conversation: StoryFn<typeof meta> = () => {
  const wally = useMockWally({ initial: CONVERSATION });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(CONVERSATION.permissions);
  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? withFeedback(m, feedback[m.id] ?? null) : m,
  );
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  // DS: Conversation (from components/WallyAssistant/WallyAssistant.stories.tsx)
  const dsWally = useMockWally({ initial: CONVERSATION });
  const [dsFeedback, setDsFeedback] = useState<Record<string, DS.ChatFeedback | null>>({});
  const [dsPermissions, setDsPermissions] = useState(CONVERSATION.permissions);
  const dsMessages = dsWally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in dsFeedback ? dsWithFeedback(m, dsFeedback[m.id] ?? null) : m,
  );
  const handleDsFeedback = (message: DS.ChatAssistantMessage, value: DS.ChatFeedback | null) => {
    setDsFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handleDsPermissionChange = (permission: DS.ChatToolPermission, allowed: boolean) => {
    setDsPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <WallyAssistant
            data-testid='wally'
            {...wally.snapshot}
            messages={messages}
            permissions={permissions}
            formatTimestamp={fixedTime}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            onPermissionChange={handlePermissionChange}
          />
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-640 w-480'>
          <DS.WallyAssistant
            data-testid='wally'
            {...dsWally.snapshot}
            messages={dsMessages}
            permissions={dsPermissions}
            formatTimestamp={fixedTime}
            onSubmit={dsWally.send}
            onStop={dsWally.stop}
            onApprovalRespond={dsWally.respond}
            onFeedback={handleDsFeedback}
            onPermissionChange={handleDsPermissionChange}
          />
        </div>
      </div>
    </DS.VStack>
  );
};

/** The whole Wally script from `useMockWally()`; `speed` scales every delay (0 = instant) in both halves. */
export const StreamingSimulation: StoryFn<{ speed: number }> = ({ speed }) => {
  const wally = useMockWally({ initial: CONVERSATION, speed });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(CONVERSATION.permissions);
  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? withFeedback(m, feedback[m.id] ?? null) : m,
  );
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  // DS: StreamingSimulation (from components/WallyAssistant/WallyAssistant.stories.tsx) with speed={speed}
  const dsWally = useMockWally({ initial: CONVERSATION, speed });
  const [dsFeedback, setDsFeedback] = useState<Record<string, DS.ChatFeedback | null>>({});
  const [dsPermissions, setDsPermissions] = useState(CONVERSATION.permissions);
  const dsMessages = dsWally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in dsFeedback ? dsWithFeedback(m, dsFeedback[m.id] ?? null) : m,
  );
  const handleDsFeedback = (message: DS.ChatAssistantMessage, value: DS.ChatFeedback | null) => {
    setDsFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handleDsPermissionChange = (permission: DS.ChatToolPermission, allowed: boolean) => {
    setDsPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <WallyAssistant
            data-testid='wally'
            {...wally.snapshot}
            messages={messages}
            permissions={permissions}
            formatTimestamp={fixedTime}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            onPermissionChange={handlePermissionChange}
          />
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-640 w-480'>
          <DS.WallyAssistant
            data-testid='wally'
            {...dsWally.snapshot}
            messages={dsMessages}
            permissions={dsPermissions}
            formatTimestamp={fixedTime}
            onSubmit={dsWally.send}
            onStop={dsWally.stop}
            onApprovalRespond={dsWally.respond}
            onFeedback={handleDsFeedback}
            onPermissionChange={handleDsPermissionChange}
          />
        </div>
      </div>
    </DS.VStack>
  );
};
StreamingSimulation.args = { speed: 1 };
StreamingSimulation.argTypes = {
  speed: { control: { type: 'range', min: 0, max: 3, step: 0.25 } },
};

/** A pending approval docked above the input: Send is blocked (typing still works). */
export const Approval: StoryFn<typeof meta> = () => {
  const wally = useMockWally({ initial: APPROVAL_PENDING });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(APPROVAL_PENDING.permissions);
  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? withFeedback(m, feedback[m.id] ?? null) : m,
  );
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  // DS: Approval (from components/WallyAssistant/WallyAssistant.stories.tsx)
  const dsWally = useMockWally({ initial: APPROVAL_PENDING });
  const [dsFeedback, setDsFeedback] = useState<Record<string, DS.ChatFeedback | null>>({});
  const [dsPermissions, setDsPermissions] = useState(APPROVAL_PENDING.permissions);
  const dsMessages = dsWally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in dsFeedback ? dsWithFeedback(m, dsFeedback[m.id] ?? null) : m,
  );
  const handleDsFeedback = (message: DS.ChatAssistantMessage, value: DS.ChatFeedback | null) => {
    setDsFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handleDsPermissionChange = (permission: DS.ChatToolPermission, allowed: boolean) => {
    setDsPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <WallyAssistant
            data-testid='wally'
            {...wally.snapshot}
            messages={messages}
            permissions={permissions}
            formatTimestamp={fixedTime}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            onPermissionChange={handlePermissionChange}
          />
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-640 w-480'>
          <DS.WallyAssistant
            data-testid='wally'
            {...dsWally.snapshot}
            messages={dsMessages}
            permissions={dsPermissions}
            formatTimestamp={fixedTime}
            onSubmit={dsWally.send}
            onStop={dsWally.stop}
            onApprovalRespond={dsWally.respond}
            onFeedback={handleDsFeedback}
            onPermissionChange={handleDsPermissionChange}
          />
        </div>
      </div>
    </DS.VStack>
  );
};

/** A run that failed before any output: `AssistantMessageError` with Retry, wired to `onRetry`. */
export const ErrorState: StoryFn<typeof meta> = () => {
  const wally = useMockWally({ initial: ERROR_TURN });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(ERROR_TURN.permissions);
  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? withFeedback(m, feedback[m.id] ?? null) : m,
  );
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  const [retries, setRetries] = useState(0);
  const handleRetry = () => {
    setRetries(n => n + 1);
  };
  // DS: ErrorState (from components/WallyAssistant/WallyAssistant.stories.tsx)
  const dsWally = useMockWally({ initial: ERROR_TURN });
  const [dsFeedback, setDsFeedback] = useState<Record<string, DS.ChatFeedback | null>>({});
  const [dsPermissions, setDsPermissions] = useState(ERROR_TURN.permissions);
  const [dsRetries, setDsRetries] = useState(0);
  const dsMessages = dsWally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in dsFeedback ? dsWithFeedback(m, dsFeedback[m.id] ?? null) : m,
  );
  const handleDsFeedback = (message: DS.ChatAssistantMessage, value: DS.ChatFeedback | null) => {
    setDsFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handleDsPermissionChange = (permission: DS.ChatToolPermission, allowed: boolean) => {
    setDsPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  const handleDsRetry = () => {
    setDsRetries(n => n + 1);
  };
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <WallyAssistant
            data-testid='wally'
            {...wally.snapshot}
            messages={messages}
            permissions={permissions}
            formatTimestamp={fixedTime}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            onPermissionChange={handlePermissionChange}
            onRetry={handleRetry}
            footerStart={
              retries ? <p className='text-xs text-text-secondary'>Retried {retries}×</p> : null
            }
          />
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-640 w-480'>
          <DS.WallyAssistant
            data-testid='wally'
            {...dsWally.snapshot}
            messages={dsMessages}
            permissions={dsPermissions}
            formatTimestamp={fixedTime}
            onSubmit={dsWally.send}
            onStop={dsWally.stop}
            onApprovalRespond={dsWally.respond}
            onFeedback={handleDsFeedback}
            onPermissionChange={handleDsPermissionChange}
            onRetry={handleDsRetry}
            footerStart={
              dsRetries ? <p className='text-xs text-text-secondary'>Retried {dsRetries}×</p> : null
            }
          />
        </div>
      </div>
    </DS.VStack>
  );
};

const DS_OVERRIDES: DS.ChatSnapshot = {
  ...CONVERSATION,
  messages: [
    ...CONVERSATION.messages,
    {
      role: 'user',
      id: 'u3',
      createdAt: '2026-10-21T09:02:00.000Z',
      parts: [{ type: 'text', id: 'u3:text', text: 'Summarize the attacks' }],
    },
    {
      role: 'assistant',
      id: 'u3:reply',
      createdAt: '2026-10-21T09:02:04.000Z',
      parts: [
        {
          type: 'chain-of-thought',
          id: 'u3:reply:cot:0',
          steps: [
            {
              id: 'search',
              kind: 'tool',
              name: 'search_attacks',
              icon: 'query',
              status: 'done',
              label: 'Searched attacks',
              metric: '3 sources',
            },
          ],
        },
        {
          type: 'custom',
          id: 'u3:reply:summary',
          kind: 'wallarm.attack-summary',
          data: { total: 1204, blocked: 1019 } satisfies AttackSummary,
        },
        {
          type: 'text',
          id: 'u3:reply:text',
          text: 'Most of it is SQL injection from `203.0.113.7`.',
        },
      ],
    },
  ],
};

const dsThreads = DS.createListCollection({
  items: [
    { value: 'attacks', label: 'Top attacks today' },
    { value: 'rules', label: 'Rule tuning for API v2' },
  ],
});

/** Every seam at once: `renderPart`, `renderStepContent`, `renderMessageActions`, a thread lab `Select`, an attach button and German `labels`. */
export const Overrides: StoryFn<typeof meta> = () => {
  const wally = useMockWally({ initial: OVERRIDES });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(OVERRIDES.permissions);
  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? withFeedback(m, feedback[m.id] ?? null) : m,
  );
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  // DS: Overrides (from components/WallyAssistant/WallyAssistant.stories.tsx)
  const dsWally = useMockWally({ initial: DS_OVERRIDES });
  const [dsFeedback, setDsFeedback] = useState<Record<string, DS.ChatFeedback | null>>({});
  const [dsPermissions, setDsPermissions] = useState(DS_OVERRIDES.permissions);
  const dsMessages = dsWally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in dsFeedback ? dsWithFeedback(m, dsFeedback[m.id] ?? null) : m,
  );
  const handleDsFeedback = (message: DS.ChatAssistantMessage, value: DS.ChatFeedback | null) => {
    setDsFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handleDsPermissionChange = (permission: DS.ChatToolPermission, allowed: boolean) => {
    setDsPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  const renderPart: ChatViewConfig['renderPart'] = part => {
    if (part.type !== 'custom' || part.kind !== 'wallarm.attack-summary') return undefined;
    if (!isAttackSummary(part.data)) return undefined;
    const { total, blocked } = part.data;
    return (
      <div
        data-testid='attack-summary'
        className='rounded-8 border border-border-primary-light p-12 text-sm text-text-primary'
      >
        {blocked} of {total} attacks blocked
      </div>
    );
  };

  const renderStepContent: ChatViewConfig['renderStepContent'] = step =>
    step.name === 'search_attacks' ? (
      <table data-testid='search-table' className='text-xs text-text-secondary'>
        <tbody>
          {SOURCES.map(s => (
            <tr key={s.ip}>
              <td className='pr-12 font-mono'>{s.ip}</td>
              <td>{s.attacks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : undefined;

  // A tagged Copy with a German label, an Ellipsis menu, then the default like/dislike/timestamp.
  const renderMessageActions: ChatViewConfig['renderMessageActions'] = (m, a) =>
    m.role === 'user' ? undefined : (
      <>
        <Copyable text={copyTextOf(m)}>
          <MessageAction aria-label='Kopieren' data-analytics-id='wally.copy'>
            <CopyableIcon />
          </MessageAction>
        </Copyable>
        {a.like}
        {a.dislike}
        <DropdownMenu positioning={{ placement: 'bottom-end' }}>
          <DropdownMenuTrigger asChild>
            <MessageAction aria-label='More actions' data-analytics-id='wally.more'>
              <Ellipsis />
            </MessageAction>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem data-analytics-id='wally.report'>Report {m.id}</DropdownMenuItem>
            <DropdownMenuItem>Share</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {a.timestamp}
      </>
    );

  const dsRenderPart: DS.ChatViewConfig['renderPart'] = part => {
    if (part.type !== 'custom' || part.kind !== 'wallarm.attack-summary') return undefined;
    if (!isAttackSummary(part.data)) return undefined;
    const { total, blocked } = part.data;
    return (
      <div
        data-testid='attack-summary'
        className='rounded-8 border border-border-primary-light p-12 text-sm text-text-primary'
      >
        {blocked} of {total} attacks blocked
      </div>
    );
  };

  const dsRenderStepContent: DS.ChatViewConfig['renderStepContent'] = step =>
    step.name === 'search_attacks' ? (
      <table data-testid='search-table' className='text-xs text-text-secondary'>
        <tbody>
          {SOURCES.map(s => (
            <tr key={s.ip}>
              <td className='pr-12 font-mono'>{s.ip}</td>
              <td>{s.attacks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : undefined;

  const dsRenderMessageActions: DS.ChatViewConfig['renderMessageActions'] = (m, a) =>
    m.role === 'user' ? undefined : (
      <>
        <DS.Copyable text={DS.copyTextOf(m)}>
          <DS.MessageAction aria-label='Kopieren' data-analytics-id='wally.copy'>
            <DS.CopyableIcon />
          </DS.MessageAction>
        </DS.Copyable>
        {a.like}
        {a.dislike}
        <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
          <DS.DropdownMenuTrigger asChild>
            <DS.MessageAction aria-label='More actions' data-analytics-id='wally.more'>
              <Ellipsis />
            </DS.MessageAction>
          </DS.DropdownMenuTrigger>
          <DS.DropdownMenuContent>
            <DS.DropdownMenuItem data-analytics-id='wally.report'>
              Report {m.id}
            </DS.DropdownMenuItem>
            <DS.DropdownMenuItem>Share</DS.DropdownMenuItem>
          </DS.DropdownMenuContent>
        </DS.DropdownMenu>
        {a.timestamp}
      </>
    );

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <WallyAssistant
            data-testid='wally'
            {...wally.snapshot}
            messages={messages}
            permissions={permissions}
            formatTimestamp={fixedTime}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            onPermissionChange={handlePermissionChange}
            renderPart={renderPart}
            renderStepContent={renderStepContent}
            renderMessageActions={renderMessageActions}
            headerTitle={
              <Select collection={threads} defaultValue={['attacks']}>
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
            }
            inputTools={
              <Button variant='ghost' color='neutral' size='small' aria-label='Datei anhängen'>
                <Paperclip />
              </Button>
            }
            labels={{
              placeholder: 'Frag Wally...',
              input: 'Nachricht an Wally',
              send: 'Senden',
              stop: 'Antwort stoppen',
              disclaimer: 'Wally kann sich irren; bitte prüfen.',
              suggestions: 'Vorschläge',
              feedbackPositive: 'Gute Antwort',
              feedbackNegative: 'Schlechte Antwort',
            }}
          />
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-640 w-480'>
          <DS.WallyAssistant
            data-testid='wally'
            {...dsWally.snapshot}
            messages={dsMessages}
            permissions={dsPermissions}
            formatTimestamp={fixedTime}
            onSubmit={dsWally.send}
            onStop={dsWally.stop}
            onApprovalRespond={dsWally.respond}
            onFeedback={handleDsFeedback}
            onPermissionChange={handleDsPermissionChange}
            renderPart={dsRenderPart}
            renderStepContent={dsRenderStepContent}
            renderMessageActions={dsRenderMessageActions}
            headerTitle={
              <DS.Select collection={dsThreads} defaultValue={['attacks']}>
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
            }
            inputTools={
              <DS.Button variant='ghost' color='neutral' size='small' aria-label='Datei anhängen'>
                <Paperclip />
              </DS.Button>
            }
            labels={{
              placeholder: 'Frag Wally...',
              input: 'Nachricht an Wally',
              send: 'Senden',
              stop: 'Antwort stoppen',
              disclaimer: 'Wally kann sich irren; bitte prüfen.',
              suggestions: 'Vorschläge',
              feedbackPositive: 'Gute Antwort',
              feedbackNegative: 'Schlechte Antwort',
            }}
          />
        </div>
      </div>
    </DS.VStack>
  );
};

/** A full-page chat with a centered 768px column, built from the open parts. Lab above, DS below. */
export const CustomLayout: StoryFn<typeof meta> = () => {
  const wally = useMockWally({ initial: CONVERSATION });
  const [draft, setDraft] = useState('');
  const { messages, status } = wally.snapshot;
  const state = deriveChatState(messages, status, 'docked');
  const last = state.rows[state.rows.length - 1];

  const handleSubmit = (text: string) => {
    if (state.awaitingApproval) return;
    wally.send(text);
    setDraft('');
  };
  // DS: CustomLayout (from components/WallyAssistant/WallyAssistant.stories.tsx)
  const dsWally = useMockWally({ initial: CONVERSATION });
  const [dsDraft, setDsDraft] = useState('');
  const { messages: dsMessages, status: dsStatus } = dsWally.snapshot;
  const dsState = DS.deriveChatState(dsMessages, dsStatus, 'docked');
  const dsLast = dsState.rows[dsState.rows.length - 1];
  const handleDsSubmit = (text: string) => {
    if (dsState.awaitingApproval) return;
    dsWally.send(text);
    setDsDraft('');
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <ChatViewProvider
          status={status}
          approvalPlacement='docked'
          formatTimestamp={fixedTime}
          onApprovalRespond={wally.respond}
        >
          <div className='h-screen'>
            <Chat data-testid='wally' background={state.empty ? 'strong' : 'subtle'}>
              <ChatHeader>
                <ChatHeaderTitle label='Wally workspace' />
              </ChatHeader>
              <ConversationRoot autoScrollKey={state.lastUserMessageId}>
                <ConversationContent
                  aria-busy={state.busy}
                  contentClassName='mx-auto w-full max-w-768'
                >
                  {state.rows.map((m, i) => (
                    <ChatMessageView
                      key={m.id}
                      message={m}
                      index={i}
                      isLast={i === state.rows.length - 1}
                    />
                  ))}
                </ConversationContent>
                <ConversationScrollButton />
              </ConversationRoot>
              <ChatFooter className='mx-auto w-full max-w-768'>
                {last &&
                  state.dockedApprovals.map(a => (
                    <ChatPartView key={a.id} part={a} message={last} isLast placement='docked' />
                  ))}
                <ChatInput
                  value={draft}
                  onValueChange={setDraft}
                  onSubmit={handleSubmit}
                  onStop={wally.stop}
                  isRunning={state.running}
                >
                  <ChatInputTextarea />
                  <ChatInputSubmit disabled={state.awaitingApproval && !state.running} />
                </ChatInput>
              </ChatFooter>
            </Chat>
          </div>
        </ChatViewProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.ChatViewProvider
          status={dsStatus}
          approvalPlacement='docked'
          formatTimestamp={fixedTime}
          onApprovalRespond={dsWally.respond}
        >
          <div className='h-screen'>
            <DS.Chat data-testid='wally' background={dsState.empty ? 'strong' : 'subtle'}>
              <DS.ChatHeader>
                <DS.ChatHeaderTitle label='Wally workspace' />
              </DS.ChatHeader>
              <DS.Conversation autoScrollKey={dsState.lastUserMessageId}>
                <DS.ConversationContent
                  aria-busy={dsState.busy}
                  contentClassName='mx-auto w-full max-w-768'
                >
                  {dsState.rows.map((m, i) => (
                    <DS.ChatMessageView
                      key={m.id}
                      message={m}
                      index={i}
                      isLast={i === dsState.rows.length - 1}
                    />
                  ))}
                </DS.ConversationContent>
                <DS.ConversationScrollButton />
              </DS.Conversation>
              <DS.ChatFooter className='mx-auto w-full max-w-768'>
                {dsLast &&
                  dsState.dockedApprovals.map(a => (
                    <DS.ChatPartView
                      key={a.id}
                      part={a}
                      message={dsLast}
                      isLast
                      placement='docked'
                    />
                  ))}
                <DS.ChatInput
                  value={dsDraft}
                  onValueChange={setDsDraft}
                  onSubmit={handleDsSubmit}
                  onStop={dsWally.stop}
                  isRunning={dsState.running}
                >
                  <DS.ChatInputTextarea />
                  <DS.ChatInputSubmit disabled={dsState.awaitingApproval && !dsState.running} />
                </DS.ChatInput>
              </DS.ChatFooter>
            </DS.Chat>
          </div>
        </DS.ChatViewProvider>
      </div>
    </DS.VStack>
  );
};
CustomLayout.parameters = { layout: 'fullscreen' };

/** Hosted in a 480px lab `Drawer` (`defaultWidth`, DS `width`) opened by `ChatTrigger`. Esc in the textarea while a reply streams stops it without closing the drawer. */
export const InDrawer: StoryFn<typeof meta> = () => {
  const wally = useMockWally({ initial: CONVERSATION });
  // DS: InDrawer (from components/WallyAssistant/WallyAssistant.stories.tsx)
  const dsWally = useMockWally({ initial: CONVERSATION });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Drawer defaultWidth={480}>
          <DrawerTrigger asChild>
            <ChatTrigger data-testid='chat-trigger' />
          </DrawerTrigger>
          <DrawerContent>
            {/* Names the dialog "Wally"; hidden because the panel header already shows it. */}
            <div className='sr-only'>
              <DrawerTitle>Wally</DrawerTitle>
            </div>
            <WallyAssistant
              data-testid='wally'
              {...wally.snapshot}
              formatTimestamp={fixedTime}
              onSubmit={wally.send}
              onStop={wally.stop}
              onApprovalRespond={wally.respond}
              headerActions={
                <>
                  <Button variant='ghost' color='neutral' size='small' aria-label='New chat'>
                    <Plus />
                  </Button>
                  <Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                    <History />
                  </Button>
                  <Separator orientation='vertical' />
                  <DrawerClose asChild>
                    <Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                      <X />
                    </Button>
                  </DrawerClose>
                </>
              }
            />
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
            {/* Names the dialog "Wally" (Ark points aria-labelledby at the title); hidden because
            the panel header already shows it. */}
            <div className='sr-only'>
              <DS.DrawerTitle>Wally</DS.DrawerTitle>
            </div>
            <DS.WallyAssistant
              data-testid='wally'
              {...dsWally.snapshot}
              formatTimestamp={fixedTime}
              onSubmit={dsWally.send}
              onStop={dsWally.stop}
              onApprovalRespond={dsWally.respond}
              headerActions={
                <>
                  <DS.Button variant='ghost' color='neutral' size='small' aria-label='New chat'>
                    <Plus />
                  </DS.Button>
                  <DS.Button variant='ghost' color='neutral' size='small' aria-label='Chat history'>
                    <History />
                  </DS.Button>
                  <DS.Separator orientation='vertical' />
                  <DS.DrawerClose asChild>
                    <DS.Button variant='ghost' color='neutral' size='small' aria-label='Close chat'>
                      <X />
                    </DS.Button>
                  </DS.DrawerClose>
                </>
              }
            />
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </DS.VStack>
  );
};

const AnalyticsInput = ({
  permissions,
  onPermissionChange,
}: {
  permissions: readonly ChatToolPermission[];
  onPermissionChange: (permission: ChatToolPermission, allowed: boolean) => void;
}) => {
  const { inputProps, submitProps, state } = useWallyComposerContext();
  const labels = useChatLabels();
  // A custom `input` replaces the whole composition: render the chips here.
  const [context, setContext] = useState<ChatContextItem[]>([
    {
      id: 'rule-42',
      label: 'Rule 42',
      attributes: { 'data-analytics-id': 'wally.context.remove' },
    },
  ]);
  const handleContextRemove = (removed: ChatContextItem) => {
    setContext(list => list.filter(c => c.id !== removed.id));
  };
  return (
    <ChatInput
      {...inputProps}
      disclaimer={labels.disclaimer}
      context={
        context.length
          ? context.map((item, index) => (
              <WallyContextChip
                key={item.id}
                index={index}
                item={item}
                label={labels.removeContext(item.label)}
                onRemove={handleContextRemove}
              />
            ))
          : undefined
      }
    >
      <ChatInputTextarea
        aria-label={labels.input}
        placeholder={labels.placeholder}
        data-analytics-id='wally.input'
      />
      <WallyPermissionsMenu
        items={permissions}
        labels={labels}
        onChange={onPermissionChange}
        trigger={
          <ChatPermissionsTrigger
            aria-label={labels.permissions}
            data-analytics-id='wally.permissions.open'
          />
        }
      />
      <ChatInputSubmit
        {...submitProps}
        sendLabel={labels.send}
        stopLabel={labels.stop}
        data-analytics-id={state.running ? 'wally.stop' : 'wally.send'}
      />
    </ChatInput>
  );
};

const DsAnalyticsInput = ({
  permissions,
  onPermissionChange,
}: {
  permissions: readonly DS.ChatToolPermission[];
  onPermissionChange: (permission: DS.ChatToolPermission, allowed: boolean) => void;
}) => {
  const { inputProps, submitProps, state } = DS.useWallyComposerContext();
  const labels = DS.useChatLabels();
  // A custom `input` replaces the whole composition: WallyAssistant's `context`, `textareaRef` and
  // `inputTools` no longer apply, so render what you need here (the chips below).
  const [context, setContext] = useState<DS.ChatContextItem[]>([
    {
      id: 'rule-42',
      label: 'Rule 42',
      attributes: { 'data-analytics-id': 'wally.context.remove' },
    },
  ]);
  const handleRemoveContext = (removed: DS.ChatContextItem) => {
    setContext(list => list.filter(c => c.id !== removed.id));
  };
  return (
    <DS.ChatInput
      {...inputProps}
      disclaimer={labels.disclaimer}
      context={
        context.length
          ? context.map((item, index) => (
              <DS.WallyContextChip
                key={item.id}
                index={index}
                item={item}
                label={labels.removeContext(item.label)}
                onRemove={handleRemoveContext}
              />
            ))
          : undefined
      }
    >
      <DS.ChatInputTextarea
        aria-label={labels.input}
        placeholder={labels.placeholder}
        data-analytics-id='wally.input'
      />
      <DS.WallyPermissionsMenu
        items={permissions}
        labels={labels}
        onChange={onPermissionChange}
        trigger={
          <DS.ChatPermissionsTrigger
            aria-label={labels.permissions}
            data-analytics-id='wally.permissions.open'
          />
        }
      />
      <DS.ChatInputSubmit
        {...submitProps}
        sendLabel={labels.send}
        stopLabel={labels.stop}
        data-analytics-id={state.running ? 'wally.stop' : 'wally.send'}
      />
    </DS.ChatInput>
  );
};

/** Analytics attributes land on real nodes, as in the DS story: root, header action, tagged Copy, pills, permission rows, and a custom `input`. */
export const Analytics: StoryFn<typeof meta> = () => {
  const wally = useMockWally({ initial: CONVERSATION });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(CONVERSATION.permissions);
  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? withFeedback(m, feedback[m.id] ?? null) : m,
  );
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  const suggestions = wally.snapshot.suggestions?.map((item, index) => ({
    ...item,
    attributes: {
      'data-analytics-id': 'wally.suggestion',
      'data-analytics-props': JSON.stringify({ index }),
    },
  }));
  const taggedPermissions = (permissions ?? []).map(p => ({
    ...p,
    attributes: {
      'data-analytics-id': 'wally.permission',
      'data-analytics-props': JSON.stringify({ tool: p.id }),
    },
  }));
  // DS: Analytics (from components/WallyAssistant/WallyAssistant.stories.tsx)
  const dsWally = useMockWally({ initial: CONVERSATION });
  const [dsFeedback, setDsFeedback] = useState<Record<string, DS.ChatFeedback | null>>({});
  const [dsPermissions, setDsPermissions] = useState(CONVERSATION.permissions);
  const dsMessages = dsWally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in dsFeedback ? dsWithFeedback(m, dsFeedback[m.id] ?? null) : m,
  );
  const handleDsFeedback = (message: DS.ChatAssistantMessage, value: DS.ChatFeedback | null) => {
    setDsFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handleDsPermissionChange = (permission: DS.ChatToolPermission, allowed: boolean) => {
    setDsPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  // The default actions, with Copy swapped for one carrying `data-analytics-id`.
  const renderAnalyticsActions: ChatViewConfig['renderMessageActions'] = (m, a) =>
    m.role === 'user' ? undefined : (
      <>
        <Copyable text={copyTextOf(m)}>
          <MessageAction aria-label='Copy' data-analytics-id='wally.copy'>
            <CopyableIcon />
          </MessageAction>
        </Copyable>
        {a.like}
        {a.dislike}
        {a.timestamp}
      </>
    );

  const dsRenderAnalyticsActions: DS.ChatViewConfig['renderMessageActions'] = (m, a) =>
    m.role === 'user' ? undefined : (
      <>
        <DS.Copyable text={DS.copyTextOf(m)}>
          <DS.MessageAction aria-label='Copy' data-analytics-id='wally.copy'>
            <DS.CopyableIcon />
          </DS.MessageAction>
        </DS.Copyable>
        {a.like}
        {a.dislike}
        {a.timestamp}
      </>
    );

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-640 w-480'>
          <WallyAssistant
            data-testid='wally'
            data-analytics-id='wally.panel'
            data-analytics-props='{"surface":"story"}'
            {...wally.snapshot}
            messages={messages}
            suggestions={suggestions}
            permissions={permissions}
            formatTimestamp={fixedTime}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            input={
              <AnalyticsInput
                permissions={taggedPermissions}
                onPermissionChange={handlePermissionChange}
              />
            }
            headerActions={
              <Button
                variant='ghost'
                color='neutral'
                size='small'
                aria-label='New chat'
                data-analytics-id='wally.new-chat'
              >
                <Plus />
              </Button>
            }
            renderMessageActions={renderAnalyticsActions}
          />
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-640 w-480'>
          <DS.WallyAssistant
            data-testid='wally'
            data-analytics-id='wally.panel'
            data-analytics-props='{"surface":"story"}'
            {...dsWally.snapshot}
            messages={dsMessages}
            suggestions={dsWally.snapshot.suggestions?.map((item, index) => ({
              ...item,
              attributes: {
                'data-analytics-id': 'wally.suggestion',
                'data-analytics-props': JSON.stringify({ index }),
              },
            }))}
            permissions={dsPermissions}
            formatTimestamp={fixedTime}
            onSubmit={dsWally.send}
            onStop={dsWally.stop}
            onApprovalRespond={dsWally.respond}
            onFeedback={handleDsFeedback}
            input={
              <DsAnalyticsInput
                permissions={(dsPermissions ?? []).map(p => ({
                  ...p,
                  attributes: {
                    'data-analytics-id': 'wally.permission',
                    'data-analytics-props': JSON.stringify({ tool: p.id }),
                  },
                }))}
                onPermissionChange={handleDsPermissionChange}
              />
            }
            headerActions={
              <DS.Button
                variant='ghost'
                color='neutral'
                size='small'
                aria-label='New chat'
                data-analytics-id='wally.new-chat'
              >
                <Plus />
              </DS.Button>
            }
            renderMessageActions={dsRenderAnalyticsActions}
          />
        </div>
      </div>
    </DS.VStack>
  );
};
