import { type FC, useState } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Field, FieldDescription, FieldLabel } from '../../../components/Field';
import { NumericBadge } from '../../../components/NumericBadge';
import * as ArkStories from '../../../components/SegmentedControl/SegmentedControl.stories';
import { VStack } from '../../../components/Stack';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/Tooltip';
import {
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Ellipsis,
  Home,
  Info,
  Search,
  SlidersHorizontal,
} from '../../../icons';
import {
  SegmentedControl,
  SegmentedControlButton,
  SegmentedControlItem,
  SegmentedControlSeparator,
  type SegmentedControlValueChangeDetails,
} from './index';

const DESCRIPTION = [
  'The lab SegmentedControl (behaviors `radioGroup` primitive) above, today’s Ark `SegmentedControl` story below, in the same state.',
  'Look and keyboard are the same: every segment is a tab stop; Space or Enter checks it and focuses its radio, where arrows check and wrap. Differences: the focus ring stays on the segment while its radio has focus (Ark’s vanishes); `data-*` props land on each segment’s radio input; `name` puts the value in a form; `onValueChange(value, details)` can veto with `details.cancel()`.',
].join(' ');

const onShowMore = fn().mockName('onShowMore');

const meta = {
  title: 'Behaviors/Components/SegmentedControl',
  component: SegmentedControl,
  subcomponents: { SegmentedControlItem, SegmentedControlSeparator, SegmentedControlButton },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;

type Story = StoryFn<typeof meta>;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

const many = Array.from({ length: 7 }, (_, i) => String(i + 1));

export const Basic: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedControl defaultValue='1' aria-label='Section' data-testid='segmented-control'>
        <SegmentedControlItem value='1'>
          Headers
          <NumericBadge>33</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='2'>
          Parameters
          <NumericBadge>100</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='3'>Schema</SegmentedControlItem>
      </SegmentedControl>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Basic />
    </div>
  </VStack>
);

export const Disabled: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedControl defaultValue='1' aria-label='State' data-testid='segmented-control'>
        <SegmentedControlItem value='1'>Active</SegmentedControlItem>
        <SegmentedControlItem value='2' disabled>
          Disabled
        </SegmentedControlItem>
        <SegmentedControlItem value='3'>Normal</SegmentedControlItem>
      </SegmentedControl>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Disabled />
    </div>
  </VStack>
);

export const Icons: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedControl defaultValue='1' aria-label='Navigate' data-testid='segmented-control'>
        <SegmentedControlItem value='1'>
          <ChevronLeft />
          Previous
        </SegmentedControlItem>
        <SegmentedControlItem value='2'>
          <Search />
          Search
        </SegmentedControlItem>
        <SegmentedControlItem value='3'>
          Next
          <ChevronRight />
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Icons />
    </div>
  </VStack>
);

export const IconOnly: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedControl defaultValue='user' aria-label='Panel' data-testid='segmented-control'>
        <SegmentedControlItem value='user' aria-label='User'>
          <Home />
          <NumericBadge>1</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='settings' aria-label='Settings'>
          <SlidersHorizontal />
        </SegmentedControlItem>
        <SegmentedControlItem value='search' aria-label='Search'>
          <Search />
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.IconOnly />
    </div>
  </VStack>
);

export const MoreButton: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedControl defaultValue='1' aria-label='Section' data-testid='segmented-control'>
        <SegmentedControlItem value='1'>
          Headers
          <NumericBadge>33</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='2'>
          Parameters
          <NumericBadge>100</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='3'>Schema</SegmentedControlItem>
        <SegmentedControlSeparator />
        <SegmentedControlButton onClick={onShowMore}>
          <Ellipsis />
          More
        </SegmentedControlButton>
      </SegmentedControl>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.MoreButton />
    </div>
  </VStack>
);

export const Many: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedControl defaultValue='1' aria-label='Item' data-testid='segmented-control'>
        {many.map(id => (
          <SegmentedControlItem key={id} value={id}>
            {`Item ${id}`}
          </SegmentedControlItem>
        ))}
        <SegmentedControlSeparator />
        <SegmentedControlButton onClick={onShowMore}>
          <Ellipsis />
          More
        </SegmentedControlButton>
      </SegmentedControl>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Many />
    </div>
  </VStack>
);

export const Badge: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedControl defaultValue='icon-badge' aria-label='Kind' data-testid='segmented-control'>
        <SegmentedControlItem value='icon-only' aria-label='Icon'>
          <CircleDashed />
        </SegmentedControlItem>
        <SegmentedControlItem value='icon-badge' aria-label='Icon with badge'>
          <CircleDashed />
          <NumericBadge>1</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='text-badge'>
          Items
          <NumericBadge>99</NumericBadge>
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Badge />
    </div>
  </VStack>
);

export const FullWidth: Story = () => (
  <VStack gap={32}>
    <div className='min-w-800' data-testid='lab'>
      <p className={label}>Lab</p>
      <SegmentedControl
        defaultValue='1'
        fullWidth
        aria-label='Section'
        data-testid='segmented-control'
      >
        <SegmentedControlItem value='1'>
          Overview
          <NumericBadge>12</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='2'>Analytics</SegmentedControlItem>
        <SegmentedControlItem value='3'>
          Reports
          <NumericBadge>5</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='4'>Settings</SegmentedControlItem>
      </SegmentedControl>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.FullWidth />
    </div>
  </VStack>
);

/** Lab only: "Unsaved changes" cancels every switch through `details.cancel()`. */
export const Controlled: Story = () => {
  const [value, setValue] = useState<string | null>('1');
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (next: string | null, details: SegmentedControlValueChangeDetails) => {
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
            data-testid='segmented-control-locked'
          />
          Unsaved changes (cancel every switch)
        </label>
        <SegmentedControl
          value={value}
          onValueChange={handleValueChange}
          aria-label='Section'
          data-testid='segmented-control'
        >
          <SegmentedControlItem value='1'>
            Headers
            <NumericBadge>33</NumericBadge>
          </SegmentedControlItem>
          <SegmentedControlItem value='2'>
            Parameters
            <NumericBadge>100</NumericBadge>
          </SegmentedControlItem>
          <SegmentedControlItem value='3'>Schema</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Controlled />
      </div>
    </VStack>
  );
};

/** In a form, the lab control submits `name=value` of the checked segment (Ark: its generated name). */
export const FormField: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Field>
        <FieldLabel>
          Label
          <Tooltip>
            <TooltipTrigger>
              <Info />
            </TooltipTrigger>
            <TooltipContent>Additional information</TooltipContent>
          </Tooltip>
        </FieldLabel>
        <FieldDescription>This is an input description.</FieldDescription>
        <SegmentedControl
          defaultValue='1'
          name='section'
          aria-label='Label'
          data-testid='segmented-control'
        >
          <SegmentedControlItem value='1'>
            Headers
            <NumericBadge>33</NumericBadge>
          </SegmentedControlItem>
          <SegmentedControlItem value='2'>
            Parameters
            <NumericBadge>100</NumericBadge>
          </SegmentedControlItem>
          <SegmentedControlItem value='3'>Schema</SegmentedControlItem>
        </SegmentedControl>
      </Field>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.FormField />
    </div>
  </VStack>
);
