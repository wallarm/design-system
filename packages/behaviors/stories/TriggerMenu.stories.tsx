import { useState } from 'react';

import type { TriggerDefinition, TriggerMenuSelectDetails } from '@wallarm-org/behaviors';
import {
  TokenInputEditor,
  TokenInputRoot,
  TokenInputToken,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuRoot,
  TriggerMenuSeparator,
  TriggerMenuStatus,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { FileText, Folder, Globe, Server } from './icons';

const meta = {
  title: 'Behaviors/Primitives/TriggerMenu',
  component: TriggerMenuRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TriggerMenuRoot>;

export default meta;

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'alan', label: 'Alan Turing' },
  { value: 'grace', label: 'Grace Hopper' },
];

const TRIGGERS: TriggerDefinition[] = [
  {
    char: '/',
    items: [
      { value: 'help', label: 'help' },
      {
        value: 'model',
        label: 'model',
        arguments: [{ name: 'name', items: ['opus', 'sonnet', 'haiku'], required: true }],
      },
      { value: 'clear', label: 'clear' },
    ],
  },
  { char: '@', items: PEOPLE },
];

/** Type `@a`: three people match and Ada Lovelace is highlighted. Press Up Arrow to wrap to Grace Hopper, then Enter to insert her name. Type `/mo` and press Enter: `/model` asks for a name, and Tab inserts `opus`. Escape keeps a match closed until you retype it; Ctrl+Space reopens it. */
export const Textarea: StoryFn<typeof meta> = () => {
  const [chosen, setChosen] = useState('');
  const onSelect = (value: string, details: TriggerMenuSelectDetails) =>
    setChosen(`${details.trigger}${value} ${Object.values(details.arguments).join(' ')}`.trim());
  return (
    <TriggerMenuRoot data-testid='trigger-menu' triggers={TRIGGERS} onSelect={onSelect}>
      {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- TriggerMenuInput renders the field this label wraps */}
      <label>
        Message (type / or @)
        <TriggerMenuInput />
      </label>
      <TriggerMenuHint />
      <TriggerMenuStatus />
      <TriggerMenuContent>
        <TriggerMenuEmpty>No matches</TriggerMenuEmpty>
        <TriggerMenuList />
      </TriggerMenuContent>
      <output data-testid='trigger-menu-chosen'>
        {chosen ? `Chose ${chosen}` : 'Nothing chosen yet'}
      </output>
    </TriggerMenuRoot>
  );
};

/** Type `Ask @gr`, then press Enter: Grace Hopper goes in as a mention token, not as text. */
export const InTokenInput: StoryFn<typeof meta> = () => (
  <TokenInputRoot
    data-testid='token-input'
    renderToken={token => <TokenInputToken>@{token.label}</TokenInputToken>}
  >
    <TokenInputEditor aria-label='Prompt' placeholder='Type @ for a mention' />
    <TriggerMenuRoot
      data-testid='trigger-menu'
      triggers={[{ char: '@', type: 'mention', items: PEOPLE }]}
    >
      <TriggerMenuContent>
        <TriggerMenuList />
      </TriggerMenuContent>
    </TriggerMenuRoot>
  </TokenInputRoot>
);

const PLACES = [{ char: '#' }];

/** The `#` trigger has no `items`, so the list shows the items composed in it: two groups with icons and a rule between them. Type `#a`: only api-gateway and attacks are left. Enter inserts the highlighted one. */
export const ComposedItems: StoryFn<typeof meta> = () => (
  <TriggerMenuRoot data-testid='trigger-menu' triggers={PLACES}>
    {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- TriggerMenuInput renders the field this label wraps */}
    <label>
      Note (type #)
      <TriggerMenuInput />
    </label>
    <TriggerMenuContent>
      <TriggerMenuList>
        <TriggerMenuGroup>
          <TriggerMenuGroupLabel>Services</TriggerMenuGroupLabel>
          <TriggerMenuItem value='api-gateway'>
            <TriggerMenuItemIcon>
              <Server />
            </TriggerMenuItemIcon>
            api-gateway
          </TriggerMenuItem>
          <TriggerMenuItem value='billing'>
            <TriggerMenuItemIcon>
              <Server />
            </TriggerMenuItemIcon>
            billing
          </TriggerMenuItem>
        </TriggerMenuGroup>
        <TriggerMenuSeparator />
        <TriggerMenuGroup>
          <TriggerMenuGroupLabel>Pages</TriggerMenuGroupLabel>
          <TriggerMenuItem value='attacks'>
            <TriggerMenuItemIcon>
              <Globe />
            </TriggerMenuItemIcon>
            attacks
          </TriggerMenuItem>
          <TriggerMenuItem value='rules'>
            <TriggerMenuItemIcon>
              <FileText />
            </TriggerMenuItemIcon>
            rules
          </TriggerMenuItem>
          <TriggerMenuItem value='settings' disabled>
            <TriggerMenuItemIcon>
              <Folder />
            </TriggerMenuItemIcon>
            settings
          </TriggerMenuItem>
        </TriggerMenuGroup>
      </TriggerMenuList>
    </TriggerMenuContent>
  </TriggerMenuRoot>
);

const FILES = ['README.md', 'package.json', 'src/index.ts', 'src/app.tsx', 'tsconfig.json'];
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

/** The `@` trigger's items are a loader. Type `@src`: Loading files… shows while the list is `aria-busy` (`status`), then the files that match. Type on: a newer query aborts the older load. */
export const LoadingItems: StoryFn<typeof meta> = () => {
  const [status, setStatus] = useState<'idle' | 'loading'>('idle');
  const [triggers] = useState<TriggerDefinition[]>(() => [
    {
      char: '@',
      filter: false,
      items: async (query: string, { signal }: { signal: AbortSignal }) => {
        setStatus('loading');
        try {
          await wait(700, signal);
          return FILES.filter(file => file.includes(query));
        } finally {
          if (!signal.aborted) setStatus('idle');
        }
      },
    },
  ]);

  return (
    <TriggerMenuRoot data-testid='trigger-menu' triggers={triggers} status={status}>
      {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- TriggerMenuInput renders the field this label wraps */}
      <label>
        Message (type @ for a file)
        <TriggerMenuInput />
      </label>
      <TriggerMenuContent>
        <TriggerMenuStatus>{status === 'loading' ? 'Loading files…' : ''}</TriggerMenuStatus>
        <TriggerMenuEmpty>No files</TriggerMenuEmpty>
        <TriggerMenuList />
      </TriggerMenuContent>
    </TriggerMenuRoot>
  );
};
