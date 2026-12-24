import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Flex } from '../../../components/Flex';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';
// The DS story's box class: lab and DS render the same `div`.
const box =
  'flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info';

const WRAP_KEYS = Array.from({ length: 40 }, (_, index) => `${index + 1}`);

/** A column with the default gap: lab above, DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stack gap={4}>
        <div className={box}>A</div>
        <div className={box}>B</div>
        <div className={box}>C</div>
      </Stack>
    </div>
    {/* DS: Basic (from components/Stack/Stack.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Stack gap={4}>
        {['A', 'B', 'C'].map(label => (
          <div
            key={label}
            className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
          >
            {label}
          </div>
        ))}
      </DS.Stack>
    </div>
  </DS.VStack>
);

/** `VStack` and `HStack` (`align='center'`): lab above, DS below. */
export const Direction: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Direction (from components/Stack/Stack.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex direction='column' gap={8}>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>VStack</p>
          <DS.VStack gap={4}>
            {['1', '2', '3'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.VStack>
        </DS.Flex>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>HStack</p>
          <DS.HStack gap={4}>
            {['1', '2', '3'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.HStack>
        </DS.Flex>
      </DS.Flex>
    </div>
  </DS.VStack>
);

/** `align` start, center and end in a column: lab above, DS below. */
export const Alignment: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Alignment (from components/Stack/Stack.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex direction='column' gap={8}>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>align start</p>
          <DS.VStack align='start'>
            {['A', 'B', 'C'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.VStack>
        </DS.Flex>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>align center</p>
          <DS.VStack align='center'>
            {['A', 'B', 'C'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.VStack>
        </DS.Flex>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>align end</p>
          <DS.VStack align='end'>
            {['A', 'B', 'C'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.VStack>
        </DS.Flex>
      </DS.Flex>
    </div>
  </DS.VStack>
);

/** `gap` 2, 4 and 8 from the spacing scale: lab above, DS below. */
export const Spacing: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Spacing (from components/Stack/Stack.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex direction='column' gap={8}>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>gap 2</p>
          <DS.VStack gap={2}>
            {['A', 'B', 'C'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.VStack>
        </DS.Flex>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>gap 4</p>
          <DS.VStack gap={4}>
            {['A', 'B', 'C'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.VStack>
        </DS.Flex>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>gap 8</p>
          <DS.VStack gap={8}>
            {['A', 'B', 'C'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.VStack>
        </DS.Flex>
      </DS.Flex>
    </div>
  </DS.VStack>
);

/** A wrapping row of 40 boxes: lab above, DS below. */
export const Wrap: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Wrap (from components/Stack/Stack.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex direction='column'>
        <p className='sb-annotation'>wrap</p>
        <DS.HStack gap={2} wrap='wrap'>
          {new Array(40).fill(null).map((_, index) => {
            const key = `${index + 1}`;
            return (
              <div
                key={key}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {key}
              </div>
            );
          })}
        </DS.HStack>
      </DS.Flex>
    </div>
  </DS.VStack>
);

/** `fullWidth`, `flexGrow` and `flexShrink={false}` against a fixed parent: lab above, DS below. */
export const FlexBehavior: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
          <div className='w-48 overflow-hidden rounded border border-gray-300'>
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
    {/* DS: FlexBehavior (from components/Stack/Stack.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Flex direction='column' gap={8}>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>default</p>
          <DS.HStack gap={4}>
            {['A', 'B', 'C'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.HStack>
        </DS.Flex>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>fullWidth</p>
          <DS.HStack gap={4} fullWidth>
            {['A', 'B', 'C'].map(label => (
              <div
                key={label}
                className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
              >
                {label}
              </div>
            ))}
          </DS.HStack>
        </DS.Flex>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>flexGrow</p>
          <DS.HStack>
            <DS.VStack gap={4} flexGrow>
              {['A', 'B'].map(label => (
                <div
                  key={label}
                  className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
                >
                  {label}
                </div>
              ))}
            </DS.VStack>
            <DS.VStack gap={4}>
              {['C'].map(label => (
                <div
                  key={label}
                  className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
                >
                  {label}
                </div>
              ))}
            </DS.VStack>
          </DS.HStack>
        </DS.Flex>
        <DS.Flex direction='column'>
          <p className='sb-annotation'>flexShrink false</p>
          <div className='w-48 overflow-hidden rounded border border-gray-300'>
            <DS.HStack gap={4} flexShrink={false}>
              {['A', 'B', 'C', 'D', 'E'].map(label => (
                <div
                  key={label}
                  className='flex h-24 w-24 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info'
                >
                  {label}
                </div>
              ))}
            </DS.HStack>
          </div>
        </DS.Flex>
      </DS.Flex>
    </div>
  </DS.VStack>
);
