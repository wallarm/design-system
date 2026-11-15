import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxRoot,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Listbox',
  component: ListboxRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Listbox primitive on the behaviors kernel: `role="option"`s in a named `role="listbox"`, one tab stop (roving focus, no `aria-activedescendant`), arrows move focus without selecting, Home/End jump, typing a letter jumps to the next option starting with it. Click, Space or Enter selects. `multiple` toggles each option, Shift+click / Shift+arrow select a range, Ctrl/Cmd+A selects all. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof ListboxRoot>;

export default meta;

const listClass = 'flex flex-col w-240 border border-border-primary p-4 gap-2';
const optionClass =
  'px-8 py-4 text-text-primary cursor-pointer aria-selected:bg-states-primary-active aria-disabled:opacity-50 aria-disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const labelClass = 'px-8 pt-8 pb-2 text-xs text-text-secondary';

const fruit = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry', 'Date', 'Fig', 'Grape'];

/** Single: one selected option or none; the selected option takes Tab. */
export const Single: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Fruit' defaultValue='banana' className={listClass}>
    <ListboxItem value='apple' className={optionClass}>
      Apple
    </ListboxItem>
    <ListboxItem value='banana' className={optionClass}>
      Banana
    </ListboxItem>
    <ListboxItem value='cherry' className={optionClass}>
      Cherry
    </ListboxItem>
  </ListboxRoot>
);

/** `multiple`: click / Space toggle, Shift+click or Shift+arrow select a range, Ctrl/Cmd+A selects all. */
export const MultipleWithRange: StoryFn<typeof meta> = () => (
  <ListboxRoot
    data-testid='listbox'
    aria-label='Fruit'
    multiple
    defaultValue={['apple']}
    className={listClass}
  >
    {fruit.map(name => (
      <ListboxItem key={name} value={name.toLowerCase()} className={optionClass}>
        {name}
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Type a letter (or a few quickly) to move to the next option starting with it; Space continues a query. */
export const Typeahead: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Fruit' className={listClass}>
    {fruit.map(name => (
      <ListboxItem key={name} value={name.toLowerCase()} className={optionClass}>
        {name}
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Groups are `role="group"`s labelled by their label; arrows run across them as one list. */
export const Groups: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Food' className={listClass}>
    <ListboxGroup data-testid='group-fruit'>
      <ListboxGroupLabel className={labelClass}>Fruit</ListboxGroupLabel>
      <ListboxItem value='apple' className={optionClass}>
        Apple
      </ListboxItem>
      <ListboxItem value='banana' className={optionClass}>
        Banana
      </ListboxItem>
    </ListboxGroup>
    <hr role='none' className='my-4 border-border-primary' />
    <ListboxGroup data-testid='group-vegetables'>
      <ListboxGroupLabel className={labelClass}>Vegetables</ListboxGroupLabel>
      <ListboxItem value='kale' className={optionClass}>
        Kale
      </ListboxItem>
      <ListboxItem value='leek' className={optionClass}>
        Leek
      </ListboxItem>
    </ListboxGroup>
  </ListboxRoot>
);

/** A disabled option is skipped by arrows, typeahead and ranges; a disabled listbox has no tab stop. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className='flex gap-16'>
    <ListboxRoot
      data-testid='listbox-disabled-option'
      aria-label='Disabled option'
      multiple
      className={listClass}
    >
      <ListboxItem value='apple' className={optionClass}>
        Apple
      </ListboxItem>
      <ListboxItem value='banana' disabled className={optionClass}>
        Banana (disabled)
      </ListboxItem>
      <ListboxItem value='cherry' className={optionClass}>
        Cherry
      </ListboxItem>
    </ListboxRoot>
    <ListboxRoot
      data-testid='listbox-disabled'
      aria-label='Disabled listbox'
      disabled
      defaultValue='apple'
      className={listClass}
    >
      <ListboxItem value='apple' className={optionClass}>
        Apple
      </ListboxItem>
      <ListboxItem value='banana' className={optionClass}>
        Banana
      </ListboxItem>
    </ListboxRoot>
  </div>
);

/** `orientation='horizontal'`: Left/Right move (swapped right to left). */
export const Horizontal: StoryFn<typeof meta> = () => (
  <ListboxRoot
    data-testid='listbox'
    aria-label='Size'
    orientation='horizontal'
    defaultValue='m'
    className='flex gap-4'
  >
    {['S', 'M', 'L', 'XL'].map(size => (
      <ListboxItem key={size} value={size.toLowerCase()} className={optionClass}>
        {size}
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Filtering removes options; the selection keeps its keys, and focus moves to the new tab stop. */
export const Filtered: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const [value, setValue] = useState<string | null>('banana');
  const shown = fruit.filter(name => name.toLowerCase().includes(query.toLowerCase()));

  const handleQuery = (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value);

  return (
    <div className='flex flex-col gap-8'>
      <input
        data-testid='listbox-filter'
        aria-label='Filter'
        value={query}
        onChange={handleQuery}
        className='w-240 border border-border-primary px-8 py-4'
      />
      <p data-testid='listbox-value'>Selected: {value ?? 'none'}</p>
      <ListboxRoot
        data-testid='listbox'
        aria-label='Fruit'
        value={value}
        onValueChange={setValue}
        className={listClass}
      >
        {shown.map(name => (
          <ListboxItem key={name} value={name.toLowerCase()} className={optionClass}>
            {name}
          </ListboxItem>
        ))}
      </ListboxRoot>
    </div>
  );
};
