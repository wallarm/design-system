import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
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
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../../recipes';

const meta = {
  title: 'Behaviors/Guides/Examples/Introduction',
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
const note = 'text-sm text-text-secondary';

/** Focus Overview, then press Right Arrow: Settings is selected and its panel shows. The parts bring the keys and ARIA; the recipes bring the DS look. */
export const Parts: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='intro-tabs' defaultValue='overview' className='w-600'>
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
);

/** Press Ask the agent for Settings: the agent selects Settings through the tabs' own api, and the line below reads `imperative` from `agent`. Click Logs yourself: it reads `mouse`. */
export const AgentChange: StoryFn<typeof meta> = () => {
  // Created before the tabs render, so the agent hears them as they are made.
  const [agent] = useState(() => createAgent());
  const [value, setValue] = useState('overview');
  const [last, setLast] = useState('none yet');

  const handleValueChange = (next: string, details: ChangeDetails) => {
    setValue(next);
    setLast(`${next}, ${details.reason}, from ${details.source}`);
  };
  const handleAsk = async () => {
    const outcome = await agent.act({
      steps: [{ ref: 'Rule sections', action: 'setValue', args: ['Settings'] }],
    });
    if (!outcome.ok) setLast(`refused: ${outcome.error?.message}`);
  };

  return (
    <div data-testid='intro-agent' className='flex w-600 flex-col gap-12'>
      <button type='button' className={cn(button, 'self-start')} onClick={handleAsk}>
        Ask the agent for Settings
      </button>
      <TabsRoot value={value} onValueChange={handleValueChange}>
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
      <output data-testid='intro-agent-last' className={note}>
        Last change: {last}
      </output>
    </div>
  );
};
