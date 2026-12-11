import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createToggleGroupController } from '@wallarm-org/behaviors';
import {
  ToggleGroupItem,
  ToggleGroupItemIcon,
  ToggleGroupRoot,
  ToolbarItem,
  ToolbarRoot,
} from '@wallarm-org/behaviors/react';
import { ArrowLeft, ArrowRight, Minus } from './icons';

const meta = {
  title: 'Behaviors/Primitives/ToggleGroup',
  component: ToggleGroupRoot,
} satisfies Meta<typeof ToggleGroupRoot>;

export default meta;

/** Left is pressed. Click Center: only Center is pressed. Click Center again: nothing is pressed. Focus Left and press Right Arrow: focus moves to Center, but what is pressed changes only on Enter or Space. */
export const Single: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot data-testid='toggle-group' aria-label='Alignment' defaultValue='left'>
    <ToggleGroupItem value='left'>Left</ToggleGroupItem>
    <ToggleGroupItem value='center'>Center</ToggleGroupItem>
    <ToggleGroupItem value='right'>Right</ToggleGroupItem>
  </ToggleGroupRoot>
);

/** Bold is pressed. Click Italic and Underline: all three are pressed. Click Bold: it releases, the others stay. */
export const Multiple: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='Text style'
    multiple
    defaultValue={['bold']}
  >
    <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
    <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
    <ToggleGroupItem value='underline'>Underline</ToggleGroupItem>
  </ToggleGroupRoot>
);

/** List is pressed. Click List again: it stays pressed. Click Grid: Grid takes over, so one view is always on. */
export const NotDeselectable: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='View'
    defaultValue='list'
    deselectable={false}
  >
    <ToggleGroupItem value='list'>List</ToggleGroupItem>
    <ToggleGroupItem value='grid'>Grid</ToggleGroupItem>
  </ToggleGroupRoot>
);

/** Press Tab to focus Files, then Down Arrow: focus moves to Search. Left and Right Arrow do nothing in a vertical group. Press Down Arrow on Outline: it stays there, as `loop={false}` stops at the ends. */
export const Vertical: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot
    data-testid='toggle-group'
    aria-label='Panels'
    multiple
    orientation='vertical'
    loop={false}
  >
    <ToggleGroupItem value='files'>Files</ToggleGroupItem>
    <ToggleGroupItem value='search'>Search</ToggleGroupItem>
    <ToggleGroupItem value='outline'>Outline</ToggleGroupItem>
  </ToggleGroupRoot>
);

/** Center is disabled but stays focusable. Focus Left and press Right Arrow: focus lands on Center. Pressing Space or clicking it does nothing. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <ToggleGroupRoot data-testid='toggle-group' aria-label='Alignment'>
    <ToggleGroupItem value='left'>Left</ToggleGroupItem>
    <ToggleGroupItem value='center' disabled>
      Center
    </ToggleGroupItem>
    <ToggleGroupItem value='right'>Right</ToggleGroupItem>
  </ToggleGroupRoot>
);

/** The first group is disabled on the root and keeps one tab stop on Left. The second sets `focusableWhenDisabled={false}`: its items are natively disabled, and Tab and the arrows skip Center. */
export const DisabledGroup: StoryFn<typeof meta> = () => (
  <div>
    <ToggleGroupRoot
      data-testid='toggle-group-disabled'
      aria-label='Alignment, disabled'
      defaultValue='left'
      disabled
    >
      <ToggleGroupItem value='left'>Left</ToggleGroupItem>
      <ToggleGroupItem value='right'>Right</ToggleGroupItem>
    </ToggleGroupRoot>
    <ToggleGroupRoot
      data-testid='toggle-group-native'
      aria-label='Alignment, native disabled'
      focusableWhenDisabled={false}
    >
      <ToggleGroupItem value='left'>Left</ToggleGroupItem>
      <ToggleGroupItem value='center' disabled>
        Center
      </ToggleGroupItem>
      <ToggleGroupItem value='right'>Right</ToggleGroupItem>
    </ToggleGroupRoot>
  </div>
);

/** Each item has an icon in `ToggleGroupItemIcon`, hidden from screen readers, so the items carry an `aria-label`. `mirror` flips the arrows in the second, right-to-left group. */
export const Icons: StoryFn<typeof meta> = () => (
  <div>
    {(['ltr', 'rtl'] as const).map(dir => (
      <div key={dir} dir={dir}>
        <ToggleGroupRoot
          data-testid={`toggle-group-icons-${dir}`}
          aria-label={`Direction, ${dir}`}
          defaultValue='forward'
        >
          <ToggleGroupItem value='back' aria-label='Back'>
            <ToggleGroupItemIcon mirror>
              <ArrowLeft />
            </ToggleGroupItemIcon>
          </ToggleGroupItem>
          <ToggleGroupItem value='stop' aria-label='Stop'>
            <ToggleGroupItemIcon>
              <Minus />
            </ToggleGroupItemIcon>
          </ToggleGroupItem>
          <ToggleGroupItem value='forward' aria-label='Forward'>
            <ToggleGroupItemIcon mirror>
              <ArrowRight />
            </ToggleGroupItemIcon>
          </ToggleGroupItem>
        </ToggleGroupRoot>
      </div>
    ))}
  </div>
);

/** The page owns the value and prints it above the group. Click Italic: `onValueChange` stores the new array and the text reads "Pressed: bold, italic". Click both off and it reads "none". */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['bold']);

  const handleValueChange = (next: string[]) => setValue(next);

  return (
    <div>
      <p data-testid='toggle-group-value'>Pressed: {value.join(', ') || 'none'}</p>
      <ToggleGroupRoot
        data-testid='toggle-group'
        aria-label='Text style'
        multiple
        value={value}
        onValueChange={handleValueChange}
      >
        <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
        <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
      </ToggleGroupRoot>
    </div>
  );
};

const format = createToggleGroupController();

const resetFormatting = () => format.setValue([]);
const toggleBold = () => format.toggle('bold');

/** A controller presses items from outside the group, with the reason `imperative`: Toggle bold flips Bold, Reset formatting releases every item. */
export const Controller: StoryFn<typeof meta> = () => (
  <div data-testid='toggle-group-controller'>
    <ToggleGroupRoot aria-label='Formatting' multiple defaultValue={['italic']} controller={format}>
      <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
      <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
    </ToggleGroupRoot>
    <button type='button' onClick={toggleBold}>
      Toggle bold
    </button>
    <button type='button' onClick={resetFormatting}>
      Reset formatting
    </button>
  </div>
);

/** The group joins the toolbar on its own: Tab lands once on the toolbar, and the arrows move from Cut through Bold and Italic. Enter or Space presses an item as before. */
export const InsideAToolbar: StoryFn<typeof meta> = () => (
  <ToolbarRoot aria-label='Formatting' data-testid='toolbar'>
    <ToolbarItem type='button'>Cut</ToolbarItem>
    <ToggleGroupRoot aria-label='Text style' multiple>
      <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
      <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
    </ToggleGroupRoot>
  </ToolbarRoot>
);
