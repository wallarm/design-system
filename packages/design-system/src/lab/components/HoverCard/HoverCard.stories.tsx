import { useId } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { fn } from 'storybook/test';

import { AgentAvatar } from '../../../components/AgentAvatar';
import { Attribute, AttributeLabel, AttributeValue } from '../../../components/Attribute';
import { Badge } from '../../../components/Badge';
import { FormatDateTime } from '../../../components/FormatDateTime';
import { Link } from '../../../components/Link';
import * as DSOverflowTooltip from '../../../components/OverflowTooltip';
import { Separator } from '../../../components/Separator';
import { Skeleton } from '../../../components/Skeleton';
import { HStack } from '../../../components/Stack';
import { Table, type TableColumnDef } from '../../../components/Table';
import { Tag } from '../../../components/Tag';
import { Zap } from '../../../icons';
import * as DS from '../../../index';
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
  title: 'Behaviors/Components/HoverCard',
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

const label = 'text-xs text-text-secondary mb-8';

// Relative to the story's load, as in the DS stories.
const WEEK_AGO = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

export const Agent: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-agent-card'>
        <AgentItem agent='radar' size={24}>
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-agent-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Radar</span>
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
    {/* DS: Agent (from components/HoverCard/HoverCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HoverCard data-testid='agent-card'>
        <DS.AgentItem agent='radar' size={24}>
          <DS.AvatarContent>
            <DS.AvatarName>
              <DS.HoverCardTrigger data-testid='agent-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Radar</span>
              </DS.HoverCardTrigger>
            </DS.AvatarName>
          </DS.AvatarContent>
        </DS.AgentItem>
        <DS.HoverCardContent>
          <DS.HoverCardHeader>
            <DS.AgentAvatar agent='radar' size={56} state='working' live seed='radar' />
            <DS.HoverCardTitle variant='agent'>Radar</DS.HoverCardTitle>
            <DS.Badge variant='dotted' type='secondary' color='blue'>
              Working
            </DS.Badge>
            <DS.HoverCardDescription>Anomaly Investigation Agent</DS.HoverCardDescription>
          </DS.HoverCardHeader>
          <DS.Separator spacing={6} />
          <DS.Attribute orientation='horizontal' data-testid='agent-card--runs'>
            <DS.AttributeLabel>Runs</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.HStack gap={4} wrap='wrap' className='min-w-0'>
                <DS.Tag>
                  <Zap />
                  On attack spikes
                </DS.Tag>
              </DS.HStack>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' data-testid='agent-card--latest-run'>
            <DS.AttributeLabel>Latest run</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Link href='#' size='md'>
                Run at 00:00
              </DS.Link>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' data-testid='agent-card--approvals'>
            <DS.AttributeLabel>Approvals</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Link href='#' size='md'>
                5 pending
              </DS.Link>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.HoverCardAction asChild>
            <a href='/agents/radar'>View agent</a>
          </DS.HoverCardAction>
        </DS.HoverCardContent>
      </DS.HoverCard>
    </div>
  </DS.VStack>
);

export const User: Story = () => {
  const handleOpenUser = fn();
  // DS: User (from components/HoverCard/HoverCard.stories.tsx)
  const handleDsOpenUser = fn();

  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <HoverCard data-testid='lab-user-card'>
          <Avatar size='md'>
            <AvatarFallback name='Artem Miskevich' />
            <AvatarContent>
              <AvatarName>
                <HoverCardTrigger data-testid='lab-user-card--trigger'>
                  {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                  <span tabIndex={0}>Artem Miskevich</span>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.HoverCard data-testid='user-card'>
          <DS.Avatar size='md'>
            <DS.AvatarFallback name='Artem Miskevich' />
            <DS.AvatarContent>
              <DS.AvatarName>
                <DS.HoverCardTrigger data-testid='user-card--trigger'>
                  {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                  <span tabIndex={0}>Artem Miskevich</span>
                </DS.HoverCardTrigger>
              </DS.AvatarName>
            </DS.AvatarContent>
          </DS.Avatar>
          <DS.HoverCardContent>
            <DS.HoverCardHeader>
              <DS.Avatar size='xl'>
                <DS.AvatarFallback name='Artem Miskevich' />
              </DS.Avatar>
              <DS.HoverCardTitle>Artem Miskevich</DS.HoverCardTitle>
              <DS.Badge variant='dotted' type='secondary' color='green'>
                Active
              </DS.Badge>
              <DS.HoverCardDescription>amiskevich@wallarm.com</DS.HoverCardDescription>
            </DS.HoverCardHeader>
            <DS.Separator spacing={6} />
            <DS.Attribute orientation='horizontal' data-testid='user-card--roles'>
              <DS.AttributeLabel>Roles</DS.AttributeLabel>
              <DS.AttributeValue>
                <DS.HStack gap={4} wrap='wrap' className='min-w-0'>
                  <DS.Tag>Admin</DS.Tag>
                  <DS.Tag>temp-role</DS.Tag>
                </DS.HStack>
              </DS.AttributeValue>
            </DS.Attribute>
            <DS.Attribute orientation='horizontal' data-testid='user-card--last-active'>
              <DS.AttributeLabel>Last active</DS.AttributeLabel>
              <DS.AttributeValue>
                <DS.FormatDateTime value={WEEK_AGO} format='relative' />
              </DS.AttributeValue>
            </DS.Attribute>
            <DS.HoverCardAction onClick={handleDsOpenUser}>View user</DS.HoverCardAction>
          </DS.HoverCardContent>
        </DS.HoverCard>
      </div>
    </DS.VStack>
  );
};

export const WithoutAction: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-lens-card'>
        <AgentItem agent='lens' size={24}>
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-lens-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Lens</span>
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
    {/* DS: WithoutAction (from components/HoverCard/HoverCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HoverCard data-testid='lens-card'>
        <DS.AgentItem agent='lens' size={24}>
          <DS.AvatarContent>
            <DS.AvatarName>
              <DS.HoverCardTrigger data-testid='lens-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Lens</span>
              </DS.HoverCardTrigger>
            </DS.AvatarName>
          </DS.AvatarContent>
        </DS.AgentItem>
        <DS.HoverCardContent>
          <DS.HoverCardHeader>
            <DS.AgentAvatar agent='lens' size={56} state='idle' live seed='lens' />
            <DS.HoverCardTitle variant='agent'>Lens</DS.HoverCardTitle>
            <DS.Badge variant='dotted' type='secondary' color='green'>
              On duty
            </DS.Badge>
            <DS.HoverCardDescription>API Inventory Reviewer</DS.HoverCardDescription>
          </DS.HoverCardHeader>
          <DS.Separator spacing={6} />
          <DS.Attribute orientation='horizontal' data-testid='lens-card--runs'>
            <DS.AttributeLabel>Runs</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.HStack gap={4} wrap='wrap' className='min-w-0'>
                <DS.Tag>Every day at 09:00</DS.Tag>
              </DS.HStack>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' isEmpty data-testid='lens-card--latest-run'>
            <DS.AttributeLabel>Latest run</DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
        </DS.HoverCardContent>
      </DS.HoverCard>
    </div>
  </DS.VStack>
);

export const Loading: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-loading-card'>
        <Avatar size='md'>
          <AvatarFallback name='Artem Miskevich' />
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-loading-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Artem Miskevich</span>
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
    {/* DS: Loading (from components/HoverCard/HoverCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HoverCard data-testid='loading-card'>
        <DS.Avatar size='md'>
          <DS.AvatarFallback name='Artem Miskevich' />
          <DS.AvatarContent>
            <DS.AvatarName>
              <DS.HoverCardTrigger data-testid='loading-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Artem Miskevich</span>
              </DS.HoverCardTrigger>
            </DS.AvatarName>
          </DS.AvatarContent>
        </DS.Avatar>
        <DS.HoverCardContent>
          <DS.HoverCardHeader>
            <DS.Skeleton width='56px' height='56px' rounded={16} />
            <DS.HoverCardTitle>Artem Miskevich</DS.HoverCardTitle>
            <DS.HoverCardDescription>
              <DS.Skeleton width='160px' height='16px' />
            </DS.HoverCardDescription>
          </DS.HoverCardHeader>
          <DS.Separator spacing={6} />
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Roles</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Skeleton width='100%' height='16px' />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Last active</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Skeleton width='100%' height='16px' />
            </DS.AttributeValue>
          </DS.Attribute>
        </DS.HoverCardContent>
      </DS.HoverCard>
    </div>
  </DS.VStack>
);

export const Unavailable: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-unavailable-card'>
        <Avatar size='md'>
          <AvatarFallback />
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-unavailable-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Former Employee</span>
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
    {/* DS: Unavailable (from components/HoverCard/HoverCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HoverCard data-testid='unavailable-card'>
        <DS.Avatar size='md'>
          <DS.AvatarFallback />
          <DS.AvatarContent>
            <DS.AvatarName>
              <DS.HoverCardTrigger data-testid='unavailable-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Former Employee</span>
              </DS.HoverCardTrigger>
            </DS.AvatarName>
          </DS.AvatarContent>
        </DS.Avatar>
        <DS.HoverCardContent>
          <DS.HoverCardHeader>
            <DS.Avatar size='xl'>
              <DS.AvatarFallback />
            </DS.Avatar>
            <DS.HoverCardTitle>Former Employee</DS.HoverCardTitle>
            <DS.HoverCardDescription>No longer available</DS.HoverCardDescription>
          </DS.HoverCardHeader>
        </DS.HoverCardContent>
      </DS.HoverCard>
    </div>
  </DS.VStack>
);

const LONG_ROLES = [
  'Admin',
  'temp-role',
  'Security analyst',
  'API inventory viewer',
  'Read-only auditor',
];
export const LongValues: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-long-card'>
        <Avatar size='md'>
          <AvatarFallback name='Konstantin Aleksandrovich Konstantinopolsky' />
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-long-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Konstantin Aleksandrovich Konstantinopolsky</span>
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
                {LONG_ROLES.map((role: string) => (
                  <Tag key={role}>{role}</Tag>
                ))}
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
    {/* DS: LongValues (from components/HoverCard/HoverCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HoverCard data-testid='long-card'>
        <DS.Avatar size='md'>
          <DS.AvatarFallback name='Konstantin Aleksandrovich Konstantinopolsky' />
          <DS.AvatarContent>
            <DS.AvatarName>
              <DS.HoverCardTrigger data-testid='long-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Konstantin Aleksandrovich Konstantinopolsky</span>
              </DS.HoverCardTrigger>
            </DS.AvatarName>
          </DS.AvatarContent>
        </DS.Avatar>
        <DS.HoverCardContent>
          <DS.HoverCardHeader>
            <DS.Avatar size='xl'>
              <DS.AvatarFallback name='Konstantin Aleksandrovich Konstantinopolsky' />
            </DS.Avatar>
            <DS.HoverCardTitle>Konstantin Aleksandrovich Konstantinopolsky</DS.HoverCardTitle>
            <DS.Badge variant='dotted' type='secondary' color='w-orange'>
              Invite expired
            </DS.Badge>
            <DS.HoverCardDescription>
              konstantin.aleksandrovich.konstantinopolsky@security-operations.example.com
            </DS.HoverCardDescription>
          </DS.HoverCardHeader>
          <DS.Separator spacing={6} />
          <DS.Attribute orientation='horizontal' data-testid='long-card--roles'>
            <DS.AttributeLabel>Roles</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.HStack gap={4} wrap='wrap' className='min-w-0'>
                {LONG_ROLES.map(role => (
                  <DS.Tag key={role}>{role}</DS.Tag>
                ))}
              </DS.HStack>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' data-testid='long-card--team'>
            <DS.AttributeLabel>Team</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.OverflowTooltip>
                <DSOverflowTooltip.OverflowTooltipTrigger>
                  <span className='truncate'>Security Operations Center, EMEA night shift</span>
                </DSOverflowTooltip.OverflowTooltipTrigger>
                <DS.OverflowTooltipContent>
                  Security Operations Center, EMEA night shift
                </DS.OverflowTooltipContent>
              </DS.OverflowTooltip>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' data-testid='long-card--last-active'>
            <DS.AttributeLabel>Last active</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.FormatDateTime value={WEEK_AGO} format='relative' />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.HoverCardAction>View user</DS.HoverCardAction>
        </DS.HoverCardContent>
      </DS.HoverCard>
    </div>
  </DS.VStack>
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
                    {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                    <span tabIndex={0}>{row.original.name}</span>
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
  // DS: InTable (from components/HoverCard/HoverCard.stories.tsx)
  const handleDsOpenUser = fn();
  const dsGetRowId = (user: UserRow) => user.id;
  const dsColumns: DS.TableColumnDef<UserRow>[] = [
    {
      accessorKey: 'name',
      header: 'Name',
      size: 240,
      cell: ({ row }) => (
        <span>
          <DS.HoverCard data-testid={`user-card-${row.id}`}>
            <DS.Avatar size='sm' data-testid={`user-row-${row.id}`}>
              <DS.AvatarFallback name={row.original.name} />
              <DS.AvatarContent>
                <DS.AvatarName>
                  <DS.HoverCardTrigger data-testid={`user-card-${row.id}--trigger`}>
                    {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                    <span tabIndex={0}>{row.original.name}</span>
                  </DS.HoverCardTrigger>
                </DS.AvatarName>
              </DS.AvatarContent>
            </DS.Avatar>
            <DS.HoverCardContent>
              <DS.HoverCardHeader>
                <DS.Avatar size='xl'>
                  <DS.AvatarFallback name={row.original.name} />
                </DS.Avatar>
                <DS.HoverCardTitle>{row.original.name}</DS.HoverCardTitle>
                <DS.Badge variant='dotted' type='secondary' color='green'>
                  Active
                </DS.Badge>
                <DS.HoverCardDescription>{row.original.email}</DS.HoverCardDescription>
              </DS.HoverCardHeader>
              <DS.Separator spacing={6} />
              <DS.Attribute orientation='horizontal' data-testid={`user-card-${row.id}--roles`}>
                <DS.AttributeLabel>Roles</DS.AttributeLabel>
                <DS.AttributeValue>
                  <DS.HStack gap={4} wrap='wrap' className='min-w-0'>
                    <DS.Tag>{row.original.role}</DS.Tag>
                  </DS.HStack>
                </DS.AttributeValue>
              </DS.Attribute>
              <DS.Attribute
                orientation='horizontal'
                data-testid={`user-card-${row.id}--last-active`}
              >
                <DS.AttributeLabel>Last active</DS.AttributeLabel>
                <DS.AttributeValue>
                  <DS.FormatDateTime value={WEEK_AGO} format='relative' />
                </DS.AttributeValue>
              </DS.Attribute>
              <DS.HoverCardAction onClick={handleDsOpenUser}>View user</DS.HoverCardAction>
            </DS.HoverCardContent>
          </DS.HoverCard>
        </span>
      ),
    },
    { accessorKey: 'email', header: 'Email', size: 240 },
    { accessorKey: 'role', header: 'Role', size: 160 },
  ];

  return (
    <DS.VStack gap={32} align='stretch'>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Table
          aria-label='Users'
          data={USERS}
          columns={dsColumns}
          getRowId={dsGetRowId}
          data-testid='users-table'
        />
      </div>
    </DS.VStack>
  );
};

/**
 * A trigger that already has a tooltip: the two asChild triggers nest on the one element, with
 * no `ids`. The tooltip shows first; when the card opens the tooltip closes and stays off while
 * the card is up.
 */
export const WithTooltip: Story = () => {
  const handleOpenUser = fn();
  // DS: WithTooltip (from components/HoverCard/HoverCard.stories.tsx)
  const triggerId = useId();
  const handleDsOpenUser = fn();

  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <HoverCard data-testid='lab-tooltip-card'>
          <Tooltip data-testid='lab-tooltip-card-tooltip'>
            <HoverCardTrigger data-testid='lab-tooltip-card--trigger'>
              <TooltipTrigger asChild>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Artem Miskevich</span>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.HoverCard data-testid='tooltip-card' ids={{ trigger: triggerId }}>
          <DS.Tooltip data-testid='tooltip-card-tooltip' ids={{ trigger: triggerId }}>
            <DS.HoverCardTrigger data-testid='tooltip-card--trigger'>
              <DS.TooltipTrigger asChild>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0}>Artem Miskevich</span>
              </DS.TooltipTrigger>
            </DS.HoverCardTrigger>
            <DS.TooltipContent>Signed in 5 minutes ago</DS.TooltipContent>
          </DS.Tooltip>
          <DS.HoverCardContent>
            <DS.HoverCardHeader>
              <DS.Avatar size='xl'>
                <DS.AvatarFallback name='Artem Miskevich' />
              </DS.Avatar>
              <DS.HoverCardTitle>Artem Miskevich</DS.HoverCardTitle>
              <DS.Badge variant='dotted' type='secondary' color='green'>
                Active
              </DS.Badge>
              <DS.HoverCardDescription>amiskevich@wallarm.com</DS.HoverCardDescription>
            </DS.HoverCardHeader>
            <DS.HoverCardAction onClick={handleDsOpenUser}>View user</DS.HoverCardAction>
          </DS.HoverCardContent>
        </DS.HoverCard>
      </div>
    </DS.VStack>
  );
};

export const Analytics: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HoverCard data-testid='lab-analytics-card'>
        <AgentItem agent='radar' size={24}>
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='lab-analytics-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0} data-analytics-id='history.agent'>
                  Radar
                </span>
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
    {/* DS: Analytics (from components/HoverCard/HoverCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HoverCard data-testid='analytics-card'>
        <DS.AgentItem agent='radar' size={24}>
          <DS.AvatarContent>
            <DS.AvatarName>
              <DS.HoverCardTrigger data-testid='analytics-card--trigger'>
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- HoverCard guide (Focus): a plain-text trigger takes tabIndex={0} to open from the keyboard */}
                <span tabIndex={0} data-analytics-id='history.agent'>
                  Radar
                </span>
              </DS.HoverCardTrigger>
            </DS.AvatarName>
          </DS.AvatarContent>
        </DS.AgentItem>
        <DS.HoverCardContent>
          <DS.HoverCardHeader>
            <DS.AgentAvatar agent='radar' size={56} state='working' live seed='radar' />
            <DS.HoverCardTitle variant='agent'>Radar</DS.HoverCardTitle>
            <DS.Badge variant='dotted' type='secondary' color='blue'>
              Working
            </DS.Badge>
            <DS.HoverCardDescription>Anomaly Investigation Agent</DS.HoverCardDescription>
          </DS.HoverCardHeader>
          <DS.Separator spacing={6} />
          <DS.Attribute orientation='horizontal' data-testid='analytics-card--latest-run'>
            <DS.AttributeLabel>Latest run</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Link href='#' size='md' data-analytics-id='agent-card.latest-run'>
                Run at 00:00
              </DS.Link>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.HoverCardAction asChild data-analytics-id='agent-card.view'>
            <a href='/agents/radar'>View agent</a>
          </DS.HoverCardAction>
        </DS.HoverCardContent>
      </DS.HoverCard>
    </div>
  </DS.VStack>
);
