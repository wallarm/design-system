import type { FC, ReactNode } from 'react';
import { Link as RouterLink, useNavigate, useRouterState } from '@tanstack/react-router';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { edgeNavConfig, StoryRouter } from '../../../components/AppShell/story-content';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
import { Link } from '../Link';
import { Page, PageContent, PageHeader, PageTitle } from '../Page';
import {
  RemoteShell,
  RemoteShellBreadcrumb,
  RemoteShellContent,
  RemoteShellPanel,
  useRemoteShellContext,
} from './index';

const DESCRIPTION = [
  'The lab RemoteShell above, the DS `RemoteShell` story below, each on its own TanStack Router at the same path.',
  'The shell, its content area, the nav matching and the panel items are the DS files re-exported, so they match by construction.',
  'The breadcrumbs are the lab Breadcrumbs (the scope switcher on the lab DropdownMenu), and the panel header actions the lab Button and Tooltip.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/RemoteShell',
  component: RemoteShell,
  subcomponents: { RemoteShellPanel, RemoteShellBreadcrumb, RemoteShellContent },
  parameters: { layout: 'fullscreen', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof RemoteShell>;

export default meta;

type Story = StoryFn<typeof meta>;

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

const EDGE_LINKS = [
  { to: '/edge/overview', label: 'Edge overview' },
  { to: '/edge/data-planes/production/services', label: 'Production → Services' },
  { to: '/edge/data-planes/staging/overview', label: 'Staging → Overview' },
  { to: '/edge/data-planes/production/nodes/node-2/metrics', label: 'Node 2 → Metrics' },
];

// The page a product renders in the shell, as in the DS story (it reads the shell's context).
const EdgePage: FC = () => {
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
          <Text size='sm' color='secondary'>
            These are router links in the page, not shell navigation — the panel and the breadcrumbs
            follow them.
          </Text>
          <ul className='flex flex-col gap-4'>
            {EDGE_LINKS.map(link => (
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

// The DS story's body, the integration a product writes: under its router, it hands the shell the
// router's pathname and takes its navigations back.
const EdgeShell: FC = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const handleNavigate = (to: string) => {
    navigate({ to });
  };

  return (
    <div className='h-screen bg-bg-page-bg'>
      <RemoteShell
        config={edgeNavConfig}
        basePath='/edge'
        pathname={pathname}
        onNavigate={handleNavigate}
      >
        <RemoteShellPanel resizable />
        <RemoteShellBreadcrumb />
        <RemoteShellContent>
          <EdgePage />
        </RemoteShellContent>
      </RemoteShell>
    </div>
  );
};

// DS: Basic, written by hand from components/RemoteShell/RemoteShell.stories.tsx (not by the
// lab-ds-halves codemod: its hooks read the router of the DS meta's decorator, so they stay in a
// component under that router instead of being hoisted into the lab story).
const DsEdgePage: FC = () => {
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
          <DS.Text size='sm' color='secondary'>
            These are router links in the page, not shell navigation — the panel and the breadcrumbs
            follow them.
          </DS.Text>
          <ul className='flex flex-col gap-4'>
            {EDGE_LINKS.map(link => (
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

const DsEdgeShell: FC = () => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const handleDsNavigate = (to: string) => {
    navigate({ to });
  };

  return (
    <div className='h-screen bg-bg-page-bg'>
      <DS.RemoteShell
        config={edgeNavConfig}
        basePath='/edge'
        pathname={pathname}
        onNavigate={handleDsNavigate}
      >
        <DS.RemoteShellPanel resizable />
        <DS.RemoteShellBreadcrumb />
        <DS.RemoteShellContent>
          <DsEdgePage />
        </DS.RemoteShellContent>
      </DS.RemoteShell>
    </div>
  );
};

// Each half has its own router (a story-only harness, as the DS meta's decorator), so the lab
// half renders on its own too (`labStory`, the agent view).
/** A product on TanStack Router: `pathname` from the router, `onNavigate` calls `navigate`. */
export const Basic: Story = () =>
  side(
    <StoryRouter initialPath='/edge/overview'>
      <EdgeShell />
    </StoryRouter>,
    <StoryRouter initialPath='/edge/overview'>
      <DsEdgeShell />
    </StoryRouter>,
  );
