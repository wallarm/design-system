import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button as DsButton } from '../../../components/Button';
import { Logo as DsLogo } from '../../../components/Logo';
import { VStack } from '../../../components/Stack';
import {
  TopHeader as DsTopHeader,
  TopHeaderActions as DsTopHeaderActions,
  TopHeaderLogo as DsTopHeaderLogo,
  TopHeaderSeparator as DsTopHeaderSeparator,
} from '../../../components/TopHeader';
import { ChevronUpDown, Search } from '../../../icons';
import { Button } from '../Button';
import { Logo } from '../Logo';
import { TopHeader, TopHeaderActions, TopHeaderLogo, TopHeaderSeparator } from './index';

const DESCRIPTION = [
  'The lab TopHeader above, the DS `TopHeader` below (the DS has no TopHeader story, so it is rendered here).',
  'The twin re-exports the DS parts (plain divs and a logo link, no Ark and no behavior), so markup, classes and look are the same code.',
  'The lab half holds lab Buttons and Logo, the DS half DS ones.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/TopHeader',
  component: TopHeader,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof TopHeader>;

export default meta;

const label = 'text-xs text-text-secondary mb-8 px-16';

/** Logo link on the left, actions with a separator on the right; Tab walks both bars. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32} className='py-16'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <TopHeader data-testid='top-header'>
        <TopHeaderLogo href='#home'>
          <Logo size='md' />
        </TopHeaderLogo>
        <TopHeaderActions>
          <Button variant='ghost' color='neutral' size='small' aria-label='Search'>
            <Search />
          </Button>
          <TopHeaderSeparator data-testid='top-header-separator' />
          <Button variant='ghost' color='neutral' size='small'>
            Acme Bank
            <ChevronUpDown />
          </Button>
        </TopHeaderActions>
      </TopHeader>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsTopHeader>
        <DsTopHeaderLogo href='#home'>
          <DsLogo size='md' />
        </DsTopHeaderLogo>
        <DsTopHeaderActions>
          <DsButton variant='ghost' color='neutral' size='small' aria-label='Search'>
            <Search />
          </DsButton>
          <DsTopHeaderSeparator />
          <DsButton variant='ghost' color='neutral' size='small'>
            Acme Bank
            <ChevronUpDown />
          </DsButton>
        </DsTopHeaderActions>
      </DsTopHeader>
    </div>
  </VStack>
);
