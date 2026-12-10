import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { VStack } from '../../../components/Stack';
import * as DsStories from '../../../components/UtilityPage/UtilityPage.stories';
import { ArrowRight } from '../../../icons';
import { Button } from '../Button';
import { UtilityPage, type UtilityPageProps } from './index';

const DESCRIPTION = [
  'The lab UtilityPage above, the DS `UtilityPage` story below.',
  'The twin re-exports the DS component (a card on `AnimatedBackground` with `Logo`, no Ark and no behavior), so markup, classes and look are the same code; the lab half’s buttons are the lab `Button`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/UtilityPage',
  component: UtilityPage,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    title: { control: 'text' },
    subtitle: { control: 'text' },
    description: { control: 'text' },
  },
} satisfies Meta<typeof UtilityPage>;

export default meta;

// The DS stories, rendered as components next to the lab version; the controls reach both.
const Ds = DsStories as unknown as Record<
  Exclude<keyof typeof DsStories, 'default'>,
  FC<UtilityPageProps>
>;

const label = 'text-xs text-text-secondary p-8';

/** The 404 page, lab above and DS below. */
export const Error404: StoryFn<UtilityPageProps> = args => (
  <VStack gap={0}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <UtilityPage {...args} data-testid='utility-page'>
        <Button variant='primary' color='brand' size='large' data-testid='utility-page-home'>
          Take me home
        </Button>
      </UtilityPage>
    </div>
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <Ds.Error404 {...args} />
    </div>
  </VStack>
);

Error404.args = DsStories.Error404.args;

/** The 403 page, lab above and DS below. */
export const Error403: StoryFn<UtilityPageProps> = args => (
  <VStack gap={0}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <UtilityPage {...args}>
        <Button variant='primary' color='brand' size='large'>
          Take me home
        </Button>
      </UtilityPage>
    </div>
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <Ds.Error403 {...args} />
    </div>
  </VStack>
);

Error403.args = DsStories.Error403.args;

/** The 500 page with its secondary way out, lab above and DS below. */
export const Error500: StoryFn<UtilityPageProps> = args => (
  <VStack gap={0}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <UtilityPage {...args} data-testid='utility-page'>
        <Button variant='primary' color='brand' size='large'>
          Take me home
        </Button>
        <Button variant='secondary' color='neutral' size='large' data-testid='utility-page-status'>
          Still broken? Check status <ArrowRight />
        </Button>
      </UtilityPage>
    </div>
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <Ds.Error500 {...args} />
    </div>
  </VStack>
);

Error500.args = DsStories.Error500.args;

/** The offline page, lab above and DS below. */
export const Offline: StoryFn<UtilityPageProps> = args => (
  <VStack gap={0}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <UtilityPage {...args}>
        <Button variant='primary' color='brand' size='large'>
          Try again
        </Button>
      </UtilityPage>
    </div>
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <Ds.Offline {...args} />
    </div>
  </VStack>
);

Offline.args = DsStories.Offline.args;
