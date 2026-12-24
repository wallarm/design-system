import { Fragment, type ReactNode, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

// The DS AppShell files: a layout, a header row and an ambient layer, no Ark (its twin is pending).
import { AppShell } from '../../../components/AppShell/AppShell';
import { AppShellHeader } from '../../../components/AppShell/AppShellHeader';
import { WallarmLogo as DsWallarmLogo } from '../../../components/AppShell/story-content';
import { WallarmLogo } from '../../../components/AppShell/story-content/_storyWallarmLogo';
import * as DSTopHeader from '../../../components/TopHeader';
import {
  Activity,
  Book,
  CheckCheck,
  CircleHelp,
  History,
  LifeBuoy,
  NotebookText,
  Settings,
  SquareArrowOutUpRight,
  TriangleAlert,
} from '../../../icons';
import * as DS from '../../../index';
import { Button } from '../Button';
import { ChatTrigger } from '../Chat';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemContent,
  DropdownMenuItemIcon,
  DropdownMenuItemText,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import {
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIllustration,
  EmptyStateMessage,
  EmptyStateTitle,
} from '../EmptyState';
import { NumericBadge } from '../NumericBadge';
import { VStack } from '../Stack';
import { TabsContent, TabsTrigger } from '../Tabs';
import { Text } from '../Text';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { TopHeader, TopHeaderActions, TopHeaderLogo, TopHeaderSeparator } from '../TopHeader';
import {
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterContent,
  NotificationCenterEmpty,
  NotificationCenterHeader,
  NotificationCenterHeaderAction,
  NotificationCenterHeaderActions,
  NotificationCenterItem,
  NotificationCenterItemActions,
  NotificationCenterItemDescription,
  NotificationCenterItemTime,
  NotificationCenterItemTitle,
  NotificationCenterList,
  NotificationCenterSkeleton,
  NotificationCenterTabs,
  NotificationCenterTabsList,
  NotificationCenterTitle,
  NotificationCenterTrigger,
} from './index';

const DESCRIPTION = [
  'The lab NotificationCenter above, the DS `Messaging/NotificationCenter` story below, in the same state.',
  'The list, item, description and actions are the DS file re-exported (no Ark). The root, content and title sit on the lab Popover (`PopoverTitle` names the dialog), the title card closes it through `usePopoverOpen` (`close-press`), the tabs and body on the lab Tabs and ScrollArea (panel CSS keyed on `data-slot`), the bell and the time on the lab Tooltip and Button, the time on the lab formatter.',
  'What differs: no Ark `ids` (the tooltip anchors to the bell node), `onOpenChange(open, details)` with `defaultOpen`, and the kernel parts keep their own `data-slot`: the bell and header actions `button`, the content `popover-content`, the title `popover-title`, the body `scroll-area` (no DS class reads the NotificationCenter ones).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/NotificationCenter',
  component: NotificationCenter,
  subcomponents: {
    NotificationCenterTrigger,
    NotificationCenterContent,
    NotificationCenterHeader,
    NotificationCenterTitle,
    NotificationCenterHeaderActions,
    NotificationCenterHeaderAction,
    NotificationCenterTabs,
    NotificationCenterTabsList,
    NotificationCenterBody,
    NotificationCenterList,
    NotificationCenterItem,
    NotificationCenterItemTitle,
    NotificationCenterItemTime,
    NotificationCenterItemDescription,
    NotificationCenterItemActions,
    NotificationCenterEmpty,
    NotificationCenterSkeleton,
  },
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof NotificationCenter>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

const MINUTE = 60_000;
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * MINUTE);

const MANY_NOTIFICATIONS = Array.from({ length: 24 }, (_, index) => ({
  id: `node-${index}`,
  title: `Node wallarm-node-${index + 1} is offline`,
  description: 'No heartbeat for 15 minutes. Traffic fails over to the remaining nodes.',
  createdAt: minutesAgo(index * 37 + 1),
}));

// The DS InTopHeader story's quick help menu (Ark) as data for the lab DropdownMenu.
const QUICK_HELP_POSITIONING = { placement: 'bottom-end', gutter: 4 } as const;
const openDocs = () => window.open('https://docs.wallarm.com/', '_blank');
const openStatus = () => window.open('https://status.wallarm.com/', '_blank');
const openSupport = () => window.open('mailto:support@wallarm.com');
const openBlog = () => window.open('https://lab.wallarm.com', '_blank');
const openPlayground = () => window.open('https://playground.wallarm.com', '_blank');
const QUICK_HELP: {
  text: string;
  hint: string;
  icon: ReactNode;
  onSelect: () => void;
  separated?: boolean;
}[] = [
  {
    text: 'Documentation',
    hint: 'Setup, deployment, and how-tos',
    icon: <Book />,
    onSelect: openDocs,
  },
  {
    text: 'Service status',
    hint: 'Live uptime and alerts',
    icon: <Activity />,
    onSelect: openStatus,
  },
  { text: 'Support', hint: 'Talk to our team', icon: <LifeBuoy />, onSelect: openSupport },
  { text: 'Blog', hint: 'Security news and updates', icon: <NotebookText />, onSelect: openBlog },
  {
    text: 'Wallarm Playground',
    hint: 'Try the platform without any setup',
    icon: <SquareArrowOutUpRight />,
    onSelect: openPlayground,
    separated: true,
  },
];

/**
 * The four kinds of notification are plain composition: two actions for a decision, one call to
 * action for triage and digests, none for an FYI. `data-analytics-id` goes on the title and on
 * each action button.
 */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex h-[720px] justify-end'>
        <NotificationCenter data-testid='notification-center'>
          <NotificationCenterTrigger count={5} data-analytics-id='notifications-open' />
          <NotificationCenterContent>
            <NotificationCenterHeader>
              <NotificationCenterTitle />
              <NotificationCenterHeaderActions>
                <NotificationCenterHeaderAction data-analytics-id='notifications-mark-all-read'>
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
                  New <NumericBadge size='small'>5</NumericBadge>
                </TabsTrigger>
                <TabsTrigger value='read'>Read</TabsTrigger>
              </NotificationCenterTabsList>
              <TabsContent value='new'>
                <NotificationCenterBody>
                  <NotificationCenterList>
                    <NotificationCenterItem unread data-testid='notification-center--item-patch'>
                      <NotificationCenterItemTitle data-analytics-id='notification-open'>
                        Apply a virtual patch to api.example.com?
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(3)} />
                      <NotificationCenterItemDescription>
                        Wally drafted a patch for the SQL injection on POST /v1/orders. It blocks
                        the payload without touching the code.
                      </NotificationCenterItemDescription>
                      <NotificationCenterItemActions>
                        <Button size='small' data-analytics-id='notification-patch-approve'>
                          Approve
                        </Button>
                        <Button
                          size='small'
                          variant='outline'
                          color='neutral'
                          data-analytics-id='notification-patch-reject'
                        >
                          Reject
                        </Button>
                      </NotificationCenterItemActions>
                    </NotificationCenterItem>
                    <NotificationCenterItem unread>
                      <NotificationCenterItemTitle data-analytics-id='notification-open'>
                        New attack detected on api.example.com
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(9)} />
                      <NotificationCenterItemDescription>
                        214 SQL injection attempts from 12 IPs in the last 10 minutes.
                      </NotificationCenterItemDescription>
                      <NotificationCenterItemActions>
                        <Button size='small' data-analytics-id='notification-view-attacks'>
                          View attacks
                        </Button>
                      </NotificationCenterItemActions>
                    </NotificationCenterItem>
                    <NotificationCenterItem unread>
                      <NotificationCenterItemTitle data-analytics-id='notification-open'>
                        Node wallarm-node-3 is offline
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(22)} />
                      <NotificationCenterItemDescription>
                        No heartbeat for 15 minutes. Traffic fails over to wallarm-node-1.
                      </NotificationCenterItemDescription>
                    </NotificationCenterItem>
                    <NotificationCenterItem unread>
                      <NotificationCenterItemTitle data-analytics-id='notification-open'>
                        Filtering rules updated
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(60)} />
                      <NotificationCenterItemDescription>
                        All nodes picked up the latest rule set. Nothing to do.
                      </NotificationCenterItemDescription>
                    </NotificationCenterItem>
                    <NotificationCenterItem unread>
                      <NotificationCenterItemTitle data-analytics-id='notification-open'>
                        Weekly API discovery report is ready
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(120)} />
                      <NotificationCenterItemDescription>
                        38 new endpoints this week, 5 of them handling sensitive data.
                      </NotificationCenterItemDescription>
                      <NotificationCenterItemActions>
                        <Button size='small' data-analytics-id='notification-view-report'>
                          View report
                        </Button>
                      </NotificationCenterItemActions>
                    </NotificationCenterItem>
                  </NotificationCenterList>
                </NotificationCenterBody>
              </TabsContent>
              <TabsContent value='read'>
                <NotificationCenterBody>
                  <NotificationCenterList>
                    <NotificationCenterItem>
                      <NotificationCenterItemTitle>
                        Node wallarm-node-2 is back online
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(60 * 24)} />
                      <NotificationCenterItemDescription>
                        The node reconnected and is filtering traffic again.
                      </NotificationCenterItemDescription>
                    </NotificationCenterItem>
                  </NotificationCenterList>
                </NotificationCenterBody>
              </TabsContent>
            </NotificationCenterTabs>
          </NotificationCenterContent>
        </NotificationCenter>
      </div>
    </div>
    {/* DS: Basic (from components/NotificationCenter/NotificationCenter.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex h-[720px] justify-end'>
        <DS.NotificationCenter data-testid='notification-center'>
          <DS.NotificationCenterTrigger count={5} data-analytics-id='notifications-open' />
          <DS.NotificationCenterContent>
            <DS.NotificationCenterHeader>
              <DS.NotificationCenterTitle />
              <DS.NotificationCenterHeaderActions>
                <DS.NotificationCenterHeaderAction data-analytics-id='notifications-mark-all-read'>
                  Mark all as read
                </DS.NotificationCenterHeaderAction>
                <DS.NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                  <a href='#notification-settings'>
                    <Settings />
                  </a>
                </DS.NotificationCenterHeaderAction>
              </DS.NotificationCenterHeaderActions>
            </DS.NotificationCenterHeader>
            <DS.NotificationCenterTabs defaultValue='new'>
              <DS.NotificationCenterTabsList>
                <DS.TabsTrigger value='new'>
                  New <DS.NumericBadge size='small'>5</DS.NumericBadge>
                </DS.TabsTrigger>
                <DS.TabsTrigger value='read'>Read</DS.TabsTrigger>
              </DS.NotificationCenterTabsList>
              <DS.TabsContent value='new'>
                <DS.NotificationCenterBody>
                  <DS.NotificationCenterList>
                    <DS.NotificationCenterItem unread data-testid='notification-center--item-patch'>
                      <DS.NotificationCenterItemTitle data-analytics-id='notification-open'>
                        Apply a virtual patch to api.example.com?
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(3)} />
                      <DS.NotificationCenterItemDescription>
                        Wally drafted a patch for the SQL injection on POST /v1/orders. It blocks
                        the payload without touching the code.
                      </DS.NotificationCenterItemDescription>
                      <DS.NotificationCenterItemActions>
                        <DS.Button size='small' data-analytics-id='notification-patch-approve'>
                          Approve
                        </DS.Button>
                        <DS.Button
                          size='small'
                          variant='outline'
                          color='neutral'
                          data-analytics-id='notification-patch-reject'
                        >
                          Reject
                        </DS.Button>
                      </DS.NotificationCenterItemActions>
                    </DS.NotificationCenterItem>
                    <DS.NotificationCenterItem unread>
                      <DS.NotificationCenterItemTitle data-analytics-id='notification-open'>
                        New attack detected on api.example.com
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(9)} />
                      <DS.NotificationCenterItemDescription>
                        214 SQL injection attempts from 12 IPs in the last 10 minutes.
                      </DS.NotificationCenterItemDescription>
                      <DS.NotificationCenterItemActions>
                        <DS.Button size='small' data-analytics-id='notification-view-attacks'>
                          View attacks
                        </DS.Button>
                      </DS.NotificationCenterItemActions>
                    </DS.NotificationCenterItem>
                    <DS.NotificationCenterItem unread>
                      <DS.NotificationCenterItemTitle data-analytics-id='notification-open'>
                        Node wallarm-node-3 is offline
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(22)} />
                      <DS.NotificationCenterItemDescription>
                        No heartbeat for 15 minutes. Traffic fails over to wallarm-node-1.
                      </DS.NotificationCenterItemDescription>
                    </DS.NotificationCenterItem>
                    <DS.NotificationCenterItem unread>
                      <DS.NotificationCenterItemTitle data-analytics-id='notification-open'>
                        Filtering rules updated
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(60)} />
                      <DS.NotificationCenterItemDescription>
                        All nodes picked up the latest rule set. Nothing to do.
                      </DS.NotificationCenterItemDescription>
                    </DS.NotificationCenterItem>
                    <DS.NotificationCenterItem unread>
                      <DS.NotificationCenterItemTitle data-analytics-id='notification-open'>
                        Weekly API discovery report is ready
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(120)} />
                      <DS.NotificationCenterItemDescription>
                        38 new endpoints this week, 5 of them handling sensitive data.
                      </DS.NotificationCenterItemDescription>
                      <DS.NotificationCenterItemActions>
                        <DS.Button size='small' data-analytics-id='notification-view-report'>
                          View report
                        </DS.Button>
                      </DS.NotificationCenterItemActions>
                    </DS.NotificationCenterItem>
                  </DS.NotificationCenterList>
                </DS.NotificationCenterBody>
              </DS.TabsContent>
              <DS.TabsContent value='read'>
                <DS.NotificationCenterBody>
                  <DS.NotificationCenterList>
                    <DS.NotificationCenterItem>
                      <DS.NotificationCenterItemTitle>
                        Node wallarm-node-2 is back online
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(60 * 24)} />
                      <DS.NotificationCenterItemDescription>
                        The node reconnected and is filtering traffic again.
                      </DS.NotificationCenterItemDescription>
                    </DS.NotificationCenterItem>
                  </DS.NotificationCenterList>
                </DS.NotificationCenterBody>
              </DS.TabsContent>
            </DS.NotificationCenterTabs>
          </DS.NotificationCenterContent>
        </DS.NotificationCenter>
      </div>
    </div>
  </DS.VStack>
);

/**
 * Read items drop the dot and show their age; the tab opens on Read here through `defaultValue`.
 */
export const ReadTab: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex h-[720px] justify-end'>
        <NotificationCenter data-testid='notification-center'>
          <NotificationCenterTrigger />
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
            <NotificationCenterTabs defaultValue='read'>
              <NotificationCenterTabsList>
                <TabsTrigger value='new'>New</TabsTrigger>
                <TabsTrigger value='read'>Read</TabsTrigger>
              </NotificationCenterTabsList>
              <TabsContent value='read'>
                <NotificationCenterBody>
                  <NotificationCenterList>
                    <NotificationCenterItem>
                      <NotificationCenterItemTitle>
                        Apply a virtual patch to api.example.com?
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(60 * 24)} />
                      <NotificationCenterItemDescription>
                        Approved. The patch is live on all nodes.
                      </NotificationCenterItemDescription>
                    </NotificationCenterItem>
                    <NotificationCenterItem>
                      <NotificationCenterItemTitle>
                        New attack detected on api.example.com
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(60 * 24 * 2)} />
                      <NotificationCenterItemDescription>
                        214 SQL injection attempts from 12 IPs in the last 10 minutes.
                      </NotificationCenterItemDescription>
                    </NotificationCenterItem>
                    <NotificationCenterItem>
                      <NotificationCenterItemTitle>
                        Node wallarm-node-3 is offline
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(60 * 24 * 3)} />
                      <NotificationCenterItemDescription>
                        No heartbeat for 15 minutes. Traffic fails over to wallarm-node-1.
                      </NotificationCenterItemDescription>
                    </NotificationCenterItem>
                    <NotificationCenterItem>
                      <NotificationCenterItemTitle>
                        Weekly API discovery report is ready
                      </NotificationCenterItemTitle>
                      <NotificationCenterItemTime value={minutesAgo(60 * 24 * 7)} />
                      <NotificationCenterItemDescription>
                        38 new endpoints this week, 5 of them handling sensitive data.
                      </NotificationCenterItemDescription>
                    </NotificationCenterItem>
                  </NotificationCenterList>
                </NotificationCenterBody>
              </TabsContent>
            </NotificationCenterTabs>
          </NotificationCenterContent>
        </NotificationCenter>
      </div>
    </div>
    {/* DS: ReadTab (from components/NotificationCenter/NotificationCenter.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex h-[720px] justify-end'>
        <DS.NotificationCenter data-testid='notification-center'>
          <DS.NotificationCenterTrigger />
          <DS.NotificationCenterContent>
            <DS.NotificationCenterHeader>
              <DS.NotificationCenterTitle />
              <DS.NotificationCenterHeaderActions>
                <DS.NotificationCenterHeaderAction disabled>
                  Mark all as read
                </DS.NotificationCenterHeaderAction>
                <DS.NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                  <a href='#notification-settings'>
                    <Settings />
                  </a>
                </DS.NotificationCenterHeaderAction>
              </DS.NotificationCenterHeaderActions>
            </DS.NotificationCenterHeader>
            <DS.NotificationCenterTabs defaultValue='read'>
              <DS.NotificationCenterTabsList>
                <DS.TabsTrigger value='new'>New</DS.TabsTrigger>
                <DS.TabsTrigger value='read'>Read</DS.TabsTrigger>
              </DS.NotificationCenterTabsList>
              <DS.TabsContent value='read'>
                <DS.NotificationCenterBody>
                  <DS.NotificationCenterList>
                    <DS.NotificationCenterItem>
                      <DS.NotificationCenterItemTitle>
                        Apply a virtual patch to api.example.com?
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(60 * 24)} />
                      <DS.NotificationCenterItemDescription>
                        Approved. The patch is live on all nodes.
                      </DS.NotificationCenterItemDescription>
                    </DS.NotificationCenterItem>
                    <DS.NotificationCenterItem>
                      <DS.NotificationCenterItemTitle>
                        New attack detected on api.example.com
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(60 * 24 * 2)} />
                      <DS.NotificationCenterItemDescription>
                        214 SQL injection attempts from 12 IPs in the last 10 minutes.
                      </DS.NotificationCenterItemDescription>
                    </DS.NotificationCenterItem>
                    <DS.NotificationCenterItem>
                      <DS.NotificationCenterItemTitle>
                        Node wallarm-node-3 is offline
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(60 * 24 * 3)} />
                      <DS.NotificationCenterItemDescription>
                        No heartbeat for 15 minutes. Traffic fails over to wallarm-node-1.
                      </DS.NotificationCenterItemDescription>
                    </DS.NotificationCenterItem>
                    <DS.NotificationCenterItem>
                      <DS.NotificationCenterItemTitle>
                        Weekly API discovery report is ready
                      </DS.NotificationCenterItemTitle>
                      <DS.NotificationCenterItemTime value={minutesAgo(60 * 24 * 7)} />
                      <DS.NotificationCenterItemDescription>
                        38 new endpoints this week, 5 of them handling sensitive data.
                      </DS.NotificationCenterItemDescription>
                    </DS.NotificationCenterItem>
                  </DS.NotificationCenterList>
                </DS.NotificationCenterBody>
              </DS.TabsContent>
            </DS.NotificationCenterTabs>
          </DS.NotificationCenterContent>
        </DS.NotificationCenter>
      </div>
    </div>
  </DS.VStack>
);

/**
 * Each tab has its own empty state, built from `EmptyState` parts. "Mark all as read" is disabled
 * by the app when nothing is unread.
 */
export const Empty: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex h-[400px] justify-end'>
        <NotificationCenter data-testid='notification-center'>
          <NotificationCenterTrigger />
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
            <NotificationCenterTabs defaultValue='new'>
              <NotificationCenterTabsList>
                <TabsTrigger value='new'>New</TabsTrigger>
                <TabsTrigger value='read'>Read</TabsTrigger>
              </NotificationCenterTabsList>
              <TabsContent value='new'>
                <NotificationCenterBody>
                  <NotificationCenterEmpty>
                    <EmptyStateIllustration>
                      <CheckCheck size='lg' />
                    </EmptyStateIllustration>
                    <EmptyStateMessage>
                      <EmptyStateTitle>You're all caught up</EmptyStateTitle>
                      <EmptyStateDescription>No new notifications.</EmptyStateDescription>
                    </EmptyStateMessage>
                  </NotificationCenterEmpty>
                </NotificationCenterBody>
              </TabsContent>
              <TabsContent value='read'>
                <NotificationCenterBody>
                  <NotificationCenterEmpty>
                    <EmptyStateIllustration>
                      <History size='lg' />
                    </EmptyStateIllustration>
                    <EmptyStateMessage>
                      <EmptyStateTitle>Nothing read yet</EmptyStateTitle>
                      <EmptyStateDescription>
                        Notifications you've read will show up here.
                      </EmptyStateDescription>
                    </EmptyStateMessage>
                  </NotificationCenterEmpty>
                </NotificationCenterBody>
              </TabsContent>
            </NotificationCenterTabs>
          </NotificationCenterContent>
        </NotificationCenter>
      </div>
    </div>
    {/* DS: Empty (from components/NotificationCenter/NotificationCenter.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex h-[400px] justify-end'>
        <DS.NotificationCenter data-testid='notification-center'>
          <DS.NotificationCenterTrigger />
          <DS.NotificationCenterContent>
            <DS.NotificationCenterHeader>
              <DS.NotificationCenterTitle />
              <DS.NotificationCenterHeaderActions>
                <DS.NotificationCenterHeaderAction disabled>
                  Mark all as read
                </DS.NotificationCenterHeaderAction>
                <DS.NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                  <a href='#notification-settings'>
                    <Settings />
                  </a>
                </DS.NotificationCenterHeaderAction>
              </DS.NotificationCenterHeaderActions>
            </DS.NotificationCenterHeader>
            <DS.NotificationCenterTabs defaultValue='new'>
              <DS.NotificationCenterTabsList>
                <DS.TabsTrigger value='new'>New</DS.TabsTrigger>
                <DS.TabsTrigger value='read'>Read</DS.TabsTrigger>
              </DS.NotificationCenterTabsList>
              <DS.TabsContent value='new'>
                <DS.NotificationCenterBody>
                  <DS.NotificationCenterEmpty>
                    <DS.EmptyStateIllustration>
                      <CheckCheck size='lg' />
                    </DS.EmptyStateIllustration>
                    <DS.EmptyStateMessage>
                      <DS.EmptyStateTitle>You're all caught up</DS.EmptyStateTitle>
                      <DS.EmptyStateDescription>No new notifications.</DS.EmptyStateDescription>
                    </DS.EmptyStateMessage>
                  </DS.NotificationCenterEmpty>
                </DS.NotificationCenterBody>
              </DS.TabsContent>
              <DS.TabsContent value='read'>
                <DS.NotificationCenterBody>
                  <DS.NotificationCenterEmpty>
                    <DS.EmptyStateIllustration>
                      <History size='lg' />
                    </DS.EmptyStateIllustration>
                    <DS.EmptyStateMessage>
                      <DS.EmptyStateTitle>Nothing read yet</DS.EmptyStateTitle>
                      <DS.EmptyStateDescription>
                        Notifications you've read will show up here.
                      </DS.EmptyStateDescription>
                    </DS.EmptyStateMessage>
                  </DS.NotificationCenterEmpty>
                </DS.NotificationCenterBody>
              </DS.TabsContent>
            </DS.NotificationCenterTabs>
          </DS.NotificationCenterContent>
        </DS.NotificationCenter>
      </div>
    </div>
  </DS.VStack>
);

/**
 * While the inbox loads, the body shows placeholder rows and the bell has no badge yet.
 */
export const Loading: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex h-[400px] justify-end'>
        <NotificationCenter data-testid='notification-center'>
          <NotificationCenterTrigger />
          <NotificationCenterContent>
            <NotificationCenterHeader>
              <NotificationCenterTitle />
            </NotificationCenterHeader>
            <NotificationCenterBody>
              <NotificationCenterSkeleton />
            </NotificationCenterBody>
          </NotificationCenterContent>
        </NotificationCenter>
      </div>
    </div>
    {/* DS: Loading (from components/NotificationCenter/NotificationCenter.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex h-[400px] justify-end'>
        <DS.NotificationCenter data-testid='notification-center'>
          <DS.NotificationCenterTrigger />
          <DS.NotificationCenterContent>
            <DS.NotificationCenterHeader>
              <DS.NotificationCenterTitle />
            </DS.NotificationCenterHeader>
            <DS.NotificationCenterBody>
              <DS.NotificationCenterSkeleton />
            </DS.NotificationCenterBody>
          </DS.NotificationCenterContent>
        </DS.NotificationCenter>
      </div>
    </div>
  </DS.VStack>
);

/**
 * A failed load reuses `NotificationCenterEmpty` with a retry button. Tabs are optional: here the
 * body sits straight under the header.
 */
export const ErrorState: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex h-[400px] justify-end'>
        <NotificationCenter data-testid='notification-center'>
          <NotificationCenterTrigger />
          <NotificationCenterContent>
            <NotificationCenterHeader>
              <NotificationCenterTitle />
            </NotificationCenterHeader>
            <NotificationCenterBody>
              <NotificationCenterEmpty>
                <EmptyStateIllustration>
                  <TriangleAlert size='lg' />
                </EmptyStateIllustration>
                <EmptyStateMessage>
                  <EmptyStateTitle>Couldn't load notifications</EmptyStateTitle>
                  <EmptyStateDescription>
                    Something went wrong. Refresh the page or try again later.
                  </EmptyStateDescription>
                </EmptyStateMessage>
                <EmptyStateActions>
                  <Button variant='outline' color='neutral' data-analytics-id='notifications-retry'>
                    Try again
                  </Button>
                </EmptyStateActions>
              </NotificationCenterEmpty>
            </NotificationCenterBody>
          </NotificationCenterContent>
        </NotificationCenter>
      </div>
    </div>
    {/* DS: ErrorState (from components/NotificationCenter/NotificationCenter.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex h-[400px] justify-end'>
        <DS.NotificationCenter data-testid='notification-center'>
          <DS.NotificationCenterTrigger />
          <DS.NotificationCenterContent>
            <DS.NotificationCenterHeader>
              <DS.NotificationCenterTitle />
            </DS.NotificationCenterHeader>
            <DS.NotificationCenterBody>
              <DS.NotificationCenterEmpty>
                <DS.EmptyStateIllustration>
                  <TriangleAlert size='lg' />
                </DS.EmptyStateIllustration>
                <DS.EmptyStateMessage>
                  <DS.EmptyStateTitle>Couldn't load notifications</DS.EmptyStateTitle>
                  <DS.EmptyStateDescription>
                    Something went wrong. Refresh the page or try again later.
                  </DS.EmptyStateDescription>
                </DS.EmptyStateMessage>
                <DS.EmptyStateActions>
                  <DS.Button
                    variant='outline'
                    color='neutral'
                    data-analytics-id='notifications-retry'
                  >
                    Try again
                  </DS.Button>
                </DS.EmptyStateActions>
              </DS.NotificationCenterEmpty>
            </DS.NotificationCenterBody>
          </DS.NotificationCenterContent>
        </DS.NotificationCenter>
      </div>
    </div>
  </DS.VStack>
);

/**
 * Past 640px the list scrolls inside the body while the header and tabs stay put.
 */
export const ManyItems: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex h-[720px] justify-end'>
        <NotificationCenter data-testid='notification-center'>
          <NotificationCenterTrigger count={MANY_NOTIFICATIONS.length} />
          <NotificationCenterContent>
            <NotificationCenterHeader>
              <NotificationCenterTitle />
              <NotificationCenterHeaderActions>
                <NotificationCenterHeaderAction>Mark all as read</NotificationCenterHeaderAction>
              </NotificationCenterHeaderActions>
            </NotificationCenterHeader>
            <NotificationCenterTabs defaultValue='new'>
              <NotificationCenterTabsList>
                <TabsTrigger value='new'>
                  New <NumericBadge size='small'>{MANY_NOTIFICATIONS.length}</NumericBadge>
                </TabsTrigger>
                <TabsTrigger value='read'>Read</TabsTrigger>
              </NotificationCenterTabsList>
              <TabsContent value='new'>
                <NotificationCenterBody>
                  <NotificationCenterList>
                    {MANY_NOTIFICATIONS.map(notification => (
                      <NotificationCenterItem key={notification.id} unread>
                        <NotificationCenterItemTitle>
                          {notification.title}
                        </NotificationCenterItemTitle>
                        <NotificationCenterItemTime value={notification.createdAt} />
                        <NotificationCenterItemDescription>
                          {notification.description}
                        </NotificationCenterItemDescription>
                      </NotificationCenterItem>
                    ))}
                  </NotificationCenterList>
                </NotificationCenterBody>
              </TabsContent>
            </NotificationCenterTabs>
          </NotificationCenterContent>
        </NotificationCenter>
      </div>
    </div>
    {/* DS: ManyItems (from components/NotificationCenter/NotificationCenter.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex h-[720px] justify-end'>
        <DS.NotificationCenter data-testid='notification-center'>
          <DS.NotificationCenterTrigger count={MANY_NOTIFICATIONS.length} />
          <DS.NotificationCenterContent>
            <DS.NotificationCenterHeader>
              <DS.NotificationCenterTitle />
              <DS.NotificationCenterHeaderActions>
                <DS.NotificationCenterHeaderAction>
                  Mark all as read
                </DS.NotificationCenterHeaderAction>
              </DS.NotificationCenterHeaderActions>
            </DS.NotificationCenterHeader>
            <DS.NotificationCenterTabs defaultValue='new'>
              <DS.NotificationCenterTabsList>
                <DS.TabsTrigger value='new'>
                  New <DS.NumericBadge size='small'>{MANY_NOTIFICATIONS.length}</DS.NumericBadge>
                </DS.TabsTrigger>
                <DS.TabsTrigger value='read'>Read</DS.TabsTrigger>
              </DS.NotificationCenterTabsList>
              <DS.TabsContent value='new'>
                <DS.NotificationCenterBody>
                  <DS.NotificationCenterList>
                    {MANY_NOTIFICATIONS.map(notification => (
                      <DS.NotificationCenterItem key={notification.id} unread>
                        <DS.NotificationCenterItemTitle>
                          {notification.title}
                        </DS.NotificationCenterItemTitle>
                        <DS.NotificationCenterItemTime value={notification.createdAt} />
                        <DS.NotificationCenterItemDescription>
                          {notification.description}
                        </DS.NotificationCenterItemDescription>
                      </DS.NotificationCenterItem>
                    ))}
                  </DS.NotificationCenterList>
                </DS.NotificationCenterBody>
              </DS.TabsContent>
            </DS.NotificationCenterTabs>
          </DS.NotificationCenterContent>
        </DS.NotificationCenter>
      </div>
    </div>
  </DS.VStack>
);

const openDocumentation = () => window.open('https://docs.wallarm.com/', '_blank');

const openServiceStatus = () => window.open('https://status.wallarm.com/', '_blank');

/**
 * Where it lives: the bell in the shell's top header, between the AI Assistant toggle and Quick
 * help, opening right-aligned under the button. The lab half
 * holds the DS AppShell files (no Ark), the lab ChatTrigger and a lab Quick help menu.
 */
export const InTopHeader: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <AppShell ambient={false} className='h-[720px]'>
        <AppShellHeader>
          <TopHeader>
            <TopHeaderLogo href='/'>
              <WallarmLogo />
            </TopHeaderLogo>
            <TopHeaderActions>
              <Button variant='ghost' size='small' color='neutral'>
                Tenant Name
              </Button>
              <TopHeaderSeparator />
              <ChatTrigger />
              <NotificationCenter data-testid='notification-center'>
                <NotificationCenterTrigger count={2} />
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
                        New <NumericBadge size='small'>2</NumericBadge>
                      </TabsTrigger>
                      <TabsTrigger value='read'>Read</TabsTrigger>
                    </NotificationCenterTabsList>
                    <TabsContent value='new'>
                      <NotificationCenterBody>
                        <NotificationCenterList>
                          <NotificationCenterItem unread>
                            <NotificationCenterItemTitle>
                              New attack detected on api.example.com
                            </NotificationCenterItemTitle>
                            <NotificationCenterItemTime value={minutesAgo(3)} />
                            <NotificationCenterItemDescription>
                              214 SQL injection attempts from 12 IPs in the last 10 minutes.
                            </NotificationCenterItemDescription>
                            <NotificationCenterItemActions>
                              <Button size='small'>View attacks</Button>
                            </NotificationCenterItemActions>
                          </NotificationCenterItem>
                          <NotificationCenterItem unread>
                            <NotificationCenterItemTitle>
                              Node wallarm-node-3 is offline
                            </NotificationCenterItemTitle>
                            <NotificationCenterItemTime value={minutesAgo(22)} />
                            <NotificationCenterItemDescription>
                              No heartbeat for 15 minutes. Traffic fails over to wallarm-node-1.
                            </NotificationCenterItemDescription>
                          </NotificationCenterItem>
                        </NotificationCenterList>
                      </NotificationCenterBody>
                    </TabsContent>
                    <TabsContent value='read'>
                      <NotificationCenterBody>
                        <NotificationCenterList>
                          <NotificationCenterItem>
                            <NotificationCenterItemTitle>
                              Weekly API discovery report is ready
                            </NotificationCenterItemTitle>
                            <NotificationCenterItemTime value={minutesAgo(60 * 24 * 7)} />
                            <NotificationCenterItemDescription>
                              38 new endpoints this week, 5 of them handling sensitive data.
                            </NotificationCenterItemDescription>
                          </NotificationCenterItem>
                        </NotificationCenterList>
                      </NotificationCenterBody>
                    </TabsContent>
                  </NotificationCenterTabs>
                </NotificationCenterContent>
              </NotificationCenter>
              <DropdownMenu positioning={QUICK_HELP_POSITIONING}>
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
                  {QUICK_HELP.map(item => (
                    <Fragment key={item.text}>
                      {item.separated && <DropdownMenuSeparator />}
                      <DropdownMenuItem onSelect={item.onSelect}>
                        <DropdownMenuItemIcon>{item.icon}</DropdownMenuItemIcon>
                        <DropdownMenuItemContent>
                          <DropdownMenuItemText>{item.text}</DropdownMenuItemText>
                          <Text size='xs' color='secondary'>
                            {item.hint}
                          </Text>
                        </DropdownMenuItemContent>
                      </DropdownMenuItem>
                    </Fragment>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </TopHeaderActions>
          </TopHeader>
        </AppShellHeader>
      </AppShell>
    </div>
    {/* DS: InTopHeader (from components/NotificationCenter/NotificationCenter.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.AppShell ambient={false} className='h-[720px]'>
        <DS.AppShellHeader>
          <DS.TopHeader>
            <DS.TopHeaderLogo href='/'>
              <DsWallarmLogo />
            </DS.TopHeaderLogo>
            <DS.TopHeaderActions>
              <DS.Button variant='ghost' size='small' color='neutral'>
                Tenant Name
              </DS.Button>
              <DSTopHeader.TopHeaderSeparator />
              <DS.ChatTrigger />
              <DS.NotificationCenter data-testid='notification-center'>
                <DS.NotificationCenterTrigger count={2} />
                <DS.NotificationCenterContent>
                  <DS.NotificationCenterHeader>
                    <DS.NotificationCenterTitle />
                    <DS.NotificationCenterHeaderActions>
                      <DS.NotificationCenterHeaderAction>
                        Mark all as read
                      </DS.NotificationCenterHeaderAction>
                      <DS.NotificationCenterHeaderAction asChild aria-label='Notification settings'>
                        <a href='#notification-settings'>
                          <Settings />
                        </a>
                      </DS.NotificationCenterHeaderAction>
                    </DS.NotificationCenterHeaderActions>
                  </DS.NotificationCenterHeader>
                  <DS.NotificationCenterTabs defaultValue='new'>
                    <DS.NotificationCenterTabsList>
                      <DS.TabsTrigger value='new'>
                        New <DS.NumericBadge size='small'>2</DS.NumericBadge>
                      </DS.TabsTrigger>
                      <DS.TabsTrigger value='read'>Read</DS.TabsTrigger>
                    </DS.NotificationCenterTabsList>
                    <DS.TabsContent value='new'>
                      <DS.NotificationCenterBody>
                        <DS.NotificationCenterList>
                          <DS.NotificationCenterItem unread>
                            <DS.NotificationCenterItemTitle>
                              New attack detected on api.example.com
                            </DS.NotificationCenterItemTitle>
                            <DS.NotificationCenterItemTime value={minutesAgo(3)} />
                            <DS.NotificationCenterItemDescription>
                              214 SQL injection attempts from 12 IPs in the last 10 minutes.
                            </DS.NotificationCenterItemDescription>
                            <DS.NotificationCenterItemActions>
                              <DS.Button size='small'>View attacks</DS.Button>
                            </DS.NotificationCenterItemActions>
                          </DS.NotificationCenterItem>
                          <DS.NotificationCenterItem unread>
                            <DS.NotificationCenterItemTitle>
                              Node wallarm-node-3 is offline
                            </DS.NotificationCenterItemTitle>
                            <DS.NotificationCenterItemTime value={minutesAgo(22)} />
                            <DS.NotificationCenterItemDescription>
                              No heartbeat for 15 minutes. Traffic fails over to wallarm-node-1.
                            </DS.NotificationCenterItemDescription>
                          </DS.NotificationCenterItem>
                        </DS.NotificationCenterList>
                      </DS.NotificationCenterBody>
                    </DS.TabsContent>
                    <DS.TabsContent value='read'>
                      <DS.NotificationCenterBody>
                        <DS.NotificationCenterList>
                          <DS.NotificationCenterItem>
                            <DS.NotificationCenterItemTitle>
                              Weekly API discovery report is ready
                            </DS.NotificationCenterItemTitle>
                            <DS.NotificationCenterItemTime value={minutesAgo(60 * 24 * 7)} />
                            <DS.NotificationCenterItemDescription>
                              38 new endpoints this week, 5 of them handling sensitive data.
                            </DS.NotificationCenterItemDescription>
                          </DS.NotificationCenterItem>
                        </DS.NotificationCenterList>
                      </DS.NotificationCenterBody>
                    </DS.TabsContent>
                  </DS.NotificationCenterTabs>
                </DS.NotificationCenterContent>
              </DS.NotificationCenter>
              <DS.DropdownMenu positioning={{ placement: 'bottom-end', gutter: 4 }}>
                <DS.Tooltip>
                  <DS.TooltipTrigger asChild>
                    <span className='inline-flex'>
                      <DS.DropdownMenuTrigger asChild>
                        <DS.Button
                          variant='ghost'
                          size='small'
                          color='neutral'
                          aria-label='Quick Help'
                        >
                          <CircleHelp />
                        </DS.Button>
                      </DS.DropdownMenuTrigger>
                    </span>
                  </DS.TooltipTrigger>
                  <DS.TooltipContent>Quick help</DS.TooltipContent>
                </DS.Tooltip>
                <DS.DropdownMenuContent className='w-320'>
                  <DS.DropdownMenuItem onSelect={openDocumentation}>
                    <DS.DropdownMenuItemIcon>
                      <Book />
                    </DS.DropdownMenuItemIcon>
                    <DS.DropdownMenuItemContent>
                      <DS.DropdownMenuItemText>Documentation</DS.DropdownMenuItemText>
                      <DS.Text size='xs' color='secondary'>
                        Setup, deployment, and how-tos
                      </DS.Text>
                    </DS.DropdownMenuItemContent>
                  </DS.DropdownMenuItem>
                  <DS.DropdownMenuItem onSelect={openServiceStatus}>
                    <DS.DropdownMenuItemIcon>
                      <Activity />
                    </DS.DropdownMenuItemIcon>
                    <DS.DropdownMenuItemContent>
                      <DS.DropdownMenuItemText>Service status</DS.DropdownMenuItemText>
                      <DS.Text size='xs' color='secondary'>
                        Live uptime and alerts
                      </DS.Text>
                    </DS.DropdownMenuItemContent>
                  </DS.DropdownMenuItem>
                  <DS.DropdownMenuItem onSelect={openSupport}>
                    <DS.DropdownMenuItemIcon>
                      <LifeBuoy />
                    </DS.DropdownMenuItemIcon>
                    <DS.DropdownMenuItemContent>
                      <DS.DropdownMenuItemText>Support</DS.DropdownMenuItemText>
                      <DS.Text size='xs' color='secondary'>
                        Talk to our team
                      </DS.Text>
                    </DS.DropdownMenuItemContent>
                  </DS.DropdownMenuItem>
                  <DS.DropdownMenuItem onSelect={openBlog}>
                    <DS.DropdownMenuItemIcon>
                      <NotebookText />
                    </DS.DropdownMenuItemIcon>
                    <DS.DropdownMenuItemContent>
                      <DS.DropdownMenuItemText>Blog</DS.DropdownMenuItemText>
                      <DS.Text size='xs' color='secondary'>
                        Security news and updates
                      </DS.Text>
                    </DS.DropdownMenuItemContent>
                  </DS.DropdownMenuItem>
                  <DS.DropdownMenuSeparator />
                  <DS.DropdownMenuItem onSelect={openPlayground}>
                    <DS.DropdownMenuItemIcon>
                      <SquareArrowOutUpRight />
                    </DS.DropdownMenuItemIcon>
                    <DS.DropdownMenuItemContent>
                      <DS.DropdownMenuItemText>Wallarm Playground</DS.DropdownMenuItemText>
                      <DS.Text size='xs' color='secondary'>
                        Try the platform without any setup
                      </DS.Text>
                    </DS.DropdownMenuItemContent>
                  </DS.DropdownMenuItem>
                </DS.DropdownMenuContent>
              </DS.DropdownMenu>
            </DS.TopHeaderActions>
          </DS.TopHeader>
        </DS.AppShellHeader>
      </DS.AppShell>
    </div>
  </DS.VStack>
);

InTopHeader.parameters = { layout: 'fullscreen' };

/**
 * Controlled open state: the app can close the inbox itself, for example after navigating.
 */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(true);

  const handleMarkAllRead = () => setUnread(false);
  const handleItemClick = () => setUnread(false);
  // DS: Controlled (from components/NotificationCenter/NotificationCenter.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsUnread, setDsUnread] = useState(true);
  const handleDsMarkAllRead = () => setDsUnread(false);
  const handleDsItemClick = () => setDsUnread(false);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex h-[400px] justify-end'>
          <NotificationCenter data-testid='notification-center' open={open} onOpenChange={setOpen}>
            <NotificationCenterTrigger count={unread ? 1 : 0} />
            <NotificationCenterContent>
              <NotificationCenterHeader>
                <NotificationCenterTitle />
                <NotificationCenterHeaderActions>
                  <NotificationCenterHeaderAction disabled={!unread} onClick={handleMarkAllRead}>
                    Mark all as read
                  </NotificationCenterHeaderAction>
                </NotificationCenterHeaderActions>
              </NotificationCenterHeader>
              <NotificationCenterBody>
                <NotificationCenterList>
                  <NotificationCenterItem unread={unread}>
                    <NotificationCenterItemTitle onClick={handleItemClick}>
                      Weekly API discovery report is ready
                    </NotificationCenterItemTitle>
                    <NotificationCenterItemTime value={minutesAgo(120)} />
                    <NotificationCenterItemDescription>
                      38 new endpoints this week, 5 of them handling sensitive data.
                    </NotificationCenterItemDescription>
                  </NotificationCenterItem>
                </NotificationCenterList>
              </NotificationCenterBody>
            </NotificationCenterContent>
          </NotificationCenter>
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex h-[400px] justify-end'>
          <DS.NotificationCenter
            data-testid='notification-center'
            open={dsOpen}
            onOpenChange={setDsOpen}
          >
            <DS.NotificationCenterTrigger count={dsUnread ? 1 : 0} />
            <DS.NotificationCenterContent>
              <DS.NotificationCenterHeader>
                <DS.NotificationCenterTitle />
                <DS.NotificationCenterHeaderActions>
                  <DS.NotificationCenterHeaderAction
                    disabled={!dsUnread}
                    onClick={handleDsMarkAllRead}
                  >
                    Mark all as read
                  </DS.NotificationCenterHeaderAction>
                </DS.NotificationCenterHeaderActions>
              </DS.NotificationCenterHeader>
              <DS.NotificationCenterBody>
                <DS.NotificationCenterList>
                  <DS.NotificationCenterItem unread={dsUnread}>
                    <DS.NotificationCenterItemTitle onClick={handleDsItemClick}>
                      Weekly API discovery report is ready
                    </DS.NotificationCenterItemTitle>
                    <DS.NotificationCenterItemTime value={minutesAgo(120)} />
                    <DS.NotificationCenterItemDescription>
                      38 new endpoints this week, 5 of them handling sensitive data.
                    </DS.NotificationCenterItemDescription>
                  </DS.NotificationCenterItem>
                </DS.NotificationCenterList>
              </DS.NotificationCenterBody>
            </DS.NotificationCenterContent>
          </DS.NotificationCenter>
        </div>
      </div>
    </DS.VStack>
  );
};
