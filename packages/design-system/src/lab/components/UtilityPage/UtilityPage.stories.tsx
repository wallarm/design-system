import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import { ArrowRight } from '../../../icons';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary p-8';

/** The 404 page, lab above and DS below. */
export const Error404: StoryFn<UtilityPageProps> = args => (
  <DS.VStack gap={0}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <UtilityPage {...args} data-testid='utility-page'>
        <Button variant='primary' color='brand' size='large' data-testid='utility-page-home'>
          Take me home
        </Button>
      </UtilityPage>
    </div>
    {/* DS: Error404 (from components/UtilityPage/UtilityPage.stories.tsx) with args */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.UtilityPage {...args}>
        <DS.Button variant='primary' color='brand' size='large'>
          Take me home
        </DS.Button>
      </DS.UtilityPage>
    </div>
  </DS.VStack>
);

Error404.args = {
  title: '404',
  subtitle: 'Page not found.',
  description: 'Check the link or head back home.',
};

/** The 403 page, lab above and DS below. */
export const Error403: StoryFn<UtilityPageProps> = args => (
  <DS.VStack gap={0}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <UtilityPage {...args}>
        <Button variant='primary' color='brand' size='large'>
          Take me home
        </Button>
      </UtilityPage>
    </div>
    {/* DS: Error403 (from components/UtilityPage/UtilityPage.stories.tsx) with args */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.UtilityPage {...args}>
        <DS.Button variant='primary' color='brand' size='large'>
          Take me home
        </DS.Button>
      </DS.UtilityPage>
    </div>
  </DS.VStack>
);

Error403.args = {
  title: '403',
  subtitle: 'No access.',
  description:
    "Your role doesn't include this page. If you think it should, your admin can fix that.",
};

/** The 500 page with its secondary way out, lab above and DS below. */
export const Error500: StoryFn<UtilityPageProps> = args => (
  <DS.VStack gap={0}>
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
    {/* DS: Error500 (from components/UtilityPage/UtilityPage.stories.tsx) with args */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.UtilityPage {...args}>
        <DS.Button variant='primary' color='brand' size='large'>
          Take me home
        </DS.Button>
        <DS.Button variant='secondary' color='neutral' size='large'>
          Still broken? Check status <ArrowRight />
        </DS.Button>
      </DS.UtilityPage>
    </div>
  </DS.VStack>
);

Error500.args = {
  title: '500',
  subtitle: 'Something broke.',
  description:
    'On our side, not yours. Your protection is still running \u2014 the console just hiccuped.',
};

/** The offline page, lab above and DS below. */
export const Offline: StoryFn<UtilityPageProps> = args => (
  <DS.VStack gap={0}>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <UtilityPage {...args}>
        <Button variant='primary' color='brand' size='large'>
          Try again
        </Button>
      </UtilityPage>
    </div>
    {/* DS: Offline (from components/UtilityPage/UtilityPage.stories.tsx) with args */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.UtilityPage {...args}>
        <DS.Button variant='primary' color='brand' size='large'>
          Try again
        </DS.Button>
      </DS.UtilityPage>
    </div>
  </DS.VStack>
);

Offline.args = {
  title: 'Offline',
  subtitle: 'Something broke.',
  description:
    "Your protection isn't affected \u2014 it runs outside this tab. We'll reconnect automatically.",
};
