import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Search, Settings } from '../../icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { ToggleGroup, ToggleGroupItem } from './index';

const meta = {
  title: 'Actions/ToggleGroup',
  component: ToggleGroup,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A set of related options that can be pressed independently. Tab enters once; arrows move focus and Space or Enter toggles an option. Use SegmentedControl for a single choice.',
      },
    },
  },
} satisfies Meta<typeof ToggleGroup>;
export default meta;

/** Several search options may be active together. */
export const Basic: StoryFn<typeof ToggleGroup> = () => (
  <ToggleGroup aria-label='Search options' defaultValue={['word']} data-testid='toggle-group'>
    <ToggleGroupItem value='case'>Match case</ToggleGroupItem>
    <ToggleGroupItem value='word'>Whole word</ToggleGroupItem>
    <ToggleGroupItem value='regex'>Regular expression</ToggleGroupItem>
  </ToggleGroup>
);

/** Outline and ghost treatments in brand and neutral colors. */
export const Variants: StoryFn<typeof ToggleGroup> = () => (
  <div className='flex flex-col gap-16'>
    {(['outline', 'ghost'] satisfies Array<'outline' | 'ghost'>).map(variant =>
      (['brand', 'neutral'] satisfies Array<'brand' | 'neutral'>).map(color => (
        <ToggleGroup
          key={`${variant}-${color}`}
          variant={variant}
          color={color}
          aria-label={`${variant} ${color}`}
          defaultValue={['word']}
          data-testid='toggle-group'
        >
          <ToggleGroupItem value='case'>Match case</ToggleGroupItem>
          <ToggleGroupItem value='word'>Whole word</ToggleGroupItem>
          <ToggleGroupItem value='regex'>Regex</ToggleGroupItem>
        </ToggleGroup>
      )),
    )}
  </div>
);

/** Three heights matching Button and ToggleButton. */
export const Sizes: StoryFn<typeof ToggleGroup> = () => (
  <div className='flex flex-col items-start gap-16'>
    {(['small', 'medium', 'large'] satisfies Array<'small' | 'medium' | 'large'>).map(size => (
      <ToggleGroup
        key={size}
        size={size}
        aria-label={`${size} options`}
        data-testid='toggle-group'
        defaultValue={['word']}
      >
        <ToggleGroupItem value='case'>Match case</ToggleGroupItem>
        <ToggleGroupItem value='word'>Whole word</ToggleGroupItem>
        <ToggleGroupItem value='regex'>Regex</ToggleGroupItem>
      </ToggleGroup>
    ))}
  </div>
);

/** Independent borders with space between buttons. */
export const Spaced: StoryFn<typeof ToggleGroup> = () => (
  <ToggleGroup
    attached={false}
    aria-label='Options'
    data-testid='toggle-group'
    defaultValue={['word']}
  >
    <ToggleGroupItem value='case'>Match case</ToggleGroupItem>
    <ToggleGroupItem value='word'>Whole word</ToggleGroupItem>
    <ToggleGroupItem value='regex'>Regex</ToggleGroupItem>
  </ToggleGroup>
);

/** Up and Down navigate a vertical group. */
export const Vertical: StoryFn<typeof ToggleGroup> = () => (
  <ToggleGroup
    orientation='vertical'
    aria-label='Options'
    data-testid='toggle-group'
    defaultValue={['word']}
  >
    <ToggleGroupItem value='case'>Match case</ToggleGroupItem>
    <ToggleGroupItem value='word'>Whole word</ToggleGroupItem>
    <ToggleGroupItem value='regex'>Regex</ToggleGroupItem>
  </ToggleGroup>
);

/** Related filters share the available width. */
export const FullWidth: StoryFn<typeof ToggleGroup> = () => (
  <div className='w-400'>
    <ToggleGroup
      fullWidth
      aria-label='Severity filters'
      data-testid='toggle-group'
      defaultValue={['high']}
    >
      <ToggleGroupItem value='low'>Low</ToggleGroupItem>
      <ToggleGroupItem value='medium'>Medium</ToggleGroupItem>
      <ToggleGroupItem value='high'>High</ToggleGroupItem>
    </ToggleGroup>
  </div>
);
FullWidth.storyName = 'Full Width';

/** Disable the whole group or individual options. */
export const Disabled: StoryFn<typeof ToggleGroup> = () => (
  <div className='flex flex-col gap-16'>
    <ToggleGroup
      disabled
      aria-label='Unavailable options'
      data-testid='disabled-group'
      defaultValue={['word']}
    >
      <ToggleGroupItem value='case'>Match case</ToggleGroupItem>
      <ToggleGroupItem value='word'>Whole word</ToggleGroupItem>
    </ToggleGroup>
    <ToggleGroup aria-label='Options' data-testid='toggle-group'>
      <ToggleGroupItem value='case'>Match case</ToggleGroupItem>
      <ToggleGroupItem value='word' disabled>
        Whole word
      </ToggleGroupItem>
      <ToggleGroupItem value='regex'>Regex</ToggleGroupItem>
    </ToggleGroup>
  </div>
);

/** Icon buttons carry names and tooltips on the real button. */
export const IconOnly: StoryFn<typeof ToggleGroup> = () => (
  <ToggleGroup aria-label='Visible tools' data-testid='toggle-group'>
    <Tooltip>
      <TooltipTrigger asChild>
        <ToggleGroupItem value='search' aria-label='Search'>
          <Search />
        </ToggleGroupItem>
      </TooltipTrigger>
      <TooltipContent>Search</TooltipContent>
    </Tooltip>
    <Tooltip>
      <TooltipTrigger asChild>
        <ToggleGroupItem value='checks' aria-label='Checks'>
          <Check />
        </ToggleGroupItem>
      </TooltipTrigger>
      <TooltipContent>Checks</TooltipContent>
    </Tooltip>
    <Tooltip>
      <TooltipTrigger asChild>
        <ToggleGroupItem value='settings' aria-label='Settings'>
          <Settings />
        </ToggleGroupItem>
      </TooltipTrigger>
      <TooltipContent>Settings</TooltipContent>
    </Tooltip>
  </ToggleGroup>
);
IconOnly.storyName = 'Icon Only';

/** Keep an array of active values in application state. */
export const Controlled: StoryFn<typeof ToggleGroup> = () => {
  const [value, setValue] = useState(['case']);
  function handleChange(details: { value: string[] }) {
    setValue(details.value);
  }
  return (
    <div className='flex flex-col gap-16'>
      <ToggleGroup
        value={value}
        onValueChange={handleChange}
        aria-label='Options'
        data-testid='toggle-group'
      >
        <ToggleGroupItem value='case'>Match case</ToggleGroupItem>
        <ToggleGroupItem value='word'>Whole word</ToggleGroupItem>
      </ToggleGroup>
      <output>{value.join(', ') || 'None'}</output>
    </div>
  );
};

/** Consumer analytics attributes belong on each interactive item. */
export const Analytics: StoryFn<typeof ToggleGroup> = () => (
  <ToggleGroup aria-label='Options' data-testid='toggle-group'>
    <ToggleGroupItem
      value='case'
      data-analytics-id='match-case'
      data-analytics-props='{"option":"case"}'
    >
      Match case
    </ToggleGroupItem>
    <ToggleGroupItem value='word' data-analytics-id='whole-word'>
      Whole word
    </ToggleGroupItem>
  </ToggleGroup>
);
