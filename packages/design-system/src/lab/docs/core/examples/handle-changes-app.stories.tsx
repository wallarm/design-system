import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails, PopoverReason } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  PopoverClose,
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
  PopoverTrigger,
  Portal,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from '@wallarm-org/behaviors/react';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  surfaceClasses,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../../../recipes';

const meta = {
  title: 'Behaviors/Examples/Core/Handle changes in the app',
  component: TabsRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof TabsRoot>;

export default meta;

const list = tabsListRecipe({ size: 'medium' });
const trigger = tabsTriggerRecipe({ size: 'medium' });
const indicator = cn(
  'absolute transition-[left,width] duration-150 motion-reduce:transition-none',
  tabsIndicatorRecipe({ variant: 'default' }),
);
const panel = cn(focusRingClasses, 'py-12 text-sm text-text-primary');
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const smallButton = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
const content = cn(surfaceClasses, 'flex min-w-256 flex-col gap-12');
const text = 'font-sans-display text-sm text-text-primary';
const column = 'flex w-600 flex-col items-start gap-12';
const row = 'flex items-center gap-12';
const note = 'flex items-center gap-8 text-sm text-text-secondary';

const positioning = { offset: { mainAxis: 12 } } as const;

/** Click Settings: the tabs ask for `settings`, the story stores it, and Selected reads settings. Press Show Logs: the story sets the value itself, and the tabs follow. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('overview');
  const handleValueChange = (next: string | null) => setValue(next);
  const handleShowLogs = () => setValue('logs');

  return (
    <div data-testid='state-controlled' className={column}>
      <TabsRoot value={value} onValueChange={handleValueChange} className='w-full'>
        <TabsList aria-label='Sections' className={list}>
          <TabsTrigger value='overview' className={trigger}>
            Overview
          </TabsTrigger>
          <TabsTrigger value='settings' className={trigger}>
            Settings
          </TabsTrigger>
          <TabsTrigger value='logs' className={trigger}>
            Logs
          </TabsTrigger>
          <TabsIndicator className={indicator} />
        </TabsList>
        <TabsContent value='overview' className={panel}>
          Overview panel
        </TabsContent>
        <TabsContent value='settings' className={panel}>
          Settings panel
        </TabsContent>
        <TabsContent value='logs' className={panel}>
          Logs panel
        </TabsContent>
      </TabsRoot>
      <div className={row}>
        <button type='button' className={button} onClick={handleShowLogs}>
          Show Logs
        </button>
        <output data-testid='state-controlled-value' className={note}>
          Selected: {value}
        </output>
      </div>
    </div>
  );
};

/** Click Settings: the line reads `item-press` from `mouse`. Focus a tab and press Right Arrow: `list-navigation` from `keyboard`. Press Ask the agent for Logs: `imperative` from `agent`. Check Refuse agent changes and ask again: the callback cancels it, and Logs stays unselected. */
export const Details: StoryFn<typeof meta> = () => {
  // Created before the tabs render, so the agent hears them as they are made.
  const [agent] = useState(() => createAgent());
  const [value, setValue] = useState<string | null>('overview');
  const [refuseAgent, setRefuseAgent] = useState(false);
  const [last, setLast] = useState('none yet');

  const handleValueChange = (next: string | null, details: ChangeDetails) => {
    if (refuseAgent && details.source === 'agent') {
      details.cancel();
      setLast(`refused ${next}, ${details.reason}, from ${details.source}`);
      return;
    }
    setValue(next);
    setLast(`${next}, ${details.reason}, from ${details.source}`);
  };
  const handleRefuseChange = (event: ChangeEvent<HTMLInputElement>) =>
    setRefuseAgent(event.target.checked);
  const handleAsk = () =>
    agent.act({ steps: [{ ref: 'Rule sections', action: 'setValue', args: ['Logs'] }] });

  return (
    <div data-testid='state-details' className={column}>
      <div className={row}>
        <button type='button' className={button} onClick={handleAsk}>
          Ask the agent for Logs
        </button>
        <label className={note}>
          <input type='checkbox' checked={refuseAgent} onChange={handleRefuseChange} />
          Refuse agent changes
        </label>
      </div>
      <TabsRoot value={value} onValueChange={handleValueChange} className='w-full'>
        <TabsList aria-label='Rule sections' className={list}>
          <TabsTrigger value='overview' className={trigger}>
            Overview
          </TabsTrigger>
          <TabsTrigger value='settings' className={trigger}>
            Settings
          </TabsTrigger>
          <TabsTrigger value='logs' className={trigger}>
            Logs
          </TabsTrigger>
          <TabsIndicator className={indicator} />
        </TabsList>
        <TabsContent value='overview' className={panel}>
          Overview panel
        </TabsContent>
        <TabsContent value='settings' className={panel}>
          Settings panel
        </TabsContent>
        <TabsContent value='logs' className={panel}>
          Logs panel
        </TabsContent>
      </TabsRoot>
      <output data-testid='state-details-last' className={note}>
        Last change: {last}
      </output>
    </div>
  );
};

/** Click Details, then click outside the panel: it stays open, and the line reads `refused outside-press`. Press Escape or Done: it closes. */
export const KeepOpen: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none yet');

  const handleOpenChange = (open: boolean, details: ChangeDetails<PopoverReason>) => {
    if (!open && details.reason === 'outside-press') {
      details.cancel();
      setLast(`refused ${details.reason}`);
      return;
    }
    setLast(`${open ? 'opened' : 'closed'}, ${details.reason}`);
  };

  return (
    <div data-testid='state-keep-open' className={column}>
      <PopoverRoot positioning={positioning} onOpenChange={handleOpenChange}>
        <PopoverTrigger className={button}>Details</PopoverTrigger>
        <Portal>
          <PopoverPositioner>
            <PopoverContent aria-label='Project details' className={content}>
              <p className={text}>Last updated today.</p>
              <PopoverClose className={cn(smallButton, 'self-start')}>Done</PopoverClose>
            </PopoverContent>
          </PopoverPositioner>
        </Portal>
      </PopoverRoot>
      <output data-testid='state-keep-open-last' className={note}>
        Last change: {last}
      </output>
    </div>
  );
};
