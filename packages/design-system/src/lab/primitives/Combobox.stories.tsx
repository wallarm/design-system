import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxLabel,
  ComboboxList,
  ComboboxRoot,
} from '@wallarm-org/behaviors/react';
import {
  cn,
  fieldLabelClasses,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
} from '../../recipes';

const meta = {
  title: 'Behaviors Lab/Primitives/Combobox',
  component: ComboboxRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Combobox primitive on the behaviors kernel, styled with the DS recipes: a `role="combobox"` text field that filters a list and holds the chosen item. Focus stays in the field; ArrowUp/ArrowDown move the highlight (named by `aria-activedescendant`), Enter or a press chooses it and the field shows its label, Escape closes and puts the label back. Closing with text nobody chose restores the value\'s label, unless `allowCustomValue`. A `ComboboxCreate` option offers to create an item from the text. An agent sets it by value or label through `setValue`, and `setQuery` writes the text and filters.',
      },
    },
  },
} satisfies Meta<typeof ComboboxRoot>;

export default meta;

const fieldClass = inputRecipe({ error: false });
const panelClass = cn(menuPanelClasses, 'w-240 max-h-240');
// The engine hides items that don't match with `hidden`, which `flex` would override.
const itemClass = cn(menuItemRecipe({ variant: 'default' }), '[&[hidden]]:hidden');

const REGIONS = [
  { value: 'fra', label: 'Frankfurt' },
  { value: 'ams', label: 'Amsterdam' },
  { value: 'sin', label: 'Singapore' },
  { value: 'tok', label: 'Tokyo' },
  { value: 'nyc', label: 'New York' },
];

export const Single: StoryFn<typeof meta> = () => (
  <ComboboxRoot data-testid='combobox' className='flex w-240 flex-col gap-4'>
    <ComboboxLabel className={fieldLabelClasses}>Region</ComboboxLabel>
    <ComboboxInput placeholder='Start typing…' className={fieldClass} />
    <ComboboxContent className={panelClass}>
      <ComboboxList>
        {REGIONS.map(region => (
          <ComboboxItem key={region.value} value={region.value} className={itemClass}>
            {region.label}
            <ComboboxItemIndicator className='ml-auto'>✓</ComboboxItemIndicator>
          </ComboboxItem>
        ))}
      </ComboboxList>
      <ComboboxEmpty className='px-8 py-6 text-sm text-text-secondary not-data-empty:hidden'>
        No regions
      </ComboboxEmpty>
    </ComboboxContent>
  </ComboboxRoot>
);

export const CreateOption: StoryFn<typeof meta> = () => {
  const [tags, setTags] = useState(['backend', 'frontend', 'security']);
  const [value, setValue] = useState<string | null>(null);
  const addTag = (tag: string) => {
    setTags(current => [...current, tag]);
    setValue(tag);
  };
  const onValueChange = (next: string | string[] | null) =>
    setValue(Array.isArray(next) ? (next[0] ?? null) : next);
  return (
    <ComboboxRoot
      data-testid='combobox'
      value={value}
      onValueChange={onValueChange}
      autoHighlight
      className='flex w-240 flex-col gap-4'
    >
      <ComboboxLabel className={fieldLabelClasses}>Tag</ComboboxLabel>
      <ComboboxInput placeholder='Type a new tag…' className={fieldClass} />
      <ComboboxContent className={panelClass}>
        <ComboboxList>
          {tags.map(tag => (
            <ComboboxItem key={tag} value={tag} className={itemClass}>
              {tag}
            </ComboboxItem>
          ))}
          <ComboboxCreate onCreate={addTag} className={itemClass}>
            Create a tag
          </ComboboxCreate>
        </ComboboxList>
      </ComboboxContent>
    </ComboboxRoot>
  );
};
