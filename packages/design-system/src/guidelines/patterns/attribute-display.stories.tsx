import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Avatar, AvatarContent, AvatarFallback, AvatarName } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { InlineCodeSnippet } from '../../components/CodeSnippet';
import { FormatDateTime } from '../../components/FormatDateTime';
import { FormatNumber } from '../../components/FormatNumber';
import { Ip, IpAddress, IpCountry } from '../../components/Ip';
import { Link } from '../../components/Link';
import { OverflowList } from '../../components/OverflowList';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../../components/OverflowTooltip';
import { Page, PageContent } from '../../components/Page';
import type { TableCellContext, TableColumnDef } from '../../components/Table';
import { Table } from '../../components/Table';
import { Tag } from '../../components/Tag';
import { Text } from '../../components/Text';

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
    layout: 'fullscreen',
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
    <Page name='attacks' fullSize fixedHeight data-testid='attacks-page'>
      <PageContent>
        <Table
          aria-label='Attacks'
          data={ATTACKS}
          columns={columns}
          getRowId={getId}
          stretch={false}
          data-testid='attacks-table'
        />
      </PageContent>
    </Page>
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
    <Avatar size='md'>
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
    <Page name='members' fullSize fixedHeight data-testid='members-page'>
      <PageContent>
        <Table
          aria-label='Members'
          data={MEMBERS}
          columns={columns}
          getRowId={getId}
          stretch={false}
          data-testid='members-table'
        />
      </PageContent>
    </Page>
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
    <Page name='credentials' fullSize fixedHeight data-testid='credentials-page'>
      <PageContent>
        <Table
          aria-label='Credentials'
          data={CREDENTIALS}
          columns={columns}
          getRowId={getId}
          stretch={false}
          data-testid='credentials-table'
        />
      </PageContent>
    </Page>
  );
};
