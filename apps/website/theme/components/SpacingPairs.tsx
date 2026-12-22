import { Card, CardContent, CardHeader, CardTitle } from '@wallarm-org/design-system/Card';
import { HStack } from '@wallarm-org/design-system/Stack';

import { FoundationPairs, type Pair } from './FoundationPairs';

const TILE =
  'flex w-[200px] flex-col gap-4 rounded-12 border border-border-primary-light bg-bg-surface-1';
const TITLE = 'text-sm font-medium text-text-primary';
const NOTE = 'text-xs text-text-secondary';
const CHIP =
  'flex h-32 items-center rounded-8 border border-border-primary px-12 text-sm text-text-primary';
const TRAY = 'flex rounded-12 border border-border-primary-light bg-bg-surface-1 p-8';

const PAIRS: Pair[] = [
  {
    title: 'Read the number as pixels',
    do: {
      caption: 'p-16 is 16px: the padding a Tailwind page calls p-4.',
      example: (
        <div className={`${TILE} p-16`}>
          <span className={TITLE}>Production</span>
          <span className={NOTE}>api.example.com</span>
        </div>
      ),
    },
    dont: {
      caption: 'p-4 copied from the Tailwind docs is 4px here: the text sticks to the edge.',
      example: (
        <div className={`${TILE} p-4`}>
          <span className={TITLE}>Production</span>
          <span className={NOTE}>api.example.com</span>
        </div>
      ),
    },
  },
  {
    title: 'Let the component own its padding',
    do: {
      caption: 'Card brings its 16px: content goes straight in.',
      example: (
        <div className='w-[200px]'>
          <Card>
            <CardHeader>
              <CardTitle>Requests</CardTitle>
            </CardHeader>
            <CardContent>1,204</CardContent>
          </Card>
        </div>
      ),
    },
    dont: {
      caption:
        'A padded wrapper inside doubles the padding: this card no longer lines up with its neighbors.',
      example: (
        <div className='w-[200px]'>
          <Card>
            <div className='p-16'>
              <CardHeader>
                <CardTitle>Requests</CardTitle>
              </CardHeader>
              <CardContent>1,204</CardContent>
            </div>
          </Card>
        </div>
      ),
    },
  },
  {
    title: 'Space children with gap',
    do: {
      caption: 'HStack with gap={8}: space only between the items.',
      example: (
        <div className={TRAY}>
          <HStack gap={8}>
            <span className={CHIP}>Day</span>
            <span className={CHIP}>Week</span>
            <span className={CHIP}>Month</span>
          </HStack>
        </div>
      ),
    },
    dont: {
      caption: 'A margin on every child leaves one after the last: the row sits off-center.',
      example: (
        <div className={TRAY}>
          <span className={`${CHIP} mr-16`}>Day</span>
          <span className={`${CHIP} mr-16`}>Week</span>
          <span className={`${CHIP} mr-16`}>Month</span>
        </div>
      ),
    },
  },
];

/** The spacing rules that are easier to see than to read, as Do / Don't pairs. */
export function SpacingPairs() {
  return <FoundationPairs slot='spacing-pairs' pairs={PAIRS} />;
}

SpacingPairs.displayName = 'SpacingPairs';

// Rspress injects markdown.globalComponents as default imports.
export default SpacingPairs;
