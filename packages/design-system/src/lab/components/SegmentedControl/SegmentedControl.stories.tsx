import { useState } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Field, FieldDescription, FieldLabel } from '../../../components/Field';
import { NumericBadge } from '../../../components/NumericBadge';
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
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

const many = Array.from({ length: 7 }, (_, i) => String(i + 1));

export const Basic: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Basic (from components/SegmentedControl/SegmentedControl.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedControl defaultValue='1' data-testid='segmented-control'>
        <DS.SegmentedControlItem value='1'>
          Headers
          <DS.NumericBadge>33</DS.NumericBadge>
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='2'>
          Parameters
          <DS.NumericBadge>100</DS.NumericBadge>
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='3'>Schema</DS.SegmentedControlItem>
      </DS.SegmentedControl>
    </div>
  </DS.VStack>
);

export const Disabled: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Disabled (from components/SegmentedControl/SegmentedControl.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedControl defaultValue='1'>
        <DS.SegmentedControlItem value='1'>Active</DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='2' disabled>
          Disabled
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='3'>Normal</DS.SegmentedControlItem>
      </DS.SegmentedControl>
    </div>
  </DS.VStack>
);

export const Icons: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Icons (from components/SegmentedControl/SegmentedControl.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedControl defaultValue='1'>
        <DS.SegmentedControlItem value='1'>
          <ChevronLeft />
          Previous
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='2'>
          <Search />
          Search
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='3'>
          Next
          <ChevronRight />
        </DS.SegmentedControlItem>
      </DS.SegmentedControl>
    </div>
  </DS.VStack>
);

export const IconOnly: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: IconOnly (from components/SegmentedControl/SegmentedControl.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedControl defaultValue='user'>
        <DS.SegmentedControlItem value='user'>
          <Home />
          <DS.NumericBadge>1</DS.NumericBadge>
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='settings'>
          <SlidersHorizontal />
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='search'>
          <Search />
        </DS.SegmentedControlItem>
      </DS.SegmentedControl>
    </div>
  </DS.VStack>
);

export const MoreButton: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: MoreButton (from components/SegmentedControl/SegmentedControl.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedControl defaultValue='1'>
        <DS.SegmentedControlItem value='1'>
          Headers
          <DS.NumericBadge>33</DS.NumericBadge>
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='2'>
          Parameters
          <DS.NumericBadge>100</DS.NumericBadge>
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='3'>Schema</DS.SegmentedControlItem>
        <DS.SegmentedControlSeparator />
        <DS.SegmentedControlButton onClick={onShowMore}>
          <Ellipsis />
          More
        </DS.SegmentedControlButton>
      </DS.SegmentedControl>
    </div>
  </DS.VStack>
);

export const Many: Story = () => {
  // DS: Many (from components/SegmentedControl/SegmentedControl.stories.tsx)
  const items = Array.from({ length: 10 }, (_, i) => ({
    id: String(i + 1),
    text: `Item ${i + 1}`,
  }));

  return (
    <DS.VStack gap={32}>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.SegmentedControl defaultValue='1'>
          {items.slice(0, 7).map(item => (
            <DS.SegmentedControlItem key={item.id} value={item.id}>
              {item.text}
            </DS.SegmentedControlItem>
          ))}
          <DS.SegmentedControlSeparator />
          <DS.SegmentedControlButton onClick={onShowMore}>
            <Ellipsis />
            More
          </DS.SegmentedControlButton>
        </DS.SegmentedControl>
      </div>
    </DS.VStack>
  );
};

export const Badge: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Badge (from components/SegmentedControl/SegmentedControl.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SegmentedControl defaultValue='icon-badge'>
        <DS.SegmentedControlItem value='icon-only'>
          <CircleDashed />
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='icon-badge'>
          <CircleDashed />
          <DS.NumericBadge>1</DS.NumericBadge>
        </DS.SegmentedControlItem>
        <DS.SegmentedControlItem value='text-badge'>
          Items
          <DS.NumericBadge>99</DS.NumericBadge>
        </DS.SegmentedControlItem>
      </DS.SegmentedControl>
    </div>
  </DS.VStack>
);

export const FullWidth: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: FullWidth (from components/SegmentedControl/SegmentedControl.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-800'>
        <DS.SegmentedControl defaultValue='1' fullWidth>
          <DS.SegmentedControlItem value='1'>
            Overview
            <DS.NumericBadge>12</DS.NumericBadge>
          </DS.SegmentedControlItem>
          <DS.SegmentedControlItem value='2'>Analytics</DS.SegmentedControlItem>
          <DS.SegmentedControlItem value='3'>
            Reports
            <DS.NumericBadge>5</DS.NumericBadge>
          </DS.SegmentedControlItem>
          <DS.SegmentedControlItem value='4'>Settings</DS.SegmentedControlItem>
        </DS.SegmentedControl>
      </div>
    </div>
  </DS.VStack>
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
  // DS: Controlled (from components/SegmentedControl/SegmentedControl.stories.tsx)
  const [dsValue, setDsValue] = useState<string>('1');

  return (
    <DS.VStack gap={32}>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.SegmentedControl value={dsValue} onChange={setDsValue}>
          <DS.SegmentedControlItem value='1'>
            Headers
            <DS.NumericBadge>33</DS.NumericBadge>
          </DS.SegmentedControlItem>
          <DS.SegmentedControlItem value='2'>
            Parameters
            <DS.NumericBadge>100</DS.NumericBadge>
          </DS.SegmentedControlItem>
          <DS.SegmentedControlItem value='3'>Schema</DS.SegmentedControlItem>
        </DS.SegmentedControl>
      </div>
    </DS.VStack>
  );
};

/** In a form, the lab control submits `name=value` of the checked segment (Ark: its generated name). */
export const FormField: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: FormField (from components/SegmentedControl/SegmentedControl.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Field>
        <DS.FieldLabel>
          Label
          <DS.Tooltip>
            <DS.TooltipTrigger>
              <Info />
            </DS.TooltipTrigger>
            <DS.TooltipContent>Additional information</DS.TooltipContent>
          </DS.Tooltip>
        </DS.FieldLabel>
        <DS.FieldDescription>This is an input description.</DS.FieldDescription>
        <DS.SegmentedControl defaultValue='1'>
          <DS.SegmentedControlItem value='1'>
            Headers
            <DS.NumericBadge>33</DS.NumericBadge>
          </DS.SegmentedControlItem>
          <DS.SegmentedControlItem value='2'>
            Parameters
            <DS.NumericBadge>100</DS.NumericBadge>
          </DS.SegmentedControlItem>
          <DS.SegmentedControlItem value='3'>Schema</DS.SegmentedControlItem>
        </DS.SegmentedControl>
      </DS.Field>
    </div>
  </DS.VStack>
);
