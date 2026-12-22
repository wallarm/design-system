import type { ReactNode } from 'react';

import { Badge } from '@wallarm-org/design-system/Badge';
import { FormatDateTime } from '@wallarm-org/design-system/FormatDateTime';
import { FormatNumber } from '@wallarm-org/design-system/FormatNumber';
import { Ip, IpAddress, IpCountry } from '@wallarm-org/design-system/Ip';
import { Link } from '@wallarm-org/design-system/Link';
import { Table, type TableColumnDef } from '@wallarm-org/design-system/Table';
import { Tag } from '@wallarm-org/design-system/Tag';
import { Text } from '@wallarm-org/design-system/Text';

import { FoundationPairs, type Pair } from './FoundationPairs';

/** A row of an example table: a cell a column, already drawn. */
interface Row {
  id: string;
  cells: ReactNode[];
}

interface Column {
  header: string;
  /** Fixed width; a column without one takes the room that is left. */
  size?: number;
  align?: 'right';
}

const getId = (row: Row) => row.id;

const columns = (defs: Column[]): TableColumnDef<Row>[] =>
  defs.map(({ header, size, align }, at) => ({
    id: header,
    header,
    enableSorting: false,
    ...(size ? { size, minSize: size, maxSize: size } : { size: 96, minSize: 80 }),
    meta: { align },
    cell: ({ row }) => row.original.cells[at],
  }));

const table = (label: string, defs: Column[], rows: ReactNode[][]) => (
  <div className='w-full'>
    <Table
      aria-label={label}
      columns={columns(defs)}
      data={rows.map((cells, at) => ({ id: String(at), cells }))}
      getRowId={getId}
    />
  </div>
);

const text = (value: string) => (
  <Text size='sm' truncate>
    {value}
  </Text>
);
const dash = (
  <Text size='sm' color='secondary'>
    —
  </Text>
);
const name = (value: string) => (
  <Link type='table' size='md' href='#' className='block truncate'>
    {value}
  </Link>
);
const status = (label: string, color: 'green' | 'gray' | 'red') => (
  <Badge variant='dotted' type='secondary' color={color}>
    {label}
  </Badge>
);
const address = (value: string, country: 'US' | 'DE' | 'NL') => (
  <Ip>
    <IpCountry code={country} />
    <IpAddress>{value}</IpAddress>
  </Ip>
);

const PAIRS: Pair[] = [
  {
    title: 'Keep the table calm',
    do: {
      caption: 'One strong color a table, on the column that leads to action. The rest is quiet.',
      example: table(
        'A calm table',
        [{ header: 'Rule' }, { header: 'Status', size: 104 }, { header: 'Type', size: 72 }],
        [
          [name('Block scanners'), status('Enabled', 'green'), <Tag key='t'>WAAP</Tag>],
          [name('Rate limit login'), status('Disabled', 'gray'), <Tag key='t'>API</Tag>],
          [name('Mask card data'), status('Enabled', 'green'), <Tag key='t'>API</Tag>],
        ],
      ),
    },
    dont: {
      caption: 'Every column shouts: blue names, filled statuses, colored types. Nothing leads.',
      example: table(
        'A noisy table',
        [{ header: 'Rule' }, { header: 'Status', size: 104 }, { header: 'Type', size: 72 }],
        [
          [
            <Link key='n' size='md' href='#' className='block truncate'>
              Block scanners
            </Link>,
            <Badge key='s' color='green'>
              Enabled
            </Badge>,
            <Badge key='t' color='violet'>
              WAAP
            </Badge>,
          ],
          [
            <Link key='n' size='md' href='#' className='block truncate'>
              Rate limit login
            </Link>,
            <Badge key='s' color='red'>
              Disabled
            </Badge>,
            <Badge key='t' color='blue'>
              API
            </Badge>,
          ],
          [
            <Link key='n' size='md' href='#' className='block truncate'>
              Mask card data
            </Link>,
            <Badge key='s' color='green'>
              Enabled
            </Badge>,
            <Badge key='t' color='blue'>
              API
            </Badge>,
          ],
        ],
      ),
    },
  },
  {
    title: 'Size each column for its content',
    do: {
      caption: 'Status and count keep the width from the catalog; the name takes the rest.',
      example: table(
        'Columns sized for their content',
        [
          { header: 'Attack' },
          { header: 'Status', size: 104 },
          { header: 'Hits', size: 64, align: 'right' },
        ],
        [
          [
            name('SQL injection'),
            status('Blocked', 'red'),
            <FormatNumber key='h' value={59_614} />,
          ],
          [name('Path traversal'), status('Blocked', 'red'), <FormatNumber key='h' value={664} />],
          [name('Brute force'), status('Blocked', 'red'), <FormatNumber key='h' value={12} />],
        ],
      ),
    },
    dont: {
      caption:
        'Equal columns: the name is cut while a short status and a number sit in empty room.',
      example: table(
        'Equal columns',
        [
          { header: 'Attack', size: 90 },
          { header: 'Status', size: 115 },
          { header: 'Hits', size: 115, align: 'right' },
        ],
        [
          [
            name('SQL injection'),
            status('Blocked', 'red'),
            <FormatNumber key='h' value={59_614} />,
          ],
          [name('Path traversal'), status('Blocked', 'red'), <FormatNumber key='h' value={664} />],
          [name('Brute force'), status('Blocked', 'red'), <FormatNumber key='h' value={12} />],
        ],
      ),
    },
  },
  {
    title: 'Take the cell from the catalog',
    do: {
      caption: 'The IP with its flag, the time as the question asks it, one em dash for no value.',
      example: table(
        'Cells from the catalog',
        [
          { header: 'IP address' },
          { header: 'Last seen', size: 110 },
          { header: 'Owner', size: 72 },
        ],
        [
          [
            address('10.0.4.12', 'US'),
            <FormatDateTime key='d' value='2026-11-22T10:00:00' />,
            text('Dev'),
          ],
          [
            address('10.0.4.87', 'DE'),
            <FormatDateTime key='d' value='2026-12-13T18:02:11' />,
            dash,
          ],
          [
            address('10.0.7.3', 'NL'),
            <FormatDateTime key='d' value='2026-12-14T09:58:02' />,
            text('Sara'),
          ],
        ],
      ),
    },
    dont: {
      caption: 'A cell made up for one table: a bare address, a raw timestamp, "N/A" for nothing.',
      example: table(
        'Cells made up for one table',
        [
          { header: 'IP address' },
          { header: 'Last seen', size: 110 },
          { header: 'Owner', size: 72 },
        ],
        [
          [text('10.0.4.12'), text('2026-11-22T10:00:00Z'), text('Dev')],
          [text('10.0.4.87'), text('2026-12-13T18:02:11Z'), text('N/A')],
          [text('10.0.7.3'), text('2026-12-14T09:58:02Z'), text('Sara')],
        ],
      ),
    },
  },
];

/** The Do / Don't pairs of the Attribute display pattern, on the real Table. */
export function AttributePairs() {
  return <FoundationPairs slot='attribute-pairs' pairs={PAIRS} />;
}

AttributePairs.displayName = 'AttributePairs';

// Rspress injects markdown.globalComponents as default imports.
export default AttributePairs;
