import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/DropdownMenu';
import { NumericBadge } from '../../../components/NumericBadge';
import { VStack } from '../../../components/Stack';
import { CircleDashed, Earth, Ellipsis, LayoutDashboard, Search } from '../../../icons';
import * as DS from '../../../index';
import {
  Tabs,
  TabsButton,
  TabsContent,
  TabsLineActions,
  TabsList,
  TabsSeparator,
  TabsTrigger,
  type TabsValueChangeDetails,
} from './index';

const DESCRIPTION = [
  'The lab Tabs (behaviors `tabs` primitive) above, today’s Ark `Tabs` story below, in the same state.',
  'Look and behavior are the same: every enabled tab is a tab stop, arrows move and select, wrap, and skip disabled tabs. What differs is API and ARIA: every `aria-controls` resolves because hidden panels stay in the DOM with their children unmounted, the tablist takes an `aria-label`, and `onValueChange(value, details)` can veto with `details.cancel()`. Story content differs in two places: IconsOnly names its icon tabs with `aria-label`, and Controlled adds a veto checkbox.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Tabs',
  component: Tabs,
  subcomponents: { TabsList, TabsTrigger, TabsContent, TabsSeparator, TabsButton, TabsLineActions },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-600' data-testid='lab'>
      <p className={label}>Lab</p>
      <Tabs defaultValue='1' data-testid='tabs'>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='1'>Tab 1</TabsTrigger>
          <TabsTrigger value='2'>Tab 2</TabsTrigger>
          <TabsTrigger value='3'>Tab 3</TabsTrigger>
        </TabsList>
        <TabsContent value='1'>Content for Tab 1</TabsContent>
        <TabsContent value='2'>Content for Tab 2</TabsContent>
        <TabsContent value='3'>Content for Tab 3</TabsContent>
      </Tabs>
    </div>
    {/* DS: Basic (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-600'>
        <DS.Tabs defaultValue='1' data-testid='tabs'>
          <DS.TabsList>
            <DS.TabsTrigger value='1'>Tab 1</DS.TabsTrigger>
            <DS.TabsTrigger value='2'>Tab 2</DS.TabsTrigger>
            <DS.TabsTrigger value='3'>Tab 3</DS.TabsTrigger>
          </DS.TabsList>
          <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
          <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
          <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
        </DS.Tabs>
      </div>
    </div>
  </DS.VStack>
);

export const Variants: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-600' data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={32}>
        <Tabs defaultValue='1'>
          <TabsList aria-label='Default'>
            <TabsTrigger value='1'>Tab 1 (Default)</TabsTrigger>
            <TabsTrigger value='2'>Tab 2 (Default)</TabsTrigger>
            <TabsTrigger value='3'>Tab 3 (Default)</TabsTrigger>
          </TabsList>
          <TabsContent value='1'>Content for Tab 1</TabsContent>
          <TabsContent value='2'>Content for Tab 2</TabsContent>
          <TabsContent value='3'>Content for Tab 3</TabsContent>
        </Tabs>
        <Tabs defaultValue='1' variant='grayscale'>
          <TabsList aria-label='Grayscale'>
            <TabsTrigger value='1'>Tab 1 (Grayscale)</TabsTrigger>
            <TabsTrigger value='2'>Tab 2 (Grayscale)</TabsTrigger>
            <TabsTrigger value='3'>Tab 3 (Grayscale)</TabsTrigger>
          </TabsList>
          <TabsContent value='1'>Content for Tab 1</TabsContent>
          <TabsContent value='2'>Content for Tab 2</TabsContent>
          <TabsContent value='3'>Content for Tab 3</TabsContent>
        </Tabs>
      </VStack>
    </div>
    {/* DS: Variants (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-600'>
        <DS.VStack gap={32}>
          <DS.Tabs defaultValue='1'>
            <DS.TabsList>
              <DS.TabsTrigger value='1'>Tab 1 (Default)</DS.TabsTrigger>
              <DS.TabsTrigger value='2'>Tab 2 (Default)</DS.TabsTrigger>
              <DS.TabsTrigger value='3'>Tab 3 (Default)</DS.TabsTrigger>
            </DS.TabsList>
            <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
            <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
            <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
          </DS.Tabs>
          <DS.Tabs defaultValue='1' variant='grayscale'>
            <DS.TabsList>
              <DS.TabsTrigger value='1'>Tab 1 (Grayscale)</DS.TabsTrigger>
              <DS.TabsTrigger value='2'>Tab 2 (Grayscale)</DS.TabsTrigger>
              <DS.TabsTrigger value='3'>Tab 3 (Grayscale)</DS.TabsTrigger>
            </DS.TabsList>
            <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
            <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
            <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
          </DS.Tabs>
        </DS.VStack>
      </div>
    </div>
  </DS.VStack>
);

export const Icons: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-600' data-testid='lab'>
      <p className={label}>Lab</p>
      <Tabs defaultValue='1'>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='1'>
            <CircleDashed />
            Tab 1
          </TabsTrigger>
          <TabsTrigger value='2'>
            Tab 2
            <CircleDashed />
          </TabsTrigger>
          <TabsTrigger value='3'>
            <CircleDashed />
            Tab 3
            <CircleDashed />
          </TabsTrigger>
        </TabsList>
        <TabsContent value='1'>Content for Tab 1</TabsContent>
        <TabsContent value='2'>Content for Tab 2</TabsContent>
        <TabsContent value='3'>Content for Tab 3</TabsContent>
      </Tabs>
    </div>
    {/* DS: Icons (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-600'>
        <DS.Tabs defaultValue='1'>
          <DS.TabsList>
            <DS.TabsTrigger value='1'>
              <CircleDashed />
              Tab 1
            </DS.TabsTrigger>
            <DS.TabsTrigger value='2'>
              Tab 2
              <CircleDashed />
            </DS.TabsTrigger>
            <DS.TabsTrigger value='3'>
              <CircleDashed />
              Tab 3
              <CircleDashed />
            </DS.TabsTrigger>
          </DS.TabsList>
          <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
          <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
          <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
        </DS.Tabs>
      </div>
    </div>
  </DS.VStack>
);

export const IconsOnly: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-600' data-testid='lab'>
      <p className={label}>Lab</p>
      <Tabs defaultValue='1'>
        <TabsList aria-label='Views'>
          <TabsTrigger value='1' aria-label='Dashboard'>
            <LayoutDashboard />
          </TabsTrigger>
          <TabsTrigger value='2' aria-label='Search'>
            <Search />
          </TabsTrigger>
          <TabsTrigger value='3' aria-label='World'>
            <Earth />
          </TabsTrigger>
        </TabsList>
        <TabsContent value='1'>Content for Tab 1</TabsContent>
        <TabsContent value='2'>Content for Tab 2</TabsContent>
        <TabsContent value='3'>Content for Tab 3</TabsContent>
      </Tabs>
    </div>
    {/* DS: IconsOnly (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-600'>
        <DS.Tabs defaultValue='1'>
          <DS.TabsList>
            <DS.TabsTrigger value='1'>
              <LayoutDashboard />
            </DS.TabsTrigger>
            <DS.TabsTrigger value='2'>
              <Search />
            </DS.TabsTrigger>
            <DS.TabsTrigger value='3'>
              <Earth />
            </DS.TabsTrigger>
          </DS.TabsList>
          <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
          <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
          <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
        </DS.Tabs>
      </div>
    </div>
  </DS.VStack>
);

export const Badge: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-600' data-testid='lab'>
      <p className={label}>Lab</p>
      <Tabs defaultValue='1'>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='1'>
            <CircleDashed />
            Tab 1<NumericBadge>2 </NumericBadge>
          </TabsTrigger>
          <TabsTrigger value='2'>
            Tab 2<NumericBadge>2 </NumericBadge>
          </TabsTrigger>
          <TabsTrigger value='3'>
            <CircleDashed />
            Tab 3
            <CircleDashed />
            <NumericBadge>2 </NumericBadge>
          </TabsTrigger>
        </TabsList>
        <TabsContent value='1'>Content for Tab 1</TabsContent>
        <TabsContent value='2'>Content for Tab 2</TabsContent>
        <TabsContent value='3'>Content for Tab 3</TabsContent>
      </Tabs>
    </div>
    {/* DS: Badge (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-600'>
        <DS.Tabs defaultValue='1'>
          <DS.TabsList>
            <DS.TabsTrigger value='1'>
              <CircleDashed />
              Tab 1<DS.NumericBadge>2 </DS.NumericBadge>
            </DS.TabsTrigger>
            <DS.TabsTrigger value='2'>
              Tab 2<DS.NumericBadge>2 </DS.NumericBadge>
            </DS.TabsTrigger>
            <DS.TabsTrigger value='3'>
              <CircleDashed />
              Tab 3
              <CircleDashed />
              <DS.NumericBadge>2 </DS.NumericBadge>
            </DS.TabsTrigger>
          </DS.TabsList>
          <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
          <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
          <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
        </DS.Tabs>
      </div>
    </div>
  </DS.VStack>
);

export const Sizes: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-600' data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={32}>
        <Tabs defaultValue='1' size='medium'>
          <TabsList aria-label='Medium'>
            <TabsTrigger value='1'>Tab 1</TabsTrigger>
            <TabsTrigger value='2'>Tab 2</TabsTrigger>
            <TabsTrigger value='3'>Tab 3</TabsTrigger>
          </TabsList>
          <TabsContent value='1'>Content for Tab 1</TabsContent>
          <TabsContent value='2'>Content for Tab 2</TabsContent>
          <TabsContent value='3'>Content for Tab 3</TabsContent>
        </Tabs>
        <Tabs defaultValue='1' size='small'>
          <TabsList aria-label='Small'>
            <TabsTrigger value='1'>Tab 1</TabsTrigger>
            <TabsTrigger value='2'>Tab 2</TabsTrigger>
            <TabsTrigger value='3'>Tab 3</TabsTrigger>
          </TabsList>
          <TabsContent value='1'>Content for Tab 1</TabsContent>
          <TabsContent value='2'>Content for Tab 2</TabsContent>
          <TabsContent value='3'>Content for Tab 3</TabsContent>
        </Tabs>
      </VStack>
    </div>
    {/* DS: Sizes (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-600'>
        <DS.VStack gap={32}>
          <DS.Tabs defaultValue='1' size='medium'>
            <DS.TabsList>
              <DS.TabsTrigger value='1'>Tab 1</DS.TabsTrigger>
              <DS.TabsTrigger value='2'>Tab 2</DS.TabsTrigger>
              <DS.TabsTrigger value='3'>Tab 3</DS.TabsTrigger>
            </DS.TabsList>
            <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
            <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
            <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
          </DS.Tabs>
          <DS.Tabs defaultValue='1' size='small'>
            <DS.TabsList>
              <DS.TabsTrigger value='1'>Tab 1</DS.TabsTrigger>
              <DS.TabsTrigger value='2'>Tab 2</DS.TabsTrigger>
              <DS.TabsTrigger value='3'>Tab 3</DS.TabsTrigger>
            </DS.TabsList>
            <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
            <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
            <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
          </DS.Tabs>
        </DS.VStack>
      </div>
    </div>
  </DS.VStack>
);

const TWENTY = Array.from({ length: 20 }, (_, index) => String(index + 1));

export const Scrollable: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-400' data-testid='lab'>
      <p className={label}>Lab</p>
      <Tabs defaultValue='1'>
        <TabsList aria-label='Sections'>
          {TWENTY.map(key => (
            <TabsTrigger key={key} value={key}>
              Tab {key}
            </TabsTrigger>
          ))}
        </TabsList>
        {TWENTY.map(key => (
          <TabsContent key={key} value={key}>
            Content for Tab {key}
          </TabsContent>
        ))}
      </Tabs>
    </div>
    {/* DS: Scrollable (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-400'>
        <DS.Tabs defaultValue='1'>
          <DS.TabsList>
            {new Array(20).fill(null).map((_, index) => {
              const key = index + 1;
              return (
                <DS.TabsTrigger key={key} value={String(key)}>
                  Tab {key}
                </DS.TabsTrigger>
              );
            })}
          </DS.TabsList>
          {new Array(20).fill(null).map((_, index) => {
            const key = index + 1;
            return (
              <DS.TabsContent key={key} value={String(key)}>
                Content for Tab {key}
              </DS.TabsContent>
            );
          })}
        </DS.Tabs>
      </div>
    </div>
  </DS.VStack>
);

export const Controlled: Story = () => {
  const [value, setValue] = useState<string | null>('1');
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (next: string, details: TabsValueChangeDetails) => {
    if (locked) details.cancel();
    else setValue(next);
  };
  // DS: Controlled (from components/Tabs/Tabs.stories.tsx)
  const [dsValue, setDsValue] = useState('1');

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab — selected: {value ?? 'none'}</p>
        <label className='flex gap-8 mb-8 text-sm'>
          <input
            type='checkbox'
            checked={locked}
            onChange={handleLockedChange}
            data-testid='tabs-locked'
          />
          Unsaved changes (cancel every switch)
        </label>
        <Tabs value={value} onValueChange={handleValueChange} data-testid='tabs'>
          <TabsList aria-label='Sections'>
            <TabsTrigger value='1'>Tab 1</TabsTrigger>
            <TabsTrigger value='2'>Tab 2</TabsTrigger>
            <TabsTrigger value='3'>Tab 3</TabsTrigger>
          </TabsList>
          <TabsContent value='1'>Content for Tab 1</TabsContent>
          <TabsContent value='2'>Content for Tab 2</TabsContent>
          <TabsContent value='3'>Content for Tab 3</TabsContent>
        </Tabs>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Tabs value={dsValue} onChange={setDsValue}>
          <DS.TabsList>
            <DS.TabsTrigger value='1'>Tab 1</DS.TabsTrigger>
            <DS.TabsTrigger value='2'>Tab 2</DS.TabsTrigger>
            <DS.TabsTrigger value='3'>Tab 3</DS.TabsTrigger>
          </DS.TabsList>
          <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
          <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
          <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
        </DS.Tabs>
      </div>
    </DS.VStack>
  );
};

export const Disabled: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tabs defaultValue='1'>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='1'>Tab 1</TabsTrigger>
          <TabsTrigger value='2' disabled>
            Tab 2 (Disabled)
          </TabsTrigger>
          <TabsTrigger value='3'>Tab 3</TabsTrigger>
          <TabsTrigger value='4'>Tab 4</TabsTrigger>
        </TabsList>
        <TabsContent value='1'>Content for Tab 1</TabsContent>
        <TabsContent value='2'>Content for Tab 2</TabsContent>
        <TabsContent value='3'>Content for Tab 3</TabsContent>
        <TabsContent value='4'>Content for Tab 4</TabsContent>
      </Tabs>
    </div>
    {/* DS: Disabled (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Tabs defaultValue='1'>
        <DS.TabsList>
          <DS.TabsTrigger value='1'>Tab 1</DS.TabsTrigger>
          <DS.TabsTrigger value='2' disabled>
            Tab 2 (Disabled)
          </DS.TabsTrigger>
          <DS.TabsTrigger value='3'>Tab 3</DS.TabsTrigger>
          <DS.TabsTrigger value='4'>Tab 4</DS.TabsTrigger>
        </DS.TabsList>
        <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
        <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
        <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
        <DS.TabsContent value='4'>Content for Tab 4</DS.TabsContent>
      </DS.Tabs>
    </div>
  </DS.VStack>
);

export const WithSeparator: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-600' data-testid='lab'>
      <p className={label}>Lab</p>
      <Tabs defaultValue='1'>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='1'>Tab 1</TabsTrigger>
          <TabsTrigger value='2'>Tab 2</TabsTrigger>
          <TabsTrigger value='3'>Tab 3</TabsTrigger>
          <TabsSeparator />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <TabsButton>
                <Ellipsis />
                More
              </TabsButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Action 1</DropdownMenuItem>
              <DropdownMenuItem>Action 2</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </TabsList>
        <TabsContent value='1'>Content for Tab 1</TabsContent>
        <TabsContent value='2'>Content for Tab 2</TabsContent>
        <TabsContent value='3'>Content for Tab 3</TabsContent>
      </Tabs>
    </div>
    {/* DS: WithSeparator (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-600'>
        <DS.Tabs defaultValue='1'>
          <DS.TabsList>
            <DS.TabsTrigger value='1'>Tab 1</DS.TabsTrigger>
            <DS.TabsTrigger value='2'>Tab 2</DS.TabsTrigger>
            <DS.TabsTrigger value='3'>Tab 3</DS.TabsTrigger>
            <DS.TabsSeparator />
            <DS.DropdownMenu>
              <DS.DropdownMenuTrigger asChild>
                <DS.TabsButton>
                  <Ellipsis />
                  More
                </DS.TabsButton>
              </DS.DropdownMenuTrigger>
              <DS.DropdownMenuContent>
                <DS.DropdownMenuItem>Action 1</DS.DropdownMenuItem>
                <DS.DropdownMenuItem>Action 2</DS.DropdownMenuItem>
              </DS.DropdownMenuContent>
            </DS.DropdownMenu>
          </DS.TabsList>
          <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
          <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
          <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
        </DS.Tabs>
      </div>
    </div>
  </DS.VStack>
);

export const WithLineActions: Story = () => (
  <DS.VStack gap={32}>
    <div className='w-600' data-testid='lab'>
      <p className={label}>Lab</p>
      <Tabs defaultValue='1'>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='1'>Tab 1</TabsTrigger>
          <TabsTrigger value='2'>Tab 2</TabsTrigger>
          <TabsTrigger value='3'>Tab 3</TabsTrigger>
          <TabsSeparator />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <TabsButton>
                <Ellipsis />
                More
              </TabsButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Action 1</DropdownMenuItem>
              <DropdownMenuItem>Action 2</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <TabsLineActions>
            <Button variant='ghost' color='neutral' size='medium'>
              <CircleDashed />
            </Button>
            <TabsSeparator mx={8} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant='secondary' color='brand' size='medium'>
                  <CircleDashed />
                  Button
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>Action 1</DropdownMenuItem>
                <DropdownMenuItem>Action 2</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </TabsLineActions>
        </TabsList>
        <TabsContent value='1'>Content for Tab 1</TabsContent>
        <TabsContent value='2'>Content for Tab 2</TabsContent>
        <TabsContent value='3'>Content for Tab 3</TabsContent>
      </Tabs>
    </div>
    {/* DS: WithLineActions (from components/Tabs/Tabs.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-600'>
        <DS.Tabs defaultValue='1'>
          <DS.TabsList>
            <DS.TabsTrigger value='1'>Tab 1</DS.TabsTrigger>
            <DS.TabsTrigger value='2'>Tab 2</DS.TabsTrigger>
            <DS.TabsTrigger value='3'>Tab 3</DS.TabsTrigger>
            <DS.TabsSeparator />
            <DS.DropdownMenu>
              <DS.DropdownMenuTrigger asChild>
                <DS.TabsButton>
                  <Ellipsis />
                  More
                </DS.TabsButton>
              </DS.DropdownMenuTrigger>
              <DS.DropdownMenuContent>
                <DS.DropdownMenuItem>Action 1</DS.DropdownMenuItem>
                <DS.DropdownMenuItem>Action 2</DS.DropdownMenuItem>
              </DS.DropdownMenuContent>
            </DS.DropdownMenu>
            <DS.TabsLineActions>
              <DS.Button variant='ghost' color='neutral' size='medium'>
                <CircleDashed />
              </DS.Button>
              <DS.TabsSeparator mx={8} />
              <DS.DropdownMenu>
                <DS.DropdownMenuTrigger asChild>
                  <DS.Button variant='secondary' color='brand' size='medium'>
                    <CircleDashed />
                    Button
                  </DS.Button>
                </DS.DropdownMenuTrigger>
                <DS.DropdownMenuContent>
                  <DS.DropdownMenuItem>Action 1</DS.DropdownMenuItem>
                  <DS.DropdownMenuItem>Action 2</DS.DropdownMenuItem>
                </DS.DropdownMenuContent>
              </DS.DropdownMenu>
            </DS.TabsLineActions>
          </DS.TabsList>
          <DS.TabsContent value='1'>Content for Tab 1</DS.TabsContent>
          <DS.TabsContent value='2'>Content for Tab 2</DS.TabsContent>
          <DS.TabsContent value='3'>Content for Tab 3</DS.TabsContent>
        </DS.Tabs>
      </div>
    </div>
  </DS.VStack>
);
