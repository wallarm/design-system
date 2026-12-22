import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../Stack';
import { Flex } from './Flex';

const DESCRIPTION = [
  'A flex container with the properties as props — `direction`, `justify`, `align`, `wrap`, plus `basis` fractions and `grow` / `shrink` for how the children size themselves.',
  'Reach for `Stack`, or `HStack` / `VStack`, when all you want is a spaced list in one direction: `Stack` carries a default gap where `Flex` has none. `Flex` takes no `className`, so everything goes through props.',
].join(' ');

const meta = {
  title: 'Layout/Flex',
  component: Flex,
  args: {},
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: DESCRIPTION,
      },
    },
  },
} satisfies Meta<typeof Flex>;

export default meta;

/** A row of three, which is the default direction. There is no gap until you ask for one. */
export const Basic: StoryFn<typeof meta> = ({ ...args }) => (
  <Flex {...args} gap={4}>
    <div className='flex h-40 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
      A
    </div>
    <div className='flex h-40 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
      B
    </div>
    <div className='flex h-40 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
      C
    </div>
  </Flex>
);

/** `row`, `column` and `row-reverse`. Reverse changes the paint order without touching the DOM order, so it moves the visual sequence away from the tab order — use it sparingly. */
export const Direction: StoryFn<typeof meta> = ({ ...args }) => (
  <Flex direction='column' gap={8}>
    <VStack>
      <p className='sb-annotation'>row — default</p>
      <Flex {...args} direction='row' gap={2}>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          1
        </div>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          2
        </div>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          3
        </div>
      </Flex>
    </VStack>

    <VStack>
      <p className='sb-annotation'>column</p>
      <Flex {...args} direction='column' gap={2}>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          1
        </div>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          2
        </div>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          3
        </div>
      </Flex>
    </VStack>

    <VStack>
      <p className='sb-annotation'>row-reverse</p>
      <Flex {...args} direction='row-reverse' gap={2}>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          1
        </div>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          2
        </div>
        <div className='flex h-32 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-4 py-2 font-mono text-sm text-text-info'>
          3
        </div>
      </Flex>
    </VStack>
  </Flex>
);

/** `justify` distributes along the main axis, and needs `fullWidth` (or a sized parent) to have any room to distribute in. */
export const Alignment: StoryFn<typeof meta> = ({ ...args }) => (
  <Flex direction='column' gap={8}>
    <VStack>
      <p className='sb-annotation'>justify start — default</p>
      <Flex {...args} justify='start' fullWidth>
        <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          A
        </div>
        <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          B
        </div>
      </Flex>
    </VStack>

    <VStack>
      <p className='sb-annotation'>justify center</p>
      <Flex {...args} justify='center' fullWidth>
        <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          A
        </div>
        <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          B
        </div>
      </Flex>
    </VStack>

    <VStack>
      <p className='sb-annotation'>justify between</p>
      <Flex {...args} justify='between' fullWidth>
        <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          A
        </div>
        <div className='flex h-16 w-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          B
        </div>
      </Flex>
    </VStack>
  </Flex>
);

/** `wrap` lets the row break onto more lines once it runs out of width, which is what keeps a long row of chips or tags from overflowing. */
export const Wrap: StoryFn<typeof meta> = ({ ...args }) => (
  <VStack>
    <p className='sb-annotation'>wrap</p>
    <Flex {...args} wrap='wrap' gap={2} fullWidth>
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
    </Flex>
  </VStack>
);

/** How the children behave when the space does not fit: growing to fill it, or shrinking to survive it. `basis` is the third lever, for a child that should start at a fraction of the row. */
export const GrowShrink: StoryFn<typeof meta> = ({ ...args }) => (
  <Flex direction='column' gap={8}>
    <VStack>
      <p className='sb-annotation'>grow</p>
      <Flex {...args} fullWidth>
        <div className='flex h-16 flex-1 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          Flex-1
        </div>
        <div className='flex h-16 flex-1 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          Flex-1
        </div>
        <div className='flex h-16 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          Fixed
        </div>
      </Flex>
    </VStack>

    <VStack>
      <p className='sb-annotation'>shrink</p>
      <Flex {...args} fullWidth>
        <div className='flex h-16 flex-shrink items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          Shrinkable long content
        </div>
        <div className='flex h-16 flex-shrink-0 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
          No shrink
        </div>
      </Flex>
    </VStack>
  </Flex>
);
