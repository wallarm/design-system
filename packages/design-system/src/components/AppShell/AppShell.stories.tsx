import { type FC, Fragment, useEffect, useRef, useState } from 'react';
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
import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  Activity,
  Book,
  Building,
  ChevronUpDown,
  CircleDashed,
  CircleHelp,
  History,
  Home,
  LifeBuoy,
  LogOut,
  NotebookText,
  PanelLeftDashed,
  PencilRuler,
  Plus,
  Settings,
  SquareArrowOutUpRight,
  UserRound,
  X,
} from '../../icons';
import { cn } from '../../utils/cn';
import { AgentGlyph } from '../AgentGlyph';
import { AnimatedBackground } from '../AnimatedBackground';
import {
  Avatar,
  AvatarContent,
  AvatarDescription,
  AvatarFallback,
  AvatarImage,
  AvatarName,
} from '../Avatar';
import { Button } from '../Button';
import { ChatTrigger } from '../Chat';
import { Code } from '../Code';
import {
  Command,
  CommandBody,
  CommandContent,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandTrigger,
} from '../Command';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemContent,
  DropdownMenuItemIcon,
  DropdownMenuItemText,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuTriggerItem,
} from '../DropdownMenu';
import { EmptyState, EmptyStateDescription, EmptyStateMessage } from '../EmptyState';
import { Input } from '../Input';
import { Kbd } from '../Kbd';
import { Link } from '../Link';
import {
  NavRail,
  NavRailBody,
  NavRailFooter,
  NavRailItem,
  NavRailSeparator,
  NavRailSkeleton,
} from '../NavRail';
import {
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterContent,
  NotificationCenterHeader,
  NotificationCenterHeaderAction,
  NotificationCenterHeaderActions,
  NotificationCenterItem,
  NotificationCenterItemDescription,
  NotificationCenterItemTime,
  NotificationCenterItemTitle,
  NotificationCenterList,
  NotificationCenterSkeleton,
  NotificationCenterTabs,
  NotificationCenterTabsList,
  NotificationCenterTitle,
  NotificationCenterTrigger,
} from '../NotificationCenter';
import { NumericBadge } from '../NumericBadge';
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
import { TabsContent, TabsTrigger } from '../Tabs';
import { Text } from '../Text';
import { type FrameStyle, type Theme, useTheme } from '../ThemeProvider';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { TopHeader, TopHeaderActions, TopHeaderLogo, TopHeaderSeparator } from '../TopHeader';
import {
  type ChatAssistantMessage,
  type ChatFeedback,
  type ChatToolPermission,
  WallyAssistant,
} from '../WallyAssistant';
import { CONVERSATION, useMockWally } from '../WallyAssistant/mocks';
import { AppShell, type AppShellProps } from './AppShell';
import { AppShellAside } from './AppShellAside';
import { AppShellHeader } from './AppShellHeader';
import { AppShellRail } from './AppShellRail';
import { AppShellRemote } from './AppShellRemote';
import {
  deriveProduct,
  HomeContent,
  PRODUCT_CONFIGS,
  type Product,
  productLandingPath,
  railModeFor,
  type SidebarMode,
  StoryRouter,
  WallarmLogo,
} from './story-content';

const DESCRIPTION = [
  'The platform’s outermost frame — global top bar, product rail, and the content surface products mount into, with an optional `AppShellAside` panel docked to its right. There is exactly one, at the app root, and it persists while the content swaps.',
  'Do not wrap a page in it: a single product screen renders `RemoteShell` and its own content, blind to the shell. In-product navigation is `RemoteShell`, configured with a `NavConfig`, and laying out a page’s insides is `Stack` and `Flex`.',
  'The gray surround — header bar plus rail, everything that is not the canvas — is the **Frame**. It carries **Ambient**, a faint still layer of soft blooms, grain and a dot cluster pooled bottom-left, painted under everything. Ambient is on by default; `ambient={false}` leaves the flat Frame fill.',
  'The Frame comes in two styles, **Neutral** and **Branded**: a user preference next to light/dark, set with `useTheme().setFrameStyle` (from `ThemeProvider`) and written on `<html>` so every micro-frontend follows it. Branded warms the Frame and turns active navigation to the brand colour; try it from the account item → Appearance.',
].join(' ');

const meta = {
  title: 'Navigation/AppShell',
  component: AppShell,
  subcomponents: {
    AppShellHeader,
    AppShellRail,
    AppShellRemote,
    AppShellAside,
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: DESCRIPTION,
      },
    },
  },
  args: {
    ambient: true,
  },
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

const USER_NAME = 'Meow Meow';
const USER_EMAIL = 'meow@meow.com';

const THEMES: Theme[] = ['light', 'dark'];
const THEME_LABELS: Record<Theme, string> = { light: 'Light', dark: 'Dark' };

const FRAME_STYLES: FrameStyle[] = ['neutral', 'branded'];
const FRAME_STYLE_LABELS: Record<FrameStyle, string> = { neutral: 'Neutral', branded: 'Branded' };
// The swatch in front of each Frame style option, as in Figma.
const FRAME_STYLE_SWATCH: Record<FrameStyle, string> = {
  neutral: 'bg-icon-secondary',
  branded: 'bg-icon-brand',
};

// Adaptive on its own, then the two pinned widths, then compact.
const SIDEBAR_MODE_GROUPS: SidebarMode[][] = [['adaptive'], ['expanded', 'collapsed'], ['compact']];
const SIDEBAR_MODES = SIDEBAR_MODE_GROUPS.flat();
const SIDEBAR_MODE_LABELS: Record<SidebarMode, string> = {
  adaptive: 'Adaptive',
  expanded: 'Always expanded',
  collapsed: 'Always collapsed',
  compact: 'Compact',
};

const RECENT_SEARCHES = [
  { page: 'Attacks', product: 'Cloud WAF', date: '2 hours ago', href: '/attacks' },
  { page: 'Rules', product: 'Cloud WAF', date: '5 hours ago', href: '/rules' },
  {
    page: 'Endpoints',
    product: 'US East',
    dataPlane: true,
    productExtra: 'API Discovery',
    date: 'Yesterday',
    href: '/endpoints',
  },
  { page: 'Dashboards', product: 'Cloud WAF', date: '2 days ago', href: '/dashboards' },
  { page: 'Triggers', product: 'Cloud WAF', date: '3 days ago', href: '/triggers' },
];

const JUMP_TO = [
  { name: 'Cloud WAF', href: '/cloud-waf' },
  { name: 'API Discovery', href: '/api-discovery' },
];

const filterRecentSearches = (query: string) => {
  if (!query) return RECENT_SEARCHES;
  return RECENT_SEARCHES.filter(item => {
    const text = `${item.page} ${item.product} ${item.productExtra ?? ''}`.toLowerCase();
    return text.includes(query);
  });
};

const filterJumpTo = (query: string) => {
  if (!query) return JUMP_TO;
  return JUMP_TO.filter(item => item.name.toLowerCase().includes(query));
};

// biome-ignore lint/suspicious/noEmptyBlockStatements: the search results lead nowhere in the story
const selectSearchItem = () => {};

const MINUTE = 60_000;
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * MINUTE);

const NEW_NOTIFICATIONS = [
  {
    id: 'attack',
    title: 'New attack detected on api.example.com',
    description: '214 SQL injection attempts from 12 IPs in the last 10 minutes.',
    createdAt: minutesAgo(3),
  },
  {
    id: 'node',
    title: 'Node wallarm-node-3 is offline',
    description: 'No heartbeat for 15 minutes. Traffic fails over to wallarm-node-1.',
    createdAt: minutesAgo(22),
  },
];

const READ_NOTIFICATIONS = [
  {
    id: 'report',
    title: 'Weekly API discovery report is ready',
    description: '38 new endpoints this week, 5 of them handling sensitive data.',
    createdAt: minutesAgo(60 * 24 * 7),
  },
];

const NOTIFICATION_TABS = [
  { value: 'new', items: NEW_NOTIFICATIONS },
  { value: 'read', items: READ_NOTIFICATIONS },
];

const openDocumentation = () => window.open('https://docs.wallarm.com/', '_blank');
const openServiceStatus = () => window.open('https://status.wallarm.com/', '_blank');
const openSupport = () => window.open('mailto:support@wallarm.com');
const openBlog = () => window.open('https://lab.wallarm.com', '_blank');
const openPlayground = () => window.open('https://playground.wallarm.com', '_blank');

const RECENT_PAGES = [
  { pageName: 'WAF Rules', productName: 'Edge' },
  { pageName: 'API Sessions', dataPlane: 'US Cloud', productName: 'Edge' },
  { pageName: 'Prompt Inspector', productName: 'AI Hypervisor' },
  { pageName: 'Scanner Results', dataPlane: 'EU Cloud', productName: 'Security Testing' },
  { pageName: 'Asset Inventory', productName: 'Infra Discovery' },
  { pageName: 'Pupu', productName: 'Edge' },
  { pageName: 'Pupupu', dataPlane: 'US Cloud', productName: 'Edge' },
  { pageName: 'PuPuPuuu', productName: 'AI Hypervisor' },
  { pageName: 'MeowMeow', dataPlane: 'EU Cloud', productName: 'Security Testing' },
  { pageName: '...', productName: '....' },
];

/** A placeholder page titled after the breadcrumbs: `useRemoteShellContext` only works inside `RemoteShell`. */
const RemotePage: FC = () => {
  const { breadcrumbSegments } = useRemoteShellContext();
  const pageTitle = breadcrumbSegments[breadcrumbSegments.length - 1]?.label ?? '';
  const fullPath = breadcrumbSegments.map(s => s.label).join(' / ');

  return (
    <Page title={pageTitle} fixedHeight>
      <PageHeader>
        <PageTitle>{pageTitle}</PageTitle>
      </PageHeader>
      <PageContent>
        <p className='text-sm text-text-secondary'>Placeholder page for {fullPath}.</p>
      </PageContent>
    </Page>
  );
};

// Story-only harness: each story render gets its own TanStack Router on a memory history,
// so the story body can use the router hooks a host shell uses.
const withStoryRouter: Decorator = Story => (
  <StoryRouter>
    <Story />
  </StoryRouter>
);

/** The three regions composed once — `AppShellHeader`, `AppShellRail`, `AppShellRemote` — with the content surface being the only part that scrolls. Pick a product in the rail to drill into it, and the account item at the bottom for appearance and sidebar mode. */
export const Basic: StoryFn<AppShellProps> = ({ ambient }) => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const activeProduct = deriveProduct(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const { theme, setTheme, frameStyle, setFrameStyle } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');
  const lowerQuery = query.toLowerCase();
  const recentResults = filterRecentSearches(lowerQuery);
  const jumpToResults = filterJumpTo(lowerQuery);
  const hasSearchResults = recentResults.length > 0 || jumpToResults.length > 0 || !lowerQuery;

  const goToProduct = (product: Product) => navigate({ to: productLandingPath(product) });
  const handleHomeClick = () => goToProduct('home');
  const handleEdgeClick = () => goToProduct('edge');
  const handleAiHypervisorClick = () => goToProduct('ai-hypervisor');
  const handleInfraDiscoveryClick = () => goToProduct('infra-discovery');
  const handleSecurityTestingClick = () => goToProduct('security-testing');
  const handleSettingsClick = () => goToProduct('settings');
  const handleRemoteNavigate = (to: string) => navigate({ to });
  const handleSearchOpenChange = (nextOpen: boolean) => {
    setSearchOpen(nextOpen);
    if (!nextOpen) setQuery('');
  };
  const handleThemeChange = ({ value }: { value: string }) => {
    const next = THEMES.find(t => t === value);
    if (next) setTheme(next);
  };
  const handleFrameStyleChange = ({ value }: { value: string }) => {
    const next = FRAME_STYLES.find(style => style === value);
    if (next) setFrameStyle(next);
  };
  const handleSidebarModeChange = ({ value }: { value: string }) => {
    const next = SIDEBAR_MODES.find(mode => mode === value);
    if (next) setSidebarMode(next);
  };

  return (
    <AppShell ambient={ambient} data-testid='app-shell'>
      <AppShellHeader>
        <TopHeader>
          <TopHeaderLogo href='/'>
            <WallarmLogo />
          </TopHeaderLogo>

          <TopHeaderActions>
            <Command
              open={searchOpen}
              onOpenChange={handleSearchOpenChange}
              onQueryChange={setQuery}
            >
              <CommandTrigger asChild>
                <Button
                  variant='ghost'
                  size='small'
                  color='neutral'
                  className='p-4 gap-6 rounded-6'
                  data-slot='top-header-search'
                >
                  <Code size='s' color='secondary'>
                    Search Wallarm
                  </Code>
                  <Kbd size='xsmall'>⌘ K</Kbd>
                </Button>
              </CommandTrigger>

              <CommandContent>
                <CommandInput placeholder='Search products, features, and more...' />

                {lowerQuery && !hasSearchResults && (
                  <CommandEmpty>
                    <EmptyState type='no-results' className='pb-8'>
                      <EmptyStateMessage>
                        <EmptyStateDescription>No results</EmptyStateDescription>
                      </EmptyStateMessage>
                    </EmptyState>
                  </CommandEmpty>
                )}

                <CommandBody>
                  <CommandGroup>
                    <CommandGroupLabel>
                      <Text size='xs' color='secondary' weight='medium'>
                        Quick actions
                      </Text>
                    </CommandGroupLabel>
                    <CommandItem onSelect={selectSearchItem}>
                      <AgentGlyph agent='wally' size={20} />
                      <Text size='sm'>Ask Wally</Text>
                    </CommandItem>

                    {!lowerQuery && (
                      <>
                        <CommandItem onSelect={selectSearchItem}>
                          <Building className='text-text-secondary !icon-md' />
                          <Text size='sm'>Switch tenant</Text>
                        </CommandItem>

                        <CommandItem onSelect={selectSearchItem}>
                          <Plus className='text-text-secondary !icon-md' />
                          <Text size='sm'>Create...</Text>
                        </CommandItem>
                      </>
                    )}
                  </CommandGroup>

                  {recentResults.length > 0 && (
                    <CommandGroup>
                      <CommandGroupLabel>
                        <Text size='xs' color='secondary' weight='medium'>
                          Recent
                        </Text>
                      </CommandGroupLabel>
                      {recentResults.map(item => (
                        <CommandItem
                          key={`${item.page}-${item.product}`}
                          onSelect={selectSearchItem}
                        >
                          <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                          <Text size='sm' grow truncate>
                            {item.page}
                            <Text size='sm' color='secondary' inline>
                              {' '}
                              —{' '}
                              {item.dataPlane
                                ? `${item.productExtra} · ${item.product}`
                                : item.product}
                            </Text>
                          </Text>
                          <span className='shrink-0'>
                            <Text size='xs' color='secondary'>
                              {item.date}
                            </Text>
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}

                  {jumpToResults.length > 0 && (
                    <CommandGroup>
                      <CommandGroupLabel>
                        <Text size='xs' color='secondary' weight='medium'>
                          Jump to
                        </Text>
                      </CommandGroupLabel>
                      {jumpToResults.map(item => (
                        <CommandItem key={item.href} onSelect={selectSearchItem}>
                          <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                          <Text size='sm'>{item.name}</Text>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandBody>

                <CommandFooter />
              </CommandContent>
            </Command>

            <TopHeaderSeparator />

            <Button variant='ghost' size='small' color='neutral' className='py-4 rounded-6'>
              <Text size='xs' weight='medium'>
                Tenant Name
              </Text>
              <span className='text-text-tertiary mx-[-2px]'>•</span>
              <Code size='s' color='secondary'>
                12345
              </Code>
              <ChevronUpDown className='!icon-sm' />
            </Button>

            <NotificationCenter data-testid='notifications'>
              <NotificationCenterTrigger count={NEW_NOTIFICATIONS.length} />
              <NotificationCenterContent>
                <NotificationCenterHeader>
                  <NotificationCenterTitle />
                  <NotificationCenterHeaderActions>
                    <NotificationCenterHeaderAction>
                      Mark all as read
                    </NotificationCenterHeaderAction>
                    <NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                      <a href='#notification-settings'>
                        <Settings />
                      </a>
                    </NotificationCenterHeaderAction>
                  </NotificationCenterHeaderActions>
                </NotificationCenterHeader>
                <NotificationCenterTabs defaultValue='new'>
                  <NotificationCenterTabsList>
                    <TabsTrigger value='new'>
                      New <NumericBadge size='small'>{NEW_NOTIFICATIONS.length}</NumericBadge>
                    </TabsTrigger>
                    <TabsTrigger value='read'>Read</TabsTrigger>
                  </NotificationCenterTabsList>
                  {NOTIFICATION_TABS.map(tab => (
                    <TabsContent key={tab.value} value={tab.value}>
                      <NotificationCenterBody>
                        <NotificationCenterList>
                          {tab.items.map(item => (
                            <NotificationCenterItem key={item.id} unread={tab.value === 'new'}>
                              <NotificationCenterItemTitle>
                                {item.title}
                              </NotificationCenterItemTitle>
                              <NotificationCenterItemTime value={item.createdAt} />
                              <NotificationCenterItemDescription>
                                {item.description}
                              </NotificationCenterItemDescription>
                            </NotificationCenterItem>
                          ))}
                        </NotificationCenterList>
                      </NotificationCenterBody>
                    </TabsContent>
                  ))}
                </NotificationCenterTabs>
              </NotificationCenterContent>
            </NotificationCenter>

            <DropdownMenu positioning={{ placement: 'bottom-end', gutter: 4 }}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className='inline-flex'>
                    <DropdownMenuTrigger asChild>
                      <Button variant='ghost' size='small' color='neutral' aria-label='Quick Help'>
                        <CircleHelp />
                      </Button>
                    </DropdownMenuTrigger>
                  </span>
                </TooltipTrigger>
                <TooltipContent>Quick help</TooltipContent>
              </Tooltip>

              <DropdownMenuContent className='w-320'>
                <DropdownMenuItem onSelect={openDocumentation}>
                  <DropdownMenuItemIcon>
                    <Book />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Documentation</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Setup, deployment, and how-tos
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openServiceStatus}>
                  <DropdownMenuItemIcon>
                    <Activity />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Service status</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Live uptime and alerts
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openSupport}>
                  <DropdownMenuItemIcon>
                    <LifeBuoy />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Support</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Talk to our team
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openBlog}>
                  <DropdownMenuItemIcon>
                    <NotebookText />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Blog</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Security news and updates
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem onSelect={openPlayground}>
                  <DropdownMenuItemIcon>
                    <SquareArrowOutUpRight />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Wallarm Playground</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Try the platform without any setup
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
            <DropdownMenu positioning={{ placement: 'right-start', gutter: 8 }}>
              <DropdownMenuTrigger>
                <NavRailItem icon={History} label='Recent' />
              </DropdownMenuTrigger>

              <DropdownMenuContent className='w-304 h-290 overscroll-none'>
                <DropdownMenuLabel className='sticky top-0 z-10 bg-bg-surface-2'>
                  Recent
                </DropdownMenuLabel>

                {RECENT_PAGES.map(item => (
                  <DropdownMenuItem key={`${item.pageName}-${item.productName}`}>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>{item.pageName}</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {item.dataPlane
                          ? `${item.dataPlane} \u00b7 ${item.productName}`
                          : item.productName}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <NavRailSeparator />

            <NavRailItem
              icon={CircleDashed}
              label='Edge'
              shortcut={['G', 'E']}
              active={activeProduct === 'edge'}
              onClick={handleEdgeClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='AI Hypervisor'
              shortcut={['G', 'A']}
              active={activeProduct === 'ai-hypervisor'}
              onClick={handleAiHypervisorClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='Infra Discovery'
              shortcut={['G', 'I']}
              active={activeProduct === 'infra-discovery'}
              onClick={handleInfraDiscoveryClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='Security Testing'
              shortcut={['G', 'T']}
              active={activeProduct === 'security-testing'}
              onClick={handleSecurityTestingClick}
            />
          </NavRailBody>

          <NavRailFooter>
            <NavRailItem
              icon={Settings}
              label='Settings'
              shortcut={['G', 'S']}
              active={activeProduct === 'settings'}
              onClick={handleSettingsClick}
            />
            <DropdownMenu
              positioning={{ placement: 'right-end', gutter: 6, offset: { crossAxis: 12 } }}
            >
              <DropdownMenuTrigger>
                <NavRailItem icon={UserRound} label={USER_NAME} avatar />
              </DropdownMenuTrigger>
              <DropdownMenuContent className='w-256'>
                <div className='rounded-6 border border-border-primary-light bg-states-primary-hover px-8 py-8 mb-4'>
                  <Avatar size='md'>
                    <AvatarImage />
                    <AvatarFallback name={USER_NAME} />
                    <AvatarContent>
                      <AvatarName>{USER_NAME}</AvatarName>
                      <AvatarDescription>{USER_EMAIL}</AvatarDescription>
                    </AvatarContent>
                  </Avatar>
                </div>
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <Settings />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Profile settings</DropdownMenuItemText>
                </DropdownMenuItem>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PencilRuler />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Appearance</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {THEME_LABELS[theme]} and {FRAME_STYLE_LABELS[frameStyle].toLowerCase()}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-132'>
                    <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
                      {THEMES.map(t => (
                        <DropdownMenuRadioItem key={t} value={t}>
                          <DropdownMenuItemText>{THEME_LABELS[t]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup
                      value={frameStyle}
                      onValueChange={handleFrameStyleChange}
                    >
                      {FRAME_STYLES.map(style => (
                        <DropdownMenuRadioItem key={style} value={style}>
                          <DropdownMenuItemIcon>
                            <span className='flex size-16 items-center justify-center'>
                              <span
                                className={cn('size-8 rounded-full', FRAME_STYLE_SWATCH[style])}
                              />
                            </span>
                          </DropdownMenuItemIcon>
                          <DropdownMenuItemText>{FRAME_STYLE_LABELS[style]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PanelLeftDashed />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Sidebar mode</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {SIDEBAR_MODE_LABELS[sidebarMode]}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-200'>
                    <DropdownMenuRadioGroup
                      value={sidebarMode}
                      onValueChange={handleSidebarModeChange}
                    >
                      {SIDEBAR_MODE_GROUPS.map((group, index) => (
                        <Fragment key={group.join('-')}>
                          {index > 0 && <DropdownMenuSeparator />}
                          {group.map(mode => (
                            <DropdownMenuRadioItem key={mode} value={mode}>
                              <DropdownMenuItemText>
                                {SIDEBAR_MODE_LABELS[mode]}
                              </DropdownMenuItemText>
                            </DropdownMenuRadioItem>
                          ))}
                        </Fragment>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <LogOut />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Sign out</DropdownMenuItemText>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </NavRailFooter>
        </NavRail>
      </AppShellRail>

      <AppShellRemote>
        {activeProduct === 'home' ? (
          <HomeContent />
        ) : (
          // A product is its own remote: remount so none of its state carries over.
          <RemoteShell
            key={activeProduct}
            config={PRODUCT_CONFIGS[activeProduct].config}
            basePath={`/${activeProduct}`}
            pathname={pathname}
            onNavigate={handleRemoteNavigate}
          >
            <RemoteShellPanel resizable />
            <RemoteShellBreadcrumb />
            <RemoteShellContent>
              <RemotePage />
            </RemoteShellContent>
          </RemoteShell>
        )}
      </AppShellRemote>
    </AppShell>
  );
};
Basic.decorators = [withStoryRouter];

/** How the shell looks while the platform loads. The header actions and the product rail hold skeletons that sit exactly where the real items land, so nothing jumps when they arrive. Turn `loading` off in Controls to watch the swap. Opening a product also shows its own panel and content loading. */
export const Loading: StoryFn<AppShellProps & { loading: boolean }> = ({ ambient, loading }) => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const activeProduct = deriveProduct(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const { theme, setTheme, frameStyle, setFrameStyle } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');
  const lowerQuery = query.toLowerCase();
  const recentResults = filterRecentSearches(lowerQuery);
  const jumpToResults = filterJumpTo(lowerQuery);
  const hasSearchResults = recentResults.length > 0 || jumpToResults.length > 0 || !lowerQuery;

  // Each product's remote loads for 2s when it opens, to show the panel and content skeletons.
  const [loadedProduct, setLoadedProduct] = useState<Product>();
  // Opening another product starts its load over, however the reader got there.
  const [loadingProduct, setLoadingProduct] = useState(activeProduct);
  if (loadingProduct !== activeProduct) {
    setLoadingProduct(activeProduct);
    setLoadedProduct(undefined);
  }
  useEffect(() => {
    const timer = setTimeout(() => setLoadedProduct(activeProduct), 2000);
    return () => clearTimeout(timer);
  }, [activeProduct]);

  const goToProduct = (product: Product) => navigate({ to: productLandingPath(product) });
  const handleHomeClick = () => goToProduct('home');
  const handleEdgeClick = () => goToProduct('edge');
  const handleAiHypervisorClick = () => goToProduct('ai-hypervisor');
  const handleInfraDiscoveryClick = () => goToProduct('infra-discovery');
  const handleSecurityTestingClick = () => goToProduct('security-testing');
  const handleSettingsClick = () => goToProduct('settings');
  const handleRemoteNavigate = (to: string) => navigate({ to });
  const handleSearchOpenChange = (nextOpen: boolean) => {
    setSearchOpen(nextOpen);
    if (!nextOpen) setQuery('');
  };
  const handleThemeChange = ({ value }: { value: string }) => {
    const next = THEMES.find(t => t === value);
    if (next) setTheme(next);
  };
  const handleFrameStyleChange = ({ value }: { value: string }) => {
    const next = FRAME_STYLES.find(style => style === value);
    if (next) setFrameStyle(next);
  };
  const handleSidebarModeChange = ({ value }: { value: string }) => {
    const next = SIDEBAR_MODES.find(mode => mode === value);
    if (next) setSidebarMode(next);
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

                <NotificationCenter data-testid='notifications'>
                  <NotificationCenterTrigger count={0} />
                  <NotificationCenterContent>
                    <NotificationCenterHeader>
                      <NotificationCenterTitle />
                      <NotificationCenterHeaderActions>
                        <NotificationCenterHeaderAction disabled>
                          Mark all as read
                        </NotificationCenterHeaderAction>
                        <NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                          <a href='#notification-settings'>
                            <Settings />
                          </a>
                        </NotificationCenterHeaderAction>
                      </NotificationCenterHeaderActions>
                    </NotificationCenterHeader>
                    <NotificationCenterBody>
                      <NotificationCenterSkeleton />
                    </NotificationCenterBody>
                  </NotificationCenterContent>
                </NotificationCenter>

                <DropdownMenu positioning={{ placement: 'bottom-end', gutter: 4 }}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className='inline-flex'>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant='ghost'
                            size='small'
                            color='neutral'
                            aria-label='Quick Help'
                          >
                            <CircleHelp />
                          </Button>
                        </DropdownMenuTrigger>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>Quick help</TooltipContent>
                  </Tooltip>

                  <DropdownMenuContent className='w-320'>
                    <DropdownMenuItem onSelect={openDocumentation}>
                      <DropdownMenuItemIcon>
                        <Book />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Documentation</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Setup, deployment, and how-tos
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>

                    <DropdownMenuItem onSelect={openServiceStatus}>
                      <DropdownMenuItemIcon>
                        <Activity />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Service status</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Live uptime and alerts
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>

                    <DropdownMenuItem onSelect={openSupport}>
                      <DropdownMenuItemIcon>
                        <LifeBuoy />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Support</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Talk to our team
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>

                    <DropdownMenuItem onSelect={openBlog}>
                      <DropdownMenuItemIcon>
                        <NotebookText />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Blog</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Security news and updates
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem onSelect={openPlayground}>
                      <DropdownMenuItemIcon>
                        <SquareArrowOutUpRight />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Wallarm Playground</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Try the platform without any setup
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Command
                  open={searchOpen}
                  onOpenChange={handleSearchOpenChange}
                  onQueryChange={setQuery}
                >
                  <CommandTrigger asChild>
                    <Button
                      variant='ghost'
                      size='small'
                      color='neutral'
                      className='p-4 gap-6 rounded-6'
                      data-slot='top-header-search'
                    >
                      <Code size='s' color='secondary'>
                        Search Wallarm
                      </Code>
                      <Kbd size='xsmall'>⌘ K</Kbd>
                    </Button>
                  </CommandTrigger>

                  <CommandContent>
                    <CommandInput placeholder='Search products, features, and more...' />

                    {lowerQuery && !hasSearchResults && (
                      <CommandEmpty>
                        <EmptyState type='no-results' className='pb-8'>
                          <EmptyStateMessage>
                            <EmptyStateDescription>No results</EmptyStateDescription>
                          </EmptyStateMessage>
                        </EmptyState>
                      </CommandEmpty>
                    )}

                    <CommandBody>
                      <CommandGroup>
                        <CommandGroupLabel>
                          <Text size='xs' color='secondary' weight='medium'>
                            Quick actions
                          </Text>
                        </CommandGroupLabel>
                        <CommandItem onSelect={selectSearchItem}>
                          <AgentGlyph agent='wally' size={20} />
                          <Text size='sm'>Ask Wally</Text>
                        </CommandItem>

                        {!lowerQuery && (
                          <>
                            <CommandItem onSelect={selectSearchItem}>
                              <Building className='text-text-secondary !icon-md' />
                              <Text size='sm'>Switch tenant</Text>
                            </CommandItem>

                            <CommandItem onSelect={selectSearchItem}>
                              <Plus className='text-text-secondary !icon-md' />
                              <Text size='sm'>Create...</Text>
                            </CommandItem>
                          </>
                        )}
                      </CommandGroup>

                      {recentResults.length > 0 && (
                        <CommandGroup>
                          <CommandGroupLabel>
                            <Text size='xs' color='secondary' weight='medium'>
                              Recent
                            </Text>
                          </CommandGroupLabel>
                          {recentResults.map(item => (
                            <CommandItem
                              key={`${item.page}-${item.product}`}
                              onSelect={selectSearchItem}
                            >
                              <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                              <Text size='sm' grow truncate>
                                {item.page}
                                <Text size='sm' color='secondary' inline>
                                  {' '}
                                  —{' '}
                                  {item.dataPlane
                                    ? `${item.productExtra} · ${item.product}`
                                    : item.product}
                                </Text>
                              </Text>
                              <span className='shrink-0'>
                                <Text size='xs' color='secondary'>
                                  {item.date}
                                </Text>
                              </span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      )}

                      {jumpToResults.length > 0 && (
                        <CommandGroup>
                          <CommandGroupLabel>
                            <Text size='xs' color='secondary' weight='medium'>
                              Jump to
                            </Text>
                          </CommandGroupLabel>
                          {jumpToResults.map(item => (
                            <CommandItem key={item.href} onSelect={selectSearchItem}>
                              <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                              <Text size='sm'>{item.name}</Text>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      )}
                    </CommandBody>

                    <CommandFooter />
                  </CommandContent>
                </Command>

                <TopHeaderSeparator />

                <Button variant='ghost' size='small' color='neutral' className='py-4 rounded-6'>
                  <Text size='xs' weight='medium'>
                    Tenant Name
                  </Text>
                  <span className='text-text-tertiary mx-[-2px]'>•</span>
                  <Code size='s' color='secondary'>
                    12345
                  </Code>
                  <ChevronUpDown className='!icon-sm' />
                </Button>

                <NotificationCenter data-testid='notifications'>
                  <NotificationCenterTrigger count={NEW_NOTIFICATIONS.length} />
                  <NotificationCenterContent>
                    <NotificationCenterHeader>
                      <NotificationCenterTitle />
                      <NotificationCenterHeaderActions>
                        <NotificationCenterHeaderAction>
                          Mark all as read
                        </NotificationCenterHeaderAction>
                        <NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                          <a href='#notification-settings'>
                            <Settings />
                          </a>
                        </NotificationCenterHeaderAction>
                      </NotificationCenterHeaderActions>
                    </NotificationCenterHeader>
                    <NotificationCenterTabs defaultValue='new'>
                      <NotificationCenterTabsList>
                        <TabsTrigger value='new'>
                          New <NumericBadge size='small'>{NEW_NOTIFICATIONS.length}</NumericBadge>
                        </TabsTrigger>
                        <TabsTrigger value='read'>Read</TabsTrigger>
                      </NotificationCenterTabsList>
                      {NOTIFICATION_TABS.map(tab => (
                        <TabsContent key={tab.value} value={tab.value}>
                          <NotificationCenterBody>
                            <NotificationCenterList>
                              {tab.items.map(item => (
                                <NotificationCenterItem key={item.id} unread={tab.value === 'new'}>
                                  <NotificationCenterItemTitle>
                                    {item.title}
                                  </NotificationCenterItemTitle>
                                  <NotificationCenterItemTime value={item.createdAt} />
                                  <NotificationCenterItemDescription>
                                    {item.description}
                                  </NotificationCenterItemDescription>
                                </NotificationCenterItem>
                              ))}
                            </NotificationCenterList>
                          </NotificationCenterBody>
                        </TabsContent>
                      ))}
                    </NotificationCenterTabs>
                  </NotificationCenterContent>
                </NotificationCenter>

                <DropdownMenu positioning={{ placement: 'bottom-end', gutter: 4 }}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className='inline-flex'>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant='ghost'
                            size='small'
                            color='neutral'
                            aria-label='Quick Help'
                          >
                            <CircleHelp />
                          </Button>
                        </DropdownMenuTrigger>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>Quick help</TooltipContent>
                  </Tooltip>

                  <DropdownMenuContent className='w-320'>
                    <DropdownMenuItem onSelect={openDocumentation}>
                      <DropdownMenuItemIcon>
                        <Book />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Documentation</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Setup, deployment, and how-tos
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>

                    <DropdownMenuItem onSelect={openServiceStatus}>
                      <DropdownMenuItemIcon>
                        <Activity />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Service status</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Live uptime and alerts
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>

                    <DropdownMenuItem onSelect={openSupport}>
                      <DropdownMenuItemIcon>
                        <LifeBuoy />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Support</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Talk to our team
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>

                    <DropdownMenuItem onSelect={openBlog}>
                      <DropdownMenuItemIcon>
                        <NotebookText />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Blog</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Security news and updates
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem onSelect={openPlayground}>
                      <DropdownMenuItemIcon>
                        <SquareArrowOutUpRight />
                      </DropdownMenuItemIcon>

                      <DropdownMenuItemContent>
                        <DropdownMenuItemText>Wallarm Playground</DropdownMenuItemText>
                        <Text size='xs' color='secondary'>
                          Try the platform without any setup
                        </Text>
                      </DropdownMenuItemContent>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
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
            <DropdownMenu positioning={{ placement: 'right-start', gutter: 8 }}>
              <DropdownMenuTrigger>
                <NavRailItem icon={History} label='Recent' />
              </DropdownMenuTrigger>

              <DropdownMenuContent className='w-304 h-290 overscroll-none'>
                <DropdownMenuLabel className='sticky top-0 z-10 bg-bg-surface-2'>
                  Recent
                </DropdownMenuLabel>

                {RECENT_PAGES.map(item => (
                  <DropdownMenuItem key={`${item.pageName}-${item.productName}`}>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>{item.pageName}</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {item.dataPlane
                          ? `${item.dataPlane} \u00b7 ${item.productName}`
                          : item.productName}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <NavRailSeparator />

            {loading ? (
              <NavRailSkeleton />
            ) : (
              <>
                <NavRailItem
                  icon={CircleDashed}
                  label='Edge'
                  shortcut={['G', 'E']}
                  active={activeProduct === 'edge'}
                  onClick={handleEdgeClick}
                />
                <NavRailItem
                  icon={CircleDashed}
                  label='AI Hypervisor'
                  shortcut={['G', 'A']}
                  active={activeProduct === 'ai-hypervisor'}
                  onClick={handleAiHypervisorClick}
                />
                <NavRailItem
                  icon={CircleDashed}
                  label='Infra Discovery'
                  shortcut={['G', 'I']}
                  active={activeProduct === 'infra-discovery'}
                  onClick={handleInfraDiscoveryClick}
                />
                <NavRailItem
                  icon={CircleDashed}
                  label='Security Testing'
                  shortcut={['G', 'T']}
                  active={activeProduct === 'security-testing'}
                  onClick={handleSecurityTestingClick}
                />
              </>
            )}
          </NavRailBody>

          <NavRailFooter>
            <NavRailItem
              icon={Settings}
              label='Settings'
              shortcut={['G', 'S']}
              active={activeProduct === 'settings'}
              onClick={handleSettingsClick}
            />
            <DropdownMenu
              positioning={{ placement: 'right-end', gutter: 6, offset: { crossAxis: 12 } }}
            >
              <DropdownMenuTrigger>
                <NavRailItem icon={UserRound} label={USER_NAME} avatar />
              </DropdownMenuTrigger>
              <DropdownMenuContent className='w-256'>
                <div className='rounded-6 border border-border-primary-light bg-states-primary-hover px-8 py-8 mb-4'>
                  <Avatar size='md'>
                    <AvatarImage />
                    <AvatarFallback name={USER_NAME} />
                    <AvatarContent>
                      <AvatarName>{USER_NAME}</AvatarName>
                      <AvatarDescription>{USER_EMAIL}</AvatarDescription>
                    </AvatarContent>
                  </Avatar>
                </div>
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <Settings />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Profile settings</DropdownMenuItemText>
                </DropdownMenuItem>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PencilRuler />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Appearance</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {THEME_LABELS[theme]} and {FRAME_STYLE_LABELS[frameStyle].toLowerCase()}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-132'>
                    <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
                      {THEMES.map(t => (
                        <DropdownMenuRadioItem key={t} value={t}>
                          <DropdownMenuItemText>{THEME_LABELS[t]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup
                      value={frameStyle}
                      onValueChange={handleFrameStyleChange}
                    >
                      {FRAME_STYLES.map(style => (
                        <DropdownMenuRadioItem key={style} value={style}>
                          <DropdownMenuItemIcon>
                            <span className='flex size-16 items-center justify-center'>
                              <span
                                className={cn('size-8 rounded-full', FRAME_STYLE_SWATCH[style])}
                              />
                            </span>
                          </DropdownMenuItemIcon>
                          <DropdownMenuItemText>{FRAME_STYLE_LABELS[style]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PanelLeftDashed />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Sidebar mode</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {SIDEBAR_MODE_LABELS[sidebarMode]}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-200'>
                    <DropdownMenuRadioGroup
                      value={sidebarMode}
                      onValueChange={handleSidebarModeChange}
                    >
                      {SIDEBAR_MODE_GROUPS.map((group, index) => (
                        <Fragment key={group.join('-')}>
                          {index > 0 && <DropdownMenuSeparator />}
                          {group.map(mode => (
                            <DropdownMenuRadioItem key={mode} value={mode}>
                              <DropdownMenuItemText>
                                {SIDEBAR_MODE_LABELS[mode]}
                              </DropdownMenuItemText>
                            </DropdownMenuRadioItem>
                          ))}
                        </Fragment>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <LogOut />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Sign out</DropdownMenuItemText>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </NavRailFooter>
        </NavRail>
      </AppShellRail>

      <AppShellRemote>
        {activeProduct === 'home' ? (
          <HomeContent />
        ) : (
          // A product is its own remote: remount so none of its state carries over.
          <RemoteShell
            key={activeProduct}
            config={PRODUCT_CONFIGS[activeProduct].config}
            basePath={`/${activeProduct}`}
            pathname={pathname}
            onNavigate={handleRemoteNavigate}
          >
            {loadedProduct !== activeProduct ? (
              <>
                <RemoteShellPanel isLoading />
                <RemoteShellContent isLoading />
              </>
            ) : (
              <>
                <RemoteShellPanel resizable />
                <RemoteShellBreadcrumb />
                <RemoteShellContent>
                  <RemotePage />
                </RemoteShellContent>
              </>
            )}
          </RemoteShell>
        )}
      </AppShellRemote>
    </AppShell>
  );
};
Loading.decorators = [withStoryRouter];
Loading.args = { loading: true };
Loading.argTypes = {
  loading: {
    control: 'boolean',
    description: 'Show the header and rail skeletons instead of their items.',
  },
};

/** `AppShellAside` docks a panel right of the content surface — the real `WallyAssistant` here, driven by the `useMockWally` streaming mock and toggled from the header's `ChatTrigger` — that slides in as the canvas narrows, while closing widens the canvas back and hides the region without unmounting what is inside, so the conversation and text typed into the panel survive a close and reopen. */
export const WithAside: StoryFn<AppShellProps> = ({ ambient }) => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const activeProduct = deriveProduct(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const [asideOpen, setAsideOpen] = useState(true);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { theme, setTheme, frameStyle, setFrameStyle } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');
  const lowerQuery = query.toLowerCase();
  const recentResults = filterRecentSearches(lowerQuery);
  const jumpToResults = filterJumpTo(lowerQuery);
  const hasSearchResults = recentResults.length > 0 || jumpToResults.length > 0 || !lowerQuery;
  const wally = useMockWally({ initial: CONVERSATION });
  const [feedback, setFeedback] = useState<Record<string, ChatFeedback | null>>({});
  const [permissions, setPermissions] = useState(CONVERSATION.permissions);
  const goToProduct = (product: Product) => navigate({ to: productLandingPath(product) });
  const handleHomeClick = () => goToProduct('home');
  const handleEdgeClick = () => goToProduct('edge');
  const handleAiHypervisorClick = () => goToProduct('ai-hypervisor');
  const handleInfraDiscoveryClick = () => goToProduct('infra-discovery');
  const handleSecurityTestingClick = () => goToProduct('security-testing');
  const handleSettingsClick = () => goToProduct('settings');
  const handleRemoteNavigate = (to: string) => navigate({ to });
  const handleSearchOpenChange = (nextOpen: boolean) => {
    setSearchOpen(nextOpen);
    if (!nextOpen) setQuery('');
  };
  const handleThemeChange = ({ value }: { value: string }) => {
    const next = THEMES.find(t => t === value);
    if (next) setTheme(next);
  };
  const handleFrameStyleChange = ({ value }: { value: string }) => {
    const next = FRAME_STYLES.find(style => style === value);
    if (next) setFrameStyle(next);
  };
  const handleSidebarModeChange = ({ value }: { value: string }) => {
    const next = SIDEBAR_MODES.find(mode => mode === value);
    if (next) setSidebarMode(next);
  };
  const handleAssistantToggleClick = () => setAsideOpen(open => !open);
  // Fixed (UTC) clock text instead of "N hours ago", so screenshots don't drift.
  const formatTimestamp = (iso: string) => new Date(iso).toISOString().slice(11, 16);
  const handleFeedback = (message: ChatAssistantMessage, value: ChatFeedback | null) => {
    setFeedback(f => ({ ...f, [message.id]: value }));
  };
  const handlePermissionChange = (permission: ChatToolPermission, allowed: boolean) => {
    setPermissions(list => list?.map(x => (x.id === permission.id ? { ...x, allowed } : x)));
  };
  const handleCloseClick = () => {
    // Focus inside the panel would drop to <body> once it hides: hand it back to the toggle.
    toggleRef.current?.focus();
    setAsideOpen(false);
  };

  const messages = wally.snapshot.messages.map(m =>
    m.role === 'assistant' && m.id in feedback ? { ...m, feedback: feedback[m.id] ?? null } : m,
  );

  return (
    <AppShell ambient={ambient} data-testid='app-shell'>
      <AppShellHeader>
        <TopHeader>
          <TopHeaderLogo href='/'>
            <WallarmLogo />
          </TopHeaderLogo>

          <TopHeaderActions>
            <Command
              open={searchOpen}
              onOpenChange={handleSearchOpenChange}
              onQueryChange={setQuery}
            >
              <CommandTrigger asChild>
                <Button
                  variant='ghost'
                  size='small'
                  color='neutral'
                  className='p-4 gap-6 rounded-6'
                  data-slot='top-header-search'
                >
                  <Code size='s' color='secondary'>
                    Search Wallarm
                  </Code>
                  <Kbd size='xsmall'>⌘ K</Kbd>
                </Button>
              </CommandTrigger>

              <CommandContent>
                <CommandInput placeholder='Search products, features, and more...' />

                {lowerQuery && !hasSearchResults && (
                  <CommandEmpty>
                    <EmptyState type='no-results' className='pb-8'>
                      <EmptyStateMessage>
                        <EmptyStateDescription>No results</EmptyStateDescription>
                      </EmptyStateMessage>
                    </EmptyState>
                  </CommandEmpty>
                )}

                <CommandBody>
                  <CommandGroup>
                    <CommandGroupLabel>
                      <Text size='xs' color='secondary' weight='medium'>
                        Quick actions
                      </Text>
                    </CommandGroupLabel>
                    <CommandItem onSelect={selectSearchItem}>
                      <AgentGlyph agent='wally' size={20} />
                      <Text size='sm'>Ask Wally</Text>
                    </CommandItem>

                    {!lowerQuery && (
                      <>
                        <CommandItem onSelect={selectSearchItem}>
                          <Building className='text-text-secondary !icon-md' />
                          <Text size='sm'>Switch tenant</Text>
                        </CommandItem>

                        <CommandItem onSelect={selectSearchItem}>
                          <Plus className='text-text-secondary !icon-md' />
                          <Text size='sm'>Create...</Text>
                        </CommandItem>
                      </>
                    )}
                  </CommandGroup>

                  {recentResults.length > 0 && (
                    <CommandGroup>
                      <CommandGroupLabel>
                        <Text size='xs' color='secondary' weight='medium'>
                          Recent
                        </Text>
                      </CommandGroupLabel>
                      {recentResults.map(item => (
                        <CommandItem
                          key={`${item.page}-${item.product}`}
                          onSelect={selectSearchItem}
                        >
                          <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                          <Text size='sm' grow truncate>
                            {item.page}
                            <Text size='sm' color='secondary' inline>
                              {' '}
                              —{' '}
                              {item.dataPlane
                                ? `${item.productExtra} · ${item.product}`
                                : item.product}
                            </Text>
                          </Text>
                          <span className='shrink-0'>
                            <Text size='xs' color='secondary'>
                              {item.date}
                            </Text>
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}

                  {jumpToResults.length > 0 && (
                    <CommandGroup>
                      <CommandGroupLabel>
                        <Text size='xs' color='secondary' weight='medium'>
                          Jump to
                        </Text>
                      </CommandGroupLabel>
                      {jumpToResults.map(item => (
                        <CommandItem key={item.href} onSelect={selectSearchItem}>
                          <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                          <Text size='sm'>{item.name}</Text>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandBody>

                <CommandFooter />
              </CommandContent>
            </Command>

            <TopHeaderSeparator />

            <Button variant='ghost' size='small' color='neutral' className='py-4 rounded-6'>
              <Text size='xs' weight='medium'>
                Tenant Name
              </Text>
              <span className='text-text-tertiary mx-[-2px]'>•</span>
              <Code size='s' color='secondary'>
                12345
              </Code>
              <ChevronUpDown className='!icon-sm' />
            </Button>

            <ChatTrigger
              ref={toggleRef}
              aria-pressed={asideOpen}
              onClick={handleAssistantToggleClick}
            />

            <NotificationCenter data-testid='notifications'>
              <NotificationCenterTrigger count={NEW_NOTIFICATIONS.length} />
              <NotificationCenterContent>
                <NotificationCenterHeader>
                  <NotificationCenterTitle />
                  <NotificationCenterHeaderActions>
                    <NotificationCenterHeaderAction>
                      Mark all as read
                    </NotificationCenterHeaderAction>
                    <NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                      <a href='#notification-settings'>
                        <Settings />
                      </a>
                    </NotificationCenterHeaderAction>
                  </NotificationCenterHeaderActions>
                </NotificationCenterHeader>
                <NotificationCenterTabs defaultValue='new'>
                  <NotificationCenterTabsList>
                    <TabsTrigger value='new'>
                      New <NumericBadge size='small'>{NEW_NOTIFICATIONS.length}</NumericBadge>
                    </TabsTrigger>
                    <TabsTrigger value='read'>Read</TabsTrigger>
                  </NotificationCenterTabsList>
                  {NOTIFICATION_TABS.map(tab => (
                    <TabsContent key={tab.value} value={tab.value}>
                      <NotificationCenterBody>
                        <NotificationCenterList>
                          {tab.items.map(item => (
                            <NotificationCenterItem key={item.id} unread={tab.value === 'new'}>
                              <NotificationCenterItemTitle>
                                {item.title}
                              </NotificationCenterItemTitle>
                              <NotificationCenterItemTime value={item.createdAt} />
                              <NotificationCenterItemDescription>
                                {item.description}
                              </NotificationCenterItemDescription>
                            </NotificationCenterItem>
                          ))}
                        </NotificationCenterList>
                      </NotificationCenterBody>
                    </TabsContent>
                  ))}
                </NotificationCenterTabs>
              </NotificationCenterContent>
            </NotificationCenter>

            <DropdownMenu positioning={{ placement: 'bottom-end', gutter: 4 }}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className='inline-flex'>
                    <DropdownMenuTrigger asChild>
                      <Button variant='ghost' size='small' color='neutral' aria-label='Quick Help'>
                        <CircleHelp />
                      </Button>
                    </DropdownMenuTrigger>
                  </span>
                </TooltipTrigger>
                <TooltipContent>Quick help</TooltipContent>
              </Tooltip>

              <DropdownMenuContent className='w-320'>
                <DropdownMenuItem onSelect={openDocumentation}>
                  <DropdownMenuItemIcon>
                    <Book />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Documentation</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Setup, deployment, and how-tos
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openServiceStatus}>
                  <DropdownMenuItemIcon>
                    <Activity />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Service status</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Live uptime and alerts
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openSupport}>
                  <DropdownMenuItemIcon>
                    <LifeBuoy />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Support</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Talk to our team
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openBlog}>
                  <DropdownMenuItemIcon>
                    <NotebookText />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Blog</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Security news and updates
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem onSelect={openPlayground}>
                  <DropdownMenuItemIcon>
                    <SquareArrowOutUpRight />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Wallarm Playground</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Try the platform without any setup
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
            <DropdownMenu positioning={{ placement: 'right-start', gutter: 8 }}>
              <DropdownMenuTrigger>
                <NavRailItem icon={History} label='Recent' />
              </DropdownMenuTrigger>

              <DropdownMenuContent className='w-304 h-290 overscroll-none'>
                <DropdownMenuLabel className='sticky top-0 z-10 bg-bg-surface-2'>
                  Recent
                </DropdownMenuLabel>

                {RECENT_PAGES.map(item => (
                  <DropdownMenuItem key={`${item.pageName}-${item.productName}`}>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>{item.pageName}</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {item.dataPlane
                          ? `${item.dataPlane} \u00b7 ${item.productName}`
                          : item.productName}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <NavRailSeparator />

            <NavRailItem
              icon={CircleDashed}
              label='Edge'
              shortcut={['G', 'E']}
              active={activeProduct === 'edge'}
              onClick={handleEdgeClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='AI Hypervisor'
              shortcut={['G', 'A']}
              active={activeProduct === 'ai-hypervisor'}
              onClick={handleAiHypervisorClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='Infra Discovery'
              shortcut={['G', 'I']}
              active={activeProduct === 'infra-discovery'}
              onClick={handleInfraDiscoveryClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='Security Testing'
              shortcut={['G', 'T']}
              active={activeProduct === 'security-testing'}
              onClick={handleSecurityTestingClick}
            />
          </NavRailBody>

          <NavRailFooter>
            <NavRailItem
              icon={Settings}
              label='Settings'
              shortcut={['G', 'S']}
              active={activeProduct === 'settings'}
              onClick={handleSettingsClick}
            />
            <DropdownMenu
              positioning={{ placement: 'right-end', gutter: 6, offset: { crossAxis: 12 } }}
            >
              <DropdownMenuTrigger>
                <NavRailItem icon={UserRound} label={USER_NAME} avatar />
              </DropdownMenuTrigger>
              <DropdownMenuContent className='w-256'>
                <div className='rounded-6 border border-border-primary-light bg-states-primary-hover px-8 py-8 mb-4'>
                  <Avatar size='md'>
                    <AvatarImage />
                    <AvatarFallback name={USER_NAME} />
                    <AvatarContent>
                      <AvatarName>{USER_NAME}</AvatarName>
                      <AvatarDescription>{USER_EMAIL}</AvatarDescription>
                    </AvatarContent>
                  </Avatar>
                </div>
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <Settings />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Profile settings</DropdownMenuItemText>
                </DropdownMenuItem>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PencilRuler />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Appearance</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {THEME_LABELS[theme]} and {FRAME_STYLE_LABELS[frameStyle].toLowerCase()}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-132'>
                    <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
                      {THEMES.map(t => (
                        <DropdownMenuRadioItem key={t} value={t}>
                          <DropdownMenuItemText>{THEME_LABELS[t]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup
                      value={frameStyle}
                      onValueChange={handleFrameStyleChange}
                    >
                      {FRAME_STYLES.map(style => (
                        <DropdownMenuRadioItem key={style} value={style}>
                          <DropdownMenuItemIcon>
                            <span className='flex size-16 items-center justify-center'>
                              <span
                                className={cn('size-8 rounded-full', FRAME_STYLE_SWATCH[style])}
                              />
                            </span>
                          </DropdownMenuItemIcon>
                          <DropdownMenuItemText>{FRAME_STYLE_LABELS[style]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PanelLeftDashed />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Sidebar mode</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {SIDEBAR_MODE_LABELS[sidebarMode]}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-200'>
                    <DropdownMenuRadioGroup
                      value={sidebarMode}
                      onValueChange={handleSidebarModeChange}
                    >
                      {SIDEBAR_MODE_GROUPS.map((group, index) => (
                        <Fragment key={group.join('-')}>
                          {index > 0 && <DropdownMenuSeparator />}
                          {group.map(mode => (
                            <DropdownMenuRadioItem key={mode} value={mode}>
                              <DropdownMenuItemText>
                                {SIDEBAR_MODE_LABELS[mode]}
                              </DropdownMenuItemText>
                            </DropdownMenuRadioItem>
                          ))}
                        </Fragment>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <LogOut />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Sign out</DropdownMenuItemText>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </NavRailFooter>
        </NavRail>
      </AppShellRail>

      <AppShellRemote>
        {activeProduct === 'home' ? (
          <HomeContent />
        ) : (
          // A product is its own remote: remount so none of its state carries over.
          <RemoteShell
            key={activeProduct}
            config={PRODUCT_CONFIGS[activeProduct].config}
            basePath={`/${activeProduct}`}
            pathname={pathname}
            onNavigate={handleRemoteNavigate}
          >
            <RemoteShellPanel resizable />
            <RemoteShellBreadcrumb />
            <RemoteShellContent>
              <RemotePage />
            </RemoteShellContent>
          </RemoteShell>
        )}
      </AppShellRemote>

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
    </AppShell>
  );
};
WithAside.decorators = [withStoryRouter];

/** `reveal` animates the chrome in on the first application load only. Leave it unset for an ordinary screen; this exists for prototyping the boot moment itself. */
export const RevealFlow: StoryFn<AppShellProps> = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const activeProduct = deriveProduct(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const [splashDone, setSplashDone] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const [revealKey, setRevealKey] = useState(0);
  const { theme, setTheme, frameStyle, setFrameStyle } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');
  const lowerQuery = query.toLowerCase();
  const recentResults = filterRecentSearches(lowerQuery);
  const jumpToResults = filterJumpTo(lowerQuery);
  const hasSearchResults = recentResults.length > 0 || jumpToResults.length > 0 || !lowerQuery;

  // Each product's remote loads for 2s when it opens, to show the panel and content skeletons.
  const [loadedProduct, setLoadedProduct] = useState<Product>();
  // Opening another product starts its load over, however the reader got there.
  const [loadingProduct, setLoadingProduct] = useState(activeProduct);
  if (loadingProduct !== activeProduct) {
    setLoadingProduct(activeProduct);
    setLoadedProduct(undefined);
  }
  useEffect(() => {
    if (!splashDone) return;
    const timer = setTimeout(() => setLoadedProduct(activeProduct), 2000);
    return () => clearTimeout(timer);
  }, [splashDone, activeProduct]);

  const goToProduct = (product: Product) => navigate({ to: productLandingPath(product) });
  const handleHomeClick = () => goToProduct('home');
  const handleEdgeClick = () => goToProduct('edge');
  const handleAiHypervisorClick = () => goToProduct('ai-hypervisor');
  const handleInfraDiscoveryClick = () => goToProduct('infra-discovery');
  const handleSecurityTestingClick = () => goToProduct('security-testing');
  const handleSettingsClick = () => goToProduct('settings');
  const handleRemoteNavigate = (to: string) => navigate({ to });
  const handleSearchOpenChange = (nextOpen: boolean) => {
    setSearchOpen(nextOpen);
    if (!nextOpen) setQuery('');
  };
  const handleThemeChange = ({ value }: { value: string }) => {
    const next = THEMES.find(t => t === value);
    if (next) setTheme(next);
  };
  const handleFrameStyleChange = ({ value }: { value: string }) => {
    const next = FRAME_STYLES.find(style => style === value);
    if (next) setFrameStyle(next);
  };
  const handleSidebarModeChange = ({ value }: { value: string }) => {
    const next = SIDEBAR_MODES.find(mode => mode === value);
    if (next) setSidebarMode(next);
  };

  useEffect(() => {
    if (splashDone) return;
    const timer = setTimeout(() => setSplashDone(true), 2000);
    return () => clearTimeout(timer);
  }, [splashDone]);

  const handleReplay = () => {
    setSplashDone(false);
    setLoadedProduct(undefined);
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
            <Command
              open={searchOpen}
              onOpenChange={handleSearchOpenChange}
              onQueryChange={setQuery}
            >
              <CommandTrigger asChild>
                <Button
                  variant='ghost'
                  size='small'
                  color='neutral'
                  className='p-4 gap-6 rounded-6'
                  data-slot='top-header-search'
                >
                  <Code size='s' color='secondary'>
                    Search Wallarm
                  </Code>
                  <Kbd size='xsmall'>⌘ K</Kbd>
                </Button>
              </CommandTrigger>

              <CommandContent>
                <CommandInput placeholder='Search products, features, and more...' />

                {lowerQuery && !hasSearchResults && (
                  <CommandEmpty>
                    <EmptyState type='no-results' className='pb-8'>
                      <EmptyStateMessage>
                        <EmptyStateDescription>No results</EmptyStateDescription>
                      </EmptyStateMessage>
                    </EmptyState>
                  </CommandEmpty>
                )}

                <CommandBody>
                  <CommandGroup>
                    <CommandGroupLabel>
                      <Text size='xs' color='secondary' weight='medium'>
                        Quick actions
                      </Text>
                    </CommandGroupLabel>
                    <CommandItem onSelect={selectSearchItem}>
                      <AgentGlyph agent='wally' size={20} />
                      <Text size='sm'>Ask Wally</Text>
                    </CommandItem>

                    {!lowerQuery && (
                      <>
                        <CommandItem onSelect={selectSearchItem}>
                          <Building className='text-text-secondary !icon-md' />
                          <Text size='sm'>Switch tenant</Text>
                        </CommandItem>

                        <CommandItem onSelect={selectSearchItem}>
                          <Plus className='text-text-secondary !icon-md' />
                          <Text size='sm'>Create...</Text>
                        </CommandItem>
                      </>
                    )}
                  </CommandGroup>

                  {recentResults.length > 0 && (
                    <CommandGroup>
                      <CommandGroupLabel>
                        <Text size='xs' color='secondary' weight='medium'>
                          Recent
                        </Text>
                      </CommandGroupLabel>
                      {recentResults.map(item => (
                        <CommandItem
                          key={`${item.page}-${item.product}`}
                          onSelect={selectSearchItem}
                        >
                          <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                          <Text size='sm' grow truncate>
                            {item.page}
                            <Text size='sm' color='secondary' inline>
                              {' '}
                              —{' '}
                              {item.dataPlane
                                ? `${item.productExtra} · ${item.product}`
                                : item.product}
                            </Text>
                          </Text>
                          <span className='shrink-0'>
                            <Text size='xs' color='secondary'>
                              {item.date}
                            </Text>
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}

                  {jumpToResults.length > 0 && (
                    <CommandGroup>
                      <CommandGroupLabel>
                        <Text size='xs' color='secondary' weight='medium'>
                          Jump to
                        </Text>
                      </CommandGroupLabel>
                      {jumpToResults.map(item => (
                        <CommandItem key={item.href} onSelect={selectSearchItem}>
                          <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                          <Text size='sm'>{item.name}</Text>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandBody>

                <CommandFooter />
              </CommandContent>
            </Command>

            <TopHeaderSeparator />

            <Button variant='ghost' size='small' color='neutral' className='py-4 rounded-6'>
              <Text size='xs' weight='medium'>
                Tenant Name
              </Text>
              <span className='text-text-tertiary mx-[-2px]'>•</span>
              <Code size='s' color='secondary'>
                12345
              </Code>
              <ChevronUpDown className='!icon-sm' />
            </Button>

            <NotificationCenter data-testid='notifications'>
              <NotificationCenterTrigger count={NEW_NOTIFICATIONS.length} />
              <NotificationCenterContent>
                <NotificationCenterHeader>
                  <NotificationCenterTitle />
                  <NotificationCenterHeaderActions>
                    <NotificationCenterHeaderAction>
                      Mark all as read
                    </NotificationCenterHeaderAction>
                    <NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                      <a href='#notification-settings'>
                        <Settings />
                      </a>
                    </NotificationCenterHeaderAction>
                  </NotificationCenterHeaderActions>
                </NotificationCenterHeader>
                <NotificationCenterTabs defaultValue='new'>
                  <NotificationCenterTabsList>
                    <TabsTrigger value='new'>
                      New <NumericBadge size='small'>{NEW_NOTIFICATIONS.length}</NumericBadge>
                    </TabsTrigger>
                    <TabsTrigger value='read'>Read</TabsTrigger>
                  </NotificationCenterTabsList>
                  {NOTIFICATION_TABS.map(tab => (
                    <TabsContent key={tab.value} value={tab.value}>
                      <NotificationCenterBody>
                        <NotificationCenterList>
                          {tab.items.map(item => (
                            <NotificationCenterItem key={item.id} unread={tab.value === 'new'}>
                              <NotificationCenterItemTitle>
                                {item.title}
                              </NotificationCenterItemTitle>
                              <NotificationCenterItemTime value={item.createdAt} />
                              <NotificationCenterItemDescription>
                                {item.description}
                              </NotificationCenterItemDescription>
                            </NotificationCenterItem>
                          ))}
                        </NotificationCenterList>
                      </NotificationCenterBody>
                    </TabsContent>
                  ))}
                </NotificationCenterTabs>
              </NotificationCenterContent>
            </NotificationCenter>

            <DropdownMenu positioning={{ placement: 'bottom-end', gutter: 4 }}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className='inline-flex'>
                    <DropdownMenuTrigger asChild>
                      <Button variant='ghost' size='small' color='neutral' aria-label='Quick Help'>
                        <CircleHelp />
                      </Button>
                    </DropdownMenuTrigger>
                  </span>
                </TooltipTrigger>
                <TooltipContent>Quick help</TooltipContent>
              </Tooltip>

              <DropdownMenuContent className='w-320'>
                <DropdownMenuItem onSelect={openDocumentation}>
                  <DropdownMenuItemIcon>
                    <Book />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Documentation</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Setup, deployment, and how-tos
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openServiceStatus}>
                  <DropdownMenuItemIcon>
                    <Activity />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Service status</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Live uptime and alerts
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openSupport}>
                  <DropdownMenuItemIcon>
                    <LifeBuoy />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Support</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Talk to our team
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openBlog}>
                  <DropdownMenuItemIcon>
                    <NotebookText />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Blog</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Security news and updates
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem onSelect={openPlayground}>
                  <DropdownMenuItemIcon>
                    <SquareArrowOutUpRight />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Wallarm Playground</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Try the platform without any setup
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
            <DropdownMenu positioning={{ placement: 'right-start', gutter: 8 }}>
              <DropdownMenuTrigger>
                <NavRailItem icon={History} label='Recent' />
              </DropdownMenuTrigger>

              <DropdownMenuContent className='w-304 h-290 overscroll-none'>
                <DropdownMenuLabel className='sticky top-0 z-10 bg-bg-surface-2'>
                  Recent
                </DropdownMenuLabel>

                {RECENT_PAGES.map(item => (
                  <DropdownMenuItem key={`${item.pageName}-${item.productName}`}>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>{item.pageName}</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {item.dataPlane
                          ? `${item.dataPlane} \u00b7 ${item.productName}`
                          : item.productName}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <NavRailSeparator />

            <NavRailItem
              icon={CircleDashed}
              label='Edge'
              shortcut={['G', 'E']}
              active={activeProduct === 'edge'}
              onClick={handleEdgeClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='AI Hypervisor'
              shortcut={['G', 'A']}
              active={activeProduct === 'ai-hypervisor'}
              onClick={handleAiHypervisorClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='Infra Discovery'
              shortcut={['G', 'I']}
              active={activeProduct === 'infra-discovery'}
              onClick={handleInfraDiscoveryClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='Security Testing'
              shortcut={['G', 'T']}
              active={activeProduct === 'security-testing'}
              onClick={handleSecurityTestingClick}
            />
          </NavRailBody>

          <NavRailFooter>
            <NavRailItem
              icon={Settings}
              label='Settings'
              shortcut={['G', 'S']}
              active={activeProduct === 'settings'}
              onClick={handleSettingsClick}
            />
            <DropdownMenu
              positioning={{ placement: 'right-end', gutter: 6, offset: { crossAxis: 12 } }}
            >
              <DropdownMenuTrigger>
                <NavRailItem icon={UserRound} label={USER_NAME} avatar />
              </DropdownMenuTrigger>
              <DropdownMenuContent className='w-256'>
                <div className='rounded-6 border border-border-primary-light bg-states-primary-hover px-8 py-8 mb-4'>
                  <Avatar size='md'>
                    <AvatarImage />
                    <AvatarFallback name={USER_NAME} />
                    <AvatarContent>
                      <AvatarName>{USER_NAME}</AvatarName>
                      <AvatarDescription>{USER_EMAIL}</AvatarDescription>
                    </AvatarContent>
                  </Avatar>
                </div>
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <Settings />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Profile settings</DropdownMenuItemText>
                </DropdownMenuItem>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PencilRuler />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Appearance</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {THEME_LABELS[theme]} and {FRAME_STYLE_LABELS[frameStyle].toLowerCase()}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-132'>
                    <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
                      {THEMES.map(t => (
                        <DropdownMenuRadioItem key={t} value={t}>
                          <DropdownMenuItemText>{THEME_LABELS[t]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup
                      value={frameStyle}
                      onValueChange={handleFrameStyleChange}
                    >
                      {FRAME_STYLES.map(style => (
                        <DropdownMenuRadioItem key={style} value={style}>
                          <DropdownMenuItemIcon>
                            <span className='flex size-16 items-center justify-center'>
                              <span
                                className={cn('size-8 rounded-full', FRAME_STYLE_SWATCH[style])}
                              />
                            </span>
                          </DropdownMenuItemIcon>
                          <DropdownMenuItemText>{FRAME_STYLE_LABELS[style]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PanelLeftDashed />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Sidebar mode</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {SIDEBAR_MODE_LABELS[sidebarMode]}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-200'>
                    <DropdownMenuRadioGroup
                      value={sidebarMode}
                      onValueChange={handleSidebarModeChange}
                    >
                      {SIDEBAR_MODE_GROUPS.map((group, index) => (
                        <Fragment key={group.join('-')}>
                          {index > 0 && <DropdownMenuSeparator />}
                          {group.map(mode => (
                            <DropdownMenuRadioItem key={mode} value={mode}>
                              <DropdownMenuItemText>
                                {SIDEBAR_MODE_LABELS[mode]}
                              </DropdownMenuItemText>
                            </DropdownMenuRadioItem>
                          ))}
                        </Fragment>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <LogOut />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Sign out</DropdownMenuItemText>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </NavRailFooter>
        </NavRail>
      </AppShellRail>

      <AppShellRemote>
        <div className='flex gap-8 absolute top-4 right-4 z-10'>
          <Button variant='ghost' size='small' color='neutral' onClick={handleReplay}>
            Replay animation
          </Button>
        </div>

        {activeProduct === 'home' ? (
          <HomeContent />
        ) : (
          // A product is its own remote: remount so none of its state carries over.
          <RemoteShell
            key={activeProduct}
            config={PRODUCT_CONFIGS[activeProduct].config}
            basePath={`/${activeProduct}`}
            pathname={pathname}
            onNavigate={handleRemoteNavigate}
          >
            {loadedProduct !== activeProduct ? (
              <>
                <RemoteShellPanel isLoading />
                <RemoteShellContent isLoading />
              </>
            ) : (
              <>
                <RemoteShellPanel resizable />
                <RemoteShellBreadcrumb />
                <RemoteShellContent>
                  <RemotePage />
                </RemoteShellContent>
              </>
            )}
          </RemoteShell>
        )}
      </AppShellRemote>
    </AppShell>
  );
};
RevealFlow.decorators = [withStoryRouter];

const CARD_DIMENSIONS = { width: 480, height: 600, borderRadius: 12 };

/** The whole entrance: the splash hands off, the content surface expands from the sign-in card into the full shell. `onRevealed` fires when it has settled. */
export const LoginFlow: StoryFn<AppShellProps> = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const activeProduct = deriveProduct(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const [splashVisible, setSplashVisible] = useState(true);
  const [showShell, setShowShell] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [flowKey, setFlowKey] = useState(0);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const { theme, setTheme, frameStyle, setFrameStyle } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');
  const lowerQuery = query.toLowerCase();
  const recentResults = filterRecentSearches(lowerQuery);
  const jumpToResults = filterJumpTo(lowerQuery);
  const hasSearchResults = recentResults.length > 0 || jumpToResults.length > 0 || !lowerQuery;

  // Each product's remote loads for 2s when it opens, to show the panel and content skeletons.
  const [loadedProduct, setLoadedProduct] = useState<Product>();
  // Opening another product starts its load over, however the reader got there.
  const [loadingProduct, setLoadingProduct] = useState(activeProduct);
  if (loadingProduct !== activeProduct) {
    setLoadingProduct(activeProduct);
    setLoadedProduct(undefined);
  }
  useEffect(() => {
    if (!showShell) return;
    const timer = setTimeout(() => setLoadedProduct(activeProduct), 2000);
    return () => clearTimeout(timer);
  }, [showShell, activeProduct]);

  useEffect(() => {
    if (!splashVisible) return;
    const timer = setTimeout(() => setSplashVisible(false), 2000);
    return () => clearTimeout(timer);
  }, [splashVisible]);

  const goToProduct = (product: Product) => navigate({ to: productLandingPath(product) });
  const handleHomeClick = () => goToProduct('home');
  const handleEdgeClick = () => goToProduct('edge');
  const handleAiHypervisorClick = () => goToProduct('ai-hypervisor');
  const handleInfraDiscoveryClick = () => goToProduct('infra-discovery');
  const handleSecurityTestingClick = () => goToProduct('security-testing');
  const handleSettingsClick = () => goToProduct('settings');
  const handleRemoteNavigate = (to: string) => navigate({ to });
  const handleSearchOpenChange = (nextOpen: boolean) => {
    setSearchOpen(nextOpen);
    if (!nextOpen) setQuery('');
  };
  const handleThemeChange = ({ value }: { value: string }) => {
    const next = THEMES.find(t => t === value);
    if (next) setTheme(next);
  };
  const handleFrameStyleChange = ({ value }: { value: string }) => {
    const next = FRAME_STYLES.find(style => style === value);
    if (next) setFrameStyle(next);
  };
  const handleSidebarModeChange = ({ value }: { value: string }) => {
    const next = SIDEBAR_MODES.find(mode => mode === value);
    if (next) setSidebarMode(next);
  };
  const handleRevealed = () => setRevealed(true);

  const handleSignIn = () => {
    setShowShell(true);
  };

  const handleReplay = () => {
    setShowShell(false);
    setRevealed(false);
    setSplashVisible(true);
    setLoadedProduct(undefined);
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
                  <Command
                    open={searchOpen}
                    onOpenChange={handleSearchOpenChange}
                    onQueryChange={setQuery}
                  >
                    <CommandTrigger asChild>
                      <Button
                        variant='ghost'
                        size='small'
                        color='neutral'
                        className='p-4 gap-6 rounded-6'
                        data-slot='top-header-search'
                      >
                        <Code size='s' color='secondary'>
                          Search Wallarm
                        </Code>
                        <Kbd size='xsmall'>⌘ K</Kbd>
                      </Button>
                    </CommandTrigger>

                    <CommandContent>
                      <CommandInput placeholder='Search products, features, and more...' />

                      {lowerQuery && !hasSearchResults && (
                        <CommandEmpty>
                          <EmptyState type='no-results' className='pb-8'>
                            <EmptyStateMessage>
                              <EmptyStateDescription>No results</EmptyStateDescription>
                            </EmptyStateMessage>
                          </EmptyState>
                        </CommandEmpty>
                      )}

                      <CommandBody>
                        <CommandGroup>
                          <CommandGroupLabel>
                            <Text size='xs' color='secondary' weight='medium'>
                              Quick actions
                            </Text>
                          </CommandGroupLabel>
                          <CommandItem onSelect={selectSearchItem}>
                            <AgentGlyph agent='wally' size={20} />
                            <Text size='sm'>Ask Wally</Text>
                          </CommandItem>

                          {!lowerQuery && (
                            <>
                              <CommandItem onSelect={selectSearchItem}>
                                <Building className='text-text-secondary !icon-md' />
                                <Text size='sm'>Switch tenant</Text>
                              </CommandItem>

                              <CommandItem onSelect={selectSearchItem}>
                                <Plus className='text-text-secondary !icon-md' />
                                <Text size='sm'>Create...</Text>
                              </CommandItem>
                            </>
                          )}
                        </CommandGroup>

                        {recentResults.length > 0 && (
                          <CommandGroup>
                            <CommandGroupLabel>
                              <Text size='xs' color='secondary' weight='medium'>
                                Recent
                              </Text>
                            </CommandGroupLabel>
                            {recentResults.map(item => (
                              <CommandItem
                                key={`${item.page}-${item.product}`}
                                onSelect={selectSearchItem}
                              >
                                <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                                <Text size='sm' grow truncate>
                                  {item.page}
                                  <Text size='sm' color='secondary' inline>
                                    {' '}
                                    —{' '}
                                    {item.dataPlane
                                      ? `${item.productExtra} · ${item.product}`
                                      : item.product}
                                  </Text>
                                </Text>
                                <span className='shrink-0'>
                                  <Text size='xs' color='secondary'>
                                    {item.date}
                                  </Text>
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        )}

                        {jumpToResults.length > 0 && (
                          <CommandGroup>
                            <CommandGroupLabel>
                              <Text size='xs' color='secondary' weight='medium'>
                                Jump to
                              </Text>
                            </CommandGroupLabel>
                            {jumpToResults.map(item => (
                              <CommandItem key={item.href} onSelect={selectSearchItem}>
                                <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                                <Text size='sm'>{item.name}</Text>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        )}
                      </CommandBody>

                      <CommandFooter />
                    </CommandContent>
                  </Command>

                  <TopHeaderSeparator />

                  <Button variant='ghost' size='small' color='neutral' className='py-4 rounded-6'>
                    <Text size='xs' weight='medium'>
                      Tenant Name
                    </Text>
                    <span className='text-text-tertiary mx-[-2px]'>•</span>
                    <Code size='s' color='secondary'>
                      12345
                    </Code>
                    <ChevronUpDown className='!icon-sm' />
                  </Button>

                  <NotificationCenter data-testid='notifications'>
                    <NotificationCenterTrigger count={NEW_NOTIFICATIONS.length} />
                    <NotificationCenterContent>
                      <NotificationCenterHeader>
                        <NotificationCenterTitle />
                        <NotificationCenterHeaderActions>
                          <NotificationCenterHeaderAction>
                            Mark all as read
                          </NotificationCenterHeaderAction>
                          <NotificationCenterHeaderAction
                            asChild
                            aria-label='Notification settings'
                          >
                            <a href='#notification-settings'>
                              <Settings />
                            </a>
                          </NotificationCenterHeaderAction>
                        </NotificationCenterHeaderActions>
                      </NotificationCenterHeader>
                      <NotificationCenterTabs defaultValue='new'>
                        <NotificationCenterTabsList>
                          <TabsTrigger value='new'>
                            New <NumericBadge size='small'>{NEW_NOTIFICATIONS.length}</NumericBadge>
                          </TabsTrigger>
                          <TabsTrigger value='read'>Read</TabsTrigger>
                        </NotificationCenterTabsList>
                        {NOTIFICATION_TABS.map(tab => (
                          <TabsContent key={tab.value} value={tab.value}>
                            <NotificationCenterBody>
                              <NotificationCenterList>
                                {tab.items.map(item => (
                                  <NotificationCenterItem
                                    key={item.id}
                                    unread={tab.value === 'new'}
                                  >
                                    <NotificationCenterItemTitle>
                                      {item.title}
                                    </NotificationCenterItemTitle>
                                    <NotificationCenterItemTime value={item.createdAt} />
                                    <NotificationCenterItemDescription>
                                      {item.description}
                                    </NotificationCenterItemDescription>
                                  </NotificationCenterItem>
                                ))}
                              </NotificationCenterList>
                            </NotificationCenterBody>
                          </TabsContent>
                        ))}
                      </NotificationCenterTabs>
                    </NotificationCenterContent>
                  </NotificationCenter>

                  <DropdownMenu positioning={{ placement: 'bottom-end', gutter: 4 }}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className='inline-flex'>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant='ghost'
                              size='small'
                              color='neutral'
                              aria-label='Quick Help'
                            >
                              <CircleHelp />
                            </Button>
                          </DropdownMenuTrigger>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>Quick help</TooltipContent>
                    </Tooltip>

                    <DropdownMenuContent className='w-320'>
                      <DropdownMenuItem onSelect={openDocumentation}>
                        <DropdownMenuItemIcon>
                          <Book />
                        </DropdownMenuItemIcon>

                        <DropdownMenuItemContent>
                          <DropdownMenuItemText>Documentation</DropdownMenuItemText>
                          <Text size='xs' color='secondary'>
                            Setup, deployment, and how-tos
                          </Text>
                        </DropdownMenuItemContent>
                      </DropdownMenuItem>

                      <DropdownMenuItem onSelect={openServiceStatus}>
                        <DropdownMenuItemIcon>
                          <Activity />
                        </DropdownMenuItemIcon>

                        <DropdownMenuItemContent>
                          <DropdownMenuItemText>Service status</DropdownMenuItemText>
                          <Text size='xs' color='secondary'>
                            Live uptime and alerts
                          </Text>
                        </DropdownMenuItemContent>
                      </DropdownMenuItem>

                      <DropdownMenuItem onSelect={openSupport}>
                        <DropdownMenuItemIcon>
                          <LifeBuoy />
                        </DropdownMenuItemIcon>

                        <DropdownMenuItemContent>
                          <DropdownMenuItemText>Support</DropdownMenuItemText>
                          <Text size='xs' color='secondary'>
                            Talk to our team
                          </Text>
                        </DropdownMenuItemContent>
                      </DropdownMenuItem>

                      <DropdownMenuItem onSelect={openBlog}>
                        <DropdownMenuItemIcon>
                          <NotebookText />
                        </DropdownMenuItemIcon>

                        <DropdownMenuItemContent>
                          <DropdownMenuItemText>Blog</DropdownMenuItemText>
                          <Text size='xs' color='secondary'>
                            Security news and updates
                          </Text>
                        </DropdownMenuItemContent>
                      </DropdownMenuItem>

                      <DropdownMenuSeparator />

                      <DropdownMenuItem onSelect={openPlayground}>
                        <DropdownMenuItemIcon>
                          <SquareArrowOutUpRight />
                        </DropdownMenuItemIcon>

                        <DropdownMenuItemContent>
                          <DropdownMenuItemText>Wallarm Playground</DropdownMenuItemText>
                          <Text size='xs' color='secondary'>
                            Try the platform without any setup
                          </Text>
                        </DropdownMenuItemContent>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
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

                  <NavRailItem
                    icon={CircleDashed}
                    label='Edge'
                    shortcut={['G', 'E']}
                    active={activeProduct === 'edge'}
                    onClick={handleEdgeClick}
                  />
                  <NavRailItem
                    icon={CircleDashed}
                    label='AI Hypervisor'
                    shortcut={['G', 'A']}
                    active={activeProduct === 'ai-hypervisor'}
                    onClick={handleAiHypervisorClick}
                  />
                  <NavRailItem
                    icon={CircleDashed}
                    label='Infra Discovery'
                    shortcut={['G', 'I']}
                    active={activeProduct === 'infra-discovery'}
                    onClick={handleInfraDiscoveryClick}
                  />
                  <NavRailItem
                    icon={CircleDashed}
                    label='Security Testing'
                    shortcut={['G', 'T']}
                    active={activeProduct === 'security-testing'}
                    onClick={handleSecurityTestingClick}
                  />
                </NavRailBody>
                <NavRailFooter>
                  <NavRailItem
                    icon={Settings}
                    label='Settings'
                    shortcut={['G', 'S']}
                    active={activeProduct === 'settings'}
                    onClick={handleSettingsClick}
                  />
                  <DropdownMenu
                    positioning={{ placement: 'right-end', gutter: 6, offset: { crossAxis: 12 } }}
                  >
                    <DropdownMenuTrigger>
                      <NavRailItem icon={UserRound} label={USER_NAME} avatar />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className='w-256'>
                      <div className='rounded-6 border border-border-primary-light bg-states-primary-hover px-8 py-8 mb-4'>
                        <Avatar size='md'>
                          <AvatarImage />
                          <AvatarFallback name={USER_NAME} />
                          <AvatarContent>
                            <AvatarName>{USER_NAME}</AvatarName>
                            <AvatarDescription>{USER_EMAIL}</AvatarDescription>
                          </AvatarContent>
                        </Avatar>
                      </div>
                      <DropdownMenuItem>
                        <DropdownMenuItemIcon>
                          <Settings />
                        </DropdownMenuItemIcon>
                        <DropdownMenuItemText>Profile settings</DropdownMenuItemText>
                      </DropdownMenuItem>
                      <DropdownMenu>
                        <DropdownMenuTriggerItem>
                          <DropdownMenuItemIcon>
                            <PencilRuler />
                          </DropdownMenuItemIcon>
                          <DropdownMenuItemContent>
                            <DropdownMenuItemText>Appearance</DropdownMenuItemText>
                            <Text size='xs' color='secondary'>
                              {THEME_LABELS[theme]} and{' '}
                              {FRAME_STYLE_LABELS[frameStyle].toLowerCase()}
                            </Text>
                          </DropdownMenuItemContent>
                        </DropdownMenuTriggerItem>
                        <DropdownMenuContent className='w-132'>
                          <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
                            {THEMES.map(t => (
                              <DropdownMenuRadioItem key={t} value={t}>
                                <DropdownMenuItemText>{THEME_LABELS[t]}</DropdownMenuItemText>
                              </DropdownMenuRadioItem>
                            ))}
                          </DropdownMenuRadioGroup>
                          <DropdownMenuSeparator />
                          <DropdownMenuRadioGroup
                            value={frameStyle}
                            onValueChange={handleFrameStyleChange}
                          >
                            {FRAME_STYLES.map(style => (
                              <DropdownMenuRadioItem key={style} value={style}>
                                <DropdownMenuItemIcon>
                                  <span className='flex size-16 items-center justify-center'>
                                    <span
                                      className={cn(
                                        'size-8 rounded-full',
                                        FRAME_STYLE_SWATCH[style],
                                      )}
                                    />
                                  </span>
                                </DropdownMenuItemIcon>
                                <DropdownMenuItemText>
                                  {FRAME_STYLE_LABELS[style]}
                                </DropdownMenuItemText>
                              </DropdownMenuRadioItem>
                            ))}
                          </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <DropdownMenu>
                        <DropdownMenuTriggerItem>
                          <DropdownMenuItemIcon>
                            <PanelLeftDashed />
                          </DropdownMenuItemIcon>
                          <DropdownMenuItemContent>
                            <DropdownMenuItemText>Sidebar mode</DropdownMenuItemText>
                            <Text size='xs' color='secondary'>
                              {SIDEBAR_MODE_LABELS[sidebarMode]}
                            </Text>
                          </DropdownMenuItemContent>
                        </DropdownMenuTriggerItem>
                        <DropdownMenuContent className='w-200'>
                          <DropdownMenuRadioGroup
                            value={sidebarMode}
                            onValueChange={handleSidebarModeChange}
                          >
                            {SIDEBAR_MODE_GROUPS.map((group, index) => (
                              <Fragment key={group.join('-')}>
                                {index > 0 && <DropdownMenuSeparator />}
                                {group.map(mode => (
                                  <DropdownMenuRadioItem key={mode} value={mode}>
                                    <DropdownMenuItemText>
                                      {SIDEBAR_MODE_LABELS[mode]}
                                    </DropdownMenuItemText>
                                  </DropdownMenuRadioItem>
                                ))}
                              </Fragment>
                            ))}
                          </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>
                        <DropdownMenuItemIcon>
                          <LogOut />
                        </DropdownMenuItemIcon>
                        <DropdownMenuItemText>Sign out</DropdownMenuItemText>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </NavRailFooter>
              </NavRail>
            </AppShellRail>

            <AppShellRemote>
              <div className='flex gap-8 absolute top-4 right-4 z-10'>
                <Button variant='ghost' size='small' color='neutral' onClick={handleReplay}>
                  Replay animation
                </Button>
              </div>
              {activeProduct === 'home' ? (
                <HomeContent />
              ) : (
                // A product is its own remote: remount so none of its state carries over.
                <RemoteShell
                  key={activeProduct}
                  config={PRODUCT_CONFIGS[activeProduct].config}
                  basePath={`/${activeProduct}`}
                  pathname={pathname}
                  onNavigate={handleRemoteNavigate}
                >
                  {loadedProduct !== activeProduct ? (
                    <>
                      <RemoteShellPanel isLoading />
                      <RemoteShellContent isLoading />
                    </>
                  ) : (
                    <>
                      <RemoteShellPanel resizable />
                      <RemoteShellBreadcrumb />
                      <RemoteShellContent>
                        <RemotePage />
                      </RemoteShellContent>
                    </>
                  )}
                </RemoteShell>
              )}
            </AppShellRemote>
          </AppShell>
        </div>
      )}
    </div>
  );
};
LoginFlow.decorators = [withStoryRouter];

// --- TanStack Router ---------------------------------------------------------------

/** Rail → router: the host shell owns product switching. */
const RouterRootLayout: FC = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const activeProduct = deriveProduct(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('adaptive');
  const { theme, setTheme, frameStyle, setFrameStyle } = useTheme();
  const railMode = railModeFor(sidebarMode, activeProduct === 'home');
  const lowerQuery = query.toLowerCase();
  const recentResults = filterRecentSearches(lowerQuery);
  const jumpToResults = filterJumpTo(lowerQuery);
  const hasSearchResults = recentResults.length > 0 || jumpToResults.length > 0 || !lowerQuery;

  const goToProduct = (product: Product) => navigate({ to: productLandingPath(product) });
  const handleHomeClick = () => goToProduct('home');
  const handleEdgeClick = () => goToProduct('edge');
  const handleAiHypervisorClick = () => goToProduct('ai-hypervisor');
  const handleInfraDiscoveryClick = () => goToProduct('infra-discovery');
  const handleSecurityTestingClick = () => goToProduct('security-testing');
  const handleSettingsClick = () => goToProduct('settings');
  const handleSearchOpenChange = (nextOpen: boolean) => {
    setSearchOpen(nextOpen);
    if (!nextOpen) setQuery('');
  };
  const handleThemeChange = ({ value }: { value: string }) => {
    const next = THEMES.find(t => t === value);
    if (next) setTheme(next);
  };
  const handleFrameStyleChange = ({ value }: { value: string }) => {
    const next = FRAME_STYLES.find(style => style === value);
    if (next) setFrameStyle(next);
  };
  const handleSidebarModeChange = ({ value }: { value: string }) => {
    const next = SIDEBAR_MODES.find(mode => mode === value);
    if (next) setSidebarMode(next);
  };

  return (
    <AppShell>
      <AppShellHeader>
        <TopHeader>
          <TopHeaderLogo href='/'>
            <WallarmLogo />
          </TopHeaderLogo>
          <TopHeaderActions>
            <Command
              open={searchOpen}
              onOpenChange={handleSearchOpenChange}
              onQueryChange={setQuery}
            >
              <CommandTrigger asChild>
                <Button
                  variant='ghost'
                  size='small'
                  color='neutral'
                  className='p-4 gap-6 rounded-6'
                  data-slot='top-header-search'
                >
                  <Code size='s' color='secondary'>
                    Search Wallarm
                  </Code>
                  <Kbd size='xsmall'>⌘ K</Kbd>
                </Button>
              </CommandTrigger>

              <CommandContent>
                <CommandInput placeholder='Search products, features, and more...' />

                {lowerQuery && !hasSearchResults && (
                  <CommandEmpty>
                    <EmptyState type='no-results' className='pb-8'>
                      <EmptyStateMessage>
                        <EmptyStateDescription>No results</EmptyStateDescription>
                      </EmptyStateMessage>
                    </EmptyState>
                  </CommandEmpty>
                )}

                <CommandBody>
                  <CommandGroup>
                    <CommandGroupLabel>
                      <Text size='xs' color='secondary' weight='medium'>
                        Quick actions
                      </Text>
                    </CommandGroupLabel>
                    <CommandItem onSelect={selectSearchItem}>
                      <AgentGlyph agent='wally' size={20} />
                      <Text size='sm'>Ask Wally</Text>
                    </CommandItem>

                    {!lowerQuery && (
                      <>
                        <CommandItem onSelect={selectSearchItem}>
                          <Building className='text-text-secondary !icon-md' />
                          <Text size='sm'>Switch tenant</Text>
                        </CommandItem>

                        <CommandItem onSelect={selectSearchItem}>
                          <Plus className='text-text-secondary !icon-md' />
                          <Text size='sm'>Create...</Text>
                        </CommandItem>
                      </>
                    )}
                  </CommandGroup>

                  {recentResults.length > 0 && (
                    <CommandGroup>
                      <CommandGroupLabel>
                        <Text size='xs' color='secondary' weight='medium'>
                          Recent
                        </Text>
                      </CommandGroupLabel>
                      {recentResults.map(item => (
                        <CommandItem
                          key={`${item.page}-${item.product}`}
                          onSelect={selectSearchItem}
                        >
                          <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                          <Text size='sm' grow truncate>
                            {item.page}
                            <Text size='sm' color='secondary' inline>
                              {' '}
                              —{' '}
                              {item.dataPlane
                                ? `${item.productExtra} · ${item.product}`
                                : item.product}
                            </Text>
                          </Text>
                          <span className='shrink-0'>
                            <Text size='xs' color='secondary'>
                              {item.date}
                            </Text>
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}

                  {jumpToResults.length > 0 && (
                    <CommandGroup>
                      <CommandGroupLabel>
                        <Text size='xs' color='secondary' weight='medium'>
                          Jump to
                        </Text>
                      </CommandGroupLabel>
                      {jumpToResults.map(item => (
                        <CommandItem key={item.href} onSelect={selectSearchItem}>
                          <CircleDashed className='text-text-primary shrink-0 !icon-md' />
                          <Text size='sm'>{item.name}</Text>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandBody>

                <CommandFooter />
              </CommandContent>
            </Command>

            <TopHeaderSeparator />

            <Button variant='ghost' size='small' color='neutral' className='py-4 rounded-6'>
              <Text size='xs' weight='medium'>
                Tenant Name
              </Text>
              <span className='text-text-tertiary mx-[-2px]'>•</span>
              <Code size='s' color='secondary'>
                12345
              </Code>
              <ChevronUpDown className='!icon-sm' />
            </Button>

            <NotificationCenter data-testid='notifications'>
              <NotificationCenterTrigger count={NEW_NOTIFICATIONS.length} />
              <NotificationCenterContent>
                <NotificationCenterHeader>
                  <NotificationCenterTitle />
                  <NotificationCenterHeaderActions>
                    <NotificationCenterHeaderAction>
                      Mark all as read
                    </NotificationCenterHeaderAction>
                    <NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                      <a href='#notification-settings'>
                        <Settings />
                      </a>
                    </NotificationCenterHeaderAction>
                  </NotificationCenterHeaderActions>
                </NotificationCenterHeader>
                <NotificationCenterTabs defaultValue='new'>
                  <NotificationCenterTabsList>
                    <TabsTrigger value='new'>
                      New <NumericBadge size='small'>{NEW_NOTIFICATIONS.length}</NumericBadge>
                    </TabsTrigger>
                    <TabsTrigger value='read'>Read</TabsTrigger>
                  </NotificationCenterTabsList>
                  {NOTIFICATION_TABS.map(tab => (
                    <TabsContent key={tab.value} value={tab.value}>
                      <NotificationCenterBody>
                        <NotificationCenterList>
                          {tab.items.map(item => (
                            <NotificationCenterItem key={item.id} unread={tab.value === 'new'}>
                              <NotificationCenterItemTitle>
                                {item.title}
                              </NotificationCenterItemTitle>
                              <NotificationCenterItemTime value={item.createdAt} />
                              <NotificationCenterItemDescription>
                                {item.description}
                              </NotificationCenterItemDescription>
                            </NotificationCenterItem>
                          ))}
                        </NotificationCenterList>
                      </NotificationCenterBody>
                    </TabsContent>
                  ))}
                </NotificationCenterTabs>
              </NotificationCenterContent>
            </NotificationCenter>

            <DropdownMenu positioning={{ placement: 'bottom-end', gutter: 4 }}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className='inline-flex'>
                    <DropdownMenuTrigger asChild>
                      <Button variant='ghost' size='small' color='neutral' aria-label='Quick Help'>
                        <CircleHelp />
                      </Button>
                    </DropdownMenuTrigger>
                  </span>
                </TooltipTrigger>
                <TooltipContent>Quick help</TooltipContent>
              </Tooltip>

              <DropdownMenuContent className='w-320'>
                <DropdownMenuItem onSelect={openDocumentation}>
                  <DropdownMenuItemIcon>
                    <Book />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Documentation</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Setup, deployment, and how-tos
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openServiceStatus}>
                  <DropdownMenuItemIcon>
                    <Activity />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Service status</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Live uptime and alerts
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openSupport}>
                  <DropdownMenuItemIcon>
                    <LifeBuoy />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Support</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Talk to our team
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuItem onSelect={openBlog}>
                  <DropdownMenuItemIcon>
                    <NotebookText />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Blog</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Security news and updates
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem onSelect={openPlayground}>
                  <DropdownMenuItemIcon>
                    <SquareArrowOutUpRight />
                  </DropdownMenuItemIcon>

                  <DropdownMenuItemContent>
                    <DropdownMenuItemText>Wallarm Playground</DropdownMenuItemText>
                    <Text size='xs' color='secondary'>
                      Try the platform without any setup
                    </Text>
                  </DropdownMenuItemContent>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
            <NavRailItem
              icon={CircleDashed}
              label='Edge'
              shortcut={['G', 'E']}
              active={activeProduct === 'edge'}
              onClick={handleEdgeClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='AI Hypervisor'
              shortcut={['G', 'A']}
              active={activeProduct === 'ai-hypervisor'}
              onClick={handleAiHypervisorClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='Infra Discovery'
              shortcut={['G', 'I']}
              active={activeProduct === 'infra-discovery'}
              onClick={handleInfraDiscoveryClick}
            />
            <NavRailItem
              icon={CircleDashed}
              label='Security Testing'
              shortcut={['G', 'T']}
              active={activeProduct === 'security-testing'}
              onClick={handleSecurityTestingClick}
            />
          </NavRailBody>
          <NavRailFooter>
            <NavRailItem
              icon={Settings}
              label='Settings'
              shortcut={['G', 'S']}
              active={activeProduct === 'settings'}
              onClick={handleSettingsClick}
            />
            <DropdownMenu
              positioning={{ placement: 'right-end', gutter: 6, offset: { crossAxis: 12 } }}
            >
              <DropdownMenuTrigger>
                <NavRailItem icon={UserRound} label={USER_NAME} avatar />
              </DropdownMenuTrigger>
              <DropdownMenuContent className='w-256'>
                <div className='rounded-6 border border-border-primary-light bg-states-primary-hover px-8 py-8 mb-4'>
                  <Avatar size='md'>
                    <AvatarImage />
                    <AvatarFallback name={USER_NAME} />
                    <AvatarContent>
                      <AvatarName>{USER_NAME}</AvatarName>
                      <AvatarDescription>{USER_EMAIL}</AvatarDescription>
                    </AvatarContent>
                  </Avatar>
                </div>
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <Settings />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Profile settings</DropdownMenuItemText>
                </DropdownMenuItem>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PencilRuler />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Appearance</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {THEME_LABELS[theme]} and {FRAME_STYLE_LABELS[frameStyle].toLowerCase()}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-132'>
                    <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
                      {THEMES.map(t => (
                        <DropdownMenuRadioItem key={t} value={t}>
                          <DropdownMenuItemText>{THEME_LABELS[t]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup
                      value={frameStyle}
                      onValueChange={handleFrameStyleChange}
                    >
                      {FRAME_STYLES.map(style => (
                        <DropdownMenuRadioItem key={style} value={style}>
                          <DropdownMenuItemIcon>
                            <span className='flex size-16 items-center justify-center'>
                              <span
                                className={cn('size-8 rounded-full', FRAME_STYLE_SWATCH[style])}
                              />
                            </span>
                          </DropdownMenuItemIcon>
                          <DropdownMenuItemText>{FRAME_STYLE_LABELS[style]}</DropdownMenuItemText>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTriggerItem>
                    <DropdownMenuItemIcon>
                      <PanelLeftDashed />
                    </DropdownMenuItemIcon>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>Sidebar mode</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {SIDEBAR_MODE_LABELS[sidebarMode]}
                      </Text>
                    </DropdownMenuItemContent>
                  </DropdownMenuTriggerItem>
                  <DropdownMenuContent className='w-200'>
                    <DropdownMenuRadioGroup
                      value={sidebarMode}
                      onValueChange={handleSidebarModeChange}
                    >
                      {SIDEBAR_MODE_GROUPS.map((group, index) => (
                        <Fragment key={group.join('-')}>
                          {index > 0 && <DropdownMenuSeparator />}
                          {group.map(mode => (
                            <DropdownMenuRadioItem key={mode} value={mode}>
                              <DropdownMenuItemText>
                                {SIDEBAR_MODE_LABELS[mode]}
                              </DropdownMenuItemText>
                            </DropdownMenuRadioItem>
                          ))}
                        </Fragment>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <DropdownMenuItemIcon>
                    <LogOut />
                  </DropdownMenuItemIcon>
                  <DropdownMenuItemText>Sign out</DropdownMenuItemText>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </NavRailFooter>
        </NavRail>
      </AppShellRail>

      <AppShellRemote>
        <Outlet />
      </AppShellRemote>
    </AppShell>
  );
};

// The product of a route param, looked up without trusting the param to be one.
const PRODUCT_CONFIGS_BY_ID = new Map(Object.entries(PRODUCT_CONFIGS));

/**
 * One product remote. The router owns the URL: `RemoteShell` gets the router's pathname
 * through `pathname` and hands its own navigations back through `onNavigate`. The router
 * has no `basepath`, so both sides use the full pathname (`/edge/...`).
 */
const RouterProductRemote: FC = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const { product } = useParams({ strict: false });
  const entry = PRODUCT_CONFIGS_BY_ID.get(product ?? '');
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

/**
 * `AppShell` and a `RemoteShell` per product on one TanStack Router: the root route is
 * the shell (rail → `navigate`, `AppShellRemote` → `<Outlet />`), `/$product` is the
 * remote (`RemoteShell` with `pathname` + `onNavigate`, content → `<Outlet />`), and
 * `/$product/$` is the page. Every way of moving — the rail, the nav panel, the
 * breadcrumbs, links in the page — goes through the router, and the active items follow.
 */
export const WithTanStackRouter: StoryFn<AppShellProps> = () => {
  const [router] = useState(createShellRouter);

  return <RouterProvider router={router} />;
};
