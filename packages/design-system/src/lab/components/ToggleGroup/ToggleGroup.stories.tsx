import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import { ToggleButton } from '../../../components/ToggleButton';
import { ChevronLeft, ChevronRight } from '../../../icons';
import { ToggleGroup, ToggleGroupItem } from './index';

const DESCRIPTION = [
  'The lab ToggleGroup (behaviors `toggleGroup` primitive): toggle buttons drawn exactly like `ToggleButton`, held as one value — `string | null`, or `string[]` with `multiple`.',
  'New widget, no DS counterpart: a named `role="group"` with one tab stop, arrows move focus, Enter/Space toggle, every item has `aria-pressed` (ToggleButton has none).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ToggleGroup',
  component: ToggleGroup,
  subcomponents: { ToggleGroupItem },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof ToggleGroup>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

/** Single: one pressed item or none; pressing the pressed item clears it. */
export const Basic: Story = () => (
  <ToggleGroup data-testid='toggle-group' aria-label='Alignment' defaultValue='left'>
    <ToggleGroupItem value='left'>Left</ToggleGroupItem>
    <ToggleGroupItem value='center'>Center</ToggleGroupItem>
    <ToggleGroupItem value='right'>Right</ToggleGroupItem>
  </ToggleGroup>
);

/** `multiple`: any set of items, as a `string[]`. */
export const Multiple: Story = () => (
  <ToggleGroup
    data-testid='toggle-group'
    aria-label='Text style'
    multiple
    defaultValue={['bold', 'underline']}
  >
    <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
    <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
    <ToggleGroupItem value='underline'>Underline</ToggleGroupItem>
  </ToggleGroup>
);

/** `deselectable={false}`: once something is pressed, one item always stays pressed. */
export const NotDeselectable: Story = () => (
  <ToggleGroup
    data-testid='toggle-group'
    aria-label='View'
    defaultValue='list'
    deselectable={false}
  >
    <ToggleGroupItem value='list'>List</ToggleGroupItem>
    <ToggleGroupItem value='grid'>Grid</ToggleGroupItem>
  </ToggleGroup>
);

/** ToggleButton's `variant` and `color`, set once on the group. */
export const VariantsAndColors: Story = () => (
  <VStack>
    <span className='sb-annotation'>Brand</span>
    <HStack>
      <ToggleGroup data-testid='brand-outline' aria-label='Brand outline' defaultValue='on'>
        <ToggleGroupItem value='off'>Outline</ToggleGroupItem>
        <ToggleGroupItem value='on'>Pressed</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        data-testid='brand-ghost'
        aria-label='Brand ghost'
        variant='ghost'
        defaultValue='on'
      >
        <ToggleGroupItem value='off'>Ghost</ToggleGroupItem>
        <ToggleGroupItem value='on'>Pressed</ToggleGroupItem>
      </ToggleGroup>
    </HStack>
    <span className='sb-annotation'>Neutral</span>
    <HStack>
      <ToggleGroup
        data-testid='neutral-outline'
        aria-label='Neutral outline'
        color='neutral'
        defaultValue='on'
      >
        <ToggleGroupItem value='off'>Outline</ToggleGroupItem>
        <ToggleGroupItem value='on'>Pressed</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        data-testid='neutral-ghost'
        aria-label='Neutral ghost'
        variant='ghost'
        color='neutral'
        defaultValue='on'
      >
        <ToggleGroupItem value='off'>Ghost</ToggleGroupItem>
        <ToggleGroupItem value='on'>Pressed</ToggleGroupItem>
      </ToggleGroup>
    </HStack>
  </VStack>
);

/** The three ToggleButton heights. */
export const Sizes: Story = () => (
  <VStack>
    <ToggleGroup data-testid='small' aria-label='Small' size='small' defaultValue='a'>
      <ToggleGroupItem value='a'>Small Active</ToggleGroupItem>
      <ToggleGroupItem value='b'>Small</ToggleGroupItem>
    </ToggleGroup>
    <ToggleGroup data-testid='medium' aria-label='Medium' size='medium' defaultValue='a'>
      <ToggleGroupItem value='a'>Medium Active</ToggleGroupItem>
      <ToggleGroupItem value='b'>Medium</ToggleGroupItem>
    </ToggleGroup>
    <ToggleGroup data-testid='large' aria-label='Large' defaultValue='a'>
      <ToggleGroupItem value='a'>Large Active</ToggleGroupItem>
      <ToggleGroupItem value='b'>Large</ToggleGroupItem>
    </ToggleGroup>
  </VStack>
);

/** A disabled item is skipped by the arrows; a disabled group has no tab stop. */
export const Disabled: Story = () => (
  <VStack>
    <ToggleGroup data-testid='disabled-item' aria-label='Disabled item' defaultValue='c'>
      <ToggleGroupItem value='a'>Enabled</ToggleGroupItem>
      <ToggleGroupItem value='b' disabled>
        Disabled
      </ToggleGroupItem>
      <ToggleGroupItem value='c'>Enabled Active</ToggleGroupItem>
    </ToggleGroup>
    <ToggleGroup data-testid='disabled-group' aria-label='Disabled group' disabled defaultValue='b'>
      <ToggleGroupItem value='a'>Disabled</ToggleGroupItem>
      <ToggleGroupItem value='b'>Disabled Active</ToggleGroupItem>
    </ToggleGroup>
  </VStack>
);

/** ToggleButton's `loading` on an item: a loader over the kept label, disabled meanwhile. */
export const Loading: Story = () => (
  <ToggleGroup data-testid='toggle-group' aria-label='Sync' multiple defaultValue={['b']}>
    <ToggleGroupItem value='a' loading>
      Loading
    </ToggleGroupItem>
    <ToggleGroupItem value='b' loading>
      Loading Active
    </ToggleGroupItem>
    <ToggleGroupItem value='c'>Idle</ToggleGroupItem>
  </ToggleGroup>
);

/** Icon-only items square off; `aria-label` names each one. */
export const IconOnly: Story = () => (
  <ToggleGroup data-testid='toggle-group' aria-label='Direction' variant='ghost'>
    <ToggleGroupItem value='back' aria-label='Back'>
      <ChevronLeft />
    </ToggleGroupItem>
    <ToggleGroupItem value='forward' aria-label='Forward'>
      <ChevronRight />
    </ToggleGroupItem>
  </ToggleGroup>
);

/** `orientation='vertical'`: a column, moved through with ArrowUp / ArrowDown. */
export const Vertical: Story = () => (
  <ToggleGroup data-testid='toggle-group' aria-label='Panels' multiple orientation='vertical'>
    <ToggleGroupItem value='files'>Files</ToggleGroupItem>
    <ToggleGroupItem value='search'>Search</ToggleGroupItem>
    <ToggleGroupItem value='outline'>Outline</ToggleGroupItem>
  </ToggleGroup>
);

/** `onValueChange={setValue}` just works: the value comes first, `details` second. */
export const Controlled: Story = () => {
  const [value, setValue] = useState<string | null>('center');

  return (
    <VStack>
      <p data-testid='toggle-group-value'>Pressed: {value ?? 'none'}</p>
      <ToggleGroup
        data-testid='toggle-group'
        aria-label='Alignment'
        value={value}
        onValueChange={setValue}
      >
        <ToggleGroupItem value='left'>Left</ToggleGroupItem>
        <ToggleGroupItem value='center'>Center</ToggleGroupItem>
        <ToggleGroupItem value='right'>Right</ToggleGroupItem>
      </ToggleGroup>
    </VStack>
  );
};

/** The lab items above, a row of today's `ToggleButton`s below, in the same states. */
export const NextToToggleButton: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab ToggleGroup</p>
      <ToggleGroup data-testid='toggle-group' aria-label='Alignment' defaultValue='center'>
        <ToggleGroupItem value='left'>Left</ToggleGroupItem>
        <ToggleGroupItem value='center'>Center</ToggleGroupItem>
        <ToggleGroupItem value='right' disabled>
          Right
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
    <div data-testid='toggle-buttons'>
      <p className={label}>ToggleButton</p>
      <HStack>
        <ToggleButton data-testid='toggle-left'>Left</ToggleButton>
        <ToggleButton data-testid='toggle-center' active>
          Center
        </ToggleButton>
        <ToggleButton data-testid='toggle-right' disabled>
          Right
        </ToggleButton>
      </HStack>
    </div>
  </VStack>
);
