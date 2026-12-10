import { type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { dateParts, monthNames, timeParts } from '@wallarm-org/behaviors';
import * as DSAttribute from '../../../components/Attribute';
import { Badge } from '../../../components/Badge';
import { Code } from '../../../components/Code';
import * as DSCodeSnippet from '../../../components/CodeSnippet';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import * as DSOverflowList from '../../../components/OverflowList';
import { VStack } from '../../../components/Stack';
import { Tag } from '../../../components/Tag';
import { Text } from '../../../components/Text';
import { Calendar as CalendarIcon, ChevronDown, Clock, Copy, Filter } from '../../../icons';
import * as DS from '../../../index';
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

export const Default: Story = () => {
  // DS: Default (from components/Attribute/Attribute.stories.tsx)

  return side(
    <div className='w-[400px]'>
      <Attribute>
        <AttributeLabel>Request ID</AttributeLabel>
        <AttributeValue>
          <Text size='sm'>abc-123-def-456</Text>
        </AttributeValue>
      </Attribute>
    </div>,
    <div className='w-[400px]'>
      <DS.Attribute>
        <DS.AttributeLabel>Request ID</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>abc-123-def-456</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

export const WithDescription: Story = () => {
  // DS: WithDescription (from components/Attribute/Attribute.stories.tsx)

  return side(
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
    <div className='w-[400px]'>
      <DS.Attribute>
        <DS.AttributeLabel>
          Created at
          <DS.AttributeLabelDescription>
            The time when the request was first received
          </DS.AttributeLabelDescription>
        </DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>April 9, 2026, 14:32</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

/** Hover or focus the info icon: the lab Tooltip opens. */
export const WithInfo: Story = () => {
  // DS: WithInfo (from components/Attribute/Attribute.stories.tsx)

  return side(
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
    <div className='w-[400px] flex flex-col gap-16'>
      <DS.Attribute>
        <DS.AttributeLabel>
          Request ID
          <DS.AttributeLabelInfo>
            Unique identifier assigned to each incoming request
          </DS.AttributeLabelInfo>
        </DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>abc-123-def-456</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>
          <DS.AttributeLabelInfo>
            Unique identifier assigned to each incoming request
          </DS.AttributeLabelInfo>
          Request ID
        </DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>abc-123-def-456</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

export const WithLink: Story = () => {
  // DS: WithLink (from components/Attribute/Attribute.stories.tsx)

  return side(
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
    <div className='w-[400px]'>
      <DS.Attribute>
        <DS.AttributeLabel>
          Source
          <DS.Link href='#' size='md'>
            View docs
          </DS.Link>
        </DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>API Gateway</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

export const Empty: Story = () => {
  // DS: Empty (from components/Attribute/Attribute.stories.tsx)

  return side(
    renderEmpty('vertical'),
    <div className='w-[400px] flex flex-col gap-16'>
      <DS.Attribute>
        <DS.AttributeLabel>
          Region
          <DS.AttributeLabelDescription>Manual composition</DS.AttributeLabelDescription>
        </DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
      <DS.Attribute isEmpty>
        <DS.AttributeLabel>Region</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>This text is replaced by the em-dash placeholder</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute isEmpty>
        <DS.AttributeLabel>
          Owner
          <DSAttribute.AttributeEmptyDescription>
            Not yet assigned
          </DSAttribute.AttributeEmptyDescription>
        </DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
      <DS.Attribute isEmpty>
        <DS.AttributeLabel>
          SSO provider
          <DSAttribute.AttributeEmptyDescription>
            Not connected —{' '}
            <DS.Link href='#' size='md'>
              set up integration
            </DS.Link>
          </DSAttribute.AttributeEmptyDescription>
        </DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
    </div>,
  );
};

export const Loading: Story = () => {
  // DS: Loading (from components/Attribute/Attribute.stories.tsx)

  return side(
    renderLoading('vertical'),
    <div className='w-[400px] flex flex-col gap-16'>
      <DS.Attribute loading>
        <DS.AttributeLabel>Created at</DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
      <DS.Attribute loading>
        <DS.AttributeLabel>Status</DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
    </div>,
  );
};

export const Composition: Story = () => {
  // DS: Composition (from components/Attribute/Attribute.stories.tsx)

  return side(
    renderComposition(false),
    <div className='grid grid-cols-2 gap-x-8 gap-y-16 w-[874px]'>
      <DS.Attribute>
        <DS.AttributeLabel>Status</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Badge color='red' variant='dotted'>
            Blocked
          </DS.Badge>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>First seen</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Attack type</DS.AttributeLabel>
        <DS.AttributeValue>
          <DSOverflowList.OverflowList
            className='gap-4'
            items={['XSS', 'BOLA', 'SQL Injection', 'Scanner', 'CSRF', 'XXE', 'RCE', 'LFI', 'IDOR']}
            itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
          />
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Sessions</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>3 sessions</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Users</DS.AttributeLabel>
        <DS.AttributeValue>
          <DSOverflowList.OverflowList
            className='gap-4'
            items={[
              'artem@acme.com',
              'uxd@acme.com',
              'ops@acme.com',
              'security@acme.com',
              'admin@acme.com',
            ]}
            itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
          />
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>IPs</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.IpList>
            <DS.Ip>
              <DS.IpCountry code='US' />
              <DS.IpAddress>142.198.167.52</DS.IpAddress>
              <DS.IpProvider>Azure</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='US' />
              <DS.IpAddress>34.74.73.20</DS.IpAddress>
              <DS.IpProvider>AWS</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='DE' />
              <DS.IpAddress>34.74.73.20</DS.IpAddress>
              <DS.IpProvider>GCP</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='NL' />
              <DS.IpAddress>10.0.0.1</DS.IpAddress>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='JP' />
              <DS.IpAddress>192.168.1.1</DS.IpAddress>
            </DS.Ip>
          </DS.IpList>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Source IP</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Ip>
            <DS.IpCountry code='US' />
            <DS.IpAddress>142.198.167.52</DS.IpAddress>
            <DS.IpProvider>Azure</DS.IpProvider>
          </DS.Ip>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Created at</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.FormatDateTime value='2026-04-02T14:03:00Z' format='datetime' />
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Documentation</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Link href='#' size='md'>
            View full report
          </DS.Link>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Payload (inline)</DS.AttributeLabel>
        <DS.AttributeValue>
          <DSCodeSnippet.InlineCodeSnippet code='{ "action": "login", "user_id": 42 }' size='sm' />
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Payload (code)</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Code size='s'>{'{ "action": "login", "user_id": 42 }'}</DS.Code>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

const dsRenderActionsItems = () => (
  <DS.AttributeActionsContent>
    <DS.AttributeActionsItem
      onSelect={() => {
        /* story mock */
      }}
    >
      <Filter />
      Investigate by this value
    </DS.AttributeActionsItem>
    <DS.AttributeActionsItem
      onSelect={() => {
        /* story mock */
      }}
    >
      <Copy />
      Copy value
    </DS.AttributeActionsItem>
  </DS.AttributeActionsContent>
);

/** Click a value: the lab DropdownMenu opens with its actions. */
export const WithActions: Story = () => {
  // DS: WithActions (from components/Attribute/Attribute.stories.tsx)

  return side(
    renderComposition(true),
    <div className='grid grid-cols-2 gap-x-8 gap-y-16 w-[874px]'>
      <DS.Attribute>
        <DS.AttributeLabel>Status</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions data-testid='attribute-with-actions'>
            <DS.AttributeActionsTarget>
              <DS.Badge color='red' variant='dotted'>
                Blocked
              </DS.Badge>
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>First seen</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DS.FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Attack type</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DSOverflowList.OverflowList
                className='gap-4'
                items={[
                  'XSS',
                  'BOLA',
                  'SQL Injection',
                  'Scanner',
                  'CSRF',
                  'XXE',
                  'RCE',
                  'LFI',
                  'IDOR',
                ]}
                itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
              />
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Sessions</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DS.Text size='sm'>3 sessions</DS.Text>
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Users</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DSOverflowList.OverflowList
                className='gap-4'
                items={[
                  'artem@acme.com',
                  'uxd@acme.com',
                  'ops@acme.com',
                  'security@acme.com',
                  'admin@acme.com',
                ]}
                itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
              />
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>IPs</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DS.IpList>
                <DS.Ip>
                  <DS.IpCountry code='US' />
                  <DS.IpAddress>142.198.167.52</DS.IpAddress>
                  <DS.IpProvider>Azure</DS.IpProvider>
                </DS.Ip>
                <DS.Ip>
                  <DS.IpCountry code='US' />
                  <DS.IpAddress>34.74.73.20</DS.IpAddress>
                  <DS.IpProvider>AWS</DS.IpProvider>
                </DS.Ip>
                <DS.Ip>
                  <DS.IpCountry code='DE' />
                  <DS.IpAddress>34.74.73.20</DS.IpAddress>
                  <DS.IpProvider>GCP</DS.IpProvider>
                </DS.Ip>
                <DS.Ip>
                  <DS.IpCountry code='NL' />
                  <DS.IpAddress>10.0.0.1</DS.IpAddress>
                </DS.Ip>
                <DS.Ip>
                  <DS.IpCountry code='JP' />
                  <DS.IpAddress>192.168.1.1</DS.IpAddress>
                </DS.Ip>
              </DS.IpList>
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Source IP</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DS.Ip>
                <DS.IpCountry code='US' />
                <DS.IpAddress>142.198.167.52</DS.IpAddress>
                <DS.IpProvider>Azure</DS.IpProvider>
              </DS.Ip>
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Created at</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DS.FormatDateTime value='2026-04-02T14:03:00Z' format='datetime' />
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Documentation</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DS.Link href='#' size='md'>
                View full report
              </DS.Link>
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Payload (inline)</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DSCodeSnippet.InlineCodeSnippet
                code='{ "action": "login", "user_id": 42 }'
                size='sm'
              />
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute>
        <DS.AttributeLabel>Payload (code)</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DS.Code size='s'>{'{ "action": "login", "user_id": 42 }'}</DS.Code>
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

export const Horizontal: Story = () => {
  // DS: Horizontal (from components/Attribute/Attribute.stories.tsx)

  return side(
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
    <div className='w-[400px]'>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel>Status</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Badge color='red' variant='dotted'>
            Blocked
          </DS.Badge>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

export const HorizontalTruncation: Story = () => {
  // DS: HorizontalTruncation (from components/Attribute/Attribute.stories.tsx)

  return side(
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
    <div className='w-[500px] flex flex-col gap-8'>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel width={256}>Short</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>Fits in 256px label cell</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel width={256}>
          This label text is much longer than 256 pixels and must be truncated
        </DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>Value</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel>Users</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm' truncate>
            artem@acme.com, uxd@acme.com, ops@acme.com, security@acme.com, admin@acme.com
          </DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

export const HorizontalComposition: Story = () => {
  // DS: HorizontalComposition (from components/Attribute/Attribute.stories.tsx)

  return side(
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
    <div className='grid grid-cols-2 gap-x-8 gap-y-6 w-[874px]'>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel>Status</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Badge color='red' variant='dotted'>
            Blocked
          </DS.Badge>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel>First seen</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel>Attack type</DS.AttributeLabel>
        <DS.AttributeValue>
          <DSOverflowList.OverflowList
            className='gap-4'
            items={['XSS', 'BOLA', 'SQL Injection', 'Scanner', 'CSRF', 'XXE', 'RCE', 'LFI', 'IDOR']}
            itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
          />
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel>Last seen</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.FormatDateTime value='2025-04-02T14:03:00Z' format='date' />
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel>Sessions</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>3 sessions</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel>Users</DS.AttributeLabel>
        <DS.AttributeValue>
          <DSOverflowList.OverflowList
            className='gap-4'
            items={[
              'artem@acme.com',
              'uxd@acme.com',
              'ops@acme.com',
              'security@acme.com',
              'admin@acme.com',
            ]}
            itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
          />
        </DS.AttributeValue>
      </DS.Attribute>
      <div className='col-span-2'>
        <DS.Attribute orientation='horizontal'>
          <DS.AttributeLabel>IPs</DS.AttributeLabel>
          <DS.AttributeValue>
            <DS.IpList type='horizontal'>
              <DS.Ip>
                <DS.IpCountry code='US' />
                <DS.IpAddress>142.198.167.52</DS.IpAddress>
                <DS.IpProvider>Azure</DS.IpProvider>
              </DS.Ip>
              <DS.Ip>
                <DS.IpCountry code='US' />
                <DS.IpAddress>34.74.73.20</DS.IpAddress>
                <DS.IpProvider>AWS</DS.IpProvider>
              </DS.Ip>
              <DS.Ip>
                <DS.IpCountry code='DE' />
                <DS.IpAddress>34.74.73.20</DS.IpAddress>
                <DS.IpProvider>GCP</DS.IpProvider>
              </DS.Ip>
            </DS.IpList>
          </DS.AttributeValue>
        </DS.Attribute>
      </div>
    </div>,
  );
};

export const AgentValue: Story = () => {
  // DS: AgentValue (from components/Attribute/Attribute.stories.tsx)

  return side(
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
    <div className='w-[400px] flex flex-col gap-16'>
      <DS.Attribute data-testid='attr-run-by'>
        <DS.AttributeLabel>Run by</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AgentItem agent='radar' data-testid='attr-run-by-agent'>
            <DS.AvatarContent>
              <DS.AvatarName>Radar</DS.AvatarName>
            </DS.AvatarContent>
          </DS.AgentItem>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal' data-testid='attr-proposed-by'>
        <DS.AttributeLabel>Proposed by</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AgentItem agent='tune' data-testid='attr-proposed-by-agent'>
            <DS.AvatarContent>
              <DS.AvatarName>Tune</DS.AvatarName>
            </DS.AvatarContent>
          </DS.AgentItem>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal' data-testid='attr-approved-by'>
        <DS.AttributeLabel>Approved by</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Avatar size='sm' data-testid='attr-approved-by-person'>
            <DS.AvatarFallback name='Artem Miskevich' />
            <DS.AvatarContent>
              <DS.AvatarName>Artem Miskevich</DS.AvatarName>
            </DS.AvatarContent>
          </DS.Avatar>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>,
  );
};

export const HorizontalLoading: Story = () => {
  // DS: HorizontalLoading (from components/Attribute/Attribute.stories.tsx)

  return side(
    renderLoading('horizontal'),
    <div className='w-[400px] flex flex-col gap-8'>
      <DS.Attribute orientation='horizontal' loading>
        <DS.AttributeLabel>Created at</DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
      <DS.Attribute orientation='horizontal' loading>
        <DS.AttributeLabel>Status</DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
    </div>,
  );
};

export const HorizontalEmpty: Story = () => {
  // DS: HorizontalEmpty (from components/Attribute/Attribute.stories.tsx)

  return side(
    renderEmpty('horizontal'),
    <div className='w-[400px] flex flex-col gap-8'>
      <DS.Attribute orientation='horizontal'>
        <DS.AttributeLabel width={160}>
          Region
          <DS.AttributeLabelDescription>Manual composition</DS.AttributeLabelDescription>
        </DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
      <DS.Attribute orientation='horizontal' isEmpty>
        <DS.AttributeLabel width={160}>Region</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>This text is replaced by the em-dash placeholder</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>
      <DS.Attribute orientation='horizontal' isEmpty>
        <DS.AttributeLabel width={160}>
          Owner
          <DSAttribute.AttributeEmptyDescription>
            Not yet assigned
          </DSAttribute.AttributeEmptyDescription>
        </DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
      <DS.Attribute orientation='horizontal' isEmpty>
        <DS.AttributeLabel width={160}>
          SSO provider
          <DSAttribute.AttributeEmptyDescription>
            Not connected —{' '}
            <DS.Link href='#' size='md'>
              set up integration
            </DS.Link>
          </DSAttribute.AttributeEmptyDescription>
        </DS.AttributeLabel>
        <DS.AttributeValue />
      </DS.Attribute>
    </div>,
  );
};

const dsRenderActionsAttributes = (disableNestedInteractive: boolean) => (
  <>
    <DS.Attribute orientation='horizontal'>
      <DS.AttributeLabel>Source IP</DS.AttributeLabel>
      <DS.AttributeValue>
        <DS.AttributeActions data-testid='attr-source-ip'>
          <DS.AttributeActionsTarget disableNestedInteractive={disableNestedInteractive}>
            <DS.Text size='sm'>142.198.167.52</DS.Text>
          </DS.AttributeActionsTarget>
          {dsRenderActionsItems()}
        </DS.AttributeActions>
      </DS.AttributeValue>
    </DS.Attribute>

    <DS.Attribute orientation='horizontal'>
      <DS.AttributeLabel>Status</DS.AttributeLabel>
      <DS.AttributeValue>
        <DS.AttributeActions data-testid='attr-badge'>
          <DS.AttributeActionsTarget disableNestedInteractive={disableNestedInteractive}>
            <DS.Badge data-testid='attr-badge-value' color='red' variant='dotted'>
              Blocked
            </DS.Badge>
          </DS.AttributeActionsTarget>
          {dsRenderActionsItems()}
        </DS.AttributeActions>
      </DS.AttributeValue>
    </DS.Attribute>

    <DS.Attribute orientation='horizontal'>
      <DS.AttributeLabel>IPs</DS.AttributeLabel>
      <DS.AttributeValue>
        <DS.AttributeActions data-testid='attr-ip-overflow'>
          <DS.AttributeActionsTarget disableNestedInteractive={disableNestedInteractive}>
            <DS.IpList type='horizontal'>
              <DS.Ip>
                <DS.IpCountry code='US' />
                <DS.IpAddress>142.198.167.52</DS.IpAddress>
                <DS.IpProvider>Azure</DS.IpProvider>
              </DS.Ip>
              <DS.Ip>
                <DS.IpCountry code='US' />
                <DS.IpAddress>34.74.73.20</DS.IpAddress>
                <DS.IpProvider>AWS</DS.IpProvider>
              </DS.Ip>
              <DS.Ip>
                <DS.IpCountry code='DE' />
                <DS.IpAddress>34.74.73.20</DS.IpAddress>
                <DS.IpProvider>GCP</DS.IpProvider>
              </DS.Ip>
              <DS.Ip>
                <DS.IpCountry code='NL' />
                <DS.IpAddress>10.0.0.1</DS.IpAddress>
              </DS.Ip>
              <DS.Ip>
                <DS.IpCountry code='JP' />
                <DS.IpAddress>192.168.1.1</DS.IpAddress>
              </DS.Ip>
            </DS.IpList>
          </DS.AttributeActionsTarget>
          {dsRenderActionsItems()}
        </DS.AttributeActions>
      </DS.AttributeValue>
    </DS.Attribute>

    <DS.Attribute orientation='horizontal'>
      <DS.AttributeLabel>Payload</DS.AttributeLabel>
      <DS.AttributeValue>
        <DS.AttributeActions data-testid='attr-code-snippet'>
          <DS.AttributeActionsTarget disableNestedInteractive={disableNestedInteractive}>
            <DSCodeSnippet.InlineCodeSnippet
              code='{ "action": "login", "user_id": 42 }'
              size='sm'
            />
          </DS.AttributeActionsTarget>
          {dsRenderActionsItems()}
        </DS.AttributeActions>
      </DS.AttributeValue>
    </DS.Attribute>

    <DS.Attribute orientation='horizontal'>
      <DS.AttributeLabel>Documentation</DS.AttributeLabel>
      <DS.AttributeValue>
        <DS.AttributeActions data-testid='attr-link'>
          <DS.AttributeActionsTarget disableNestedInteractive={disableNestedInteractive}>
            <DS.Link href='#' size='md'>
              View full report
            </DS.Link>
          </DS.AttributeActionsTarget>
          {dsRenderActionsItems()}
        </DS.AttributeActions>
      </DS.AttributeValue>
    </DS.Attribute>

    <DS.Attribute orientation='horizontal'>
      <DS.AttributeLabel>Tags</DS.AttributeLabel>
      <DS.AttributeValue>
        <DS.AttributeActions data-testid='attr-tags'>
          <DS.AttributeActionsTarget disableNestedInteractive={disableNestedInteractive}>
            <DSOverflowList.OverflowList
              className='gap-4'
              items={['production', 'us-east-1', 'critical', 'tier-1', 'public', 'monitored']}
              itemRenderer={item => (
                <DS.Tag key={item} data-testid='attr-tag'>
                  {item}
                </DS.Tag>
              )}
            />
          </DS.AttributeActionsTarget>
          {dsRenderActionsItems()}
        </DS.AttributeActions>
      </DS.AttributeValue>
    </DS.Attribute>
  </>
);

/** The value keeps its own interactivity; the menu opens from the space around it. */
export const HorizontalWithActions: Story = () => {
  // DS: HorizontalWithActions (from components/Attribute/Attribute.stories.tsx)

  return side(
    renderActionsAttributes(false),
    <div className='w-[400px] flex flex-col gap-8'>{dsRenderActionsAttributes(false)}</div>,
  );
};
HorizontalWithActions.storyName = 'Horizontal With Actions (default — copy on text, menu outside)';

/** `disableNestedInteractive`: a click anywhere on the row opens the menu. */
export const HorizontalWithActionsMenuOnly: Story = () => {
  // DS: HorizontalWithActionsMenuOnly (from components/Attribute/Attribute.stories.tsx)

  return side(
    renderActionsAttributes(true),
    <div className='w-[400px] flex flex-col gap-8'>{dsRenderActionsAttributes(true)}</div>,
  );
};
HorizontalWithActionsMenuOnly.storyName =
  'Horizontal With Actions (disableNestedInteractive — menu only)';

function AttributeInlineEditExample({
  orientation,
}: {
  orientation?: DS.AttributeProps['orientation'];
}) {
  const [name, setName] = useState('Checkout API');
  return (
    <div className='w-[420px]'>
      <DS.Attribute orientation={orientation} data-testid='attr'>
        <DS.AttributeLabel>Name</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.InlineEdit value={name} onValueCommit={v => setName(v as string)}>
            <DS.InlineEditPreview>{name}</DS.InlineEditPreview>
            <DS.InlineEditControl>
              <DS.InlineEditInput />
            </DS.InlineEditControl>
            <DS.InlineEditError />
          </DS.InlineEdit>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>
  );
}

/** Click "Checkout API", type, press Enter: it commits. */
export const WithInlineEdit: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => setName(value as string);
  // DS: WithInlineEdit (from components/Attribute/Attribute.stories.tsx)
  return side(
    <div className='w-[420px]'>
      <Attribute data-testid='attr'>
        <AttributeLabel>Name</AttributeLabel>
        <AttributeValue>{renderNameEdit(name, handleCommit)}</AttributeValue>
      </Attribute>
    </div>,
    <AttributeInlineEditExample />,
  );
};

export const HorizontalWithInlineEdit: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => setName(value as string);
  // DS: HorizontalWithInlineEdit (from components/Attribute/Attribute.stories.tsx)
  return side(
    <div className='w-[420px]'>
      <Attribute orientation='horizontal' data-testid='attr'>
        <AttributeLabel>Name</AttributeLabel>
        <AttributeValue>{renderNameEdit(name, handleCommit)}</AttributeValue>
      </Attribute>
    </div>,
    <AttributeInlineEditExample orientation='horizontal' />,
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

function AttributeMixedExample({
  orientation,
}: {
  orientation?: DS.AttributeProps['orientation'];
}) {
  const [name, setName] = useState('Checkout API');
  return (
    <div
      className={
        orientation === 'horizontal'
          ? 'w-[420px] flex flex-col gap-8'
          : 'w-[420px] flex flex-col gap-16'
      }
    >
      <DS.Attribute orientation={orientation} data-testid='attr-plain'>
        <DS.AttributeLabel>Request ID</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.Text size='sm'>abc-123-def-456</DS.Text>
        </DS.AttributeValue>
      </DS.Attribute>

      <DS.Attribute orientation={orientation} data-testid='attr-actions'>
        <DS.AttributeLabel>Source IP</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.AttributeActions>
            <DS.AttributeActionsTarget>
              <DS.Text size='sm'>142.198.167.52</DS.Text>
            </DS.AttributeActionsTarget>
            {dsRenderActionsItems()}
          </DS.AttributeActions>
        </DS.AttributeValue>
      </DS.Attribute>

      <DS.Attribute orientation={orientation} data-testid='attr-inline-edit'>
        <DS.AttributeLabel>Name</DS.AttributeLabel>
        <DS.AttributeValue>
          <DS.InlineEdit value={name} onValueCommit={v => setName(v as string)}>
            <DS.InlineEditPreview>{name}</DS.InlineEditPreview>
            <DS.InlineEditControl>
              <DS.InlineEditInput />
            </DS.InlineEditControl>
            <DS.InlineEditError />
          </DS.InlineEdit>
        </DS.AttributeValue>
      </DS.Attribute>
    </div>
  );
}

export const Mixed: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => setName(value as string);
  // DS: Mixed (from components/Attribute/Attribute.stories.tsx)
  return side(renderMixed('vertical', name, handleCommit), <AttributeMixedExample />);
};
Mixed.storyName = 'Mixed (plain + Actions + InlineEdit)';

export const HorizontalMixed: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => setName(value as string);
  // DS: HorizontalMixed (from components/Attribute/Attribute.stories.tsx)
  return side(
    renderMixed('horizontal', name, handleCommit),
    <AttributeMixedExample orientation='horizontal' />,
  );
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
