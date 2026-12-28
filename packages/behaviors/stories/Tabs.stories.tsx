import { useState } from 'react';

import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  RouterProvider,
  useRouterState,
} from '@tanstack/react-router';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import {
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

const meta = {
  title: 'Behaviors/Primitives/Tabs',
  component: TabsRoot,
} satisfies Meta<typeof TabsRoot>;

export default meta;

/** Focus Overview, then press Right Arrow: Settings is selected and its panel shows. Home and End jump to the first and last tab, and the arrows wrap at the ends. */
export const Basic: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a'>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b'>Settings</TabsTrigger>
      <TabsTrigger value='c'>Logs</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='a'>Overview panel</TabsContent>
    <TabsContent value='b'>Settings panel</TabsContent>
    <TabsContent value='c'>Logs panel</TabsContent>
  </TabsRoot>
);

/** Focus Overview, then press Down Arrow to select Settings. Up Arrow moves back; Left and Right Arrow do nothing in a vertical list. */
export const Vertical: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' orientation='vertical'>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b'>Settings</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='a'>Overview panel</TabsContent>
    <TabsContent value='b'>Settings panel</TabsContent>
  </TabsRoot>
);

/** Focus Overview, then press Right Arrow: focus moves to Settings, but Overview stays selected. Press Enter or Space to show the Settings panel. */
export const ManualActivation: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' activationMode='manual'>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b'>Settings</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='a'>Arrows move focus only; Enter or Space selects.</TabsContent>
    <TabsContent value='b'>Settings panel</TabsContent>
  </TabsRoot>
);

/** Settings is disabled but stays focusable. Focus Overview and press Right Arrow: focus lands on Settings and Overview stays selected. Press Right Arrow again to select Logs. Clicking Settings or pressing Enter on it does nothing. */
export const DisabledTab: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a'>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b' disabled>
        Settings (disabled)
      </TabsTrigger>
      <TabsTrigger value='c'>Logs</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='a'>Arrow keys reach the disabled tab but never select it.</TabsContent>
    <TabsContent value='b'>Settings panel</TabsContent>
    <TabsContent value='c'>Logs panel</TabsContent>
  </TabsRoot>
);

/** Settings is disabled natively (`focusableWhenDisabled={false}`): focus Overview and press Right Arrow, and Logs is selected, skipping Settings. */
export const SkipDisabled: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' focusableWhenDisabled={false}>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b' disabled>
        Settings (disabled)
      </TabsTrigger>
      <TabsTrigger value='c'>Logs</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='a'>The arrows skip the disabled tab.</TabsContent>
    <TabsContent value='b'>Settings panel</TabsContent>
    <TabsContent value='c'>Logs panel</TabsContent>
  </TabsRoot>
);

/** `loop={false}`: focus Logs and press Right Arrow, and it stays on Logs. Left Arrow on Overview stays too. */
export const NoLoop: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' loop={false}>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b'>Settings</TabsTrigger>
      <TabsTrigger value='c'>Logs</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='a'>Overview panel</TabsContent>
    <TabsContent value='b'>Settings panel</TabsContent>
    <TabsContent value='c'>Logs panel</TabsContent>
  </TabsRoot>
);

/** The page owns the value and prints it above the list. Choose Settings: `onValueChange` stores it and the text updates. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('a');

  const handleValueChange = (next: string) => setValue(next);

  return (
    <>
      <p data-testid='tabs-value'>Selected: {value}</p>
      <TabsRoot data-testid='tabs' value={value} onValueChange={handleValueChange}>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='a'>Overview</TabsTrigger>
          <TabsTrigger value='b'>Settings</TabsTrigger>
          <TabsIndicator />
        </TabsList>
        <TabsContent value='a'>Overview panel</TabsContent>
        <TabsContent value='b'>Settings panel</TabsContent>
      </TabsRoot>
    </>
  );
};

/** The page starts the value at `null`, so no tab is selected and no panel shows: only controlled tabs stay unselected, since uncontrolled ones select the first enabled tab. Press Tab: focus lands on Overview, still unselected. Press Right Arrow to select Settings. */
export const NothingSelected: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>(null);

  const handleValueChange = (next: string) => setValue(next);

  return (
    <TabsRoot data-testid='tabs' value={value} onValueChange={handleValueChange}>
      <TabsList aria-label='Sections'>
        <TabsTrigger value='a'>Overview</TabsTrigger>
        <TabsTrigger value='b'>Settings</TabsTrigger>
        <TabsIndicator />
      </TabsList>
      <TabsContent value='a'>Overview panel</TabsContent>
      <TabsContent value='b'>Settings panel</TabsContent>
    </TabsRoot>
  );
};

/** `autoSelect={false}` and no `defaultValue`: the uncontrolled tabs start with nothing selected. Click Settings: it is selected, and from then on the tabs keep one. */
export const NoAutoSelect: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' autoSelect={false}>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b'>Settings</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='a'>Overview panel</TabsContent>
    <TabsContent value='b'>Settings panel</TabsContent>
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
    <>
      <label>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='tabs-locked'
        />
        Unsaved changes (cancel every switch)
      </label>
      <TabsRoot data-testid='tabs' defaultValue='a' onValueChange={handleValueChange}>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='a'>Overview</TabsTrigger>
          <TabsTrigger value='b'>Settings</TabsTrigger>
          <TabsIndicator />
        </TabsList>
        <TabsContent value='a'>Overview panel</TabsContent>
        <TabsContent value='b'>Settings panel</TabsContent>
      </TabsRoot>
    </>
  );
};

/** Type a name in Profile, switch to Billing and back: the name is still there, since `keepMounted='visited'` keeps a panel once it was shown. Billing isn't in the page until you first select it. */
export const KeepVisited: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='profile'>
    <TabsList aria-label='Account'>
      <TabsTrigger value='profile'>Profile</TabsTrigger>
      <TabsTrigger value='billing'>Billing</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='profile' keepMounted='visited'>
      <label>
        Name
        <input placeholder='Type, then switch tabs…' />
      </label>
    </TabsContent>
    <TabsContent value='billing' keepMounted='visited'>
      <label>
        Card holder
        <input placeholder='Name on the card' />
      </label>
    </TabsContent>
  </TabsRoot>
);

/** `followHover` on the indicator: point at Settings or Logs, and the line follows the pointer; move it off the list and the line goes back to the selected tab. */
export const FollowHover: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a'>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b'>Settings</TabsTrigger>
      <TabsTrigger value='c'>Logs</TabsTrigger>
      <TabsIndicator followHover />
    </TabsList>
    <TabsContent value='a'>Overview panel</TabsContent>
    <TabsContent value='b'>Settings panel</TabsContent>
    <TabsContent value='c'>Logs panel</TabsContent>
  </TabsRoot>
);

/** `findable`: the closed panels stay searchable. Search the page (Ctrl+F or ⌘F) for "retention" in Chrome: Logs is selected on the match. */
export const FindInPage: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' findable>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Overview</TabsTrigger>
      <TabsTrigger value='b'>Settings</TabsTrigger>
      <TabsTrigger value='c'>Logs</TabsTrigger>
      <TabsIndicator />
    </TabsList>
    <TabsContent value='a'>12 active rules.</TabsContent>
    <TabsContent value='b'>Blocking mode for every node.</TabsContent>
    <TabsContent value='c'>Logs have a 30-day retention.</TabsContent>
  </TabsRoot>
);

const ROUTE_TABS = [
  { to: '/rules/overview', label: 'Overview', text: 'Rule overview: 12 active rules.' },
  { to: '/rules/history', label: 'History', text: 'Rule history: 3 changes this week.' },
  { to: '/rules/settings', label: 'Settings', text: 'Rule settings: blocking mode.' },
] as const;

// A route's page, as in an app: the selected tab is the current path, so there is no change
// handler. Each tab is the router's link through `asChild`.
const RuleSections = () => {
  const pathname = useRouterState({ select: state => state.location.pathname });

  return (
    <>
      <p data-testid='route-tabs-path'>URL: {pathname}</p>
      <TabsRoot data-testid='route-tabs' value={pathname}>
        <TabsList aria-label='Rule sections'>
          {ROUTE_TABS.map(tab => (
            <TabsTrigger key={tab.to} value={tab.to} asChild>
              <Link to={tab.to}>{tab.label}</Link>
            </TabsTrigger>
          ))}
          <TabsIndicator />
        </TabsList>
        {ROUTE_TABS.map(tab => (
          <TabsContent key={tab.to} value={tab.to}>
            {tab.text}
          </TabsContent>
        ))}
      </TabsRoot>
    </>
  );
};

// The story's own router, on a memory history, so a click never moves Storybook's URL.
const createRulesRouter = () => {
  const rootRoute = createRootRoute({ component: RuleSections });
  const anyPath = createRoute({ getParentRoute: () => rootRoute, path: '$' });
  return createRouter({
    routeTree: rootRoute.addChildren([anyPath]),
    history: createMemoryHistory({ initialEntries: ['/rules/overview'] }),
  });
};

/** Each tab is a TanStack Router `Link`. Click History: the router navigates, the URL line changes, and the tab follows the path. Focus a tab and press Right Arrow: the link is followed, as a click would. Cmd- or Ctrl-click leaves the tab as it is and opens the link the browser's way. */
export const RouterLinks: StoryFn<typeof meta> = () => {
  const [router] = useState(createRulesRouter);
  return <RouterProvider router={router} />;
};
