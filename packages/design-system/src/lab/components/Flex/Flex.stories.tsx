import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Flex/Flex.stories';
import { VStack } from '../../../components/Stack';
import { cn } from '../../../utils/cn';
import { Flex } from './index';

const DESCRIPTION = [
  'The lab Flex above, the DS `Flex` story below.',
  'The lab Flex is the DS file re-exported (a styled `div`, no Ark, no behavior), so markup, classes and look are the same by construction.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Flex',
  component: Flex,
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Flex>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
// The DS story's Box, as classes (stories take no wrapper components).
const box =
  'flex h-40 py-4 px-8 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info';
const small = cn(box, 'h-32 py-2 px-4 text-sm');
const square = cn(box, 'h-16 w-16 text-xs');
const cells = new Array(40).fill(null).map((_, index) => `${index + 1}`);

/** A row of three with a gap, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex gap={4} data-testid='flex'>
        <div className={box}>A</div>
        <div className={box}>B</div>
        <div className={box}>C</div>
      </Flex>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** `row`, `column` and `row-reverse`. */
export const Direction: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex direction='column' gap={8}>
        {(['row', 'column', 'row-reverse'] as const).map(direction => (
          <VStack key={direction}>
            <p className='sb-annotation'>{direction === 'row' ? 'row — default' : direction}</p>
            <Flex direction={direction} gap={2}>
              <div className={small}>1</div>
              <div className={small}>2</div>
              <div className={small}>3</div>
            </Flex>
          </VStack>
        ))}
      </Flex>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Direction />
    </div>
  </VStack>
);

/** `justify` start, center and between, on a full-width row. */
export const Alignment: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex direction='column' gap={8}>
        {(['start', 'center', 'between'] as const).map(justify => (
          <VStack key={justify}>
            <p className='sb-annotation'>
              justify {justify}
              {justify === 'start' ? ' — default' : ''}
            </p>
            <Flex justify={justify} fullWidth>
              <div className={square}>A</div>
              <div className={square}>B</div>
            </Flex>
          </VStack>
        ))}
      </Flex>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Alignment />
    </div>
  </VStack>
);

/** A long row that breaks onto more lines. */
export const Wrap: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <p className='sb-annotation'>wrap</p>
        <Flex wrap='wrap' gap={2} fullWidth>
          {cells.map(key => (
            <div className={cn(box, 'h-20 w-20 text-xs')} key={key}>
              {key}
            </div>
          ))}
        </Flex>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Wrap />
    </div>
  </VStack>
);

/** Children that grow to fill the row, and one that won't shrink. */
export const GrowShrink: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex direction='column' gap={8}>
        <VStack>
          <p className='sb-annotation'>grow</p>
          <Flex fullWidth>
            <div className={cn(box, 'h-16 flex-1 text-xs')}>Flex-1</div>
            <div className={cn(box, 'h-16 flex-1 text-xs')}>Flex-1</div>
            <div className={cn(box, 'h-16 text-xs')}>Fixed</div>
          </Flex>
        </VStack>
        <VStack>
          <p className='sb-annotation'>shrink</p>
          <Flex fullWidth>
            <div className={cn(box, 'h-16 flex-shrink text-xs')}>Shrinkable long content</div>
            <div className={cn(box, 'h-16 flex-shrink-0 text-xs')}>No shrink</div>
          </Flex>
        </VStack>
      </Flex>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.GrowShrink />
    </div>
  </VStack>
);
