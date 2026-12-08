import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemIndicator,
  ListboxItemText,
  ListboxRoot,
} from '@wallarm-org/behaviors/react';
import { Check } from '../../icons';
import {
  checkboxClasses,
  cn,
  focusRingClasses,
  inputRecipe,
  menuGroupLabelRecipe,
  menuItemIndicatorClasses,
  menuItemRecipe,
  menuPanelClasses,
  separatorRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Listbox',
  component: ListboxRoot,
} satisfies Meta<typeof ListboxRoot>;

export default meta;

// The DS Select list, in the page: its panel without the shadow of a floating layer, its rows
// 1px apart, and a selected row's background and check.
const list = cn(menuPanelClasses, 'w-240 shadow-none');
const row = cn(list, 'w-auto flex-row');
// Focus is real here, not a menu's highlight: the ring shows it on a selected row too.
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'data-[state=checked]:bg-states-primary-active',
  focusRingClasses,
);
// The indicator writes `hidden` when a single option isn't selected; `flex` would override it.
const check = cn(menuItemIndicatorClasses, '[&[hidden]]:hidden');
// With `multiple` the indicator is always there: the DS checkbox box, its check only when checked.
const box = cn(checkboxClasses, 'ms-auto [&[data-state=unchecked]_svg]:hidden');
const groupLabel = menuGroupLabelRecipe({ inset: false });
// `SelectSeparator`: a 1px rule inset by the row padding.
const separator = cn(
  separatorRecipe({ orientation: 'horizontal', spacing: 4 }),
  'mx-8 w-auto border-none',
);
const field = cn(inputRecipe({ error: false, size: 'default' }), 'w-240');
const note = 'text-sm text-text-secondary';

const fruit = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry', 'Date', 'Fig', 'Grape'];

/** Banana is selected and takes Tab. Press Down Arrow: focus moves to Cherry, but Banana stays selected. Press Space or Enter, or click, to select Cherry. */
export const Single: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Fruit' defaultValue='banana' className={list}>
    <ListboxItem value='apple' className={item}>
      <ListboxItemText>Apple</ListboxItemText>
      <ListboxItemIndicator className={check}>
        <Check />
      </ListboxItemIndicator>
    </ListboxItem>
    <ListboxItem value='banana' className={item}>
      <ListboxItemText>Banana</ListboxItemText>
      <ListboxItemIndicator className={check}>
        <Check />
      </ListboxItemIndicator>
    </ListboxItem>
    <ListboxItem value='cherry' className={item}>
      <ListboxItemText>Cherry</ListboxItemText>
      <ListboxItemIndicator className={check}>
        <Check />
      </ListboxItemIndicator>
    </ListboxItem>
  </ListboxRoot>
);

/** Click Banana to add it to Apple. Shift+click Date: the selection becomes Banana to Date. Shift+Down Arrow then adds Fig. Ctrl+A (Cmd+A) selects every option. */
export const MultipleWithRange: StoryFn<typeof meta> = () => (
  <ListboxRoot
    data-testid='listbox'
    aria-label='Fruit'
    multiple
    defaultValue={['apple']}
    className={list}
  >
    {fruit.map(name => (
      <ListboxItem key={name} value={name.toLowerCase()} className={item}>
        <ListboxItemText>{name}</ListboxItemText>
        <ListboxItemIndicator className={box}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Focus Apple, then type B: focus moves to Banana. Type B again for Blueberry, or type "ch" quickly for Cherry. */
export const Typeahead: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Fruit' className={list}>
    {fruit.map(name => (
      <ListboxItem key={name} value={name.toLowerCase()} className={item}>
        <ListboxItemText>{name}</ListboxItemText>
        <ListboxItemIndicator className={check}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Focus Apple and press Down Arrow twice: focus runs past the Vegetables label and lands on Kale, as if the groups were one list. */
export const Groups: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Food' className={list}>
    <ListboxGroup data-testid='group-fruit' className='flex flex-col gap-1'>
      <ListboxGroupLabel className={groupLabel}>Fruit</ListboxGroupLabel>
      <ListboxItem value='apple' className={item}>
        <ListboxItemText>Apple</ListboxItemText>
        <ListboxItemIndicator className={check}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='banana' className={item}>
        <ListboxItemText>Banana</ListboxItemText>
        <ListboxItemIndicator className={check}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxGroup>
    <hr role='none' className={separator} />
    <ListboxGroup data-testid='group-vegetables' className='flex flex-col gap-1'>
      <ListboxGroupLabel className={groupLabel}>Vegetables</ListboxGroupLabel>
      <ListboxItem value='kale' className={item}>
        <ListboxItemText>Kale</ListboxItemText>
        <ListboxItemIndicator className={check}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='leek' className={item}>
        <ListboxItemText>Leek</ListboxItemText>
        <ListboxItemIndicator className={check}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxGroup>
  </ListboxRoot>
);

/** In the first list, focus Apple and press Down Arrow: focus skips Banana (disabled) and lands on Cherry. The second list is disabled: Tab passes over it. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div data-testid='listbox-disabled-story' className='flex items-start gap-16'>
    <ListboxRoot
      data-testid='listbox-disabled-option'
      aria-label='Disabled option'
      multiple
      className={list}
    >
      <ListboxItem value='apple' className={item}>
        <ListboxItemText>Apple</ListboxItemText>
        <ListboxItemIndicator className={box}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='banana' disabled className={item}>
        <ListboxItemText>Banana (disabled)</ListboxItemText>
        <ListboxItemIndicator className={box}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='cherry' className={item}>
        <ListboxItemText>Cherry</ListboxItemText>
        <ListboxItemIndicator className={box}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxRoot>
    <ListboxRoot
      data-testid='listbox-disabled'
      aria-label='Disabled listbox'
      disabled
      defaultValue='apple'
      className={list}
    >
      <ListboxItem value='apple' className={item}>
        <ListboxItemText>Apple</ListboxItemText>
        <ListboxItemIndicator className={check}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='banana' className={item}>
        <ListboxItemText>Banana</ListboxItemText>
        <ListboxItemIndicator className={check}>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxRoot>
  </div>
);

/** M is selected. Press Right Arrow to move focus to L, then Space to select it. Up and Down Arrow do nothing in a horizontal list. */
export const Horizontal: StoryFn<typeof meta> = () => (
  <ListboxRoot
    data-testid='listbox'
    aria-label='Size'
    orientation='horizontal'
    defaultValue='m'
    className={row}
  >
    {['S', 'M', 'L', 'XL'].map(size => (
      <ListboxItem key={size} value={size.toLowerCase()} className={item}>
        {size}
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Type "an" in Filter: only Banana is left and keeps its selection. Type "ch": Banana leaves the list, Cherry takes Tab, and Selected still says banana. */
export const Filtered: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const [value, setValue] = useState<string | null>('banana');
  const shown = fruit.filter(name => name.toLowerCase().includes(query.toLowerCase()));

  const handleQuery = (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value);

  return (
    <div data-testid='listbox-filtered' className='flex flex-col gap-8'>
      <input
        data-testid='listbox-filter'
        aria-label='Filter'
        placeholder='Filter'
        value={query}
        onChange={handleQuery}
        className={field}
      />
      <p data-testid='listbox-value' className={note}>
        Selected: {value ?? 'none'}
      </p>
      <ListboxRoot
        data-testid='listbox'
        aria-label='Fruit'
        value={value}
        onValueChange={setValue}
        className={list}
      >
        {shown.map(name => (
          <ListboxItem key={name} value={name.toLowerCase()} className={item}>
            <ListboxItemText>{name}</ListboxItemText>
            <ListboxItemIndicator className={check}>
              <Check />
            </ListboxItemIndicator>
          </ListboxItem>
        ))}
      </ListboxRoot>
    </div>
  );
};
