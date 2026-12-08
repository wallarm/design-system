import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@wallarm-org/behaviors/react';
import { cn, focusRingClasses, tabsListRecipe, tabsTriggerRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Tabs',
  component: TabsRoot,
} satisfies Meta<typeof TabsRoot>;

export default meta;

// The DS Tabs look from its recipes. The DS underline is a measured indicator part, which the
// primitive doesn't have, so the selected tab draws the same 2px brand line as its `::after`.
const list = tabsListRecipe({ size: 'medium' });
const trigger = cn(
  tabsTriggerRecipe({ size: 'medium' }),
  'after:absolute after:inset-x-0 after:-bottom-8 after:h-2 data-selected:after:bg-border-strong-brand',
);
const verticalList = cn(list, 'flex-col items-stretch gap-0 border-b-0 border-e-1 px-0 pe-6');
const verticalTrigger = cn(
  tabsTriggerRecipe({ size: 'medium' }),
  'justify-start after:absolute after:inset-y-0 after:-end-7 after:w-2 data-selected:after:bg-border-strong-brand',
);
const panel = cn(focusRingClasses, 'py-12');
const note = 'text-sm text-text-secondary';

/** Focus Overview, then press Right Arrow: Settings is selected and its panel shows. Home and End jump to the first and last tab, and the arrows wrap at the ends. */
export const Basic: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' className='w-600'>
    <TabsList aria-label='Sections' className={list}>
      <TabsTrigger value='a' className={trigger}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' className={trigger}>
        Settings
      </TabsTrigger>
      <TabsTrigger value='c' className={trigger}>
        Logs
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className={panel}>
      Overview panel
    </TabsContent>
    <TabsContent value='b' className={panel}>
      Settings panel
    </TabsContent>
    <TabsContent value='c' className={panel}>
      Logs panel
    </TabsContent>
  </TabsRoot>
);

/** Focus Overview, then press Down Arrow to select Settings. Up Arrow moves back; Left and Right Arrow do nothing in a vertical list. */
export const Vertical: StoryFn<typeof meta> = () => (
  <TabsRoot
    data-testid='tabs'
    defaultValue='a'
    orientation='vertical'
    className='flex w-600 gap-24'
  >
    <TabsList aria-label='Sections' className={verticalList}>
      <TabsTrigger value='a' className={verticalTrigger}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' className={verticalTrigger}>
        Settings
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className={panel}>
      Overview panel
    </TabsContent>
    <TabsContent value='b' className={panel}>
      Settings panel
    </TabsContent>
  </TabsRoot>
);

/** Focus Overview, then press Right Arrow: focus moves to Settings, but Overview stays selected. Press Enter or Space to show the Settings panel. */
export const ManualActivation: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' activationMode='manual' className='w-600'>
    <TabsList aria-label='Sections' className={list}>
      <TabsTrigger value='a' className={trigger}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' className={trigger}>
        Settings
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className={panel}>
      Arrows move focus only; Enter or Space selects.
    </TabsContent>
    <TabsContent value='b' className={panel}>
      Settings panel
    </TabsContent>
  </TabsRoot>
);

/** Settings is disabled. Focus Overview and press Right Arrow: focus skips Settings and selects Logs. Clicking Settings does nothing. */
export const DisabledTab: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' className='w-600'>
    <TabsList aria-label='Sections' className={list}>
      <TabsTrigger value='a' className={trigger}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' disabled className={trigger}>
        Settings (disabled)
      </TabsTrigger>
      <TabsTrigger value='c' className={trigger}>
        Logs
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className={panel}>
      Arrow keys skip the disabled tab.
    </TabsContent>
    <TabsContent value='b' className={panel}>
      Settings panel
    </TabsContent>
    <TabsContent value='c' className={panel}>
      Logs panel
    </TabsContent>
  </TabsRoot>
);

/** The page owns the value and prints it above the list. Choose Settings: `onValueChange` stores it and the text updates. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('a');

  const handleValueChange = (next: string) => setValue(next);

  return (
    <TabsRoot data-testid='tabs' value={value} onValueChange={handleValueChange} className='w-600'>
      <p data-testid='tabs-value' className={note}>
        Selected: {value}
      </p>
      <TabsList aria-label='Sections' className={list}>
        <TabsTrigger value='a' className={trigger}>
          Overview
        </TabsTrigger>
        <TabsTrigger value='b' className={trigger}>
          Settings
        </TabsTrigger>
      </TabsList>
      <TabsContent value='a' className={panel}>
        Overview panel
      </TabsContent>
      <TabsContent value='b' className={panel}>
        Settings panel
      </TabsContent>
    </TabsRoot>
  );
};

/** `defaultValue={null}` selects no tab, so no panel shows. Press Tab: focus lands on Overview, the first enabled tab, still unselected. Press Right Arrow to select Settings. */
export const NothingSelected: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue={null} className='w-600'>
    <TabsList aria-label='Sections' className={list}>
      <TabsTrigger value='a' className={trigger}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' className={trigger}>
        Settings
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className={panel}>
      Overview panel
    </TabsContent>
    <TabsContent value='b' className={panel}>
      Settings panel
    </TabsContent>
  </TabsRoot>
);

/** While Unsaved changes is checked, `onValueChange` calls `details.cancel()`: click Settings and Overview stays selected. Uncheck it, and Settings opens. */
export const VetoChange: StoryFn<typeof meta> = () => {
  const [locked, setLocked] = useState(true);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (_next: string, details: ChangeDetails) => {
    if (locked) details.cancel();
  };

  return (
    <TabsRoot
      data-testid='tabs'
      defaultValue='a'
      onValueChange={handleValueChange}
      className='w-600'
    >
      <label className={cn(note, 'flex items-center gap-8')}>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='tabs-locked'
        />
        Unsaved changes (cancel every switch)
      </label>
      <TabsList aria-label='Sections' className={list}>
        <TabsTrigger value='a' className={trigger}>
          Overview
        </TabsTrigger>
        <TabsTrigger value='b' className={trigger}>
          Settings
        </TabsTrigger>
      </TabsList>
      <TabsContent value='a' className={panel}>
        Overview panel
      </TabsContent>
      <TabsContent value='b' className={panel}>
        Settings panel
      </TabsContent>
    </TabsRoot>
  );
};
