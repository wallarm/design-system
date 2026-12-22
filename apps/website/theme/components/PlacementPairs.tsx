import type { ReactNode } from 'react';

import { Attribute, AttributeLabel, AttributeValue } from '@wallarm-org/design-system/Attribute';
import { Badge } from '@wallarm-org/design-system/Badge';
import { FormatDateTime } from '@wallarm-org/design-system/FormatDateTime';
import { FormatNumber } from '@wallarm-org/design-system/FormatNumber';
import { Heading } from '@wallarm-org/design-system/Heading';
import { Text } from '@wallarm-org/design-system/Text';

import { FoundationPairs, type Pair } from './FoundationPairs';

const rows = (children: ReactNode) => (
  <div className='flex w-full flex-col gap-6 rounded-8 border border-border-primary-light bg-bg-surface-1 p-16'>
    {children}
  </div>
);

const row = (label: string, value: ReactNode, isEmpty = false) => (
  <Attribute orientation='horizontal' isEmpty={isEmpty}>
    <AttributeLabel width={112}>{label}</AttributeLabel>
    <AttributeValue>
      {typeof value === 'string' ? <Text size='sm'>{value}</Text> : value}
    </AttributeValue>
  </Attribute>
);

const header = (badges: ReactNode) => (
  <div className='flex w-full flex-col gap-6 rounded-8 border border-border-primary-light bg-bg-surface-1 p-16'>
    <Heading as='h4' size='lg' weight='medium'>
      Block scanners
    </Heading>
    <div className='flex items-center gap-8'>{badges}</div>
  </div>
);

const PAIRS: Pair[] = [
  {
    title: 'The same badge in every place',
    do: {
      caption: 'The status and the severity of the table, unchanged. The header only adds room.',
      example: header(
        <>
          <Badge color='w-orange'>High</Badge>
          <Badge variant='dotted' type='secondary' color='green'>
            Enabled
          </Badge>
        </>,
      ),
    },
    dont: {
      caption: 'A bigger, solid badge to fill the header. The same status now has two looks.',
      example: header(
        <>
          <Badge size='large' type='solid' color='w-orange'>
            High severity
          </Badge>
          <Badge size='large' type='solid' color='green'>
            Enabled
          </Badge>
        </>,
      ),
    },
  },
  {
    title: 'The exact form where there is room',
    do: {
      caption: 'A row has room: the moment and the full number, formatted by the components.',
      example: rows(
        <>
          {row(
            'Last triggered',
            <FormatDateTime value='2026-12-14T07:12:00' format='datetime' layout='inline' />,
          )}
          {row('Hits', <FormatNumber value={59_614} notation='standard' />)}
        </>,
      ),
    },
    dont: {
      caption: 'The short form of a cell, or a raw value typed by hand.',
      example: rows(
        <>
          {row('Last triggered', <Text size='sm'>2026-12-14T07:12:00Z</Text>)}
          {row('Hits', <Text size='sm'>59.6k</Text>)}
        </>,
      ),
    },
  },
  {
    title: 'Keep the empty row',
    do: {
      caption: 'An em dash holds the place, so every object has the same shape.',
      example: rows(
        <>
          {row('Owner', 'Alex Morgan')}
          {row('Expires', null, true)}
          {row('Region', 'eu-west-1')}
        </>,
      ),
    },
    dont: {
      caption: 'The row is hidden, or filled with a word that reads as a value.',
      example: rows(
        <>
          {row('Owner', 'Alex Morgan')}
          {row('Expires', 'N/A')}
          {row('Region', 'eu-west-1')}
        </>,
      ),
    },
  },
];

/** The Do / Don't pairs of the Attributes outside tables pattern, on real components. */
export function PlacementPairs() {
  return <FoundationPairs slot='placement-pairs' pairs={PAIRS} />;
}

PlacementPairs.displayName = 'PlacementPairs';

// Rspress injects markdown.globalComponents as default imports.
export default PlacementPairs;
