import { type MouseEvent, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import { Quote } from '../../../icons';
import * as DS from '../../../index';
import { Badge } from '../Badge';
import {
  ChatPermissions,
  ChatPermissionsContent,
  ChatPermissionsItem,
  type ChatPermissionsItemCheckedChangeDetails,
  ChatPermissionsTrigger,
} from '../ChatPermissions';
import { TagClose } from '../Tag';
import { ChatInput, ChatInputSubmit, ChatInputTextarea } from './index';

const DESCRIPTION = [
  'The lab ChatInput above, the DS `ChatInput` story below.',
  'The form and the textarea are the DS files re-exported (Enter sends, Shift+Enter adds a line, Esc stops a run, claimed on `window` in the capture phase so a lab Drawer or Dialog around it does not close), so markup, classes and props are the same by construction.',
  '`ChatInputSubmit` is rebuilt on the lab Tooltip and Button: the Stop tooltip binds the button node, so a consumer `id` needs no Ark `ids`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ChatInput',
  component: ChatInput,
  subcomponents: { ChatInputTextarea, ChatInputSubmit },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof ChatInput>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/**
 * Empty and ready: Send stays disabled until there is something other than whitespace to send.
 * Sending starts a "response", Stop or Esc ends it. Lab above, DS below.
 */
export const Default: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  const handleSubmit = () => {
    setValue('');
    setIsRunning(true);
  };

  const handleStop = () => {
    setIsRunning(false);
  };
  // DS: Default (from components/ChatInput/ChatInput.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const [dsIsRunning, setDsIsRunning] = useState(false);
  const handleDsSubmit = () => {
    setDsValue('');
    setDsIsRunning(true);
  };
  const handleDsStop = () => {
    setDsIsRunning(false);
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-[400px]'>
        <p className={label}>Lab</p>
        <ChatInput
          data-testid='chat-input'
          value={value}
          onValueChange={setValue}
          isRunning={isRunning}
          onSubmit={handleSubmit}
          onStop={handleStop}
        >
          <ChatInputTextarea />
          <ChatInputSubmit />
        </ChatInput>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.ChatInput
            data-testid='chat-input'
            value={dsValue}
            onValueChange={setDsValue}
            isRunning={dsIsRunning}
            onSubmit={handleDsSubmit}
            onStop={handleDsStop}
          >
            <DS.ChatInputTextarea />
            <DS.ChatInputSubmit />
          </DS.ChatInput>
        </div>
      </div>
    </DS.VStack>
  );
};

/** A multi-line draft — the textarea grows with its content up to eight lines, then scrolls. */
export const Typing: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(
    'Why was 203.0.113.42 blocked yesterday?\nShow the attacks it sent\nand the rule that matched them.',
  );
  const [isRunning, setIsRunning] = useState(false);

  const handleSubmit = () => {
    setValue('');
    setIsRunning(true);
  };

  const handleStop = () => {
    setIsRunning(false);
  };
  // DS: Typing (from components/ChatInput/ChatInput.stories.tsx)
  const [dsValue, setDsValue] = useState(
    'Why was 203.0.113.42 blocked yesterday?\nShow the attacks it sent\nand the rule that matched them.',
  );
  const [dsIsRunning, setDsIsRunning] = useState(false);
  const handleDsSubmit = () => {
    setDsValue('');
    setDsIsRunning(true);
  };
  const handleDsStop = () => {
    setDsIsRunning(false);
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-[400px]'>
        <p className={label}>Lab</p>
        <ChatInput
          data-testid='chat-input'
          value={value}
          onValueChange={setValue}
          isRunning={isRunning}
          onSubmit={handleSubmit}
          onStop={handleStop}
        >
          <ChatInputTextarea />
          <ChatInputSubmit />
        </ChatInput>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.ChatInput
            data-testid='chat-input'
            value={dsValue}
            onValueChange={setDsValue}
            isRunning={dsIsRunning}
            onSubmit={handleDsSubmit}
            onStop={handleDsStop}
          >
            <DS.ChatInputTextarea />
            <DS.ChatInputSubmit />
          </DS.ChatInput>
        </div>
      </div>
    </DS.VStack>
  );
};

/** While a reply streams the button becomes Stop; its tooltip mentions that Esc in the textarea does the same. */
export const Streaming: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [isRunning, setIsRunning] = useState(true);

  const handleSubmit = () => {
    setValue('');
    setIsRunning(true);
  };

  const handleStop = () => {
    setIsRunning(false);
  };
  // DS: Streaming (from components/ChatInput/ChatInput.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const [dsIsRunning, setDsIsRunning] = useState(true);
  const handleDsSubmit = () => {
    setDsValue('');
    setDsIsRunning(true);
  };
  const handleDsStop = () => {
    setDsIsRunning(false);
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-[400px]'>
        <p className={label}>Lab</p>
        <ChatInput
          data-testid='chat-input'
          value={value}
          onValueChange={setValue}
          isRunning={isRunning}
          onSubmit={handleSubmit}
          onStop={handleStop}
        >
          <ChatInputTextarea />
          <ChatInputSubmit />
        </ChatInput>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.ChatInput
            data-testid='chat-input'
            value={dsValue}
            onValueChange={setDsValue}
            isRunning={dsIsRunning}
            onSubmit={handleDsSubmit}
            onStop={handleDsStop}
          >
            <DS.ChatInputTextarea />
            <DS.ChatInputSubmit />
          </DS.ChatInput>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Disabled as a whole, e.g. while the assistant is unavailable. */
export const Disabled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('Draft kept');

  const handleSubmit = () => {
    setValue('');
  };
  // DS: Disabled (from components/ChatInput/ChatInput.stories.tsx)
  const [dsValue, setDsValue] = useState('Draft kept');
  const handleDsSubmit = () => {
    setDsValue('');
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-[400px]'>
        <p className={label}>Lab</p>
        <ChatInput
          data-testid='chat-input'
          disabled
          value={value}
          onValueChange={setValue}
          onSubmit={handleSubmit}
        >
          <ChatInputTextarea />
          <ChatInputSubmit />
        </ChatInput>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.ChatInput
            data-testid='chat-input'
            disabled
            value={dsValue}
            onValueChange={setDsValue}
            onSubmit={handleDsSubmit}
          >
            <DS.ChatInputTextarea />
            <DS.ChatInputSubmit />
          </DS.ChatInput>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Attached context sits in a blue bar behind the box; pass `context` only when there are chips. */
export const WithContext: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [chips, setChips] = useState(['Attacks', 'Incidents']);

  const handleContextRemove = (event: MouseEvent<HTMLButtonElement>) => {
    const chip = event.currentTarget.value;
    setChips(prev => prev.filter(item => item !== chip));
  };

  const handleSubmit = () => {
    setValue('');
  };
  // DS: WithContext (from components/ChatInput/ChatInput.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const [dsChips, setDsChips] = useState(['Attacks', 'Incidents']);
  const handleDsContextRemove = (event: MouseEvent<HTMLButtonElement>) => {
    const chip = event.currentTarget.value;
    setDsChips(prev => prev.filter(item => item !== chip));
  };
  const handleDsSubmit = () => {
    setDsValue('');
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-[400px]'>
        <p className={label}>Lab</p>
        <ChatInput
          data-testid='chat-input'
          value={value}
          onValueChange={setValue}
          onSubmit={handleSubmit}
          context={chips.map(chip => (
            <Badge key={chip} type='secondary' color='blue' data-testid={`context-${chip}`}>
              <Quote />
              {chip}
              <TagClose
                aria-label={`Remove ${chip}`}
                value={chip}
                className='rounded-4 focus-visible:ring-3 focus-visible:ring-focus-primary'
                onClick={handleContextRemove}
              />
            </Badge>
          ))}
        >
          <ChatInputTextarea />
          <ChatInputSubmit />
        </ChatInput>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.ChatInput
            data-testid='chat-input'
            value={dsValue}
            onValueChange={setDsValue}
            onSubmit={handleDsSubmit}
            context={dsChips.map(chip => (
              <DS.Badge key={chip} type='secondary' color='blue' data-testid={`context-${chip}`}>
                <Quote />
                {chip}
                <DS.TagClose
                  aria-label={`Remove ${chip}`}
                  value={chip}
                  className='rounded-4 focus-visible:ring-3 focus-visible:ring-focus-primary'
                  onClick={handleDsContextRemove}
                />
              </DS.Badge>
            ))}
          >
            <DS.ChatInputTextarea />
            <DS.ChatInputSubmit />
          </DS.ChatInput>
        </div>
      </div>
    </DS.VStack>
  );
};

/** `ChatPermissions` goes between the textarea and the submit, on the second row. */
export const WithSettings: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [allowed, setAllowed] = useState({ search_attacks: true, propose_add_to_denylist: true });

  const handlePermissionChange = (
    checked: boolean,
    { name }: ChatPermissionsItemCheckedChangeDetails,
  ) => {
    setAllowed(prev => ({ ...prev, [name]: checked }));
  };

  const handleSubmit = () => {
    setValue('');
  };
  // DS: WithSettings (from components/ChatInput/ChatInput.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const [dsAllowed, setDsAllowed] = useState({
    search_attacks: true,
    propose_add_to_denylist: true,
  });
  const handleDsPermissionChange = ({
    checked,
    name,
  }: DS.ChatPermissionsItemCheckedChangeDetails) => {
    setDsAllowed(prev => ({ ...prev, [name]: checked }));
  };
  const handleDsSubmit = () => {
    setDsValue('');
  };

  return (
    <DS.VStack gap={32}>
      <div className='flex h-[320px] items-end'>
        <div data-testid='lab' className='w-[400px]'>
          <p className={label}>Lab</p>
          <ChatInput
            data-testid='chat-input'
            value={value}
            onValueChange={setValue}
            onSubmit={handleSubmit}
          >
            <ChatInputTextarea />
            <ChatPermissions data-testid='permissions'>
              <ChatPermissionsTrigger />
              <ChatPermissionsContent>
                {Object.entries(allowed).map(([name, checked]) => (
                  <ChatPermissionsItem
                    key={name}
                    name={name}
                    title={name}
                    checked={checked}
                    onCheckedChange={handlePermissionChange}
                  />
                ))}
              </ChatPermissionsContent>
            </ChatPermissions>
            <ChatInputSubmit />
          </ChatInput>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex h-[320px] items-end'>
          <div className='w-[400px]'>
            <DS.ChatInput
              data-testid='chat-input'
              value={dsValue}
              onValueChange={setDsValue}
              onSubmit={handleDsSubmit}
            >
              <DS.ChatInputTextarea />
              <DS.ChatPermissions data-testid='permissions'>
                <DS.ChatPermissionsTrigger />
                <DS.ChatPermissionsContent>
                  {Object.entries(dsAllowed).map(([name, checked]) => (
                    <DS.ChatPermissionsItem
                      key={name}
                      name={name}
                      title={name}
                      checked={checked}
                      onCheckedChange={handleDsPermissionChange}
                    />
                  ))}
                </DS.ChatPermissionsContent>
              </DS.ChatPermissions>
              <DS.ChatInputSubmit />
            </DS.ChatInput>
          </div>
        </div>
      </div>
    </DS.VStack>
  );
};

/** `disclaimer={null}` drops the line under the box. */
export const NoDisclaimer: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');

  const handleSubmit = () => {
    setValue('');
  };
  // DS: NoDisclaimer (from components/ChatInput/ChatInput.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const handleDsSubmit = () => {
    setDsValue('');
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-[400px]'>
        <p className={label}>Lab</p>
        <ChatInput
          data-testid='chat-input'
          disclaimer={null}
          value={value}
          onValueChange={setValue}
          onSubmit={handleSubmit}
        >
          <ChatInputTextarea />
          <ChatInputSubmit />
        </ChatInput>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.ChatInput
            data-testid='chat-input'
            disclaimer={null}
            value={dsValue}
            onValueChange={setDsValue}
            onSubmit={handleDsSubmit}
          >
            <DS.ChatInputTextarea />
            <DS.ChatInputSubmit />
          </DS.ChatInput>
        </div>
      </div>
    </DS.VStack>
  );
};

/** `data-analytics-*` goes straight on `ChatInputTextarea` and `ChatInputSubmit`, which render the real nodes. */
export const Analytics: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');

  const handleSubmit = () => {
    setValue('');
  };
  // DS: Analytics (from components/ChatInput/ChatInput.stories.tsx)
  const [dsValue, setDsValue] = useState('');
  const handleDsSubmit = () => {
    setDsValue('');
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-[400px]'>
        <p className={label}>Lab</p>
        <ChatInput
          data-testid='chat-input'
          value={value}
          onValueChange={setValue}
          onSubmit={handleSubmit}
        >
          <ChatInputTextarea data-analytics-id='WALLY_PROMPT' />
          <ChatInputSubmit
            data-analytics-id='WALLY_SEND'
            data-analytics-props='{"surface":"wally"}'
          />
        </ChatInput>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.ChatInput
            data-testid='chat-input'
            value={dsValue}
            onValueChange={setDsValue}
            onSubmit={handleDsSubmit}
          >
            <DS.ChatInputTextarea data-analytics-id='WALLY_PROMPT' />
            <DS.ChatInputSubmit
              data-analytics-id='WALLY_SEND'
              data-analytics-props='{"surface":"wally"}'
            />
          </DS.ChatInput>
        </div>
      </div>
    </DS.VStack>
  );
};
