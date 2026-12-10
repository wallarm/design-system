import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Flex } from '../../../components/Flex';
import * as DsStories from '../../../components/Stack/Stack.stories';
import { HStack, Stack, VStack } from './index';

const DESCRIPTION = [
  'The lab Stack above, the DS `Stack` story below.',
  'The twin re-exports the DS `Stack`, `HStack` and `VStack` (pure layout, no Ark), so markup and classes are the same by construction.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Stack',
  component: Stack,
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Stack>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
// The DS story's `Box`, as a class: the lab story renders the same `div`.
const box =
  'flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info';

const WRAP_KEYS = Array.from({ length: 40 }, (_, index) => `${index + 1}`);

/** A column with the default gap: lab above, DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stack gap={4}>
        <div className={box}>A</div>
        <div className={box}>B</div>
        <div className={box}>C</div>
      </Stack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** `VStack` and `HStack` (`align='center'`): lab above, DS below. */
export const Direction: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex direction='column' gap={8}>
        <Flex direction='column'>
          <p className='sb-annotation'>VStack</p>
          <VStack gap={4}>
            <div className={box}>1</div>
            <div className={box}>2</div>
            <div className={box}>3</div>
          </VStack>
        </Flex>

        <Flex direction='column'>
          <p className='sb-annotation'>HStack</p>
          <HStack gap={4}>
            <div className={box}>1</div>
            <div className={box}>2</div>
            <div className={box}>3</div>
          </HStack>
        </Flex>
      </Flex>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Direction />
    </div>
  </VStack>
);

/** `align` start, center and end in a column: lab above, DS below. */
export const Alignment: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex direction='column' gap={8}>
        <Flex direction='column'>
          <p className='sb-annotation'>align start</p>
          <VStack align='start'>
            <div className={box}>A</div>
            <div className={box}>B</div>
            <div className={box}>C</div>
          </VStack>
        </Flex>

        <Flex direction='column'>
          <p className='sb-annotation'>align center</p>
          <VStack align='center'>
            <div className={box}>A</div>
            <div className={box}>B</div>
            <div className={box}>C</div>
          </VStack>
        </Flex>

        <Flex direction='column'>
          <p className='sb-annotation'>align end</p>
          <VStack align='end'>
            <div className={box}>A</div>
            <div className={box}>B</div>
            <div className={box}>C</div>
          </VStack>
        </Flex>
      </Flex>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Alignment />
    </div>
  </VStack>
);

/** `gap` 2, 4 and 8 from the spacing scale: lab above, DS below. */
export const Spacing: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex direction='column' gap={8}>
        <Flex direction='column'>
          <p className='sb-annotation'>gap 2</p>
          <VStack gap={2}>
            <div className={box}>A</div>
            <div className={box}>B</div>
            <div className={box}>C</div>
          </VStack>
        </Flex>

        <Flex direction='column'>
          <p className='sb-annotation'>gap 4</p>
          <VStack gap={4}>
            <div className={box}>A</div>
            <div className={box}>B</div>
            <div className={box}>C</div>
          </VStack>
        </Flex>

        <Flex direction='column'>
          <p className='sb-annotation'>gap 8</p>
          <VStack gap={8}>
            <div className={box}>A</div>
            <div className={box}>B</div>
            <div className={box}>C</div>
          </VStack>
        </Flex>
      </Flex>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Spacing />
    </div>
  </VStack>
);

/** A wrapping row of 40 boxes: lab above, DS below. */
export const Wrap: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex direction='column'>
        <p className='sb-annotation'>wrap</p>
        <HStack gap={2} wrap='wrap'>
          {WRAP_KEYS.map(key => (
            <div key={key} className={box}>
              {key}
            </div>
          ))}
        </HStack>
      </Flex>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Wrap />
    </div>
  </VStack>
);

/** `fullWidth`, `flexGrow` and `flexShrink={false}` against a fixed parent: lab above, DS below. */
export const FlexBehavior: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Flex direction='column' gap={8}>
        <Flex direction='column'>
          <p className='sb-annotation'>default</p>
          <HStack gap={4}>
            <div className={box}>A</div>
            <div className={box}>B</div>
            <div className={box}>C</div>
          </HStack>
        </Flex>

        <Flex direction='column'>
          <p className='sb-annotation'>fullWidth</p>
          <HStack gap={4} fullWidth>
            <div className={box}>A</div>
            <div className={box}>B</div>
            <div className={box}>C</div>
          </HStack>
        </Flex>

        <Flex direction='column'>
          <p className='sb-annotation'>flexGrow</p>
          <HStack>
            <VStack gap={4} flexGrow>
              <div className={box}>A</div>
              <div className={box}>B</div>
            </VStack>
            <VStack gap={4}>
              <div className={box}>C</div>
            </VStack>
          </HStack>
        </Flex>

        <Flex direction='column'>
          <p className='sb-annotation'>flexShrink false</p>
          <div className='w-48 overflow-hidden border border-gray-300 rounded'>
            <HStack gap={4} flexShrink={false}>
              <div className={box}>A</div>
              <div className={box}>B</div>
              <div className={box}>C</div>
              <div className={box}>D</div>
              <div className={box}>E</div>
            </HStack>
          </div>
        </Flex>
      </Flex>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.FlexBehavior />
    </div>
  </VStack>
);
