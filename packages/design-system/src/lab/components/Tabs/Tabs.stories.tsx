import { type FC, useState } from 'react';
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
import * as ArkStories from '../../../components/Tabs/Tabs.stories';
import { CircleDashed, Earth, Ellipsis, LayoutDashboard, Search } from '../../../icons';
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

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Basic />
    </div>
  </VStack>
);

export const Variants: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Variants />
    </div>
  </VStack>
);

export const Icons: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Icons />
    </div>
  </VStack>
);

export const IconsOnly: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.IconsOnly />
    </div>
  </VStack>
);

export const Badge: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Badge />
    </div>
  </VStack>
);

export const Sizes: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Sizes />
    </div>
  </VStack>
);

const TWENTY = Array.from({ length: 20 }, (_, index) => String(index + 1));

export const Scrollable: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Scrollable />
    </div>
  </VStack>
);

export const Controlled: Story = () => {
  const [value, setValue] = useState<string | null>('1');
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (next: string, details: TabsValueChangeDetails) => {
    if (locked) details.cancel();
    else setValue(next);
  };

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Controlled />
      </div>
    </VStack>
  );
};

export const Disabled: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Disabled />
    </div>
  </VStack>
);

export const WithSeparator: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithSeparator />
    </div>
  </VStack>
);

export const WithLineActions: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithLineActions />
    </div>
  </VStack>
);
