import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/ChatPermissions/ChatPermissions.stories';
import { VStack } from '../../../components/Stack';
import { Separator } from '../Separator';
import {
  ChatPermissions,
  ChatPermissionsContent,
  ChatPermissionsItem,
  type ChatPermissionsItemCheckedChangeDetails,
  ChatPermissionsTrigger,
} from './index';

const DESCRIPTION = [
  'The lab ChatPermissions above, the DS `ChatPermissions` story below.',
  'The root is the lab Popover, the trigger the lab Button inside a lab Tooltip, each row the lab Switch; the DS classes are reused.',
  'What differs: `onOpenChange(open, details)` and `onCheckedChange(checked, { name, ...details })`; a row takes `ref` and consumer props on its `<input>`; the kernel owns the `data-slot`s (`button`, `popover-content`, `switch`).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ChatPermissions',
  component: ChatPermissions,
  subcomponents: { ChatPermissionsTrigger, ChatPermissionsContent, ChatPermissionsItem },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof ChatPermissions>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

interface Tool {
  name: string;
  description: string;
}

const TOOLS: Tool[] = [
  { name: 'propose_add_to_denylist', description: 'Suggest IPs to add to the denylist' },
  { name: 'search_attacks', description: 'Search detected attacks and incidents' },
  {
    name: 'get_api_inventory',
    description: 'Read the discovered API endpoints, their parameters, owners and risk scores',
  },
  { name: 'create_rule', description: 'Draft a mitigation rule for review' },
];

/** Every tool is allowed. Open the popover with the settings button. Lab above, DS below. */
export const AllOn: StoryFn<typeof meta> = () => {
  const [allowed, setAllowed] = useState<Record<string, boolean>>({
    propose_add_to_denylist: true,
    search_attacks: true,
    get_api_inventory: true,
    create_rule: true,
  });
  const enabled = TOOLS.filter(tool => allowed[tool.name]);
  const disabled = TOOLS.filter(tool => !allowed[tool.name]);

  const handleCheckedChange = (
    checked: boolean,
    { name }: ChatPermissionsItemCheckedChangeDetails,
  ) => {
    setAllowed(prev => ({ ...prev, [name]: checked }));
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex h-[360px] w-[400px] items-end'>
          <ChatPermissions data-testid='permissions'>
            <ChatPermissionsTrigger />
            <ChatPermissionsContent>
              {enabled.map(tool => (
                <ChatPermissionsItem
                  key={tool.name}
                  name={tool.name}
                  data-testid={`permission-${tool.name}`}
                  title={tool.name}
                  description={tool.description}
                  checked
                  onCheckedChange={handleCheckedChange}
                />
              ))}
              {enabled.length > 0 && disabled.length > 0 && <Separator spacing={4} />}
              {disabled.map(tool => (
                <ChatPermissionsItem
                  key={tool.name}
                  name={tool.name}
                  data-testid={`permission-${tool.name}`}
                  title={tool.name}
                  description={tool.description}
                  checked={false}
                  onCheckedChange={handleCheckedChange}
                />
              ))}
            </ChatPermissionsContent>
          </ChatPermissions>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.AllOn />
      </div>
    </VStack>
  );
};

/** Two tools switched off sit below a separator; the app decides the order. Lab above, DS below. */
export const SomeOff: StoryFn<typeof meta> = () => {
  const [allowed, setAllowed] = useState<Record<string, boolean>>({
    propose_add_to_denylist: true,
    search_attacks: true,
    get_api_inventory: false,
    create_rule: false,
  });
  const enabled = TOOLS.filter(tool => allowed[tool.name]);
  const disabled = TOOLS.filter(tool => !allowed[tool.name]);

  const handleCheckedChange = (
    checked: boolean,
    { name }: ChatPermissionsItemCheckedChangeDetails,
  ) => {
    setAllowed(prev => ({ ...prev, [name]: checked }));
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex h-[360px] w-[400px] items-end'>
          <ChatPermissions data-testid='permissions'>
            <ChatPermissionsTrigger />
            <ChatPermissionsContent>
              {enabled.map(tool => (
                <ChatPermissionsItem
                  key={tool.name}
                  name={tool.name}
                  data-testid={`permission-${tool.name}`}
                  title={tool.name}
                  description={tool.description}
                  checked
                  onCheckedChange={handleCheckedChange}
                />
              ))}
              {enabled.length > 0 && disabled.length > 0 && <Separator spacing={4} />}
              {disabled.map(tool => (
                <ChatPermissionsItem
                  key={tool.name}
                  name={tool.name}
                  data-testid={`permission-${tool.name}`}
                  title={tool.name}
                  description={tool.description}
                  checked={false}
                  onCheckedChange={handleCheckedChange}
                />
              ))}
            </ChatPermissionsContent>
          </ChatPermissions>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.SomeOff />
      </div>
    </VStack>
  );
};

/**
 * `data-analytics-id` lands on the real trigger `<button>` and on each row's switch `<input>` (the
 * DS: the row's `<label>`); a click anywhere on the row still resolves to the row's id.
 */
export const Analytics: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState(true);

  const handleCheckedChange = (next: boolean) => {
    setChecked(next);
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex h-[360px] w-[400px] items-end'>
          <ChatPermissions data-testid='permissions'>
            <ChatPermissionsTrigger data-analytics-id='CHAT_PERMISSIONS_OPEN' />
            <ChatPermissionsContent>
              <ChatPermissionsItem
                name='search_attacks'
                data-testid='permission-search_attacks'
                data-analytics-id='CHAT_PERMISSION_TOGGLE'
                data-analytics-props='{"tool":"search_attacks"}'
                title='search_attacks'
                description='Search detected attacks and incidents'
                checked={checked}
                onCheckedChange={handleCheckedChange}
              />
            </ChatPermissionsContent>
          </ChatPermissions>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Analytics />
      </div>
    </VStack>
  );
};
