import { useState } from 'react';
import { Link as RouterLink } from '@tanstack/react-router';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import {
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from '@wallarm-org/behaviors/react';
import { StoryRouter, useStoryPathname } from '../../components/AppShell/story-content';
import {
  cn,
  focusRingClasses,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Tabs',
  component: TabsRoot,
} satisfies Meta<typeof TabsRoot>;

export default meta;

// The DS Tabs look from its recipes. `TabsIndicator` is the measured line under the selected tab:
// it sits in the list and reads the selected tab's box from `--left`, `--width`, `--top` and
// `--height`, the names the DS indicator recipe uses.
const list = tabsListRecipe({ size: 'medium' });
const trigger = tabsTriggerRecipe({ size: 'medium' });
const indicator = cn(
  'absolute transition-[left,width] duration-150 motion-reduce:transition-none',
  tabsIndicatorRecipe({ variant: 'default' }),
);
const verticalList = cn(list, 'flex-col items-stretch gap-0 border-b-0 border-e-1 px-0 pe-6');
const verticalTrigger = cn(trigger, 'justify-start');
const verticalIndicator =
  'absolute -end-1 top-(--top) h-(--height) w-2 bg-border-strong-brand transition-[top,height] duration-150 motion-reduce:transition-none';
const panel = cn(focusRingClasses, 'py-12');
// The recipe styles a native `disabled`; a disabled tab keeps focus, so it is `aria-disabled`.
const disabledTrigger = cn(trigger, 'aria-disabled:cursor-not-allowed aria-disabled:opacity-50');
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
      <TabsIndicator className={indicator} />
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
      <TabsIndicator className={verticalIndicator} />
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
      <TabsIndicator className={indicator} />
    </TabsList>
    <TabsContent value='a' className={panel}>
      Arrows move focus only; Enter or Space selects.
    </TabsContent>
    <TabsContent value='b' className={panel}>
      Settings panel
    </TabsContent>
  </TabsRoot>
);

/** Settings is disabled but stays focusable. Focus Overview and press Right Arrow: focus lands on Settings and Overview stays selected. Press Right Arrow again to select Logs. Clicking Settings or pressing Enter on it does nothing. */
export const DisabledTab: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' className='w-600'>
    <TabsList aria-label='Sections' className={list}>
      <TabsTrigger value='a' className={trigger}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' disabled className={disabledTrigger}>
        Settings (disabled)
      </TabsTrigger>
      <TabsTrigger value='c' className={trigger}>
        Logs
      </TabsTrigger>
      <TabsIndicator className={indicator} />
    </TabsList>
    <TabsContent value='a' className={panel}>
      Arrow keys reach the disabled tab but never select it.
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
        <TabsIndicator className={indicator} />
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

/** The page starts the value at `null`, so no tab is selected and no panel shows: only controlled tabs stay unselected, since uncontrolled ones select the first enabled tab. Press Tab: focus lands on Overview, still unselected. Press Right Arrow to select Settings. */
export const NothingSelected: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>(null);

  const handleValueChange = (next: string) => setValue(next);

  return (
    <TabsRoot data-testid='tabs' value={value} onValueChange={handleValueChange} className='w-600'>
      <TabsList aria-label='Sections' className={list}>
        <TabsTrigger value='a' className={trigger}>
          Overview
        </TabsTrigger>
        <TabsTrigger value='b' className={trigger}>
          Settings
        </TabsTrigger>
        <TabsIndicator className={indicator} />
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
        <TabsIndicator className={indicator} />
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

const ROUTE_TABS = [
  { to: '/rules/overview', label: 'Overview', text: 'Rule overview: 12 active rules.' },
  { to: '/rules/history', label: 'History', text: 'Rule history: 3 changes this week.' },
  { to: '/rules/settings', label: 'Settings', text: 'Rule settings: blocking mode.' },
] as const;

// A route's page, as in an app: the selected tab is the current path, so there is no change
// handler. Each tab is the router's link through `asChild`.
const RuleSections = () => {
  const pathname = useStoryPathname();

  return (
    <TabsRoot data-testid='route-tabs' value={pathname} className='w-600'>
      <p data-testid='route-tabs-path' className={note}>
        URL: {pathname}
      </p>
      <TabsList aria-label='Rule sections' className={list}>
        {ROUTE_TABS.map(tab => (
          <TabsTrigger key={tab.to} value={tab.to} asChild className={trigger}>
            <RouterLink to={tab.to}>{tab.label}</RouterLink>
          </TabsTrigger>
        ))}
        <TabsIndicator className={indicator} />
      </TabsList>
      {ROUTE_TABS.map(tab => (
        <TabsContent key={tab.to} value={tab.to} className={panel}>
          {tab.text}
        </TabsContent>
      ))}
    </TabsRoot>
  );
};

/** Each tab is a TanStack Router `Link`. Click History: the router navigates, the URL line changes, and the tab follows the path. Focus a tab and press Right Arrow: the link is followed, as a click would. Cmd- or Ctrl-click leaves the tab as it is and opens the link the browser's way. */
export const RouterLinks: StoryFn<typeof meta> = () => (
  <StoryRouter initialPath='/rules/overview'>
    <RuleSections />
  </StoryRouter>
);
