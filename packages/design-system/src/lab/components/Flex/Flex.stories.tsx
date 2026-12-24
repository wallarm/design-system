import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';
// The DS story's box classes (stories take no wrapper components).
const box =
  'flex h-40 py-4 px-8 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info';
const small = cn(box, 'h-32 px-4 py-2 text-sm');
const square = cn(box, 'h-16 w-16 text-xs');
const cells = new Array(40).fill(null).map((_, index) => `${index + 1}`);

/** A row of three with a gap, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex gap={4} data-testid='flex'>
        <div className={box}>A</div>
        <div className={box}>B</div>
        <div className={box}>C</div>
      </Flex>
    </div>
    {/* DS: Basic (from components/Flex/Flex.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex gap={4}>
        <div className='flex h-40 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          A
        </div>
        <div className='flex h-40 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          B
        </div>
        <div className='flex h-40 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          C
        </div>
      </DS.Flex>
    </div>
  </DS.VStack>
);

/** `row`, `column` and `row-reverse`. */
export const Direction: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Direction (from components/Flex/Flex.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex direction='column' gap={8}>
        <DS.VStack>
          <p className='sb-annotation'>row — default</p>
          <DS.Flex direction='row' gap={2}>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              1
            </div>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              2
            </div>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              3
            </div>
          </DS.Flex>
        </DS.VStack>
        <DS.VStack>
          <p className='sb-annotation'>column</p>
          <DS.Flex direction='column' gap={2}>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              1
            </div>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              2
            </div>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              3
            </div>
          </DS.Flex>
        </DS.VStack>
        <DS.VStack>
          <p className='sb-annotation'>row-reverse</p>
          <DS.Flex direction='row-reverse' gap={2}>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              1
            </div>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              2
            </div>
            <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
              3
            </div>
          </DS.Flex>
        </DS.VStack>
      </DS.Flex>
    </div>
  </DS.VStack>
);

/** `justify` start, center and between, on a full-width row. */
export const Alignment: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Alignment (from components/Flex/Flex.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex direction='column' gap={8}>
        <DS.VStack>
          <p className='sb-annotation'>justify start — default</p>
          <DS.Flex justify='start' fullWidth>
            <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              A
            </div>
            <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              B
            </div>
          </DS.Flex>
        </DS.VStack>
        <DS.VStack>
          <p className='sb-annotation'>justify center</p>
          <DS.Flex justify='center' fullWidth>
            <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              A
            </div>
            <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              B
            </div>
          </DS.Flex>
        </DS.VStack>
        <DS.VStack>
          <p className='sb-annotation'>justify between</p>
          <DS.Flex justify='between' fullWidth>
            <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              A
            </div>
            <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              B
            </div>
          </DS.Flex>
        </DS.VStack>
      </DS.Flex>
    </div>
  </DS.VStack>
);

/** A long row that breaks onto more lines. */
export const Wrap: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Wrap (from components/Flex/Flex.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <p className='sb-annotation'>wrap</p>
        <DS.Flex wrap='wrap' gap={2} fullWidth>
          {new Array(40).fill(null).map((_, index) => {
            const key = `${index + 1}`;
            return (
              <div
                key={key}
                className='flex h-20 w-20 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'
              >
                {key}
              </div>
            );
          })}
        </DS.Flex>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Children that grow to fill the row, and one that won't shrink. */
export const GrowShrink: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: GrowShrink (from components/Flex/Flex.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex direction='column' gap={8}>
        <DS.VStack>
          <p className='sb-annotation'>grow</p>
          <DS.Flex fullWidth>
            <div className='flex h-16 flex-1 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              Flex-1
            </div>
            <div className='flex h-16 flex-1 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              Flex-1
            </div>
            <div className='flex h-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              Fixed
            </div>
          </DS.Flex>
        </DS.VStack>
        <DS.VStack>
          <p className='sb-annotation'>shrink</p>
          <DS.Flex fullWidth>
            <div className='flex h-16 flex-shrink items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              Shrinkable long content
            </div>
            <div className='flex h-16 flex-shrink-0 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
              No shrink
            </div>
          </DS.Flex>
        </DS.VStack>
      </DS.Flex>
    </div>
  </DS.VStack>
);
