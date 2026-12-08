import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { ToggleGroupItem, ToggleGroupRoot } from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, cn } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/ToggleGroup',
  component: ToggleGroupRoot,
} satisfies Meta<typeof ToggleGroupRoot>;

export default meta;

// The DS ToggleButton look (outline, brand, large). Its pressed look is a cva `active` variant that
// ToggleButton keeps file-private, so the item classes are copied here and keyed on the
// `data-state="on"` the item writes.
const toggle = cn(
  'disabled:opacity-50 border-1 not-focus:shadow-xs',
  'border-border-primary bg-component-outline-button-bg overlay text-text-primary',
  'hover:overlay-states-primary-hover active:overlay-states-primary-pressed focus-visible:ring-focus-primary',
  'data-[state=on]:border-border-brand data-[state=on]:overlay-states-brand-active data-[state=on]:text-text-brand',
  'data-[state=on]:hover:overlay-states-brand-hover data-[state=on]:active:overlay-states-brand-pressed',
  'data-[state=on]:focus-visible:ring-focus-brand',
);
const item = cn(
  buttonBaseRecipe({ size: 'large', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  toggle,
);
// The recipes style a native `disabled`; a disabled item keeps focus, so it is `aria-disabled`.
const disabledItem = cn(
  item,
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:before:hidden',
);
const row = 'flex items-center gap-4';
const column = 'flex flex-col items-start gap-4';
const note = 'text-sm text-text-secondary';

/** Left is pressed. Click Center: only Center is pressed. Click Center again: nothing is pressed. Focus Left and press Right Arrow: focus moves to Center, but what is pressed changes only on Enter or Space. */
export const Single: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='Alignment'
    defaultValue='left'
    className={row}
  >
    <ToggleGroupItem value='left' className={item}>
      Left
    </ToggleGroupItem>
    <ToggleGroupItem value='center' className={item}>
      Center
    </ToggleGroupItem>
    <ToggleGroupItem value='right' className={item}>
      Right
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

/** Bold is pressed. Click Italic and Underline: all three are pressed. Click Bold: it releases, the others stay. */
export const Multiple: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='Text style'
    multiple
    defaultValue={['bold']}
    className={row}
  >
    <ToggleGroupItem value='bold' className={item}>
      Bold
    </ToggleGroupItem>
    <ToggleGroupItem value='italic' className={item}>
      Italic
    </ToggleGroupItem>
    <ToggleGroupItem value='underline' className={item}>
      Underline
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

/** List is pressed. Click List again: it stays pressed. Click Grid: Grid takes over, so one view is always on. */
export const NotDeselectable: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='View'
    defaultValue='list'
    deselectable={false}
    className={row}
  >
    <ToggleGroupItem value='list' className={item}>
      List
    </ToggleGroupItem>
    <ToggleGroupItem value='grid' className={item}>
      Grid
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

/** Press Tab to focus Files, then Down Arrow: focus moves to Search. Left and Right Arrow do nothing in a vertical group. */
export const Vertical: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='Panels'
    multiple
    orientation='vertical'
    className={column}
  >
    <ToggleGroupItem value='files' className={item}>
      Files
    </ToggleGroupItem>
    <ToggleGroupItem value='search' className={item}>
      Search
    </ToggleGroupItem>
    <ToggleGroupItem value='outline' className={item}>
      Outline
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

/** Center is disabled but stays focusable. Focus Left and press Right Arrow: focus lands on Center. Pressing Space or clicking it does nothing. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot data-testid='toggle-group' aria-label='Alignment' className={row}>
    <ToggleGroupItem value='left' className={item}>
      Left
    </ToggleGroupItem>
    <ToggleGroupItem value='center' disabled className={disabledItem}>
      Center
    </ToggleGroupItem>
    <ToggleGroupItem value='right' className={item}>
      Right
    </ToggleGroupItem>
  </ToggleGroupRoot>
);

/** The page owns the value and prints it above the group. Click Italic: `onValueChange` stores the new array and the text reads "Pressed: bold, italic". Click both off and it reads "none". */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['bold']);

  const handleValueChange = (next: string[]) => setValue(next);

  return (
    <div className='flex flex-col gap-8'>
      <p data-testid='toggle-group-value' className={note}>
        Pressed: {value.join(', ') || 'none'}
      </p>
      <ToggleGroupRoot
        data-testid='toggle-group'
        aria-label='Text style'
        multiple
        value={value}
        onValueChange={handleValueChange}
        className={row}
      >
        <ToggleGroupItem value='bold' className={item}>
          Bold
        </ToggleGroupItem>
        <ToggleGroupItem value='italic' className={item}>
          Italic
        </ToggleGroupItem>
      </ToggleGroupRoot>
    </div>
  );
};
