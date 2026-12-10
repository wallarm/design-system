import { type FC, type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { dateParts, monthNames, timeParts } from '@wallarm-org/behaviors';
import * as DsStories from '../../../components/Attribute/Attribute.stories';
import { Badge } from '../../../components/Badge';
import { Code } from '../../../components/Code';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import { VStack } from '../../../components/Stack';
import { Tag } from '../../../components/Tag';
import { Text } from '../../../components/Text';
import { Calendar as CalendarIcon, ChevronDown, Clock, Copy, Filter } from '../../../icons';
import { AgentItem, Avatar, AvatarContent, AvatarFallback, AvatarName } from '../Avatar';
import { Button } from '../Button';
import { CalendarBody, CalendarContent, CalendarGrids, CalendarTrigger } from '../Calendar';
import { InlineCodeSnippet } from '../CodeSnippet';
import { DateInput } from '../DateInput';
import { FormatDateTime } from '../FormatDateTime';
import {
  InlineEdit,
  type InlineEditContextValue,
  InlineEditControl,
  InlineEditDate,
  InlineEditError,
  InlineEditInput,
  InlineEditPreview,
  InlineEditPreviewIcon,
  InlineEditPreviewValue,
  InlineEditSelect,
  InlineEditTime,
} from '../InlineEdit';
import { Ip, IpAddress, IpCountry, IpList, IpProvider } from '../Ip';
import { Link } from '../Link';
import { OverflowList } from '../OverflowList';
import {
  SelectButton,
  SelectContent,
  type SelectDataItem,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import {
  Attribute,
  AttributeActions,
  AttributeActionsContent,
  AttributeActionsItem,
  AttributeActionsTarget,
  AttributeEmptyDescription,
  AttributeLabel,
  AttributeLabelDescription,
  AttributeLabelInfo,
  type AttributeProps,
  AttributeValue,
} from './index';

const DESCRIPTION = [
  'The lab Attribute (actions on the lab DropdownMenu, the label info on the lab Tooltip, the rest the DS parts) above, today’s `Attribute` below, in the same state.',
  'Look and behavior are meant to be the same: the value hosts an InlineEdit (text, select, date, time) or an actions menu with the same 7px pull and row height.',
  'The values are the lab twins too: `Ip` / `IpList` (lab Ip) and `InlineCodeSnippet` (lab CodeSnippet).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Attribute',
  component: Attribute,
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof Attribute>;

export default meta;

type Story = StoryFn<AttributeProps>;

const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;
const label = 'text-xs text-text-secondary mb-8';

const side = (lab: ReactNode, ds: ReactNode) => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      {lab}
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      {ds}
    </div>
  </VStack>
);

const ATTACKS = ['XSS', 'BOLA', 'SQL Injection', 'Scanner', 'CSRF', 'XXE', 'RCE', 'LFI', 'IDOR'];
const USERS = [
  'artem@acme.com',
  'uxd@acme.com',
  'ops@acme.com',
  'security@acme.com',
  'admin@acme.com',
];
const TAGS = ['production', 'us-east-1', 'critical', 'tier-1', 'public', 'monitored'];
const PAYLOAD = '{ "action": "login", "user_id": 42 }';

const renderTag = (item: string) => <Tag key={item}>{item}</Tag>;
// The DS stories' IPs: the first `count` of them, as one list.
const renderIps = (type: 'vertical' | 'horizontal', count = 5) => {
  const ips = [
    <Ip key='1'>
      <IpCountry code='US' />
      <IpAddress>142.198.167.52</IpAddress>
      <IpProvider>Azure</IpProvider>
    </Ip>,
    <Ip key='2'>
      <IpCountry code='US' />
      <IpAddress>34.74.73.20</IpAddress>
      <IpProvider>AWS</IpProvider>
    </Ip>,
    <Ip key='3'>
      <IpCountry code='DE' />
      <IpAddress>34.74.73.20</IpAddress>
      <IpProvider>GCP</IpProvider>
    </Ip>,
    <Ip key='4'>
      <IpCountry code='NL' />
      <IpAddress>10.0.0.1</IpAddress>
    </Ip>,
    <Ip key='5'>
      <IpCountry code='JP' />
      <IpAddress>192.168.1.1</IpAddress>
    </Ip>,
  ].slice(0, count);
  return type === 'horizontal' ? <IpList type='horizontal'>{ips}</IpList> : <IpList>{ips}</IpList>;
};
const renderTestTag = (item: string) => (
  <Tag key={item} data-testid='attr-tag'>
    {item}
  </Tag>
);
const handleSelect = () => {
  /* story mock */
};

const renderActionsItems = () => (
  <AttributeActionsContent>
    <AttributeActionsItem onSelect={handleSelect}>
      <Filter />
      Investigate by this value
    </AttributeActionsItem>
    <AttributeActionsItem onSelect={handleSelect}>
      <Copy />
      Copy value
    </AttributeActionsItem>
  </AttributeActionsContent>
);

const withActions = (value: ReactNode, testId?: string, disableNestedInteractive?: boolean) => (
  <AttributeActions data-testid={testId}>
    <AttributeActionsTarget disableNestedInteractive={disableNestedInteractive}>
      {value}
    </AttributeActionsTarget>
    {renderActionsItems()}
  </AttributeActions>
);

// The DS Composition values.
const COMPOSITION: [string, ReactNode][] = [
  [
    'Status',
    <Badge key='b' color='red' variant='dotted'>
      Blocked
    </Badge>,
  ],
  ['First seen', <FormatDateTime key='f' value='2026-04-03T10:15:00Z' format='relative' />],
  [
    'Attack type',
    <OverflowList key='o' className='gap-4' items={ATTACKS} itemRenderer={renderTag} />,
  ],
  [
    'Sessions',
    <Text key='t' size='sm'>
      3 sessions
    </Text>,
  ],
  ['Users', <OverflowList key='o' className='gap-4' items={USERS} itemRenderer={renderTag} />],
  ['IPs', renderIps('vertical')],
  [
    'Source IP',
    <Ip key='i'>
      <IpCountry code='US' />
      <IpAddress>142.198.167.52</IpAddress>
      <IpProvider>Azure</IpProvider>
    </Ip>,
  ],
  ['Created at', <FormatDateTime key='f' value='2026-04-02T14:03:00Z' format='datetime' />],
  [
    'Documentation',
    <Link key='l' href='#' size='md'>
      View full report
    </Link>,
  ],
  ['Payload (inline)', <InlineCodeSnippet key='c' code={PAYLOAD} size='sm' />],
  [
    'Payload (code)',
    <Code key='c' size='s'>
      {PAYLOAD}
    </Code>,
  ],
];

// The DS HorizontalComposition values before its IPs row.
const HORIZONTAL_COMPOSITION: [string, ReactNode][] = [
  ...COMPOSITION.slice(0, 3),
  ['Last seen', <FormatDateTime key='f' value='2025-04-02T14:03:00Z' format='date' />],
  ...COMPOSITION.slice(3, 5),
];

const renderComposition = (actions: boolean) => (
  <div className='grid grid-cols-2 gap-x-8 gap-y-16 w-[874px]'>
    {COMPOSITION.map(([name, value]) => (
      <Attribute key={name}>
        <AttributeLabel>{name}</AttributeLabel>
        <AttributeValue>{actions ? withActions(value) : value}</AttributeValue>
      </Attribute>
    ))}
  </div>
);

const renderEmpty = (orientation: AttributeProps['orientation']) => {
  const width = orientation === 'horizontal' ? 160 : undefined;
  return (
    <div
      className={
        orientation === 'horizontal'
          ? 'w-[400px] flex flex-col gap-8'
          : 'w-[400px] flex flex-col gap-16'
      }
    >
      <Attribute orientation={orientation}>
        <AttributeLabel width={width}>
          Region
          <AttributeLabelDescription>Manual composition</AttributeLabelDescription>
        </AttributeLabel>
        <AttributeValue />
      </Attribute>
      <Attribute orientation={orientation} isEmpty>
        <AttributeLabel width={width}>Region</AttributeLabel>
        <AttributeValue>
          <Text size='sm'>This text is replaced by the em-dash placeholder</Text>
        </AttributeValue>
      </Attribute>
      <Attribute orientation={orientation} isEmpty>
        <AttributeLabel width={width}>
          Owner
          <AttributeEmptyDescription>Not yet assigned</AttributeEmptyDescription>
        </AttributeLabel>
        <AttributeValue />
      </Attribute>
      <Attribute orientation={orientation} isEmpty>
        <AttributeLabel width={width}>
          SSO provider
          <AttributeEmptyDescription>
            Not connected —{' '}
            <Link href='#' size='md'>
              set up integration
            </Link>
          </AttributeEmptyDescription>
        </AttributeLabel>
        <AttributeValue />
      </Attribute>
    </div>
  );
};

const renderLoading = (orientation: AttributeProps['orientation']) => (
  <div
    className={
      orientation === 'horizontal'
        ? 'w-[400px] flex flex-col gap-8'
        : 'w-[400px] flex flex-col gap-16'
    }
  >
    <Attribute orientation={orientation} loading>
      <AttributeLabel>Created at</AttributeLabel>
      <AttributeValue />
    </Attribute>
    <Attribute orientation={orientation} loading>
      <AttributeLabel>Status</AttributeLabel>
      <AttributeValue />
    </Attribute>
  </div>
);

const renderActionsAttributes = (disableNestedInteractive: boolean) => (
  <div className='w-[400px] flex flex-col gap-8'>
    <Attribute orientation='horizontal'>
      <AttributeLabel>Source IP</AttributeLabel>
      <AttributeValue>
        {withActions(
          <Text size='sm'>142.198.167.52</Text>,
          'attr-source-ip',
          disableNestedInteractive,
        )}
      </AttributeValue>
    </Attribute>
    <Attribute orientation='horizontal'>
      <AttributeLabel>Status</AttributeLabel>
      <AttributeValue>
        {withActions(
          <Badge data-testid='attr-badge-value' color='red' variant='dotted'>
            Blocked
          </Badge>,
          'attr-badge',
          disableNestedInteractive,
        )}
      </AttributeValue>
    </Attribute>
    <Attribute orientation='horizontal'>
      <AttributeLabel>IPs</AttributeLabel>
      <AttributeValue>
        {withActions(renderIps('horizontal'), 'attr-ip-overflow', disableNestedInteractive)}
      </AttributeValue>
    </Attribute>
    <Attribute orientation='horizontal'>
      <AttributeLabel>Payload</AttributeLabel>
      <AttributeValue>
        {withActions(
          <InlineCodeSnippet code={PAYLOAD} size='sm' />,
          'attr-code-snippet',
          disableNestedInteractive,
        )}
      </AttributeValue>
    </Attribute>
    <Attribute orientation='horizontal'>
      <AttributeLabel>Documentation</AttributeLabel>
      <AttributeValue>
        {withActions(
          <Link href='#' size='md'>
            View full report
          </Link>,
          'attr-link',
          disableNestedInteractive,
        )}
      </AttributeValue>
    </Attribute>
    <Attribute orientation='horizontal'>
      <AttributeLabel>Tags</AttributeLabel>
      <AttributeValue>
        {withActions(
          <OverflowList className='gap-4' items={TAGS} itemRenderer={renderTestTag} />,
          'attr-tags',
          disableNestedInteractive,
        )}
      </AttributeValue>
    </Attribute>
  </div>
);

const renderNameEdit = (name: string, setName: (value: unknown) => void) => (
  <InlineEdit value={name} onValueCommit={setName}>
    <InlineEditPreview>{name}</InlineEditPreview>
    <InlineEditControl>
      <InlineEditInput aria-label='Name' />
    </InlineEditControl>
    <InlineEditError />
  </InlineEdit>
);

export const Default: Story = () =>
  side(
    <div className='w-[400px]'>
      <Attribute>
        <AttributeLabel>Request ID</AttributeLabel>
        <AttributeValue>
          <Text size='sm'>abc-123-def-456</Text>
        </AttributeValue>
      </Attribute>
    </div>,
    <Ds.Default />,
  );

export const WithDescription: Story = () =>
  side(
    <div className='w-[400px]'>
      <Attribute>
        <AttributeLabel>
          Created at
          <AttributeLabelDescription>
            The time when the request was first received
          </AttributeLabelDescription>
        </AttributeLabel>
        <AttributeValue>
          <Text size='sm'>April 9, 2026, 14:32</Text>
        </AttributeValue>
      </Attribute>
    </div>,
    <Ds.WithDescription />,
  );

/** Hover or focus the info icon: the lab Tooltip opens. */
export const WithInfo: Story = () =>
  side(
    <div className='w-[400px] flex flex-col gap-16'>
      <Attribute data-testid='info'>
        <AttributeLabel>
          Request ID
          <AttributeLabelInfo data-analytics-id='attr-info'>
            Unique identifier assigned to each incoming request
          </AttributeLabelInfo>
        </AttributeLabel>
        <AttributeValue>
          <Text size='sm'>abc-123-def-456</Text>
        </AttributeValue>
      </Attribute>
      <Attribute>
        <AttributeLabel>
          <AttributeLabelInfo>
            Unique identifier assigned to each incoming request
          </AttributeLabelInfo>
          Request ID
        </AttributeLabel>
        <AttributeValue>
          <Text size='sm'>abc-123-def-456</Text>
        </AttributeValue>
      </Attribute>
    </div>,
    <Ds.WithInfo />,
  );

export const WithLink: Story = () =>
  side(
    <div className='w-[400px]'>
      <Attribute>
        <AttributeLabel>
          Source
          <Link href='#' size='md'>
            View docs
          </Link>
        </AttributeLabel>
        <AttributeValue>
          <Text size='sm'>API Gateway</Text>
        </AttributeValue>
      </Attribute>
    </div>,
    <Ds.WithLink />,
  );

export const Empty: Story = () => side(renderEmpty('vertical'), <Ds.Empty />);

export const Loading: Story = () => side(renderLoading('vertical'), <Ds.Loading />);

export const Composition: Story = () => side(renderComposition(false), <Ds.Composition />);

/** Click a value: the lab DropdownMenu opens with its actions. */
export const WithActions: Story = () => side(renderComposition(true), <Ds.WithActions />);

export const Horizontal: Story = () =>
  side(
    <div className='w-[400px]'>
      <Attribute orientation='horizontal'>
        <AttributeLabel>Status</AttributeLabel>
        <AttributeValue>
          <Badge color='red' variant='dotted'>
            Blocked
          </Badge>
        </AttributeValue>
      </Attribute>
    </div>,
    <Ds.Horizontal />,
  );

export const HorizontalTruncation: Story = () =>
  side(
    <div className='w-[500px] flex flex-col gap-8'>
      <Attribute orientation='horizontal'>
        <AttributeLabel width={256}>Short</AttributeLabel>
        <AttributeValue>
          <Text size='sm'>Fits in 256px label cell</Text>
        </AttributeValue>
      </Attribute>
      <Attribute orientation='horizontal'>
        <AttributeLabel width={256}>
          This label text is much longer than 256 pixels and must be truncated
        </AttributeLabel>
        <AttributeValue>
          <Text size='sm'>Value</Text>
        </AttributeValue>
      </Attribute>
      <Attribute orientation='horizontal'>
        <AttributeLabel>Users</AttributeLabel>
        <AttributeValue>
          <Text size='sm' truncate>
            {USERS.join(', ')}
          </Text>
        </AttributeValue>
      </Attribute>
    </div>,
    <Ds.HorizontalTruncation />,
  );

export const HorizontalComposition: Story = () =>
  side(
    <div className='grid grid-cols-2 gap-x-8 gap-y-6 w-[874px]'>
      {HORIZONTAL_COMPOSITION.map(([name, value]) => (
        <Attribute key={name} orientation='horizontal'>
          <AttributeLabel>{name}</AttributeLabel>
          <AttributeValue>{value}</AttributeValue>
        </Attribute>
      ))}
      <div className='col-span-2'>
        <Attribute orientation='horizontal'>
          <AttributeLabel>IPs</AttributeLabel>
          <AttributeValue>{renderIps('horizontal', 3)}</AttributeValue>
        </Attribute>
      </div>
    </div>,
    <Ds.HorizontalComposition />,
  );

export const AgentValue: Story = () =>
  side(
    <div className='w-[400px] flex flex-col gap-16'>
      <Attribute data-testid='attr-run-by'>
        <AttributeLabel>Run by</AttributeLabel>
        <AttributeValue>
          <AgentItem agent='radar' data-testid='attr-run-by-agent'>
            <AvatarContent>
              <AvatarName>Radar</AvatarName>
            </AvatarContent>
          </AgentItem>
        </AttributeValue>
      </Attribute>
      <Attribute orientation='horizontal' data-testid='attr-proposed-by'>
        <AttributeLabel>Proposed by</AttributeLabel>
        <AttributeValue>
          <AgentItem agent='tune' data-testid='attr-proposed-by-agent'>
            <AvatarContent>
              <AvatarName>Tune</AvatarName>
            </AvatarContent>
          </AgentItem>
        </AttributeValue>
      </Attribute>
      <Attribute orientation='horizontal' data-testid='attr-approved-by'>
        <AttributeLabel>Approved by</AttributeLabel>
        <AttributeValue>
          <Avatar size='sm' data-testid='attr-approved-by-person'>
            <AvatarFallback name='Artem Miskevich' />
            <AvatarContent>
              <AvatarName>Artem Miskevich</AvatarName>
            </AvatarContent>
          </Avatar>
        </AttributeValue>
      </Attribute>
    </div>,
    <Ds.AgentValue />,
  );

export const HorizontalLoading: Story = () =>
  side(renderLoading('horizontal'), <Ds.HorizontalLoading />);

export const HorizontalEmpty: Story = () => side(renderEmpty('horizontal'), <Ds.HorizontalEmpty />);

/** The value keeps its own interactivity; the menu opens from the space around it. */
export const HorizontalWithActions: Story = () =>
  side(renderActionsAttributes(false), <Ds.HorizontalWithActions />);
HorizontalWithActions.storyName = 'Horizontal With Actions (default — copy on text, menu outside)';

/** `disableNestedInteractive`: a click anywhere on the row opens the menu. */
export const HorizontalWithActionsMenuOnly: Story = () =>
  side(renderActionsAttributes(true), <Ds.HorizontalWithActionsMenuOnly />);
HorizontalWithActionsMenuOnly.storyName =
  'Horizontal With Actions (disableNestedInteractive — menu only)';

/** Click "Checkout API", type, press Enter: it commits. */
export const WithInlineEdit: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => setName(value as string);
  return side(
    <div className='w-[420px]'>
      <Attribute data-testid='attr'>
        <AttributeLabel>Name</AttributeLabel>
        <AttributeValue>{renderNameEdit(name, handleCommit)}</AttributeValue>
      </Attribute>
    </div>,
    <Ds.WithInlineEdit />,
  );
};

export const HorizontalWithInlineEdit: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => setName(value as string);
  return side(
    <div className='w-[420px]'>
      <Attribute orientation='horizontal' data-testid='attr'>
        <AttributeLabel>Name</AttributeLabel>
        <AttributeValue>{renderNameEdit(name, handleCommit)}</AttributeValue>
      </Attribute>
    </div>,
    <Ds.HorizontalWithInlineEdit />,
  );
};

const renderMixed = (
  orientation: AttributeProps['orientation'],
  name: string,
  setName: (value: unknown) => void,
) => (
  <div
    className={
      orientation === 'horizontal'
        ? 'w-[420px] flex flex-col gap-8'
        : 'w-[420px] flex flex-col gap-16'
    }
  >
    <Attribute orientation={orientation} data-testid='attr-plain'>
      <AttributeLabel>Request ID</AttributeLabel>
      <AttributeValue>
        <Text size='sm'>abc-123-def-456</Text>
      </AttributeValue>
    </Attribute>
    <Attribute orientation={orientation} data-testid='attr-actions'>
      <AttributeLabel>Source IP</AttributeLabel>
      <AttributeValue>{withActions(<Text size='sm'>142.198.167.52</Text>)}</AttributeValue>
    </Attribute>
    <Attribute orientation={orientation} data-testid='attr-inline-edit'>
      <AttributeLabel>Name</AttributeLabel>
      <AttributeValue>{renderNameEdit(name, setName)}</AttributeValue>
    </Attribute>
  </div>
);

export const Mixed: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => setName(value as string);
  return side(renderMixed('vertical', name, handleCommit), <Ds.Mixed />);
};
Mixed.storyName = 'Mixed (plain + Actions + InlineEdit)';

export const HorizontalMixed: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => setName(value as string);
  return side(renderMixed('horizontal', name, handleCommit), <Ds.HorizontalMixed />);
};
HorizontalMixed.storyName = 'Horizontal Mixed (plain + Actions + InlineEdit)';

// ─── Editable attributes (lab only) ──────────────────────────────────────────

const ROLES: SelectDataItem[] = [
  { label: 'Admin', value: 'admin' },
  { label: 'Editor', value: 'editor' },
  { label: 'Viewer', value: 'viewer' },
];
const renderRoleOption = (item: SelectDataItem) => (
  <SelectOption key={item.value} item={item}>
    <SelectOptionText>{item.label}</SelectOptionText>
    <SelectOptionIndicator />
  </SelectOption>
);
const roleLabelOf = (value: string) => ROLES.find(item => item.value === value)?.label ?? value;
const MONTHS = monthNames('en-US', 'short');
const dateLabelOf = (iso: string | null) => {
  const parts = iso ? dateParts(iso.slice(0, 10)) : undefined;
  return parts ? `${parts.day} ${MONTHS[parts.month - 1]}, ${parts.year}` : '—';
};
const timeLabelOf = (iso: string | null) => {
  const parts = iso ? timeParts(iso) : undefined;
  return parts ? `${parts.hour}:${String(parts.minute).padStart(2, '0')}` : '—';
};

// A render function of InlineEditControl: the trigger DateInput takes the draft from the context.
const renderDateEditor = ({ value, setValue }: InlineEditContextValue) => (
  <InlineEditDate>
    <CalendarTrigger>
      <DateInput
        data-testid='attr-date--input'
        value={value as string | null}
        onValueChange={setValue}
        granularity='day'
        size='inline-edit'
        showIcon={false}
      />
    </CalendarTrigger>
    <CalendarContent>
      <CalendarBody>
        <CalendarGrids />
      </CalendarBody>
    </CalendarContent>
  </InlineEditDate>
);

/**
 * Text, select, date and time inline edits hosted by `AttributeValue`, in both orientations
 * (lab only; the DS has no such story). Each commits as its editor does: Enter, a pick, a day,
 * leaving the time.
 */
export const EditableAttributes: Story = () => {
  const [name, setName] = useState('Checkout API');
  const [role, setRole] = useState<string[]>(['editor']);
  const [date, setDate] = useState<string | null>('2026-06-15');
  const [time, setTime] = useState<string | null>('14:30');
  const [orientation, setOrientation] = useState<AttributeProps['orientation']>('vertical');
  const handleName = (value: unknown) => setName(value as string);
  const handleRole = (value: unknown) => setRole(value as string[]);
  const handleDate = (value: unknown) => setDate(value as string | null);
  const handleTime = (value: unknown) => setTime(value as string | null);
  const handleOrientation = () =>
    setOrientation(current => (current === 'horizontal' ? 'vertical' : 'horizontal'));
  return (
    // The provider sits inside the `lab` half: the tests render that half alone.
    <div data-testid='lab' className='w-[420px]'>
      <DateFormatProvider order='day-first' hourCycle={24}>
        <div className='flex flex-col gap-16'>
          <Button
            variant='secondary'
            color='neutral'
            size='medium'
            className='self-start'
            onClick={handleOrientation}
          >
            Orientation: {orientation}
          </Button>
          <Attribute orientation={orientation} data-testid='attr-name'>
            <AttributeLabel>Name</AttributeLabel>
            <AttributeValue>{renderNameEdit(name, handleName)}</AttributeValue>
          </Attribute>
          <Attribute orientation={orientation} data-testid='attr-role'>
            <AttributeLabel>Role</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={role} onValueCommit={handleRole}>
                <InlineEditPreview>
                  <InlineEditPreviewValue>{roleLabelOf(role[0] ?? '')}</InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <ChevronDown size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>
                  <InlineEditSelect items={ROLES}>
                    <SelectButton size='inline-edit' />
                    <SelectPositioner>
                      <SelectContent>{ROLES.map(renderRoleOption)}</SelectContent>
                    </SelectPositioner>
                  </InlineEditSelect>
                </InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
          <Attribute orientation={orientation} data-testid='attr-date'>
            <AttributeLabel>Expires</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={date} onValueCommit={handleDate}>
                <InlineEditPreview>
                  <InlineEditPreviewValue>{dateLabelOf(date)}</InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <CalendarIcon size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>{renderDateEditor}</InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
          <Attribute orientation={orientation} data-testid='attr-time'>
            <AttributeLabel>Daily scan</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={time} onValueCommit={handleTime}>
                <InlineEditPreview>
                  <InlineEditPreviewValue>{timeLabelOf(time)}</InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <Clock size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>
                  <InlineEditTime />
                </InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </div>
      </DateFormatProvider>
    </div>
  );
};
