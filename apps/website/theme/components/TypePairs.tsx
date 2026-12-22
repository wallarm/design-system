import { Code } from '@wallarm-org/design-system/Code';
import { Text } from '@wallarm-org/design-system/Text';

import { FoundationPairs, type Pair } from './FoundationPairs';

const CARD =
  'flex w-[240px] flex-col gap-4 rounded-12 border border-border-primary-light bg-bg-surface-1 p-12';

const PAIRS: Pair[] = [
  {
    title: 'Set body text at 14px',
    do: {
      caption: 'Pass size="sm" in an app screen: 14px on a 20px line.',
      example: (
        <div className={CARD}>
          <Text size='sm' weight='medium'>
            Blocked requests
          </Text>
          <Text size='sm' color='secondary'>
            Attacks stopped in the last 24 hours
          </Text>
        </div>
      ),
    },
    dont: {
      caption: 'Left at its default, Text is 16px: too loud for a dense screen.',
      example: (
        <div className={CARD}>
          <Text weight='medium'>Blocked requests</Text>
          <Text color='secondary'>Attacks stopped in the last 24 hours</Text>
        </div>
      ),
    },
  },
  {
    title: 'Keep the line height of the size',
    do: {
      caption: 'Every size comes with its line height: lines have room.',
      example: (
        <p className='m-0 w-[240px] text-sm text-text-primary'>
          Requests that match the rule are blocked before they reach the application.
        </p>
      ),
    },
    dont: {
      caption: 'leading-none is a 0px line: the lines land on each other.',
      example: (
        <p className='m-0 w-[240px] py-24 text-sm leading-[0px] text-text-primary'>
          Requests that match the rule are blocked before they reach the application.
        </p>
      ),
    },
  },
  {
    title: 'Set IDs and paths in Code',
    do: {
      caption: 'In mono every character is told apart: 0 from O, l from 1.',
      example: (
        <div className={CARD}>
          <Text size='xs' color='secondary'>
            Request ID
          </Text>
          <Code size='m'>0O1lI-8B5S-a9f0</Code>
        </div>
      ),
    },
    dont: {
      caption: 'In the text face look-alike characters blur and columns do not line up.',
      example: (
        <div className={CARD}>
          <Text size='xs' color='secondary'>
            Request ID
          </Text>
          <Text size='sm'>0O1lI-8B5S-a9f0</Text>
        </div>
      ),
    },
  },
];

/** The typography rules that are easier to see than to read, as Do / Don't pairs. */
export function TypePairs() {
  return <FoundationPairs slot='type-pairs' pairs={PAIRS} />;
}

TypePairs.displayName = 'TypePairs';

// Rspress injects markdown.globalComponents as default imports.
export default TypePairs;
