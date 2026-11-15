import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { ToggleGroupItem, ToggleGroupRoot } from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/ToggleGroup',
  component: ToggleGroupRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled ToggleGroup primitive on the behaviors kernel: `button`s with `aria-pressed` in a named `role="group"` (as Ark and Radix), one tab stop, arrows move focus without pressing, Home/End jump, Enter/Space toggle. Single by default (pressing the pressed item clears it unless `deselectable={false}`), `multiple` for any set. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof ToggleGroupRoot>;

export default meta;

const itemClass =
  'px-12 py-6 border border-border-primary text-text-secondary aria-pressed:bg-states-primary-active aria-pressed:text-text-primary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';

export const Single: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='Alignment'
    defaultValue='left'
    className='flex gap-4'
  >
    <ToggleGroupItem value='left' className={itemClass}>
      Left
    </ToggleGroupItem>
    <ToggleGroupItem value='center' className={itemClass}>
      Center
    </ToggleGroupItem>
    <ToggleGroupItem value='right' className={itemClass}>
      Right
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

export const Multiple: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='Text style'
    multiple
    defaultValue={['bold']}
    className='flex gap-4'
  >
    <ToggleGroupItem value='bold' className={itemClass}>
      Bold
    </ToggleGroupItem>
    <ToggleGroupItem value='italic' className={itemClass}>
      Italic
    </ToggleGroupItem>
    <ToggleGroupItem value='underline' className={itemClass}>
      Underline
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

export const NotDeselectable: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='View'
    defaultValue='list'
    deselectable={false}
    className='flex gap-4'
  >
    <ToggleGroupItem value='list' className={itemClass}>
      List
    </ToggleGroupItem>
    <ToggleGroupItem value='grid' className={itemClass}>
      Grid (pressing the pressed item keeps it)
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

export const Vertical: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='Panels'
    multiple
    orientation='vertical'
    className='flex flex-col items-start gap-4'
  >
    <ToggleGroupItem value='files' className={itemClass}>
      Files (ArrowUp / ArrowDown)
    </ToggleGroupItem>
    <ToggleGroupItem value='search' className={itemClass}>
      Search
    </ToggleGroupItem>
    <ToggleGroupItem value='outline' className={itemClass}>
      Outline
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

export const DisabledItem: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot data-testid='toggle-group' aria-label='Alignment' className='flex gap-4'>
    <ToggleGroupItem value='left' className={itemClass}>
      Left
    </ToggleGroupItem>
    <ToggleGroupItem value='center' disabled className={itemClass}>
      Center (disabled, skipped)
    </ToggleGroupItem>
    <ToggleGroupItem value='right' className={itemClass}>
      Right
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['bold']);

  const handleValueChange = (next: string[]) => setValue(next);

  return (
    <div className='flex flex-col gap-8'>
      <p data-testid='toggle-group-value'>Pressed: {value.join(', ') || 'none'}</p>
      <ToggleGroupRoot
        data-testid='toggle-group'
        aria-label='Text style'
        multiple
        value={value}
        onValueChange={handleValueChange}
        className='flex gap-4'
      >
        <ToggleGroupItem value='bold' className={itemClass}>
          Bold
        </ToggleGroupItem>
        <ToggleGroupItem value='italic' className={itemClass}>
          Italic
        </ToggleGroupItem>
      </ToggleGroupRoot>
    </div>
  );
};
