import { type FC, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  Link as RouterLink,
  RouterProvider,
  useNavigate,
  useParams,
  useRouterState,
} from '@tanstack/react-router';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  PRODUCT_CONFIGS as DS_PRODUCT_CONFIGS,
  HeaderActions as DsHeaderActions,
  HomeContent as DsHomeContent,
  NavRailFooterContent as DsNavRailFooterContent,
  NotificationsInbox as DsNotificationsInbox,
  type Product as DsProduct,
  ProductNavItems as DsProductNavItems,
  QuickHelpDropdown as DsQuickHelpDropdown,
  RecentDropdown as DsRecentDropdown,
  RemoteForProduct as DsRemoteForProduct,
  type SidebarMode as DsSidebarMode,
  StoryRouter as DsStoryRouter,
  WallarmLogo as DsWallarmLogo,
  deriveProduct as dsDeriveProduct,
  productLandingPath as dsProductLandingPath,
  railModeFor as dsRailModeFor,
  useStoryProductNavigation as dsUseStoryProductNavigation,
} from '../../../components/AppShell/story-content';
import { useTheme } from '../../../components/ThemeProvider';
import * as DSTopHeader from '../../../components/TopHeader';
import { CONVERSATION, useMockWally } from '../../../components/WallyAssistant/mocks';
import { Home, X } from '../../../icons';
import * as DS from '../../../index';
import { AnimatedBackground } from '../AnimatedBackground';
import { Button } from '../Button';
import { ChatTrigger } from '../Chat';
import { Input } from '../Input';
import { Link } from '../Link';
import { NavRail, NavRailBody, NavRailItem, NavRailSeparator, NavRailSkeleton } from '../NavRail';
import { Page, PageContent, PageHeader, PageTitle } from '../Page';
import {
  RemoteShell,
  RemoteShellBreadcrumb,
  RemoteShellContent,
  RemoteShellPanel,
  useRemoteShellContext,
} from '../RemoteShell';
import { Skeleton } from '../Skeleton';
import { SplashScreen } from '../SplashScreen';
import { Text } from '../Text';
import { TopHeader, TopHeaderActions, TopHeaderLogo, TopHeaderSeparator } from '../TopHeader';
import {
  type ChatAssistantMessage,
  type ChatFeedback,
  type ChatToolPermission,
  WallyAssistant,
} from '../WallyAssistant';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  type AppShellProps,
  AppShellRail,
  AppShellRemote,
} from './index';
import {
  deriveProduct,
  HeaderActions,
  HomeContent,
  NavRailFooterContent,
  NotificationsInbox,
  PRODUCT_CONFIGS,
  type Product,
  ProductNavItems,
  productLandingPath,
  QuickHelpDropdown,
  RecentDropdown,
  RemoteForProduct,
  railModeFor,
  type SidebarMode,
  StoryRouter,
  useStoryProductNavigation,
  WallarmLogo,
} from './stories';

const DESCRIPTION = [
  'The lab AppShell above, the DS `AppShell` story below, each in the same state on its own router.',
  'The shell is the DS code re-exported (a grid frame, the ambient layer and the boot animation, no Ark), so it matches by construction.',
  'Everything composed into it is the lab twins: the story-content (header actions, Command, notifications, quick help, recent and account menus) on the lab DropdownMenu, Command, NotificationCenter, Tooltip and Avatar, the lab NavRail, RemoteShell, ChatTrigger and WallyAssistant.',
  'Both halves listen for the rail shortcuts (G then H…) and ⌘K, so a key opens or moves both.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/AppShell',
  component: AppShell,
  subcomponents: { AppShellHeader, AppShellRail, AppShellRemote, AppShellAside },
  parameters: { layout: 'fullscreen', docs: { description: { component: DESCRIPTION } } },
  args: { ambient: true },
  argTypes: {
    children: { control: false },
    ref: { control: false },
    ambient: {
      control: 'boolean',
      description: 'The Frame’s ambient layer. Turn off to see the flat Frame token fill.',
    },
  },
} satisfies Meta<typeof AppShell>;

export default meta;
const label = 'px-8 pt-8 text-xs text-text-secondary';

const side = (lab: ReactNode, ds: ReactNode) => (
  <div className='flex flex-col gap-32'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      {lab}
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      {ds}
    </div>
  </div>
);

// --- the DS story's body, on the lab twins -------------------------------------------------------

interface ShellProps {
  ambient?: boolean;
  /** Header actions and product rail show skeletons in place of their items. */
  loading?: boolean;
  /** Each product fakes a 2s load when opened, showing its panel and content skeletons. */
  simulateProductLoading?: boolean;
  /** Docks the real `WallyAssistant` (driven by `useMockWally`) in `AppShellAside`, open at first and toggled from the header's `ChatTrigger`. */
  aside?: boolean;
}

const Shell = ({
  ambient,
  loading = false,
  simulateProductLoading = false,
  aside = false,
}: ShellProps) => {
  const { activeProduct, goToProduct } = useStoryProductNavigation();

  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const [asideOpen, setAsideOpen] = useState(true);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { theme, setTheme } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');
  const wally = useMockWally({ initial: CONVERSATION });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(CONVERSATION.permissions);

  const handleHomeClick = () => goToProduct('home');
  const handleAssistantToggleClick = () => setAsideOpen(open => !open);
  // Fixed (UTC) clock text instead of "N hours ago", so screenshots don't drift.
  const formatTimestamp = (iso: string) => new Date(iso).toISOString().slice(11, 16);
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };

  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? { ...m, feedback: feedback[m.id] ?? null } : m,
  );

  const assistantToggle = aside && (
    <ChatTrigger ref={toggleRef} aria-pressed={asideOpen} onClick={handleAssistantToggleClick} />
  );
  const handleCloseClick = () => {
    // Focus inside the panel would drop to <body> once it hides: hand it back to the toggle.
    toggleRef.current?.focus();
    setAsideOpen(false);
  };

  return (
    <AppShell ambient={ambient} data-testid='app-shell'>
      <AppShellHeader>
        <TopHeader>
          <TopHeaderLogo href='/'>
            <WallarmLogo />
          </TopHeaderLogo>

          <TopHeaderActions>
            {loading ? (
              <>
                <Skeleton width='150px' height='20px' rounded={6} />
                <TopHeaderSeparator />
                <Skeleton width='150px' height='20px' rounded={6} />

                <NotificationsInbox loading />

                <QuickHelpDropdown />
              </>
            ) : (
              <HeaderActions assistantToggle={assistantToggle} />
            )}
          </TopHeaderActions>
        </TopHeader>
      </AppShellHeader>

      <AppShellRail>
        <NavRail mode={railMode}>
          <NavRailBody>
            <NavRailItem
              icon={Home}
              label='Home'
              shortcut={['G', 'H']}
              active={activeProduct === 'home'}
              onClick={handleHomeClick}
            />
            <RecentDropdown />

            <NavRailSeparator />

            {loading ? (
              <NavRailSkeleton />
            ) : (
              <ProductNavItems activeProduct={activeProduct} onSelectProduct={goToProduct} />
            )}
          </NavRailBody>

          <NavRailFooterContent
            onSelectProduct={goToProduct}
            activeProduct={activeProduct}
            sidebarMode={sidebarMode}
            onSidebarModeChange={setSidebarMode}
            theme={theme}
            onThemeChange={setTheme}
          />
        </NavRail>
      </AppShellRail>

      <AppShellRemote>
        <RemoteForProduct product={activeProduct} simulateLoading={simulateProductLoading} />
      </AppShellRemote>

      {aside && (
        <AppShellAside open={asideOpen} aria-label='Wally'>
          <WallyAssistant
            className='min-h-0 flex-1'
            {...wally.snapshot}
            messages={messages}
            permissions={permissions}
            formatTimestamp={formatTimestamp}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            onPermissionChange={handlePermissionChange}
            headerActions={
              <Button
                variant='ghost'
                color='neutral'
                size='small'
                aria-label='Close'
                onClick={handleCloseClick}
              >
                <X />
              </Button>
            }
          />
        </AppShellAside>
      )}
    </AppShell>
  );
};

const DsShell = ({
  ambient,
  loading = false,
  simulateProductLoading = false,
  aside = false,
}: ShellProps) => {
  const { activeProduct, goToProduct } = dsUseStoryProductNavigation();

  const [sidebarMode, setSidebarMode] = useState<DsSidebarMode>('adaptive');
  const [asideOpen, setAsideOpen] = useState(true);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { theme, setTheme } = DS.useTheme();
  const railMode = dsRailModeFor(sidebarMode, activeProduct === 'home');
  const wally = useMockWally({ initial: CONVERSATION });
  const [feedback, setFeedback] = useState<Record<string, DS.ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(CONVERSATION.permissions);

  const handleHomeClick = () => goToProduct('home');
  const handleAssistantToggleClick = () => setAsideOpen(open => !open);
  // Fixed (UTC) clock text instead of "N hours ago", so screenshots don't drift.
  const formatTimestamp = (iso: string) => new Date(iso).toISOString().slice(11, 16);
  const handleFeedback = (message: DS.ChatAssistantMessage, value: DS.ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: DS.ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };

  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? { ...m, feedback: feedback[m.id] ?? null } : m,
  );

  const assistantToggle = aside && (
    <DS.ChatTrigger ref={toggleRef} aria-pressed={asideOpen} onClick={handleAssistantToggleClick} />
  );
  const handleCloseClick = () => {
    // Focus inside the panel would drop to <body> once it hides: hand it back to the toggle.
    toggleRef.current?.focus();
    setAsideOpen(false);
  };

  return (
    <DS.AppShell ambient={ambient} data-testid='app-shell'>
      <DS.AppShellHeader>
        <DS.TopHeader>
          <DS.TopHeaderLogo href='/'>
            <DsWallarmLogo />
          </DS.TopHeaderLogo>

          <DS.TopHeaderActions>
            {loading ? (
              <>
                <DS.Skeleton width='150px' height='20px' rounded={6} />
                <DSTopHeader.TopHeaderSeparator />
                <DS.Skeleton width='150px' height='20px' rounded={6} />

                <DsNotificationsInbox loading />

                <DsQuickHelpDropdown />
              </>
            ) : (
              <DsHeaderActions assistantToggle={assistantToggle} />
            )}
          </DS.TopHeaderActions>
        </DS.TopHeader>
      </DS.AppShellHeader>

      <DS.AppShellRail>
        <DS.NavRail mode={railMode}>
          <DS.NavRailBody>
            <DS.NavRailItem
              icon={Home}
              label='Home'
              shortcut={['G', 'H']}
              active={activeProduct === 'home'}
              onClick={handleHomeClick}
            />
            <DsRecentDropdown />

            <DS.NavRailSeparator />

            {loading ? (
              <DS.NavRailSkeleton />
            ) : (
              <DsProductNavItems activeProduct={activeProduct} onSelectProduct={goToProduct} />
            )}
          </DS.NavRailBody>

          <DsNavRailFooterContent
            onSelectProduct={goToProduct}
            activeProduct={activeProduct}
            sidebarMode={sidebarMode}
            onSidebarModeChange={setSidebarMode}
            theme={theme}
            onThemeChange={setTheme}
          />
        </DS.NavRail>
      </DS.AppShellRail>

      <DS.AppShellRemote>
        <DsRemoteForProduct product={activeProduct} simulateLoading={simulateProductLoading} />
      </DS.AppShellRemote>

      {aside && (
        <DS.AppShellAside open={asideOpen} aria-label='Wally'>
          <DS.WallyAssistant
            className='min-h-0 flex-1'
            {...wally.snapshot}
            messages={messages}
            permissions={permissions}
            formatTimestamp={formatTimestamp}
            onSubmit={wally.send}
            onStop={wally.stop}
            onApprovalRespond={wally.respond}
            onFeedback={handleFeedback}
            onPermissionChange={handlePermissionChange}
            headerActions={
              <DS.Button
                variant='ghost'
                color='neutral'
                size='small'
                aria-label='Close'
                onClick={handleCloseClick}
              >
                <X />
              </DS.Button>
            }
          />
        </DS.AppShellAside>
      )}
    </DS.AppShell>
  );
};

/** The three regions composed once — `AppShellHeader`, `AppShellRail`, `AppShellRemote` — with the content surface being the only part that scrolls. Pick a product in the rail to drill into it, and the account item at the bottom for appearance and sidebar mode. */
export const Basic: StoryFn<AppShellProps> = ({ ambient }) => {
  // DS: Basic (from components/AppShell/AppShell.stories.tsx) with ambient={ambient}

  return side(
    <StoryRouter>
      <Shell ambient={ambient} />
    </StoryRouter>,
    <DsStoryRouter>
      <DsShell ambient={ambient} />
    </DsStoryRouter>,
  );
};

/** How the shell looks while the platform loads. The header actions and the product rail hold skeletons that sit exactly where the real items land, so nothing jumps when they arrive. Turn `loading` off in Controls to watch the swap. Opening a product also shows its own panel and content loading. */
export const Loading: StoryFn<AppShellProps & { loading: boolean }> = ({ ambient, loading }) => {
  // DS: Loading (from components/AppShell/AppShell.stories.tsx) with ambient={ambient} loading={loading}

  return side(
    <StoryRouter>
      <Shell ambient={ambient} loading={loading} simulateProductLoading />
    </StoryRouter>,
    <DsStoryRouter>
      <DsShell ambient={ambient} loading={loading} simulateProductLoading />
    </DsStoryRouter>,
  );
};
Loading.args = { loading: true };
Loading.argTypes = {
  loading: {
    control: 'boolean',
    description: 'Show the header and rail skeletons instead of their items.',
  },
};

/** `AppShellAside` docks a panel right of the content surface — the real `WallyAssistant` here, driven by the `useMockWally` streaming mock and toggled from the header's `ChatTrigger` — that slides in as the canvas narrows, while closing widens the canvas back and hides the region without unmounting what is inside, so the conversation and text typed into the panel survive a close and reopen. */
export const WithAside: StoryFn<AppShellProps> = ({ ambient }) => {
  // DS: WithAside (from components/AppShell/AppShell.stories.tsx) with ambient={ambient}

  return side(
    <StoryRouter>
      <Shell ambient={ambient} aside />
    </StoryRouter>,
    <DsStoryRouter>
      <DsShell ambient={ambient} aside />
    </DsStoryRouter>,
  );
};

const RevealFlowShell = () => {
  const { activeProduct, goToProduct } = useStoryProductNavigation();

  const [splashDone, setSplashDone] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const [revealKey, setRevealKey] = useState(0);
  const { theme, setTheme } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');

  const handleHomeClick = () => goToProduct('home');

  useEffect(() => {
    if (splashDone) return;
    const timer = setTimeout(() => setSplashDone(true), 2000);
    return () => clearTimeout(timer);
  }, [splashDone]);

  const handleReplay = () => {
    setSplashDone(false);
    setRevealKey(k => k + 1);
  };

  if (!splashDone) {
    return (
      <div key={revealKey} className='h-screen w-screen bg-bg-page-bg'>
        <SplashScreen />
      </div>
    );
  }

  return (
    <AppShell key={revealKey} reveal>
      <AppShellHeader>
        <TopHeader>
          <TopHeaderLogo href='/'>
            <WallarmLogo />
          </TopHeaderLogo>

          <TopHeaderActions>
            <HeaderActions />
          </TopHeaderActions>
        </TopHeader>
      </AppShellHeader>

      <AppShellRail>
        <NavRail mode={railMode}>
          <NavRailBody>
            <NavRailItem
              icon={Home}
              label='Home'
              shortcut={['G', 'H']}
              active={activeProduct === 'home'}
              onClick={handleHomeClick}
            />
            <RecentDropdown />

            <NavRailSeparator />

            <ProductNavItems activeProduct={activeProduct} onSelectProduct={goToProduct} />
          </NavRailBody>

          <NavRailFooterContent
            onSelectProduct={goToProduct}
            activeProduct={activeProduct}
            sidebarMode={sidebarMode}
            onSidebarModeChange={setSidebarMode}
            theme={theme}
            onThemeChange={setTheme}
          />
        </NavRail>
      </AppShellRail>

      <AppShellRemote>
        <div className='flex gap-8 absolute top-4 right-4 z-10'>
          <Button variant='ghost' size='small' color='neutral' onClick={handleReplay}>
            Replay animation
          </Button>
        </div>

        <RemoteForProduct product={activeProduct} />
      </AppShellRemote>
    </AppShell>
  );
};

const DsRevealFlowShell = () => {
  const { activeProduct, goToProduct } = dsUseStoryProductNavigation();

  const [splashDone, setSplashDone] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<DsSidebarMode>('adaptive');
  const [revealKey, setRevealKey] = useState(0);
  const { theme, setTheme } = DS.useTheme();
  const railMode = dsRailModeFor(sidebarMode, activeProduct === 'home');

  const handleHomeClick = () => goToProduct('home');

  useEffect(() => {
    if (splashDone) return;
    const timer = setTimeout(() => setSplashDone(true), 2000);
    return () => clearTimeout(timer);
  }, [splashDone]);

  const handleReplay = () => {
    setSplashDone(false);
    setRevealKey(k => k + 1);
  };

  if (!splashDone) {
    return (
      <div key={revealKey} className='h-screen w-screen bg-bg-page-bg'>
        <DS.SplashScreen />
      </div>
    );
  }

  return (
    <DS.AppShell key={revealKey} reveal>
      <DS.AppShellHeader>
        <DS.TopHeader>
          <DS.TopHeaderLogo href='/'>
            <DsWallarmLogo />
          </DS.TopHeaderLogo>

          <DS.TopHeaderActions>
            <DsHeaderActions />
          </DS.TopHeaderActions>
        </DS.TopHeader>
      </DS.AppShellHeader>

      <DS.AppShellRail>
        <DS.NavRail mode={railMode}>
          <DS.NavRailBody>
            <DS.NavRailItem
              icon={Home}
              label='Home'
              shortcut={['G', 'H']}
              active={activeProduct === 'home'}
              onClick={handleHomeClick}
            />
            <DsRecentDropdown />

            <DS.NavRailSeparator />

            <DsProductNavItems activeProduct={activeProduct} onSelectProduct={goToProduct} />
          </DS.NavRailBody>

          <DsNavRailFooterContent
            onSelectProduct={goToProduct}
            activeProduct={activeProduct}
            sidebarMode={sidebarMode}
            onSidebarModeChange={setSidebarMode}
            theme={theme}
            onThemeChange={setTheme}
          />
        </DS.NavRail>
      </DS.AppShellRail>

      <DS.AppShellRemote>
        <div className='flex gap-8 absolute top-4 right-4 z-10'>
          <DS.Button variant='ghost' size='small' color='neutral' onClick={handleReplay}>
            Replay animation
          </DS.Button>
        </div>

        <DsRemoteForProduct product={activeProduct} />
      </DS.AppShellRemote>
    </DS.AppShell>
  );
};

/** `reveal` animates the chrome in on the first application load only. Leave it unset for an ordinary screen; this exists for prototyping the boot moment itself. */
export const RevealFlow: StoryFn<AppShellProps> = () => {
  // DS: RevealFlow (from components/AppShell/AppShell.stories.tsx)

  return side(
    <StoryRouter>
      <RevealFlowShell />
    </StoryRouter>,
    <DsStoryRouter>
      <DsRevealFlowShell />
    </DsStoryRouter>,
  );
};

const CARD_DIMENSIONS = { width: 480, height: 600, borderRadius: 12 };

const LoginFlowShell = () => {
  const { activeProduct, goToProduct } = useStoryProductNavigation();

  const [splashVisible, setSplashVisible] = useState(true);
  const [showShell, setShowShell] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [flowKey, setFlowKey] = useState(0);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const { theme, setTheme } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');

  useEffect(() => {
    if (!splashVisible) return;
    const timer = setTimeout(() => setSplashVisible(false), 2000);
    return () => clearTimeout(timer);
  }, [splashVisible]);

  const handleHomeClick = () => goToProduct('home');
  const handleRevealed = () => setRevealed(true);

  const handleSignIn = () => {
    setShowShell(true);
  };

  const handleReplay = () => {
    setShowShell(false);
    setRevealed(false);
    setSplashVisible(true);
    setFlowKey(k => k + 1);
  };

  return (
    <div
      key={flowKey}
      className='relative h-screen w-screen overflow-hidden bg-component-app-shell-bg'
    >
      {!revealed && (
        <AnimatedBackground
          className='absolute inset-0'
          style={{
            opacity: showShell ? 0 : 1,
            transition: showShell ? 'opacity 400ms cubic-bezier(0.4, 0, 0.2, 1)' : undefined,
          }}
        />
      )}

      {!showShell && (
        <div className='absolute inset-0 flex items-center justify-center z-10'>
          <SplashScreen
            visible={splashVisible}
            shrinkTarget={CARD_DIMENSIONS}
            className='bg-bg-page-bg shadow-lg'
          >
            <div className='flex h-full w-full flex-col items-center justify-center gap-16 p-24'>
              <Text size='xl'>Sign In</Text>
              <div className='flex w-full flex-col gap-12'>
                <Input placeholder='Email' />
                <Input placeholder='Password' type='password' />
              </div>
              <Button variant='primary' color='brand' className='w-full' onClick={handleSignIn}>
                Sign In
              </Button>
            </div>
          </SplashScreen>
        </div>
      )}

      {showShell && (
        <div className='absolute inset-0'>
          <AppShell expandFrom={CARD_DIMENSIONS} onRevealed={handleRevealed}>
            <AppShellHeader>
              <TopHeader>
                <TopHeaderLogo href='/'>
                  <WallarmLogo />
                </TopHeaderLogo>

                <TopHeaderActions>
                  <HeaderActions />
                </TopHeaderActions>
              </TopHeader>
            </AppShellHeader>

            <AppShellRail>
              <NavRail mode={railMode}>
                <NavRailBody>
                  <NavRailItem
                    icon={Home}
                    label='Home'
                    active={activeProduct === 'home'}
                    onClick={handleHomeClick}
                  />

                  <NavRailSeparator />

                  <ProductNavItems activeProduct={activeProduct} onSelectProduct={goToProduct} />
                </NavRailBody>
                <NavRailFooterContent
                  onSelectProduct={goToProduct}
                  activeProduct={activeProduct}
                  sidebarMode={sidebarMode}
                  onSidebarModeChange={setSidebarMode}
                  theme={theme}
                  onThemeChange={setTheme}
                />
              </NavRail>
            </AppShellRail>

            <AppShellRemote>
              <div className='flex gap-8 absolute top-4 right-4 z-10'>
                <Button variant='ghost' size='small' color='neutral' onClick={handleReplay}>
                  Replay animation
                </Button>
              </div>
              <RemoteForProduct product={activeProduct} />
            </AppShellRemote>
          </AppShell>
        </div>
      )}
    </div>
  );
};

const DsLoginFlowShell = () => {
  const { activeProduct, goToProduct } = dsUseStoryProductNavigation();

  const [splashVisible, setSplashVisible] = useState(true);
  const [showShell, setShowShell] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [flowKey, setFlowKey] = useState(0);
  const [sidebarMode, setSidebarMode] = useState<DsSidebarMode>('adaptive');
  const { theme, setTheme } = DS.useTheme();
  const railMode = dsRailModeFor(sidebarMode, activeProduct === 'home');

  useEffect(() => {
    if (!splashVisible) return;
    const timer = setTimeout(() => setSplashVisible(false), 2000);
    return () => clearTimeout(timer);
  }, [splashVisible]);

  const handleHomeClick = () => goToProduct('home');
  const handleRevealed = () => setRevealed(true);

  const handleSignIn = () => {
    setShowShell(true);
  };

  const handleReplay = () => {
    setShowShell(false);
    setRevealed(false);
    setSplashVisible(true);
    setFlowKey(k => k + 1);
  };

  return (
    <div
      key={flowKey}
      className='relative h-screen w-screen overflow-hidden bg-component-app-shell-bg'
    >
      {!revealed && (
        <DS.AnimatedBackground
          className='absolute inset-0'
          style={{
            opacity: showShell ? 0 : 1,
            transition: showShell ? 'opacity 400ms cubic-bezier(0.4, 0, 0.2, 1)' : undefined,
          }}
        />
      )}

      {!showShell && (
        <div className='absolute inset-0 flex items-center justify-center z-10'>
          <DS.SplashScreen
            visible={splashVisible}
            shrinkTarget={CARD_DIMENSIONS}
            className='bg-bg-page-bg shadow-lg'
          >
            <div className='flex h-full w-full flex-col items-center justify-center gap-16 p-24'>
              <DS.Text size='xl'>Sign In</DS.Text>
              <div className='flex w-full flex-col gap-12'>
                <DS.Input placeholder='Email' />
                <DS.Input placeholder='Password' type='password' />
              </div>
              <DS.Button variant='primary' color='brand' className='w-full' onClick={handleSignIn}>
                Sign In
              </DS.Button>
            </div>
          </DS.SplashScreen>
        </div>
      )}

      {showShell && (
        <div className='absolute inset-0'>
          <DS.AppShell expandFrom={CARD_DIMENSIONS} onRevealed={handleRevealed}>
            <DS.AppShellHeader>
              <DS.TopHeader>
                <DS.TopHeaderLogo href='/'>
                  <DsWallarmLogo />
                </DS.TopHeaderLogo>

                <DS.TopHeaderActions>
                  <DsHeaderActions />
                </DS.TopHeaderActions>
              </DS.TopHeader>
            </DS.AppShellHeader>

            <DS.AppShellRail>
              <DS.NavRail mode={railMode}>
                <DS.NavRailBody>
                  <DS.NavRailItem
                    icon={Home}
                    label='Home'
                    active={activeProduct === 'home'}
                    onClick={handleHomeClick}
                  />

                  <DS.NavRailSeparator />

                  <DsProductNavItems activeProduct={activeProduct} onSelectProduct={goToProduct} />
                </DS.NavRailBody>
                <DsNavRailFooterContent
                  onSelectProduct={goToProduct}
                  activeProduct={activeProduct}
                  sidebarMode={sidebarMode}
                  onSidebarModeChange={setSidebarMode}
                  theme={theme}
                  onThemeChange={setTheme}
                />
              </DS.NavRail>
            </DS.AppShellRail>

            <DS.AppShellRemote>
              <div className='flex gap-8 absolute top-4 right-4 z-10'>
                <DS.Button variant='ghost' size='small' color='neutral' onClick={handleReplay}>
                  Replay animation
                </DS.Button>
              </div>
              <DsRemoteForProduct product={activeProduct} />
            </DS.AppShellRemote>
          </DS.AppShell>
        </div>
      )}
    </div>
  );
};

/** The whole entrance: the splash hands off, the content surface expands from the sign-in card into the full shell. `onRevealed` fires when it has settled. */
export const LoginFlow: StoryFn<AppShellProps> = () => {
  // DS: LoginFlow (from components/AppShell/AppShell.stories.tsx)

  return side(
    <StoryRouter>
      <LoginFlowShell />
    </StoryRouter>,
    <DsStoryRouter>
      <DsLoginFlowShell />
    </DsStoryRouter>,
  );
};

// --- TanStack Router ---------------------------------------------------------------

/** Rail → router: the host shell owns product switching. */
const RouterRootLayout: FC = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const activeProduct = deriveProduct(pathname);
  const goToProduct = (product: Product) => navigate({ to: productLandingPath(product) });
  const handleHomeClick = () => goToProduct('home');

  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const { theme, setTheme } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');

  return (
    <AppShell>
      <AppShellHeader>
        <TopHeader>
          <TopHeaderLogo href='/'>
            <WallarmLogo />
          </TopHeaderLogo>
          <TopHeaderActions>
            <HeaderActions />
          </TopHeaderActions>
        </TopHeader>
      </AppShellHeader>

      <AppShellRail>
        <NavRail mode={railMode}>
          <NavRailBody>
            <NavRailItem
              icon={Home}
              label='Home'
              shortcut={['G', 'H']}
              active={activeProduct === 'home'}
              onClick={handleHomeClick}
            />
            <NavRailSeparator />
            <ProductNavItems activeProduct={activeProduct} onSelectProduct={goToProduct} />
          </NavRailBody>
          <NavRailFooterContent
            activeProduct={activeProduct}
            onSelectProduct={goToProduct}
            sidebarMode={sidebarMode}
            onSidebarModeChange={setSidebarMode}
            theme={theme}
            onThemeChange={setTheme}
          />
        </NavRail>
      </AppShellRail>

      <AppShellRemote>
        <Outlet />
      </AppShellRemote>
    </AppShell>
  );
};

/**
 * One product remote. The router owns the URL: `RemoteShell` gets the router's pathname
 * through `pathname` and hands its own navigations back through `onNavigate`. The router
 * has no `basepath`, so both sides use the full pathname (`/edge/...`).
 */
const RouterProductRemote: FC = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const { product } = useParams({ strict: false });
  const entry = PRODUCT_CONFIGS[product as Exclude<Product, 'home'>];
  const handleNavigate = (to: string) => navigate({ to });

  if (!entry) return <HomeContent />;

  return (
    <RemoteShell
      // A product is its own remote: remount so no drill state carries over.
      key={product}
      config={entry.config}
      basePath={`/${product}`}
      pathname={pathname}
      onNavigate={handleNavigate}
    >
      <RemoteShellPanel resizable />
      <RemoteShellBreadcrumb />
      <RemoteShellContent>
        <Outlet />
      </RemoteShellContent>
    </RemoteShell>
  );
};

const ROUTER_PAGE_LINKS = [
  { to: '/edge/data-planes/production/services', label: 'Edge → Production → Services' },
  {
    to: '/edge/data-planes/staging/nodes/node-2/metrics',
    label: 'Edge → Staging → Node 2 → Metrics',
  },
  { to: '/settings', label: 'Settings (another product)' },
];

/** A routed page. Its router links bypass the shell — the panel and breadcrumbs still follow. */
const RouterProductPage: FC = () => {
  const { breadcrumbSegments } = useRemoteShellContext();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const title = breadcrumbSegments[breadcrumbSegments.length - 1]?.label ?? '';

  return (
    <Page title={title} fixedHeight>
      <PageHeader>
        <PageTitle>{title}</PageTitle>
      </PageHeader>
      <PageContent>
        <div className='flex flex-col gap-12'>
          <Text size='sm' color='secondary'>
            Router pathname: <code>{pathname}</code>
          </Text>
          <ul className='flex flex-col gap-4'>
            {ROUTER_PAGE_LINKS.map(link => (
              <li key={link.to}>
                <Link asChild>
                  <RouterLink to={link.to}>{link.label}</RouterLink>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </PageContent>
    </Page>
  );
};

const createShellRouter = () => {
  const rootRoute = createRootRoute({ component: RouterRootLayout });
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: 'home',
    component: HomeContent,
  });
  const productRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '$product',
    component: RouterProductRemote,
  });
  const productIndexRoute = createRoute({
    getParentRoute: () => productRoute,
    path: '/',
    component: RouterProductPage,
  });
  const productPageRoute = createRoute({
    getParentRoute: () => productRoute,
    path: '$',
    component: RouterProductPage,
  });

  return createRouter({
    routeTree: rootRoute.addChildren([
      homeRoute,
      productRoute.addChildren([productIndexRoute, productPageRoute]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/edge/overview'] }),
  });
};

const DsRouterRootLayout: FC = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const activeProduct = dsDeriveProduct(pathname);
  const goToProduct = (product: DsProduct) => navigate({ to: dsProductLandingPath(product) });
  const handleHomeClick = () => goToProduct('home');

  const [sidebarMode, setSidebarMode] = useState<DsSidebarMode>('adaptive');
  const { theme, setTheme } = DS.useTheme();
  const railMode = dsRailModeFor(sidebarMode, activeProduct === 'home');

  return (
    <DS.AppShell>
      <DS.AppShellHeader>
        <DS.TopHeader>
          <DS.TopHeaderLogo href='/'>
            <DsWallarmLogo />
          </DS.TopHeaderLogo>
          <DS.TopHeaderActions>
            <DsHeaderActions />
          </DS.TopHeaderActions>
        </DS.TopHeader>
      </DS.AppShellHeader>

      <DS.AppShellRail>
        <DS.NavRail mode={railMode}>
          <DS.NavRailBody>
            <DS.NavRailItem
              icon={Home}
              label='Home'
              shortcut={['G', 'H']}
              active={activeProduct === 'home'}
              onClick={handleHomeClick}
            />
            <DS.NavRailSeparator />
            <DsProductNavItems activeProduct={activeProduct} onSelectProduct={goToProduct} />
          </DS.NavRailBody>
          <DsNavRailFooterContent
            activeProduct={activeProduct}
            onSelectProduct={goToProduct}
            sidebarMode={sidebarMode}
            onSidebarModeChange={setSidebarMode}
            theme={theme}
            onThemeChange={setTheme}
          />
        </DS.NavRail>
      </DS.AppShellRail>

      <DS.AppShellRemote>
        <Outlet />
      </DS.AppShellRemote>
    </DS.AppShell>
  );
};

const DsRouterProductRemote: FC = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const { product } = useParams({ strict: false });
  const entry = DS_PRODUCT_CONFIGS[product as Exclude<DsProduct, 'home'>];
  const handleNavigate = (to: string) => navigate({ to });

  if (!entry) return <DsHomeContent />;

  return (
    <DS.RemoteShell
      // A product is its own remote: remount so no drill state carries over.
      key={product}
      config={entry.config}
      basePath={`/${product}`}
      pathname={pathname}
      onNavigate={handleNavigate}
    >
      <DS.RemoteShellPanel resizable />
      <DS.RemoteShellBreadcrumb />
      <DS.RemoteShellContent>
        <Outlet />
      </DS.RemoteShellContent>
    </DS.RemoteShell>
  );
};

const DsRouterProductPage: FC = () => {
  const { breadcrumbSegments } = DS.useRemoteShellContext();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const title = breadcrumbSegments[breadcrumbSegments.length - 1]?.label ?? '';

  return (
    <DS.Page title={title} fixedHeight>
      <DS.PageHeader>
        <DS.PageTitle>{title}</DS.PageTitle>
      </DS.PageHeader>
      <DS.PageContent>
        <div className='flex flex-col gap-12'>
          <DS.Text size='sm' color='secondary'>
            Router pathname: <code>{pathname}</code>
          </DS.Text>
          <ul className='flex flex-col gap-4'>
            {ROUTER_PAGE_LINKS.map(link => (
              <li key={link.to}>
                <DS.Link asChild>
                  <RouterLink to={link.to}>{link.label}</RouterLink>
                </DS.Link>
              </li>
            ))}
          </ul>
        </div>
      </DS.PageContent>
    </DS.Page>
  );
};

const dsCreateShellRouter = () => {
  const rootRoute = createRootRoute({ component: DsRouterRootLayout });
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: 'home',
    component: DsHomeContent,
  });
  const productRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '$product',
    component: DsRouterProductRemote,
  });
  const productIndexRoute = createRoute({
    getParentRoute: () => productRoute,
    path: '/',
    component: DsRouterProductPage,
  });
  const productPageRoute = createRoute({
    getParentRoute: () => productRoute,
    path: '$',
    component: DsRouterProductPage,
  });

  return createRouter({
    routeTree: rootRoute.addChildren([
      homeRoute,
      productRoute.addChildren([productIndexRoute, productPageRoute]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/edge/overview'] }),
  });
};

/**
 * `AppShell` and a `RemoteShell` per product on one TanStack Router: the root route is
 * the shell (rail → `navigate`, `AppShellRemote` → `<Outlet />`), `/$product` is the
 * remote (`RemoteShell` with `pathname` + `onNavigate`, content → `<Outlet />`), and
 * `/$product/$` is the page. Every way of moving — the rail, the nav panel, the
 * breadcrumbs, links in the page — goes through the router, and the active items follow.
 */
export const WithTanStackRouter: StoryFn<AppShellProps> = () => {
  const [router] = useState(createShellRouter);
  // DS: WithTanStackRouter (from components/AppShell/AppShell.stories.tsx)
  const [dsRouter] = useState(dsCreateShellRouter);

  return side(<RouterProvider router={router} />, <RouterProvider router={dsRouter} />);
};
