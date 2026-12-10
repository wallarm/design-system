import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/ResponseCode/ResponseCode.stories';
import { HStack, VStack } from '../../../components/Stack';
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

// The DS stories, rendered as components next to the lab version; the controls reach both.
const Ds = DsStories as unknown as Record<
  Exclude<keyof typeof DsStories, 'default'>,
  FC<Partial<ResponseCodeProps>>
>;

const label = 'text-xs text-text-secondary mb-8';

/** One badge on the controls, lab above and DS below. */
export const Playground: StoryFn<typeof ResponseCode> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ResponseCode {...args} data-testid='response-code' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Playground {...args} />
    </div>
  </VStack>
);

/** The five classes at their round numbers. */
export const AllCategories: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.AllCategories />
    </div>
  </VStack>
);

/** The codes that turn up in logs, a row per class. */
export const RealWorldCodes: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.RealWorldCodes />
    </div>
  </VStack>
);

/** `medium` (default) above `large`. */
export const Sizes: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Sizes />
    </div>
  </VStack>
);

/** The wildcard forms a filter chip shows for a whole class. */
export const WildcardGroups: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WildcardGroups />
    </div>
  </VStack>
);

/** Codes outside 100–599 are printed verbatim in slate. */
export const UnknownCodeFallsBackToSlate: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center' gap={8}>
        <ResponseCode code={0} />
        <ResponseCode code={42} />
        <ResponseCode code={999} />
        <ResponseCode code='???' data-testid='code-unknown' />
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.UnknownCodeFallsBackToSlate />
    </div>
  </VStack>
);
