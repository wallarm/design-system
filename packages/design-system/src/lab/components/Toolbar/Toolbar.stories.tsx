import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../../../components/Button';
import { Separator } from '../../../components/Separator';
import { HStack, VStack } from '../../../components/Stack';
import { ChevronLeft, ChevronRight } from '../../../icons';
import { ToggleButton } from '../ToggleButton';
import { ToggleGroup, ToggleGroupItem } from '../ToggleGroup';
import { Toolbar, ToolbarGroup, ToolbarInput, ToolbarItem, ToolbarSeparator } from './index';

const DESCRIPTION = [
  'The lab Toolbar (behaviors `toolbar` primitive, APG toolbar): items drawn exactly like `Button`, separators like `Separator`, one tab stop for the whole row — arrows move focus, Home/End jump, Tab back returns to the control focused last.',
  'New widget, no DS counterpart. A lab `ToggleGroup` placed inside joins the toolbar roving with no tab stop of its own.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Toolbar',
  component: Toolbar,
  subcomponents: { ToolbarItem, ToolbarSeparator, ToolbarInput, ToolbarGroup },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Toolbar>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

/** Buttons, a nested toggle group, separators and a link: Tab enters once, arrows reach them all. */
export const Basic: Story = () => (
  <Toolbar data-testid='toolbar' aria-label='Editor'>
    <ToolbarItem variant='ghost' color='neutral'>
      Cut
    </ToolbarItem>
    <ToolbarItem variant='ghost' color='neutral'>
      Copy
    </ToolbarItem>
    <ToolbarSeparator />
    <ToggleGroup
      data-testid='toolbar-style'
      aria-label='Text style'
      multiple
      variant='ghost'
      color='neutral'
    >
      <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
      <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
      <ToggleGroupItem value='underline'>Underline</ToggleGroupItem>
    </ToggleGroup>
    <ToolbarSeparator />
    <ToolbarItem variant='ghost' color='neutral' asChild>
      <a href='#help'>Help</a>
    </ToolbarItem>
  </Toolbar>
);

/** `orientation='vertical'`: a column moved through with ArrowUp / ArrowDown; separators run across. */
export const Vertical: Story = () => (
  <Toolbar data-testid='toolbar' aria-label='Tools' orientation='vertical'>
    <ToolbarItem variant='ghost' color='neutral'>
      Select
    </ToolbarItem>
    <ToolbarItem variant='ghost' color='neutral'>
      Pen
    </ToolbarItem>
    <ToolbarSeparator />
    <ToolbarItem variant='ghost' color='neutral'>
      Eraser
    </ToolbarItem>
  </Toolbar>
);

/** Button's `variant`, `color` and `size` per item; icon-only items square off. */
export const VariantsAndSizes: Story = () => (
  <Toolbar data-testid='toolbar' aria-label='Actions'>
    <ToolbarItem size='medium'>Primary</ToolbarItem>
    <ToolbarItem size='medium' variant='secondary'>
      Secondary
    </ToolbarItem>
    <ToolbarItem size='medium' variant='outline' color='neutral'>
      Outline
    </ToolbarItem>
    <ToolbarItem size='medium' variant='ghost' color='destructive'>
      Delete
    </ToolbarItem>
    <ToolbarSeparator />
    <ToolbarItem size='medium' variant='ghost' color='neutral' aria-label='Back'>
      <ChevronLeft />
    </ToolbarItem>
    <ToolbarItem size='medium' variant='ghost' color='neutral' aria-label='Forward'>
      <ChevronRight />
    </ToolbarItem>
  </Toolbar>
);

/** A disabled or loading item is skipped by the arrows; a disabled toolbar has no tab stop. */
export const Disabled: Story = () => (
  <VStack>
    <Toolbar data-testid='toolbar-items' aria-label='Disabled items'>
      <ToolbarItem variant='outline' color='neutral'>
        Enabled
      </ToolbarItem>
      <ToolbarItem variant='outline' color='neutral' disabled>
        Disabled
      </ToolbarItem>
      <ToolbarItem variant='outline' color='neutral' loading>
        Loading
      </ToolbarItem>
      <ToolbarItem variant='outline' color='neutral'>
        Enabled
      </ToolbarItem>
    </Toolbar>
    <Toolbar data-testid='toolbar-disabled' aria-label='Disabled toolbar' disabled>
      <ToolbarItem variant='outline' color='neutral'>
        Disabled
      </ToolbarItem>
      <ToggleGroup aria-label='View' defaultValue='list'>
        <ToggleGroupItem value='list'>List</ToggleGroupItem>
        <ToggleGroupItem value='grid'>Grid</ToggleGroupItem>
      </ToggleGroup>
    </Toolbar>
  </VStack>
);

/** The nested toggle group keeps its own value: `onValueChange={setValue}` just works. */
export const WithToggleGroup: Story = () => {
  const [align, setAlign] = useState<string | null>('left');

  return (
    <VStack>
      <p data-testid='toolbar-value'>Alignment: {align ?? 'none'}</p>
      <Toolbar data-testid='toolbar' aria-label='Paragraph'>
        <ToggleGroup
          data-testid='toolbar-align'
          aria-label='Alignment'
          value={align}
          onValueChange={setAlign}
          variant='ghost'
        >
          <ToggleGroupItem value='left'>Left</ToggleGroupItem>
          <ToggleGroupItem value='center'>Center</ToggleGroupItem>
          <ToggleGroupItem value='right'>Right</ToggleGroupItem>
        </ToggleGroup>
        <ToolbarSeparator />
        <ToolbarItem variant='ghost' color='neutral'>
          Clear
        </ToolbarItem>
      </Toolbar>
    </VStack>
  );
};

/**
 * A search field, a toggle button and a disabled group in one toolbar. In the field, Left/Right
 * move the caret and leave it only from its ends; Home/End stay with it. Wrap joins the tab stop
 * without a wrapper; the disabled group's items are skipped.
 */
export const WithFields: Story = () => (
  <Toolbar data-testid='toolbar' aria-label='Find'>
    <ToolbarItem size='medium' variant='ghost' color='neutral'>
      Previous
    </ToolbarItem>
    <ToolbarInput aria-label='Search' placeholder='Search' defaultValue='needle' />
    <ToolbarItem size='medium' variant='ghost' color='neutral'>
      Next
    </ToolbarItem>
    <ToolbarSeparator />
    <ToggleButton size='medium' variant='ghost' color='neutral'>
      Wrap
    </ToggleButton>
    <ToolbarSeparator />
    <ToolbarGroup aria-label='Replace' disabled>
      <ToolbarItem size='medium' variant='ghost' color='neutral'>
        Replace
      </ToolbarItem>
      <ToolbarItem size='medium' variant='ghost' color='neutral'>
        Replace all
      </ToolbarItem>
    </ToolbarGroup>
  </Toolbar>
);

/** The lab toolbar above, today's row of `Button`s and a `Separator` below, in the same states. */
export const NextToButton: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab Toolbar</p>
      <Toolbar data-testid='toolbar' aria-label='Actions'>
        <ToolbarItem variant='outline' color='neutral'>
          Outline
        </ToolbarItem>
        <ToolbarItem variant='ghost' color='brand'>
          Ghost
        </ToolbarItem>
        <ToolbarSeparator />
        <ToolbarItem variant='secondary' disabled>
          Disabled
        </ToolbarItem>
      </Toolbar>
    </div>
    <div data-testid='buttons'>
      <p className={label}>Button + Separator</p>
      <HStack gap={4}>
        <Button data-testid='button-outline' variant='outline' color='neutral'>
          Outline
        </Button>
        <Button data-testid='button-ghost' variant='ghost' color='brand'>
          Ghost
        </Button>
        <Separator data-testid='separator' orientation='vertical' decorative={false} />
        <Button data-testid='button-disabled' variant='secondary' disabled>
          Disabled
        </Button>
      </HStack>
    </div>
  </VStack>
);
