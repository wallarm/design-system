import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack } from '../../../components/Stack';
import { Activity, Home } from '../../../icons';
import * as DS from '../../../index';
import { NavRail, NavRailBody, NavRailItem, NavRailSeparator } from './index';

const DESCRIPTION = [
  'The lab NavRail (a roving-focus primitive, the lab Tooltip and Avatar, behaviors shortcut sequences) on the left, the DS `NavRail` on the right.',
  'Same classes and markup. Tab reaches the active item; Up/Down wrap, Home/End jump; press G then H for Home.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/NavRail',
  component: NavRail,
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof NavRail>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** Tab into either rail and use the arrows. Press G then H, or G then A: the lab rail's item clicks. */
export const Basic: StoryFn<typeof meta> = () => (
  <HStack gap={32} align='start'>
    <div data-testid='lab' className='h-320'>
      <p className={label}>Lab</p>
      <NavRail data-testid='rail' mode='compact'>
        <NavRailBody>
          <NavRailItem href='#home' icon={Home} label='Home' shortcut={['g', 'h']} active />
          <NavRailSeparator />
          <NavRailItem href='#activity' icon={Activity} label='Activity' shortcut={['g', 'a']} />
          <NavRailItem href='#user' icon={Activity} label='Meow Meow' avatar />
        </NavRailBody>
      </NavRail>
    </div>
    {/* DS half by hand: the NavRail of components/NavRail */}
    <div data-testid='ds' className='h-320'>
      <p className={label}>DS</p>
      <DS.NavRail mode='compact'>
        <DS.NavRailBody>
          <DS.NavRailItem href='#home' icon={Home} label='Home' active />
          <DS.NavRailSeparator />
          <DS.NavRailItem href='#activity' icon={Activity} label='Activity' />
          <DS.NavRailItem href='#user' icon={Activity} label='Meow Meow' avatar />
        </DS.NavRailBody>
      </DS.NavRail>
    </div>
  </HStack>
);
