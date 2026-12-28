import { useState } from 'react';

import { ListboxItem, ListboxItemText, ListboxRoot } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn, listPanelClasses, menuItemRecipe } from '../../../recipes';

const meta = {
  title: 'Behaviors/Guides/Examples/Installation',
  component: ListboxRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof ListboxRoot>;

export default meta;

// A list in the page: the DS table's frame and the DS menu rows, a selected row filled.
const list = cn(listPanelClasses, 'flex w-240 flex-col gap-1 p-8');
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'data-[state=checked]:bg-states-primary-active',
);
const note = 'text-sm text-text-secondary';

/** Click Weekly, or focus the list and press Down Arrow, then Space: Weekly is selected and the line below reads it. */
export const FirstComponent: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('daily');

  const handleValueChange = (next: string | null) => setValue(next);

  return (
    <div data-testid='install-first' className='flex flex-col gap-12'>
      <ListboxRoot
        aria-label='Report schedule'
        value={value}
        onValueChange={handleValueChange}
        className={list}
      >
        <ListboxItem value='daily' className={item}>
          <ListboxItemText>Daily</ListboxItemText>
        </ListboxItem>
        <ListboxItem value='weekly' className={item}>
          <ListboxItemText>Weekly</ListboxItemText>
        </ListboxItem>
        <ListboxItem value='monthly' className={item}>
          <ListboxItemText>Monthly</ListboxItemText>
        </ListboxItem>
      </ListboxRoot>
      <output data-testid='install-first-value' className={note}>
        Schedule: {value ?? 'none'}
      </output>
    </div>
  );
};

/** The same list with no classes: what you get when the stylesheet is missing. Arrows, Space and the selection still work. */
export const Unstyled: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='install-unstyled' aria-label='Unstyled schedule' defaultValue='daily'>
    <ListboxItem value='daily'>
      <ListboxItemText>Daily</ListboxItemText>
    </ListboxItem>
    <ListboxItem value='weekly'>
      <ListboxItemText>Weekly</ListboxItemText>
    </ListboxItem>
    <ListboxItem value='monthly'>
      <ListboxItemText>Monthly</ListboxItemText>
    </ListboxItem>
  </ListboxRoot>
);
