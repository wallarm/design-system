import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/HttpMethod/HttpMethod.stories';
import { HStack, VStack } from '../../../components/Stack';
import { HTTP_METHODS, HttpMethod, type HttpMethodProps } from './index';

const DESCRIPTION = [
  'The lab HttpMethod above, the DS `HttpMethod` story below.',
  'The twin is the DS file re-exported (a DS `Badge` with a fixed colour per method, no Ark), so markup, classes and look are the same by construction.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/HttpMethod',
  component: HttpMethod,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: {
    method: 'GET',
    size: 'medium',
  },
  argTypes: {
    method: { control: 'select', options: [...HTTP_METHODS, 'TRACE'] },
    size: { control: 'select', options: ['medium', 'large'] },
  },
} satisfies Meta<typeof HttpMethod>;

export default meta;

// The DS stories, rendered as components next to the lab version; the controls reach both.
const Ds = DsStories as unknown as Record<
  Exclude<keyof typeof DsStories, 'default'>,
  FC<HttpMethodProps>
>;

const label = 'text-xs text-text-secondary mb-8';

/** One badge on the controls, lab above and DS below. */
export const Playground: StoryFn<typeof HttpMethod> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HttpMethod {...args} data-testid='http-method' />
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Playground {...args} />
    </div>
  </VStack>
);

/** The seven methods with their locked colours, and an unrecognised verb taking slate. */
export const AllMethods: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start' gap={8}>
        {HTTP_METHODS.map(method => (
          <HttpMethod key={method} method={method} data-testid={`http-method-${method}`} />
        ))}
        <HttpMethod method='OTHER' data-testid='http-method-OTHER' />
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.AllMethods method='GET' />
    </div>
  </VStack>
);

/** `medium` (20px, the default) and `large` (24px). */
export const Sizes: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16}>
        <HStack align='center' gap={8}>
          {HTTP_METHODS.map(method => (
            <HttpMethod key={method} method={method} size='medium' />
          ))}
        </HStack>
        <HStack align='center' gap={8}>
          {HTTP_METHODS.map(method => (
            <HttpMethod
              key={method}
              method={method}
              size='large'
              data-testid={`http-method-large-${method}`}
            />
          ))}
        </HStack>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Sizes method='GET' />
    </div>
  </VStack>
);

/** `TRACE`, `CONNECT` and `LINK` come out slate rather than being dropped or rewritten. */
export const UnknownMethodFallsBackToSlate: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center' gap={8}>
        <HttpMethod method='TRACE' data-testid='http-method-TRACE' />
        <HttpMethod method='CONNECT' />
        <HttpMethod method='LINK' />
      </HStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.UnknownMethodFallsBackToSlate method='GET' />
    </div>
  </VStack>
);
