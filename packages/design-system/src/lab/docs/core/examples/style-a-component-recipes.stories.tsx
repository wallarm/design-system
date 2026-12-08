import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { PositionOptions } from '@wallarm-org/behaviors';
import {
  CheckboxControl,
  CheckboxInput,
  CheckboxLabel,
  CheckboxRoot,
  FieldLabel,
  FieldRoot,
  MenuContent,
  MenuItem,
  MenuPositioner,
  MenuRoot,
  MenuTrigger,
  Portal,
  SliderControl,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsRoot,
  TabsTrigger,
  ToolbarItem,
  ToolbarRoot,
} from '@wallarm-org/behaviors/react';
import { Check } from '../../../../icons';
import {
  buttonBasePartRecipe,
  buttonBaseRecipe,
  buttonPartRecipe,
  buttonRecipe,
  checkboxClasses,
  cn,
  fieldLabelClasses,
  fieldRecipe,
  focusRingClasses,
  inputGroupPartRecipe,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
  sliderRangeClasses,
  sliderThumbClasses,
  sliderTrackClasses,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerPartRecipe,
  tabsTriggerRecipe,
} from '../../../../recipes';

const meta = {
  title: 'Behaviors/Examples/Core/Style with recipes',
  component: MenuRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof MenuRoot>;

export default meta;

const note = 'text-sm text-text-secondary';

// States: the recipes read the attributes the parts write. `menuPanelClasses` animates on
// `data-state` and `data-side`; the panel grows from `--transform-origin`, and `!` lets the
// reduced-motion rule beat the recipe's `data-[state=…]:animate-*` selectors.
const positioning: PositionOptions = { placement: 'bottom-start', gutter: 4 };
const trigger = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const panel = cn(
  menuPanelClasses,
  'max-h-(--available-height) origin-(--transform-origin) motion-reduce:animate-none!',
);
const item = menuItemRecipe({ variant: 'default' });
const dangerItem = menuItemRecipe({ variant: 'destructive' });

/** Click Actions: the panel grows out of the button. Press Down Arrow twice: Edit, then Duplicate is highlighted. Press it again: the highlight skips the disabled Archive and lands on Delete, which is red. Press Escape: the panel shrinks back before it leaves. */
export const States: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none');

  const handleSelect = (value: string) => setLast(value);

  return (
    <div data-testid='styling-states' className='flex flex-col items-start gap-12'>
      <output className={note}>Last action: {last}</output>
      <MenuRoot positioning={positioning} onSelect={handleSelect}>
        <MenuTrigger className={trigger}>Actions</MenuTrigger>
        <Portal>
          <MenuPositioner>
            <MenuContent className={panel}>
              <MenuItem value='edit' className={item}>
                Edit
              </MenuItem>
              <MenuItem value='duplicate' className={item}>
                Duplicate
              </MenuItem>
              <MenuItem value='archive' disabled className={item}>
                Archive
              </MenuItem>
              <MenuItem value='delete' className={dangerItem}>
                Delete
              </MenuItem>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
    </div>
  );
};

// Focus: the checkbox's focus sits on the hidden input, so the control shows the ring from
// `data-focus-visible`, which `checkboxClasses` styles.
const checkboxRoot = 'flex cursor-pointer items-center gap-x-8 font-sans';
const control = cn(checkboxClasses, 'group');
const checkIcon = 'group-not-data-[state=checked]:hidden';
const label = 'text-sm text-text-primary';
// A control the app builds itself, with no recipe: `focusRingClasses` gives it the DS ring.
const plain = cn(
  focusRingClasses,
  'cursor-pointer rounded-8 border border-border-primary-light px-12 py-8 text-sm text-text-primary',
);

/** Press Tab: the ring shows on the box, though focus sits on the hidden input. Press Tab again: Plain button shows the ring from `focusRingClasses`. Click the box: no ring, because a click is not keyboard focus. */
export const FocusRing: StoryFn<typeof meta> = () => (
  <div data-testid='styling-focus' className='flex flex-col items-start gap-12'>
    <CheckboxRoot className={checkboxRoot}>
      <CheckboxControl className={control}>
        <Check className={checkIcon} />
      </CheckboxControl>
      <CheckboxLabel className={label}>Notify me</CheckboxLabel>
      <CheckboxInput className='sr-only' />
    </CheckboxRoot>
    <button type='button' className={plain}>
      Plain button
    </button>
  </div>
);

// Variables: the slider writes its positions as percentages, and the classes read them.
const sliderRoot = 'relative flex w-320 touch-none select-none items-center';
const sliderControl = 'relative flex w-full grow cursor-pointer items-center py-8';
const range = cn(
  sliderRangeClasses,
  'absolute left-(--slider-range-start) right-[calc(100%-var(--slider-range-end))]',
);
const thumbBox = 'absolute inset-y-0 inset-x-6 flex items-center';
const thumb = cn(
  sliderThumbClasses,
  'absolute left-(--slider-thumb-position) [transform:translateX(-50%)]',
);

/** Focus the Opacity thumb and press Right Arrow: the value goes from 40 to 41. The thumb's `--slider-thumb-position` and the range's `--slider-range-end` change, and the classes move them. */
export const Variables: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState([40]);

  const handleValueChange = (next: number[]) => setValue(next);

  return (
    <div data-testid='styling-variables' className='flex flex-col items-start gap-12'>
      <SliderRoot value={value} onValueChange={handleValueChange} className={sliderRoot}>
        <SliderControl className={sliderControl}>
          <SliderTrack className={sliderTrackClasses}>
            <SliderRange className={range} />
          </SliderTrack>
          <div className={thumbBox}>
            <SliderThumb index={0} aria-label='Opacity' className={thumb} />
          </div>
        </SliderControl>
      </SliderRoot>
      <output className={note}>Opacity: {value[0]}</output>
    </div>
  );
};

// Right to left: the same classes under `dir="rtl"`. The indicator reads `--left`, a physical
// offset, so it lands under the selected tab in either direction.
const list = tabsListRecipe({ size: 'medium' });
const tab = tabsTriggerRecipe({ size: 'medium' });
const indicator = cn(
  'absolute transition-[left,width] duration-150 motion-reduce:transition-none',
  tabsIndicatorRecipe({ variant: 'default' }),
);
const tabPanel = cn(focusRingClasses, 'py-12 text-sm text-text-primary');

/** The tabs start on the right. Focus Overview and press Left Arrow: Settings is selected, and the line slides left under it. Right Arrow goes back. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl' data-testid='styling-rtl' className='w-480'>
    <TabsRoot defaultValue='overview'>
      <TabsList aria-label='Sections' className={list}>
        <TabsTrigger value='overview' className={tab}>
          Overview
        </TabsTrigger>
        <TabsTrigger value='settings' className={tab}>
          Settings
        </TabsTrigger>
        <TabsTrigger value='logs' className={tab}>
          Logs
        </TabsTrigger>
        <TabsIndicator className={indicator} />
      </TabsList>
      <TabsContent value='overview' className={tabPanel}>
        Overview panel
      </TabsContent>
      <TabsContent value='settings' className={tabPanel}>
        Settings panel
      </TabsContent>
      <TabsContent value='logs' className={tabPanel}>
        Logs panel
      </TabsContent>
    </TabsRoot>
  </div>
);

// Disabled and read-only: the `…PartRecipe`s read the attributes the parts write. A disabled
// toolbar item and tab stay focusable with `aria-disabled`; a read-only field writes a present
// `data-readonly` on its input. Each looks as the DS component with a native `disabled`.
const partButton = (variant: 'primary' | 'outline' | 'ghost' | 'secondary') =>
  cn(
    buttonBasePartRecipe({ size: 'medium', fullWidth: false }),
    buttonPartRecipe({ variant, color: variant === 'outline' ? 'neutral' : 'brand' }),
  );
const nativeButton = (variant: 'primary' | 'outline' | 'ghost' | 'secondary') =>
  cn(
    buttonBaseRecipe({ size: 'medium', fullWidth: false }),
    buttonRecipe({ variant, color: variant === 'outline' ? 'neutral' : 'brand' }),
  );
const BUTTON_VARIANTS = ['primary', 'outline', 'ghost', 'secondary'] as const;
const partTab = tabsTriggerPartRecipe({ size: 'medium' });
const readOnlyGroup = cn(inputGroupPartRecipe({ size: 'default' }), 'px-0');

/** Tab to the toolbar: the disabled items keep focus and look as the native disabled buttons under them. Tab into the read-only field: no focus ring. */
export const DisabledAndReadOnly: StoryFn<typeof meta> = () => (
  <div data-testid='styling-disabled' className='flex flex-col items-start gap-16'>
    <ToolbarRoot aria-label='Rule actions' disabled className='flex gap-8'>
      {BUTTON_VARIANTS.map(variant => (
        <ToolbarItem
          key={variant}
          type='button'
          data-testid={`part-${variant}`}
          className={partButton(variant)}
        >
          {variant}
        </ToolbarItem>
      ))}
    </ToolbarRoot>
    <div className='flex gap-8'>
      {BUTTON_VARIANTS.map(variant => (
        <button
          key={variant}
          type='button'
          disabled
          data-testid={`native-${variant}`}
          className={nativeButton(variant)}
        >
          {variant}
        </button>
      ))}
    </div>
    <TabsRoot defaultValue='rules'>
      <TabsList aria-label='Sections' className={list}>
        <TabsTrigger value='rules' className={partTab}>
          Rules
        </TabsTrigger>
        <TabsTrigger value='archive' disabled data-testid='part-tab' className={partTab}>
          Archive
        </TabsTrigger>
      </TabsList>
    </TabsRoot>
    <FieldRoot readOnly className={cn(fieldRecipe({ orientation: 'vertical' }), 'w-320')}>
      <FieldLabel className={fieldLabelClasses}>Rule ID</FieldLabel>
      <div data-testid='part-input-group' className={readOnlyGroup}>
        <input
          data-slot='input'
          data-testid='part-input'
          defaultValue='rule-4521'
          className={inputRecipe({ error: false, size: 'default' })}
        />
      </div>
    </FieldRoot>
  </div>
);
