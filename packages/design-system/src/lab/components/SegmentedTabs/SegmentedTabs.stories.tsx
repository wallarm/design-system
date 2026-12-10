import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/DropdownMenu';
import { NumericBadge } from '../../../components/NumericBadge';
import { VStack } from '../../../components/Stack';
import { CircleDashed, Ellipsis } from '../../../icons';
import * as DS from '../../../index';
import {
  SegmentedTabs,
  SegmentedTabsButton,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsSeparator,
  SegmentedTabsTrigger,
  SegmentedTabsTriggerButton,
  type SegmentedTabsValueChangeDetails,
} from './index';

const DESCRIPTION = [
  'The lab SegmentedTabs (behaviors `tabs` primitive, the lab `Tabs` root) above, today’s Ark `SegmentedTabs` story below, in the same state.',
  'Look and behavior are the same: the selected pill is the one tab stop (when it is disabled, Tab skips the pills to the panel), arrows move and select, wrap, and skip disabled pills. What differs is API and ARIA: every `aria-controls` resolves because hidden panels stay in the DOM with their children unmounted, the tablist takes an `aria-label`, and `onValueChange(value, details)` can veto with `details.cancel()`. The Controlled story adds a veto checkbox the Ark story lacks.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/SegmentedTabs',
  component: SegmentedTabs,
  subcomponents: {
    SegmentedTabsList,
    SegmentedTabsTrigger,
    SegmentedTabsContent,
    SegmentedTabsSeparator,
    SegmentedTabsButton,
    SegmentedTabsTriggerButton,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof SegmentedTabs>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedTabs defaultValue='react' data-testid='segmented-tabs'>
        <SegmentedTabsList aria-label='Framework'>
          <SegmentedTabsTrigger value='react'>React</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='vue'>Vue</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='solid'>Solid</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='svelte'>Svelte</SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='react'>React Content</SegmentedTabsContent>
        <SegmentedTabsContent value='vue'>Vue Content</SegmentedTabsContent>
        <SegmentedTabsContent value='solid'>Solid Content</SegmentedTabsContent>
        <SegmentedTabsContent value='svelte'>Svelte Content</SegmentedTabsContent>
      </SegmentedTabs>
    </div>
    {/* DS: Basic (from components/SegmentedTabs/SegmentedTabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedTabs defaultValue='react' data-testid='segmented-tabs'>
        <DS.SegmentedTabsList>
          <DS.SegmentedTabsTrigger value='react'>React</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='vue'>Vue</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='solid'>Solid</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='svelte'>Svelte</DS.SegmentedTabsTrigger>
        </DS.SegmentedTabsList>
        <DS.SegmentedTabsContent value='react'>React Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='vue'>Vue Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='solid'>Solid Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='svelte'>Svelte Content</DS.SegmentedTabsContent>
      </DS.SegmentedTabs>
    </div>
  </DS.VStack>
);

export const Disabled: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedTabs defaultValue='react'>
        <SegmentedTabsList aria-label='Framework'>
          <SegmentedTabsTrigger value='react' disabled>
            React
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='vue'>Vue</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='solid'>Solid</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='svelte'>Svelte</SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='react'>React Content</SegmentedTabsContent>
        <SegmentedTabsContent value='vue'>Vue Content</SegmentedTabsContent>
        <SegmentedTabsContent value='solid'>Solid Content</SegmentedTabsContent>
        <SegmentedTabsContent value='svelte'>Svelte Content</SegmentedTabsContent>
      </SegmentedTabs>
    </div>
    {/* DS: Disabled (from components/SegmentedTabs/SegmentedTabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedTabs defaultValue='react'>
        <DS.SegmentedTabsList>
          <DS.SegmentedTabsTrigger value='react' disabled>
            React
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='vue'>Vue</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='solid'>Solid</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='svelte'>Svelte</DS.SegmentedTabsTrigger>
        </DS.SegmentedTabsList>
        <DS.SegmentedTabsContent value='react'>React Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='vue'>Vue Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='solid'>Solid Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='svelte'>Svelte Content</DS.SegmentedTabsContent>
      </DS.SegmentedTabs>
    </div>
  </DS.VStack>
);

export const WithNumericBadge: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedTabs defaultValue='react'>
        <SegmentedTabsList aria-label='Framework'>
          <SegmentedTabsTrigger value='react'>React</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='vue'>
            Vue
            <NumericBadge>1</NumericBadge>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='solid'>Solid</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='svelte'>Svelte</SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='react'>React Content</SegmentedTabsContent>
        <SegmentedTabsContent value='vue'>Vue Content</SegmentedTabsContent>
        <SegmentedTabsContent value='solid'>Solid Content</SegmentedTabsContent>
        <SegmentedTabsContent value='svelte'>Svelte Content</SegmentedTabsContent>
      </SegmentedTabs>
    </div>
    {/* DS: WithNumericBadge (from components/SegmentedTabs/SegmentedTabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedTabs defaultValue='react'>
        <DS.SegmentedTabsList>
          <DS.SegmentedTabsTrigger value='react'>React</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='vue'>
            Vue
            <DS.NumericBadge>1</DS.NumericBadge>
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='solid'>Solid</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='svelte'>Svelte</DS.SegmentedTabsTrigger>
        </DS.SegmentedTabsList>
        <DS.SegmentedTabsContent value='react'>React Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='vue'>Vue Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='solid'>Solid Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='svelte'>Svelte Content</DS.SegmentedTabsContent>
      </DS.SegmentedTabs>
    </div>
  </DS.VStack>
);

export const WithIcons: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedTabs defaultValue='react'>
        <SegmentedTabsList aria-label='Framework'>
          <SegmentedTabsTrigger value='react'>
            <CircleDashed />
            React
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='vue' aria-label='Vue'>
            <CircleDashed />
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='solid'>
            <CircleDashed />
            Solid
            <NumericBadge>1</NumericBadge>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='svelte'>
            <CircleDashed />
            <NumericBadge>1</NumericBadge>
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='react'>React Content</SegmentedTabsContent>
        <SegmentedTabsContent value='vue'>Vue Content</SegmentedTabsContent>
        <SegmentedTabsContent value='solid'>Solid Content</SegmentedTabsContent>
        <SegmentedTabsContent value='svelte'>Svelte Content</SegmentedTabsContent>
      </SegmentedTabs>
    </div>
    {/* DS: WithIcons (from components/SegmentedTabs/SegmentedTabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedTabs defaultValue='react'>
        <DS.SegmentedTabsList>
          <DS.SegmentedTabsTrigger value='react'>
            <CircleDashed />
            React
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='vue'>
            <CircleDashed />
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='solid'>
            <CircleDashed />
            Solid
            <DS.NumericBadge>1</DS.NumericBadge>
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='svelte'>
            <CircleDashed />
            <DS.NumericBadge>1</DS.NumericBadge>
          </DS.SegmentedTabsTrigger>
        </DS.SegmentedTabsList>
        <DS.SegmentedTabsContent value='react'>React Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='vue'>Vue Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='solid'>Solid Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='svelte'>Svelte Content</DS.SegmentedTabsContent>
      </DS.SegmentedTabs>
    </div>
  </DS.VStack>
);

export const WithContextAction: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedTabs defaultValue='react'>
        <SegmentedTabsList aria-label='Framework'>
          <SegmentedTabsTrigger value='react'>
            React
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SegmentedTabsTriggerButton />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>Action 1</DropdownMenuItem>
                <DropdownMenuItem>Action 2</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='vue'>
            Vue
            <NumericBadge>1</NumericBadge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SegmentedTabsTriggerButton />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>Action 1</DropdownMenuItem>
                <DropdownMenuItem>Action 2</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='solid'>
            Solid
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SegmentedTabsTriggerButton />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>Action 1</DropdownMenuItem>
                <DropdownMenuItem>Action 2</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='svelte'>
            Svelte
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SegmentedTabsTriggerButton />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>Action 1</DropdownMenuItem>
                <DropdownMenuItem>Action 2</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='react'>React Content</SegmentedTabsContent>
        <SegmentedTabsContent value='vue'>Vue Content</SegmentedTabsContent>
        <SegmentedTabsContent value='solid'>Solid Content</SegmentedTabsContent>
        <SegmentedTabsContent value='svelte'>Svelte Content</SegmentedTabsContent>
      </SegmentedTabs>
    </div>
    {/* DS: WithContextAction (from components/SegmentedTabs/SegmentedTabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedTabs defaultValue='react'>
        <DS.SegmentedTabsList>
          <DS.SegmentedTabsTrigger value='react'>
            React
            <DS.DropdownMenu>
              <DS.DropdownMenuTrigger asChild>
                <DS.SegmentedTabsTriggerButton />
              </DS.DropdownMenuTrigger>
              <DS.DropdownMenuContent>
                <DS.DropdownMenuItem>Action 1</DS.DropdownMenuItem>
                <DS.DropdownMenuItem>Action 2</DS.DropdownMenuItem>
              </DS.DropdownMenuContent>
            </DS.DropdownMenu>
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='vue'>
            Vue
            <DS.NumericBadge>1</DS.NumericBadge>
            <DS.DropdownMenu>
              <DS.DropdownMenuTrigger asChild>
                <DS.SegmentedTabsTriggerButton />
              </DS.DropdownMenuTrigger>
              <DS.DropdownMenuContent>
                <DS.DropdownMenuItem>Action 1</DS.DropdownMenuItem>
                <DS.DropdownMenuItem>Action 2</DS.DropdownMenuItem>
              </DS.DropdownMenuContent>
            </DS.DropdownMenu>
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='solid'>
            Solid
            <DS.DropdownMenu>
              <DS.DropdownMenuTrigger asChild>
                <DS.SegmentedTabsTriggerButton />
              </DS.DropdownMenuTrigger>
              <DS.DropdownMenuContent>
                <DS.DropdownMenuItem>Action 1</DS.DropdownMenuItem>
                <DS.DropdownMenuItem>Action 2</DS.DropdownMenuItem>
              </DS.DropdownMenuContent>
            </DS.DropdownMenu>
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='svelte'>
            Svelte
            <DS.DropdownMenu>
              <DS.DropdownMenuTrigger asChild>
                <DS.SegmentedTabsTriggerButton />
              </DS.DropdownMenuTrigger>
              <DS.DropdownMenuContent>
                <DS.DropdownMenuItem>Action 1</DS.DropdownMenuItem>
                <DS.DropdownMenuItem>Action 2</DS.DropdownMenuItem>
              </DS.DropdownMenuContent>
            </DS.DropdownMenu>
          </DS.SegmentedTabsTrigger>
        </DS.SegmentedTabsList>
        <DS.SegmentedTabsContent value='react'>React Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='vue'>Vue Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='solid'>Solid Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='svelte'>Svelte Content</DS.SegmentedTabsContent>
      </DS.SegmentedTabs>
    </div>
  </DS.VStack>
);

export const WithSeparator: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedTabs defaultValue='react'>
        <SegmentedTabsList aria-label='Framework'>
          <SegmentedTabsTrigger value='react'>React</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='vue'>
            Vue
            <NumericBadge>1</NumericBadge>
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='svelte'>Svelte</SegmentedTabsTrigger>
          <SegmentedTabsSeparator />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SegmentedTabsButton>
                <Ellipsis />
                More
              </SegmentedTabsButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Action 1</DropdownMenuItem>
              <DropdownMenuItem>Action 2</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SegmentedTabsList>
        <SegmentedTabsContent value='react'>React Content</SegmentedTabsContent>
        <SegmentedTabsContent value='vue'>Vue Content</SegmentedTabsContent>
        <SegmentedTabsContent value='solid'>Solid Content</SegmentedTabsContent>
        <SegmentedTabsContent value='svelte'>Svelte Content</SegmentedTabsContent>
      </SegmentedTabs>
    </div>
    {/* DS: WithSeparator (from components/SegmentedTabs/SegmentedTabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedTabs defaultValue='react'>
        <DS.SegmentedTabsList>
          <DS.SegmentedTabsTrigger value='react'>React</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='vue'>
            Vue
            <DS.NumericBadge>1</DS.NumericBadge>
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='svelte'>Svelte</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsSeparator />
          <DS.DropdownMenu>
            <DS.DropdownMenuTrigger asChild>
              <DS.SegmentedTabsButton>
                <Ellipsis />
                More
              </DS.SegmentedTabsButton>
            </DS.DropdownMenuTrigger>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem>Action 1</DS.DropdownMenuItem>
              <DS.DropdownMenuItem>Action 2</DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
        </DS.SegmentedTabsList>
        <DS.SegmentedTabsContent value='react'>React Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='vue'>Vue Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='solid'>Solid Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='svelte'>Svelte Content</DS.SegmentedTabsContent>
      </DS.SegmentedTabs>
    </div>
  </DS.VStack>
);

export const WithIndicator: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedTabs defaultValue='all'>
        <SegmentedTabsList aria-label='Framework'>
          <SegmentedTabsTrigger value='all'>All Attacks</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='critical' indicator>
            Critical
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='api'>API Abuse</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='custom' indicator>
            Custom View
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='all'>All Attacks Content</SegmentedTabsContent>
        <SegmentedTabsContent value='critical'>Critical Content</SegmentedTabsContent>
        <SegmentedTabsContent value='api'>API Abuse Content</SegmentedTabsContent>
        <SegmentedTabsContent value='custom'>Custom View Content</SegmentedTabsContent>
      </SegmentedTabs>
    </div>
    {/* DS: WithIndicator (from components/SegmentedTabs/SegmentedTabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedTabs defaultValue='all'>
        <DS.SegmentedTabsList>
          <DS.SegmentedTabsTrigger value='all'>All Attacks</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='critical' indicator>
            Critical
          </DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='api'>API Abuse</DS.SegmentedTabsTrigger>
          <DS.SegmentedTabsTrigger value='custom' indicator>
            Custom View
          </DS.SegmentedTabsTrigger>
        </DS.SegmentedTabsList>
        <DS.SegmentedTabsContent value='all'>All Attacks Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='critical'>Critical Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='api'>API Abuse Content</DS.SegmentedTabsContent>
        <DS.SegmentedTabsContent value='custom'>Custom View Content</DS.SegmentedTabsContent>
      </DS.SegmentedTabs>
    </div>
  </DS.VStack>
);

export const FullWidth: Story = () => (
  <DS.VStack gap={32}>
    <div className='min-w-800' data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedTabs defaultValue='react' fullWidth>
        <SegmentedTabsList aria-label='Framework'>
          <SegmentedTabsTrigger value='react'>React</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='vue'>Vue</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='solid'>Solid</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='svelte'>Svelte</SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='react'>React Content</SegmentedTabsContent>
        <SegmentedTabsContent value='vue'>Vue Content</SegmentedTabsContent>
        <SegmentedTabsContent value='solid'>Solid Content</SegmentedTabsContent>
        <SegmentedTabsContent value='svelte'>Svelte Content</SegmentedTabsContent>
      </SegmentedTabs>
    </div>
    {/* DS: FullWidth (from components/SegmentedTabs/SegmentedTabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-800'>
        <DS.SegmentedTabs defaultValue='react' fullWidth>
          <DS.SegmentedTabsList>
            <DS.SegmentedTabsTrigger value='react'>React</DS.SegmentedTabsTrigger>
            <DS.SegmentedTabsTrigger value='vue'>Vue</DS.SegmentedTabsTrigger>
            <DS.SegmentedTabsTrigger value='solid'>Solid</DS.SegmentedTabsTrigger>
            <DS.SegmentedTabsTrigger value='svelte'>Svelte</DS.SegmentedTabsTrigger>
          </DS.SegmentedTabsList>
          <DS.SegmentedTabsContent value='react'>React Content</DS.SegmentedTabsContent>
          <DS.SegmentedTabsContent value='vue'>Vue Content</DS.SegmentedTabsContent>
          <DS.SegmentedTabsContent value='solid'>Solid Content</DS.SegmentedTabsContent>
          <DS.SegmentedTabsContent value='svelte'>Svelte Content</DS.SegmentedTabsContent>
        </DS.SegmentedTabs>
      </div>
    </div>
  </DS.VStack>
);

export const Controlled: Story = () => {
  const [value, setValue] = useState<string | null>('vue');
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (next: string, details: SegmentedTabsValueChangeDetails) => {
    if (locked) details.cancel();
    else setValue(next);
  };
  // DS: Controlled (from components/SegmentedTabs/SegmentedTabs.stories.tsx)
  const [dsValue, setDsValue] = useState<string>('vue');

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab — selected: {value ?? 'none'}</p>
        <label className='flex gap-8 mb-8 text-sm'>
          <input
            type='checkbox'
            checked={locked}
            onChange={handleLockedChange}
            data-testid='segmented-tabs-locked'
          />
          Unsaved changes (cancel every switch)
        </label>
        <SegmentedTabs value={value} onValueChange={handleValueChange} data-testid='segmented-tabs'>
          <SegmentedTabsList aria-label='Framework'>
            <SegmentedTabsTrigger value='react'>React</SegmentedTabsTrigger>
            <SegmentedTabsTrigger value='vue'>Vue</SegmentedTabsTrigger>
            <SegmentedTabsTrigger value='solid'>Solid</SegmentedTabsTrigger>
            <SegmentedTabsTrigger value='svelte'>Svelte</SegmentedTabsTrigger>
          </SegmentedTabsList>
          <SegmentedTabsContent value='react'>React Content</SegmentedTabsContent>
          <SegmentedTabsContent value='vue'>Vue Content</SegmentedTabsContent>
          <SegmentedTabsContent value='solid'>Solid Content</SegmentedTabsContent>
          <SegmentedTabsContent value='svelte'>Svelte Content</SegmentedTabsContent>
        </SegmentedTabs>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.SegmentedTabs value={dsValue} onChange={setDsValue}>
          <DS.SegmentedTabsList>
            <DS.SegmentedTabsTrigger value='react'>React</DS.SegmentedTabsTrigger>
            <DS.SegmentedTabsTrigger value='vue'>Vue</DS.SegmentedTabsTrigger>
            <DS.SegmentedTabsTrigger value='solid'>Solid</DS.SegmentedTabsTrigger>
            <DS.SegmentedTabsTrigger value='svelte'>Svelte</DS.SegmentedTabsTrigger>
          </DS.SegmentedTabsList>
          <DS.SegmentedTabsContent value='react'>React Content</DS.SegmentedTabsContent>
          <DS.SegmentedTabsContent value='vue'>Vue Content</DS.SegmentedTabsContent>
          <DS.SegmentedTabsContent value='solid'>Solid Content</DS.SegmentedTabsContent>
          <DS.SegmentedTabsContent value='svelte'>Svelte Content</DS.SegmentedTabsContent>
        </DS.SegmentedTabs>
      </div>
    </DS.VStack>
  );
};
