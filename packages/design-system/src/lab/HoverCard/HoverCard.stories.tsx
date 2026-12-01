import type { FC } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { AgentAvatar } from '../../components/AgentAvatar';
import { Attribute, AttributeLabel, AttributeValue } from '../../components/Attribute';
import { Badge } from '../../components/Badge';
import { FormatDateTime } from '../../components/FormatDateTime';
import * as ArkStories from '../../components/HoverCard/HoverCard.stories';
import { Link } from '../../components/Link';
import { Separator } from '../../components/Separator';
import { Skeleton } from '../../components/Skeleton';
import { HStack, VStack } from '../../components/Stack';
import { Table, type TableColumnDef } from '../../components/Table';
import { Tag } from '../../components/Tag';
import { Zap } from '../../icons';
import { AgentItem, Avatar, AvatarContent, AvatarFallback, AvatarName } from '../Avatar';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  HoverCard,
  HoverCardAction,
  HoverCardContent,
  HoverCardDescription,
  HoverCardHeader,
  HoverCardTitle,
  HoverCardTrigger,
} from './index';

const DESCRIPTION = [
  'The lab HoverCard (behaviors `hoverCard` primitive, Zag timing) above, the DS `HoverCard` story (Ark) below. All start closed: rest on the name.',
  'Same timing (600 ms open, 300 ms close, any focus opens, blur closes a focus-opened card at once, Escape and an outside press close it from `open`, touch is ignored), placement, classes and the reopen from the exit frame. The lab half uses the lab Avatar, Tooltip and OverflowTooltip; its root test ids start with `lab-`, because the portaled content escapes the wrapper.',
  'What differs: `ids` is gone (nest `TooltipTrigger asChild` on the trigger, see WithTooltip); no `onOpenChange(false)` for a card that never opened (H1); one Escape closes an in-card tooltip before the card. Dropped Zag markup: `data-scope`/`data-part`, `dir`, `data-ownedby`, the ids and the trigger `data-placement`/`data-side`.',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/HoverCard',
  component: HoverCard,
  subcomponents: {
    HoverCardTrigger,
    HoverCardContent,
    HoverCardHeader,
    HoverCardTitle,
    HoverCardDescription,
    HoverCardAction,
  },
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof HoverCard>;

export default meta;

type Story = StoryFn<typeof meta>;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

// Relative to the story's load, as in the DS stories.
const WEEK_AGO = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

export const Agent: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-agent-card'>
        <AgentItem agent='radar' size={20}>
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-agent-card--trigger'>
                <Link href='#' size='md'>
                  Radar
                </Link>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </AgentItem>
        <HoverCardContent>
          <HoverCardHeader>
            <AgentAvatar agent='radar' size={56} state='working' live seed='radar' />
            <HoverCardTitle variant='agent'>Radar</HoverCardTitle>
            <Badge variant='dotted' type='secondary' color='blue'>
              Working
            </Badge>
            <HoverCardDescription>Anomaly Investigation Agent</HoverCardDescription>
          </HoverCardHeader>
          <Separator spacing={6} />
          <Attribute orientation='horizontal' data-testid='lab-agent-card--runs'>
            <AttributeLabel>Runs</AttributeLabel>
            <AttributeValue>
              <HStack gap={4} wrap='wrap' className='min-w-0'>
                <Tag>
                  <Zap />
                  On attack spikes
                </Tag>
              </HStack>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' data-testid='lab-agent-card--latest-run'>
            <AttributeLabel>Latest run</AttributeLabel>
            <AttributeValue>
              <Link href='#' size='md'>
                Run at 00:00
              </Link>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' data-testid='lab-agent-card--approvals'>
            <AttributeLabel>Approvals</AttributeLabel>
            <AttributeValue>
              <Link href='#' size='md'>
                5 pending
              </Link>
            </AttributeValue>
          </Attribute>
          <HoverCardAction asChild>
            <a href='/agents/radar'>View agent</a>
          </HoverCardAction>
        </HoverCardContent>
      </HoverCard>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Agent />
    </div>
  </VStack>
);

export const User: Story = () => {
  const handleOpenUser = fn();

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <HoverCard data-testid='lab-user-card'>
          <Avatar size='sm'>
            <AvatarFallback name='Artem Miskevich' />
            <AvatarContent>
              <AvatarName>
                <HoverCardTrigger data-testid='lab-user-card--trigger'>
                  <Link href='#' size='md'>
                    Artem Miskevich
                  </Link>
                </HoverCardTrigger>
              </AvatarName>
            </AvatarContent>
          </Avatar>
          <HoverCardContent>
            <HoverCardHeader>
              <Avatar size='xl'>
                <AvatarFallback name='Artem Miskevich' />
              </Avatar>
              <HoverCardTitle>Artem Miskevich</HoverCardTitle>
              <Badge variant='dotted' type='secondary' color='green'>
                Active
              </Badge>
              <HoverCardDescription>amiskevich@wallarm.com</HoverCardDescription>
            </HoverCardHeader>
            <Separator spacing={6} />
            <Attribute orientation='horizontal' data-testid='lab-user-card--roles'>
              <AttributeLabel>Roles</AttributeLabel>
              <AttributeValue>
                <HStack gap={4} wrap='wrap' className='min-w-0'>
                  <Tag>Admin</Tag>
                  <Tag>temp-role</Tag>
                </HStack>
              </AttributeValue>
            </Attribute>
            <Attribute orientation='horizontal' data-testid='lab-user-card--last-active'>
              <AttributeLabel>Last active</AttributeLabel>
              <AttributeValue>
                <FormatDateTime value={WEEK_AGO} format='relative' />
              </AttributeValue>
            </Attribute>
            <HoverCardAction onClick={handleOpenUser}>View user</HoverCardAction>
          </HoverCardContent>
        </HoverCard>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.User />
      </div>
    </VStack>
  );
};

export const WithoutAction: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-lens-card'>
        <AgentItem agent='lens' size={20}>
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-lens-card--trigger'>
                <Link href='#' size='md'>
                  Lens
                </Link>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </AgentItem>
        <HoverCardContent>
          <HoverCardHeader>
            <AgentAvatar agent='lens' size={56} state='idle' live seed='lens' />
            <HoverCardTitle variant='agent'>Lens</HoverCardTitle>
            <Badge variant='dotted' type='secondary' color='green'>
              On duty
            </Badge>
            <HoverCardDescription>API Inventory Reviewer</HoverCardDescription>
          </HoverCardHeader>
          <Separator spacing={6} />
          <Attribute orientation='horizontal' data-testid='lab-lens-card--runs'>
            <AttributeLabel>Runs</AttributeLabel>
            <AttributeValue>
              <HStack gap={4} wrap='wrap' className='min-w-0'>
                <Tag>Every day at 09:00</Tag>
              </HStack>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' isEmpty data-testid='lab-lens-card--latest-run'>
            <AttributeLabel>Latest run</AttributeLabel>
            <AttributeValue />
          </Attribute>
        </HoverCardContent>
      </HoverCard>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithoutAction />
    </div>
  </VStack>
);

export const Loading: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-loading-card'>
        <Avatar size='sm'>
          <AvatarFallback name='Artem Miskevich' />
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-loading-card--trigger'>
                <Link href='#' size='md'>
                  Artem Miskevich
                </Link>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </Avatar>
        <HoverCardContent>
          <HoverCardHeader>
            <Skeleton width='56px' height='56px' rounded={16} />
            <HoverCardTitle>Artem Miskevich</HoverCardTitle>
            <HoverCardDescription>
              <Skeleton width='160px' height='16px' />
            </HoverCardDescription>
          </HoverCardHeader>
          <Separator spacing={6} />
          <Attribute orientation='horizontal'>
            <AttributeLabel>Roles</AttributeLabel>
            <AttributeValue>
              <Skeleton width='100%' height='16px' />
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Last active</AttributeLabel>
            <AttributeValue>
              <Skeleton width='100%' height='16px' />
            </AttributeValue>
          </Attribute>
        </HoverCardContent>
      </HoverCard>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Loading />
    </div>
  </VStack>
);

export const Unavailable: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-unavailable-card'>
        <Avatar size='sm'>
          <AvatarFallback />
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-unavailable-card--trigger'>
                <Link href='#' size='md'>
                  Former Employee
                </Link>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </Avatar>
        <HoverCardContent>
          <HoverCardHeader>
            <Avatar size='xl'>
              <AvatarFallback />
            </Avatar>
            <HoverCardTitle>Former Employee</HoverCardTitle>
            <HoverCardDescription>No longer available</HoverCardDescription>
          </HoverCardHeader>
        </HoverCardContent>
      </HoverCard>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Unavailable />
    </div>
  </VStack>
);

const LONG_ROLES = [
  'Admin',
  'temp-role',
  'Security analyst',
  'API inventory viewer',
  'Read-only auditor',
];

const renderRole = (role: string) => <Tag key={role}>{role}</Tag>;

export const LongValues: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-long-card'>
        <Avatar size='sm'>
          <AvatarFallback name='Konstantin Aleksandrovich Konstantinopolsky' />
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-long-card--trigger'>
                <Link href='#' size='md'>
                  Konstantin Aleksandrovich Konstantinopolsky
                </Link>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </Avatar>
        <HoverCardContent>
          <HoverCardHeader>
            <Avatar size='xl'>
              <AvatarFallback name='Konstantin Aleksandrovich Konstantinopolsky' />
            </Avatar>
            <HoverCardTitle>Konstantin Aleksandrovich Konstantinopolsky</HoverCardTitle>
            <Badge variant='dotted' type='secondary' color='w-orange'>
              Invite expired
            </Badge>
            <HoverCardDescription>
              konstantin.aleksandrovich.konstantinopolsky@security-operations.example.com
            </HoverCardDescription>
          </HoverCardHeader>
          <Separator spacing={6} />
          <Attribute orientation='horizontal' data-testid='lab-long-card--roles'>
            <AttributeLabel>Roles</AttributeLabel>
            <AttributeValue>
              <HStack gap={4} wrap='wrap' className='min-w-0'>
                {LONG_ROLES.map(renderRole)}
              </HStack>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' data-testid='lab-long-card--team'>
            <AttributeLabel>Team</AttributeLabel>
            <AttributeValue>
              <OverflowTooltip>
                <OverflowTooltipTrigger>
                  <span className='truncate'>Security Operations Center, EMEA night shift</span>
                </OverflowTooltipTrigger>
                <OverflowTooltipContent>
                  Security Operations Center, EMEA night shift
                </OverflowTooltipContent>
              </OverflowTooltip>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' data-testid='lab-long-card--last-active'>
            <AttributeLabel>Last active</AttributeLabel>
            <AttributeValue>
              <FormatDateTime value={WEEK_AGO} format='relative' />
            </AttributeValue>
          </Attribute>
          <HoverCardAction>View user</HoverCardAction>
        </HoverCardContent>
      </HoverCard>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.LongValues />
    </div>
  </VStack>
);

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
}

const USERS: UserRow[] = [
  { id: '1', name: 'Artem Miskevich', email: 'amiskevich@wallarm.com', role: 'Admin' },
  { id: '2', name: 'Maria Petrova', email: 'mpetrova@wallarm.com', role: 'Analyst' },
  { id: '3', name: 'John Carter', email: 'jcarter@wallarm.com', role: 'Read only' },
  {
    id: '4',
    name: 'Konstantin Aleksandrovich Konstantinopolsky',
    email: 'konstantin.aleksandrovich.konstantinopolsky@security-operations.example.com',
    role: 'Security analyst',
  },
];

const getRowId = (user: UserRow) => user.id;

export const InTable: Story = () => {
  const handleOpenUser = fn();

  const columns: TableColumnDef<UserRow>[] = [
    {
      accessorKey: 'name',
      header: 'Name',
      size: 240,
      cell: ({ row }) => (
        <span>
          <HoverCard data-testid={`lab-user-card-${row.id}`}>
            <Avatar size='sm' data-testid={`lab-user-row-${row.id}`}>
              <AvatarFallback name={row.original.name} />
              <AvatarContent>
                <AvatarName>
                  <HoverCardTrigger data-testid={`lab-user-card-${row.id}--trigger`}>
                    <Link type='table' size='md' asChild>
                      <button type='button' onClick={handleOpenUser}>
                        {row.original.name}
                      </button>
                    </Link>
                  </HoverCardTrigger>
                </AvatarName>
              </AvatarContent>
            </Avatar>
            <HoverCardContent>
              <HoverCardHeader>
                <Avatar size='xl'>
                  <AvatarFallback name={row.original.name} />
                </Avatar>
                <HoverCardTitle>{row.original.name}</HoverCardTitle>
                <Badge variant='dotted' type='secondary' color='green'>
                  Active
                </Badge>
                <HoverCardDescription>{row.original.email}</HoverCardDescription>
              </HoverCardHeader>
              <Separator spacing={6} />
              <Attribute orientation='horizontal' data-testid={`lab-user-card-${row.id}--roles`}>
                <AttributeLabel>Roles</AttributeLabel>
                <AttributeValue>
                  <HStack gap={4} wrap='wrap' className='min-w-0'>
                    <Tag>{row.original.role}</Tag>
                  </HStack>
                </AttributeValue>
              </Attribute>
              <Attribute
                orientation='horizontal'
                data-testid={`lab-user-card-${row.id}--last-active`}
              >
                <AttributeLabel>Last active</AttributeLabel>
                <AttributeValue>
                  <FormatDateTime value={WEEK_AGO} format='relative' />
                </AttributeValue>
              </Attribute>
              <HoverCardAction onClick={handleOpenUser}>View user</HoverCardAction>
            </HoverCardContent>
          </HoverCard>
        </span>
      ),
    },
    { accessorKey: 'email', header: 'Email', size: 240 },
    { accessorKey: 'role', header: 'Role', size: 160 },
  ];

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Table
          aria-label='Users (lab)'
          data={USERS}
          columns={columns}
          getRowId={getRowId}
          data-testid='lab-users-table'
        />
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.InTable />
      </div>
    </VStack>
  );
};

/**
 * A trigger that already has a tooltip: the two asChild triggers nest on the one element, with
 * no `ids`. The tooltip shows first; when the card opens the tooltip closes and stays off while
 * the card is up.
 */
export const WithTooltip: Story = () => {
  const handleOpenUser = fn();

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <HoverCard data-testid='lab-tooltip-card'>
          <Tooltip data-testid='lab-tooltip-card-tooltip'>
            <HoverCardTrigger data-testid='lab-tooltip-card--trigger'>
              <TooltipTrigger asChild>
                <Link href='#' size='md'>
                  Artem Miskevich
                </Link>
              </TooltipTrigger>
            </HoverCardTrigger>
            <TooltipContent>Signed in 5 minutes ago</TooltipContent>
          </Tooltip>
          <HoverCardContent>
            <HoverCardHeader>
              <Avatar size='xl'>
                <AvatarFallback name='Artem Miskevich' />
              </Avatar>
              <HoverCardTitle>Artem Miskevich</HoverCardTitle>
              <Badge variant='dotted' type='secondary' color='green'>
                Active
              </Badge>
              <HoverCardDescription>amiskevich@wallarm.com</HoverCardDescription>
            </HoverCardHeader>
            <HoverCardAction onClick={handleOpenUser}>View user</HoverCardAction>
          </HoverCardContent>
        </HoverCard>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithTooltip />
      </div>
    </VStack>
  );
};

export const Analytics: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-analytics-card'>
        <AgentItem agent='radar' size={20}>
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-analytics-card--trigger'>
                <Link href='#' size='md' data-analytics-id='history.agent'>
                  Radar
                </Link>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </AgentItem>
        <HoverCardContent>
          <HoverCardHeader>
            <AgentAvatar agent='radar' size={56} state='working' live seed='radar' />
            <HoverCardTitle variant='agent'>Radar</HoverCardTitle>
            <Badge variant='dotted' type='secondary' color='blue'>
              Working
            </Badge>
            <HoverCardDescription>Anomaly Investigation Agent</HoverCardDescription>
          </HoverCardHeader>
          <Separator spacing={6} />
          <Attribute orientation='horizontal' data-testid='lab-analytics-card--latest-run'>
            <AttributeLabel>Latest run</AttributeLabel>
            <AttributeValue>
              <Link href='#' size='md' data-analytics-id='agent-card.latest-run'>
                Run at 00:00
              </Link>
            </AttributeValue>
          </Attribute>
          <HoverCardAction asChild data-analytics-id='agent-card.view'>
            <a href='/agents/radar'>View agent</a>
          </HoverCardAction>
        </HoverCardContent>
      </HoverCard>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Analytics />
    </div>
  </VStack>
);
