import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { ResponseCode, type ResponseCodeProps } from './index';

const DESCRIPTION = [
  'The lab ResponseCode above, the DS `ResponseCode` story below.',
  'The twin re-exports the DS component (a DS `Badge` coloured by the status class, no Ark and no behavior), so markup, classes and look are the same code.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ResponseCode',
  component: ResponseCode,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: {
    code: 200,
    size: 'medium',
  },
  argTypes: {
    code: { control: 'number' },
    size: { control: 'select', options: ['medium', 'large'] },
  },
} satisfies Meta<typeof ResponseCode>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** One badge on the controls, lab above and DS below. */
export const Playground: StoryFn<typeof ResponseCode> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ResponseCode {...args} data-testid='response-code' />
    </div>
    {/* DS: Playground (from components/ResponseCode/ResponseCode.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ResponseCode {...args} />
    </div>
  </DS.VStack>
);

/** The five classes at their round numbers. */
export const AllCategories: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start' gap={8}>
        <ResponseCode code={100} data-testid='code-100' />
        <ResponseCode code={200} data-testid='code-200' />
        <ResponseCode code={300} data-testid='code-300' />
        <ResponseCode code={400} data-testid='code-400' />
        <ResponseCode code={500} data-testid='code-500' />
      </VStack>
    </div>
    {/* DS: AllCategories (from components/ResponseCode/ResponseCode.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start' gap={8}>
        <DS.ResponseCode code={100} />
        <DS.ResponseCode code={200} />
        <DS.ResponseCode code={300} />
        <DS.ResponseCode code={400} />
        <DS.ResponseCode code={500} />
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** The codes that turn up in logs, a row per class. */
export const RealWorldCodes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start' gap={8}>
        <HStack gap={8}>
          <ResponseCode code={100} />
          <ResponseCode code={101} />
        </HStack>
        <HStack gap={8}>
          <ResponseCode code={200} />
          <ResponseCode code={201} />
          <ResponseCode code={204} />
        </HStack>
        <HStack gap={8}>
          <ResponseCode code={301} />
          <ResponseCode code={302} />
          <ResponseCode code={304} />
        </HStack>
        <HStack gap={8}>
          <ResponseCode code={400} />
          <ResponseCode code={401} />
          <ResponseCode code={403} />
          <ResponseCode code={404} />
          <ResponseCode code={429} />
        </HStack>
        <HStack gap={8}>
          <ResponseCode code={500} />
          <ResponseCode code={502} />
          <ResponseCode code={503} />
          <ResponseCode code={504} />
        </HStack>
      </VStack>
    </div>
    {/* DS: RealWorldCodes (from components/ResponseCode/ResponseCode.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start' gap={8}>
        <DS.HStack gap={8}>
          <DS.ResponseCode code={100} />
          <DS.ResponseCode code={101} />
        </DS.HStack>
        <DS.HStack gap={8}>
          <DS.ResponseCode code={200} />
          <DS.ResponseCode code={201} />
          <DS.ResponseCode code={204} />
        </DS.HStack>
        <DS.HStack gap={8}>
          <DS.ResponseCode code={301} />
          <DS.ResponseCode code={302} />
          <DS.ResponseCode code={304} />
        </DS.HStack>
        <DS.HStack gap={8}>
          <DS.ResponseCode code={400} />
          <DS.ResponseCode code={401} />
          <DS.ResponseCode code={403} />
          <DS.ResponseCode code={404} />
          <DS.ResponseCode code={429} />
        </DS.HStack>
        <DS.HStack gap={8}>
          <DS.ResponseCode code={500} />
          <DS.ResponseCode code={502} />
          <DS.ResponseCode code={503} />
          <DS.ResponseCode code={504} />
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** `medium` (default) above `large`. */
export const Sizes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16}>
        <HStack align='center' gap={8}>
          <ResponseCode code={100} size='medium' />
          <ResponseCode code={200} size='medium' />
          <ResponseCode code={301} size='medium' />
          <ResponseCode code={404} size='medium' />
          <ResponseCode code={500} size='medium' />
        </HStack>
        <HStack align='center' gap={8}>
          <ResponseCode code={100} size='large' />
          <ResponseCode code={200} size='large' />
          <ResponseCode code={301} size='large' />
          <ResponseCode code={404} size='large' />
          <ResponseCode code={500} size='large' />
        </HStack>
      </VStack>
    </div>
    {/* DS: Sizes (from components/ResponseCode/ResponseCode.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16}>
        <DS.HStack align='center' gap={8}>
          <DS.ResponseCode code={100} size='medium' />
          <DS.ResponseCode code={200} size='medium' />
          <DS.ResponseCode code={301} size='medium' />
          <DS.ResponseCode code={404} size='medium' />
          <DS.ResponseCode code={500} size='medium' />
        </DS.HStack>
        <DS.HStack align='center' gap={8}>
          <DS.ResponseCode code={100} size='large' />
          <DS.ResponseCode code={200} size='large' />
          <DS.ResponseCode code={301} size='large' />
          <DS.ResponseCode code={404} size='large' />
          <DS.ResponseCode code={500} size='large' />
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** The wildcard forms a filter chip shows for a whole class. */
export const WildcardGroups: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start' gap={8}>
        <ResponseCode code='1XX' />
        <ResponseCode code='2XX' />
        <ResponseCode code='3XX' />
        <ResponseCode code='4XX' data-testid='code-4xx' />
        <ResponseCode code='5XX' />
      </VStack>
    </div>
    {/* DS: WildcardGroups (from components/ResponseCode/ResponseCode.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start' gap={8}>
        <DS.ResponseCode code='1XX' />
        <DS.ResponseCode code='2XX' />
        <DS.ResponseCode code='3XX' />
        <DS.ResponseCode code='4XX' />
        <DS.ResponseCode code='5XX' />
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Codes outside 100–599 are printed verbatim in slate. */
export const UnknownCodeFallsBackToSlate: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center' gap={8}>
        <ResponseCode code={0} />
        <ResponseCode code={42} />
        <ResponseCode code={999} />
        <ResponseCode code='???' data-testid='code-unknown' />
      </HStack>
    </div>
    {/* DS: UnknownCodeFallsBackToSlate (from components/ResponseCode/ResponseCode.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack align='center' gap={8}>
        <DS.ResponseCode code={0} />
        <DS.ResponseCode code={42} />
        <DS.ResponseCode code={999} />
        <DS.ResponseCode code='???' />
      </DS.HStack>
    </div>
  </DS.VStack>
);
