import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Attribute, AttributeLabel, AttributeValue } from '../../components/Attribute';
import { Avatar, AvatarContent, AvatarFallback, AvatarName } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/Card';
import { Code } from '../../components/Code';
import { InlineCodeSnippet } from '../../components/CodeSnippet';
import { FormatDateTime } from '../../components/FormatDateTime';
import { FormatNumber } from '../../components/FormatNumber';
import { Heading } from '../../components/Heading';
import {
  InlineEdit,
  InlineEditControl,
  InlineEditError,
  InlineEditInput,
  InlineEditNumber,
  InlineEditPreview,
  InlineEditPreviewIcon,
  InlineEditPreviewValue,
  InlineEditSelect,
  InlineEditTextarea,
} from '../../components/InlineEdit';
import { Ip, IpAddress, IpCountry } from '../../components/Ip';
import { Link } from '../../components/Link';
import { OverflowList } from '../../components/OverflowList';
import { Page, PageActions, PageHeader, PageHeaderGroup, PageTitle } from '../../components/Page';
import {
  SelectButton,
  SelectContent,
  type SelectDataItem,
  SelectInput,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../../components/Select';
import { Separator } from '../../components/Separator';
import { HStack, VStack } from '../../components/Stack';
import { Table, type TableColumnDef } from '../../components/Table';
import { Tag } from '../../components/Tag';
import { Text } from '../../components/Text';
import { ChevronDown } from '../../icons';

const meta = {
  title: 'Patterns/Attributes outside tables',
  parameters: {
    // Each story brings its own 24px of air, so it sits right in a preview frame too.
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Use when an attribute leaves the table: an Attribute row in a drawer or on a page, a card, a page header, or a value edited in place.',
      },
    },
  },
} satisfies Meta;

export default meta;

/**
 * One rule in the four places an attribute lives. The status badge, the severity, the person
 * and the time are the same components everywhere; only the label and the room change.
 */
export const Places: StoryFn = () => {
  interface Rule {
    id: string;
    name: string;
    owner: string;
    host: string;
    triggered: string;
    hits: number;
  }

  const rule: Rule = {
    id: 'rule-7f3a',
    name: 'Block scanners',
    owner: 'Alex Morgan',
    host: 'api.example.com',
    triggered: '2026-12-14T07:12:00',
    hits: 59_614,
  };

  const status = (
    <Badge variant='dotted' type='secondary' color='green'>
      Enabled
    </Badge>
  );
  const severity = <Badge color='w-orange'>High</Badge>;
  const owner = (
    <Avatar size='sm'>
      <AvatarFallback name={rule.owner} />
      <AvatarContent>
        <AvatarName>{rule.owner}</AvatarName>
      </AvatarContent>
    </Avatar>
  );

  const columns: TableColumnDef<Rule>[] = [
    {
      id: 'name',
      header: 'Rule',
      enableSorting: false,
      size: 200,
      cell: ({ row }) => (
        <Link type='table' size='md' href='#' className='block truncate'>
          {row.original.name}
        </Link>
      ),
    },
    { id: 'status', header: 'Status', enableSorting: false, size: 112, cell: () => status },
    { id: 'severity', header: 'Severity', enableSorting: false, size: 104, cell: () => severity },
    { id: 'owner', header: 'Owner', enableSorting: false, size: 168, cell: () => owner },
    {
      id: 'host',
      header: 'Host',
      enableSorting: false,
      size: 160,
      cell: ({ row }) => <Code size='m'>{row.original.host}</Code>,
    },
    {
      id: 'triggered',
      header: 'Last triggered',
      enableSorting: false,
      size: 136,
      cell: ({ row }) => <FormatDateTime value={row.original.triggered} />,
    },
    {
      id: 'hits',
      header: 'Hits',
      enableSorting: false,
      size: 80,
      meta: { align: 'right' },
      cell: ({ row }) => <FormatNumber value={row.original.hits} />,
    },
  ];

  const caption = (place: string, what: string) => (
    <Text size='sm' color='secondary'>
      <Text size='sm' weight='medium' color='primary' asChild>
        <span>{place}</span>
      </Text>{' '}
      {what}
    </Text>
  );

  return (
    <VStack gap={32} align='stretch' className='p-24' data-testid='places'>
      <VStack gap={12} align='stretch'>
        {caption('Table cell.', 'The column header is the label. One line, the short form.')}
        <Table
          aria-label='Rules'
          data-testid='places-table'
          columns={columns}
          data={[rule]}
          getRowId={row => row.id}
        />
      </VStack>

      <VStack gap={12} align='stretch'>
        {caption(
          'Attribute rows.',
          'The label sits beside the value. There is room: the exact form.',
        )}
        <VStack gap={6} align='stretch' className='w-[440px]' data-testid='places-rows'>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={140}>Status</AttributeLabel>
            <AttributeValue>{status}</AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={140}>Severity</AttributeLabel>
            <AttributeValue>{severity}</AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={140}>Owner</AttributeLabel>
            <AttributeValue>{owner}</AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={140}>Host</AttributeLabel>
            <AttributeValue>
              <InlineCodeSnippet code={rule.host} size='md' />
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={140}>Last triggered</AttributeLabel>
            <AttributeValue>
              <FormatDateTime value={rule.triggered} format='datetime' layout='inline' />
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={140}>Hits</AttributeLabel>
            <AttributeValue>
              <FormatNumber value={rule.hits} notation='standard' />
            </AttributeValue>
          </Attribute>
        </VStack>
      </VStack>

      <VStack gap={12} align='stretch'>
        {caption('Card.', 'The name and the status on top, then at most four facts.')}
        <Card className='h-auto w-[360px]' data-testid='places-card'>
          <CardHeader>
            <CardTitle>{rule.name}</CardTitle>
            {status}
          </CardHeader>
          <CardContent>
            <div className='grid grid-cols-2 gap-x-16 gap-y-12'>
              <Attribute>
                <AttributeLabel>Severity</AttributeLabel>
                <AttributeValue>{severity}</AttributeValue>
              </Attribute>
              <Attribute>
                <AttributeLabel>Owner</AttributeLabel>
                <AttributeValue>{owner}</AttributeValue>
              </Attribute>
              <Attribute>
                <AttributeLabel>Last triggered</AttributeLabel>
                <AttributeValue>
                  <FormatDateTime value={rule.triggered} />
                </AttributeValue>
              </Attribute>
              <Attribute>
                <AttributeLabel>Hits</AttributeLabel>
                <AttributeValue>
                  <FormatNumber value={rule.hits} />
                </AttributeValue>
              </Attribute>
            </div>
          </CardContent>
        </Card>
      </VStack>

      <VStack gap={12} align='stretch'>
        {caption('Page header.', 'No labels: only values that explain themselves.')}
        <div className='rounded-12 border border-border-primary-light'>
          <Page name='rule' data-testid='places-header'>
            <PageHeader>
              <PageHeaderGroup className='flex-1 gap-6'>
                <PageTitle>{rule.name}</PageTitle>
                <HStack gap={8} align='center'>
                  {severity}
                  {status}
                  <Text size='sm' color='secondary'>
                    {rule.owner} · last triggered
                  </Text>
                  <FormatDateTime value={rule.triggered} />
                </HStack>
              </PageHeaderGroup>
              <PageActions>
                <Button variant='outline' color='neutral' size='medium'>
                  Edit rule
                </Button>
              </PageActions>
            </PageHeader>
          </Page>
        </div>
      </VStack>
    </VStack>
  );
};

/**
 * The facts of one object as `Attribute` rows: state first, then who, where and when. Values
 * come from the catalog in their exact form; a missing one is `isEmpty`, never a hidden row.
 */
export const Rows: StoryFn = () => {
  const scopes = ['read:attacks', 'write:rules', 'read:inventory', 'read:audit', 'write:triggers'];

  return (
    <VStack gap={16} align='stretch' className='w-[568px] p-24' data-testid='rows'>
      <VStack gap={6} align='stretch'>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Status</AttributeLabel>
          <AttributeValue>
            <Badge variant='dotted' type='secondary' color='green'>
              Active
            </Badge>
          </AttributeValue>
        </Attribute>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Created by</AttributeLabel>
          <AttributeValue>
            <Avatar size='sm'>
              <AvatarFallback name='Sara Lind' />
              <AvatarContent>
                <AvatarName>Sara Lind</AvatarName>
              </AvatarContent>
            </Avatar>
          </AttributeValue>
        </Attribute>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Role</AttributeLabel>
          <AttributeValue>
            <Tag>Analyst</Tag>
          </AttributeValue>
        </Attribute>
      </VStack>

      <Separator />

      <VStack gap={6} align='stretch'>
        <Heading as='h3' size='md' weight='medium' className='py-8'>
          Access
        </Heading>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Token ID</AttributeLabel>
          <AttributeValue>
            <InlineCodeSnippet code='tok_9f2c41d7a0b3' size='md' />
          </AttributeValue>
        </Attribute>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Scopes</AttributeLabel>
          <AttributeValue>
            <OverflowList
              className='gap-4'
              items={scopes}
              itemRenderer={scope => <Tag key={scope}>{scope}</Tag>}
            />
          </AttributeValue>
        </Attribute>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Last used from</AttributeLabel>
          <AttributeValue>
            <Ip>
              <IpCountry code='DE' />
              <IpAddress>10.0.4.87</IpAddress>
            </Ip>
          </AttributeValue>
        </Attribute>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Requests</AttributeLabel>
          <AttributeValue>
            <FormatNumber value={1_284_402} notation='standard' />
          </AttributeValue>
        </Attribute>
      </VStack>

      <Separator />

      <VStack gap={6} align='stretch'>
        <Heading as='h3' size='md' weight='medium' className='py-8'>
          Dates
        </Heading>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Created</AttributeLabel>
          <AttributeValue>
            <FormatDateTime value='2026-09-02T11:40:00' format='datetime' layout='inline' />
          </AttributeValue>
        </Attribute>
        <Attribute orientation='horizontal'>
          <AttributeLabel width={140}>Last used</AttributeLabel>
          <AttributeValue>
            <FormatDateTime value='2026-12-13T18:02:11' format='datetime' layout='inline' />
          </AttributeValue>
        </Attribute>
        <Attribute orientation='horizontal' isEmpty>
          <AttributeLabel width={140}>Expires</AttributeLabel>
          <AttributeValue />
        </Attribute>
      </VStack>
    </VStack>
  );
};

/**
 * Editing in place. The editor follows the kind of value: a line of text, several lines, one of
 * a set, several of a set, a number. What the system sets has no editor and no pencil.
 */
export const EditInPlace: StoryFn = () => {
  const owners: SelectDataItem[] = [
    { label: 'Alex Morgan', value: 'alex' },
    { label: 'Sara Lind', value: 'sara' },
    { label: 'Dev Patel', value: 'dev' },
  ];
  const labels: SelectDataItem[] = [
    { label: 'production', value: 'production' },
    { label: 'payments', value: 'payments' },
    { label: 'pci', value: 'pci' },
    { label: 'internal', value: 'internal' },
  ];

  const [name, setName] = useState('Block scanners');
  const [about, setAbout] = useState(
    'Blocks requests from known scanners before they reach the application.',
  );
  const [owner, setOwner] = useState<string[]>(['alex']);
  const [tags, setTags] = useState<string[]>(['production', 'payments']);
  const [limit, setLimit] = useState('120');

  const ownerName = owners.find(item => item.value === owner[0])?.label ?? '';
  const options = (items: SelectDataItem[]) =>
    items.map(item => (
      <SelectOption key={item.value} item={item}>
        <SelectOptionText>{item.label}</SelectOptionText>
        <SelectOptionIndicator />
      </SelectOption>
    ));

  return (
    <VStack gap={6} align='stretch' className='w-[568px] p-24' data-testid='edit-in-place'>
      <Attribute orientation='horizontal'>
        <AttributeLabel width={140}>Name</AttributeLabel>
        <AttributeValue>
          <InlineEdit value={name} onValueCommit={value => setName(value as string)}>
            <InlineEditPreview>{name}</InlineEditPreview>
            <InlineEditControl>
              <InlineEditInput />
            </InlineEditControl>
            <InlineEditError />
          </InlineEdit>
        </AttributeValue>
      </Attribute>

      <Attribute orientation='horizontal'>
        <AttributeLabel width={140}>Description</AttributeLabel>
        <AttributeValue>
          <InlineEdit value={about} onValueCommit={value => setAbout(value as string)}>
            <InlineEditPreview lineClamp={3}>{about}</InlineEditPreview>
            <InlineEditControl>
              <InlineEditTextarea minRows={2} maxRows={6} />
            </InlineEditControl>
            <InlineEditError />
          </InlineEdit>
        </AttributeValue>
      </Attribute>

      <Attribute orientation='horizontal'>
        <AttributeLabel width={140}>Owner</AttributeLabel>
        <AttributeValue>
          <InlineEdit value={owner} onValueCommit={value => setOwner(value as string[])}>
            <InlineEditPreview>
              <InlineEditPreviewValue>
                <Avatar size='sm'>
                  <AvatarFallback name={ownerName} />
                  <AvatarContent>
                    <AvatarName>{ownerName}</AvatarName>
                  </AvatarContent>
                </Avatar>
              </InlineEditPreviewValue>
              <InlineEditPreviewIcon>
                <ChevronDown size='md' />
              </InlineEditPreviewIcon>
            </InlineEditPreview>
            <InlineEditControl>
              <InlineEditSelect items={owners}>
                <SelectButton size='inline-edit' />
                <SelectPositioner>
                  <SelectContent>{options(owners)}</SelectContent>
                </SelectPositioner>
              </InlineEditSelect>
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>

      <Attribute orientation='horizontal'>
        <AttributeLabel width={140}>Labels</AttributeLabel>
        <AttributeValue>
          <InlineEdit value={tags} onValueCommit={value => setTags(value as string[])}>
            <InlineEditPreview>
              <InlineEditPreviewValue>
                <OverflowList
                  className='gap-4'
                  items={tags}
                  itemRenderer={tag => <Tag key={tag}>{tag}</Tag>}
                />
              </InlineEditPreviewValue>
              <InlineEditPreviewIcon>
                <ChevronDown size='md' />
              </InlineEditPreviewIcon>
            </InlineEditPreview>
            <InlineEditControl>
              <InlineEditSelect items={labels} multiple>
                <SelectInput size='inline-edit' />
                <SelectPositioner>
                  <SelectContent>{options(labels)}</SelectContent>
                </SelectPositioner>
              </InlineEditSelect>
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>

      <Attribute orientation='horizontal'>
        <AttributeLabel width={140}>Requests a minute</AttributeLabel>
        <AttributeValue>
          <InlineEdit value={limit} onValueCommit={value => setLimit(value as string)}>
            <InlineEditPreview>{limit}</InlineEditPreview>
            <InlineEditControl>
              <InlineEditNumber />
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>

      <Attribute orientation='horizontal'>
        <AttributeLabel width={140}>Rule ID</AttributeLabel>
        <AttributeValue>
          <InlineCodeSnippet code='rule-7f3a' size='md' />
        </AttributeValue>
      </Attribute>

      <Attribute orientation='horizontal'>
        <AttributeLabel width={140}>Last triggered</AttributeLabel>
        <AttributeValue>
          <FormatDateTime value='2026-12-14T07:12:00' format='datetime' layout='inline' />
        </AttributeValue>
      </Attribute>
    </VStack>
  );
};

/**
 * Cards of one grid show the same facts in the same order, so the eye compares them. A missing
 * value keeps its place as an em dash.
 */
export const Cards: StoryFn = () => {
  interface Integration {
    id: string;
    name: string;
    type: string;
    status: { label: string; color: 'green' | 'gray' | 'red' };
    owner?: string;
    events: number;
    delivered?: string;
  }

  const integrations: Integration[] = [
    {
      id: 'slack',
      name: 'Security alerts',
      type: 'Slack',
      status: { label: 'Active', color: 'green' },
      owner: 'Alex Morgan',
      events: 12_480,
      delivered: '2026-12-14T09:58:02',
    },
    {
      id: 'webhook',
      name: 'SIEM webhook',
      type: 'Webhook',
      status: { label: 'Failed', color: 'red' },
      owner: 'Sara Lind',
      events: 664,
      delivered: '2026-12-11T16:20:00',
    },
    {
      id: 'mail',
      name: 'Weekly digest',
      type: 'Email',
      status: { label: 'Disabled', color: 'gray' },
      events: 0,
    },
  ];

  return (
    <div className='grid grid-cols-3 gap-16 p-24' data-testid='cards'>
      {integrations.map(item => (
        <Card key={item.id} className='h-auto'>
          <CardHeader>
            <CardTitle>{item.name}</CardTitle>
            <Badge variant='dotted' type='secondary' color={item.status.color}>
              {item.status.label}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className='grid grid-cols-2 gap-x-16 gap-y-12'>
              <Attribute>
                <AttributeLabel>Type</AttributeLabel>
                <AttributeValue>{item.type}</AttributeValue>
              </Attribute>
              <Attribute isEmpty={!item.owner}>
                <AttributeLabel>Owner</AttributeLabel>
                <AttributeValue>
                  {item.owner && (
                    <Avatar size='sm'>
                      <AvatarFallback name={item.owner} />
                      <AvatarContent>
                        <AvatarName>{item.owner}</AvatarName>
                      </AvatarContent>
                    </Avatar>
                  )}
                </AttributeValue>
              </Attribute>
              <Attribute>
                <AttributeLabel>Events</AttributeLabel>
                <AttributeValue>
                  <FormatNumber value={item.events} />
                </AttributeValue>
              </Attribute>
              <Attribute isEmpty={!item.delivered}>
                <AttributeLabel>Last delivery</AttributeLabel>
                <AttributeValue>
                  {item.delivered && <FormatDateTime value={item.delivered} />}
                </AttributeValue>
              </Attribute>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

/**
 * The top of an object's page: the name, then one line of values that need no label. Severity
 * and status lead; two or three facts follow in secondary text. The rest goes to rows below.
 */
export const Header: StoryFn = () => (
  <div className='p-24'>
    <div className='rounded-12 border border-border-primary-light'>
      <Page name='incident' data-testid='header'>
        <PageHeader>
          <PageHeaderGroup className='flex-1 gap-6'>
            <PageTitle>SQL injection burst on the orders API</PageTitle>
            <HStack gap={8} align='center'>
              <Badge color='red'>Critical</Badge>
              <Badge variant='dotted' type='secondary' color='blue'>
                In progress
              </Badge>
              <Text size='sm' color='secondary'>
                INC-2291 · api.example.com · opened
              </Text>
              <FormatDateTime value='2026-12-14T07:12:00' />
            </HStack>
          </PageHeaderGroup>
          <PageActions>
            <Button variant='outline' color='neutral' size='medium'>
              Assign
            </Button>
            <Button size='medium'>Resolve</Button>
          </PageActions>
        </PageHeader>
      </Page>
    </div>
  </div>
);
