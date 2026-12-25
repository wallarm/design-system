import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../Button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '../DropdownMenu';
import { ToolbarButton } from '../Toolbar';
import {
  ActionBar,
  ActionBarActions,
  ActionBarSelection,
  ActionBarCount,
  ActionBarClear,
  ActionBarSelectAll,
} from './index';

const meta = {
  title: 'Actions/ActionBar',
  component: ActionBar,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Floating actions for a selectable collection. Compose the selection summary and action buttons; selection stays in your application.',
      },
    },
  },
} satisfies Meta<typeof ActionBar>;
export default meta;

/** A standalone bar appears after selecting an item. */
export const Basic: StoryFn<typeof ActionBar> = () => {
  const [selected, setSelected] = useState(false);
  const toggle = () => setSelected(!selected);
  const clear = () => setSelected(false);
  return (
    <div className='p-24'>
      <label>
        <input type='checkbox' checked={selected} onChange={toggle} data-testid='select' /> Select
        host
      </label>
      <ActionBar count={selected ? 1 : 0} onClear={clear} data-testid='bar'>
        <ActionBarSelection />
        <ActionBarActions>
          <Button size='small'>Export</Button>
          <Button size='small'>Delete</Button>
        </ActionBarActions>
      </ActionBar>
    </div>
  );
};

/** Select all and Clear share the root selection context. */
export const WithSelectAll: StoryFn<typeof ActionBar> = () => {
  const [count, setCount] = useState(0);
  const select = () => setCount(1);
  const clear = () => setCount(0);
  const selectAll = () => setCount(3);
  return (
    <div className='p-24'>
      <Button onClick={select} data-testid='select'>
        Select a host
      </Button>
      <ActionBar
        count={count}
        onClear={clear}
        onSelectAll={selectAll}
        allSelected={count === 3}
        data-testid='bar'
      >
        <ActionBarSelection />
        <ActionBarActions>
          <Button size='small'>Export</Button>
        </ActionBarActions>
      </ActionBar>
    </div>
  );
};
WithSelectAll.storyName = 'With Select All';

/** An absolute bar stays within its positioned container. */
export const AbsolutePlacement: StoryFn<typeof ActionBar> = () => {
  const [count, setCount] = useState(0);
  const select = () => setCount(1);
  const clear = () => setCount(0);
  return (
    <div className='relative h-300 p-24'>
      <Button onClick={select} data-testid='select'>
        Select a host
      </Button>
      <ActionBar placement='absolute' count={count} onClear={clear} data-testid='bar'>
        <ActionBarSelection />
        <ActionBarActions>
          <Button size='small'>Export</Button>
        </ActionBarActions>
      </ActionBar>
    </div>
  );
};
AbsolutePlacement.storyName = 'Absolute Placement';

/** Custom summary links carry analytics on the real buttons. */
export const CustomSummary: StoryFn<typeof ActionBar> = () => {
  const [count, setCount] = useState(0);
  const select = () => setCount(1);
  const clear = () => setCount(0);
  const selectAll = () => setCount(5);
  return (
    <div className='p-24'>
      <Button onClick={select} data-testid='select'>
        Select host
      </Button>
      <ActionBar count={count} onClear={clear} onSelectAll={selectAll} data-testid='bar'>
        <ActionBarSelection>
          <ActionBarCount>{count} hosts</ActionBarCount>
          <ActionBarSelectAll data-analytics-id='HOSTS_SELECT_ALL' />
          <ActionBarClear data-analytics-id='HOSTS_CLEAR' />
        </ActionBarSelection>
        <ActionBarActions>
          <Button size='small'>Export</Button>
        </ActionBarActions>
      </ActionBar>
    </div>
  );
};
CustomSummary.storyName = 'Custom Summary';

/** Put secondary actions in an explicit menu. */
export const WithMoreMenu: StoryFn<typeof ActionBar> = () => {
  const [count, setCount] = useState(0);
  const select = () => setCount(1);
  const clear = () => setCount(0);
  return (
    <div className='p-24'>
      <Button onClick={select} data-testid='select'>
        Select host
      </Button>
      <ActionBar count={count} onClear={clear} data-testid='bar'>
        <ActionBarSelection />
        <ActionBarActions>
          {/* The gutter clears the bar's own padding, so the menu opens above the bar. */}
          <DropdownMenu positioning={{ placement: 'top-end', gutter: 22 }}>
            <DropdownMenuTrigger asChild>
              <ToolbarButton color='neutral-alt' tooltip='More actions' data-testid='more'>
                More
              </ToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem value='export'>Export</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </ActionBarActions>
      </ActionBar>
    </div>
  );
};
WithMoreMenu.storyName = 'With More Menu';
