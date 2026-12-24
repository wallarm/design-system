import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../../../components/Button';
import { VStack } from '../../../components/Stack';
import {
  Bot,
  Brain,
  Database,
  FilePlus,
  FileText,
  Globe,
  ListChecks,
  Search,
  Wrench,
} from '../../../icons';
import * as DS from '../../../index';
import { ChainOfThought, ChainOfThoughtStep } from './index';

const DESCRIPTION = [
  'The lab ChainOfThought (behaviors `collapsible` primitive) above, today’s DS `ChainOfThought` story below, in the same state.',
  'Same API and look; differences: a closed step’s content is `hidden` once its closing transition ends (the DS keeps a 0-height `inert` box), and focus inside a closing step moves to its row.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ChainOfThought',
  component: ChainOfThought,
  parameters: { docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof ChainOfThought>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ChainOfThought data-testid='cot'>
        <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s' />
        <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
        <ChainOfThoughtStep icon={<Database />} label='Queried attack events' />
        <ChainOfThoughtStep icon={<FileText />} label='Read the policy for api.example.com' />
      </ChainOfThought>
    </div>
    {/* DS: Basic (from components/ChainOfThought/ChainOfThought.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ChainOfThought data-testid='cot'>
        <DS.ChainOfThoughtStep icon={<Brain />} label='Thought for 5s' />
        <DS.ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
        <DS.ChainOfThoughtStep icon={<Database />} label='Queried attack events' />
        <DS.ChainOfThoughtStep icon={<FileText />} label='Read the policy for api.example.com' />
      </DS.ChainOfThought>
    </div>
  </DS.VStack>
);

/** Steps with children toggle open; a nested chain can hold its own collapsible steps. */
export const Nested: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ChainOfThought data-testid='cot'>
        <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s' />
        <ChainOfThoughtStep
          icon={<Bot />}
          label='Ran the triage subagent'
          defaultOpen
          data-testid='cot-subagent'
        >
          <ChainOfThought>
            <ChainOfThoughtStep icon={<Search />} label='Searched for ABC' />
            <ChainOfThoughtStep icon={<Wrench />} label='Called get_attacks' data-testid='cot-tool'>
              <p>Returned 42 attacks over the last 24 hours.</p>
            </ChainOfThoughtStep>
            <ChainOfThoughtStep icon={<ListChecks />} label='Made a plan' />
          </ChainOfThought>
        </ChainOfThoughtStep>
        <ChainOfThoughtStep
          icon={<FilePlus />}
          label='Created a rule draft'
          data-testid='cot-collapsed'
        >
          <p>Draft rule blocks SQL injection on /api/v1/login.</p>
        </ChainOfThoughtStep>
      </ChainOfThought>
    </div>
    {/* DS: Nested (from components/ChainOfThought/ChainOfThought.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ChainOfThought data-testid='cot'>
        <DS.ChainOfThoughtStep icon={<Brain />} label='Thought for 5s' />
        <DS.ChainOfThoughtStep
          icon={<Bot />}
          label='Ran the triage subagent'
          defaultOpen
          data-testid='cot-subagent'
        >
          <DS.ChainOfThought>
            <DS.ChainOfThoughtStep icon={<Search />} label='Searched for ABC' />
            <DS.ChainOfThoughtStep
              icon={<Wrench />}
              label='Called get_attacks'
              data-testid='cot-tool'
            >
              <p>Returned 42 attacks over the last 24 hours.</p>
            </DS.ChainOfThoughtStep>
            <DS.ChainOfThoughtStep icon={<ListChecks />} label='Made a plan' />
          </DS.ChainOfThought>
        </DS.ChainOfThoughtStep>
        <DS.ChainOfThoughtStep
          icon={<FilePlus />}
          label='Created a rule draft'
          data-testid='cot-collapsed'
        >
          <p>Draft rule blocks SQL injection on /api/v1/login.</p>
        </DS.ChainOfThoughtStep>
      </DS.ChainOfThought>
    </div>
  </DS.VStack>
);

const HISTORY_STEPS = [
  { icon: <Search />, label: 'Searched for ABC' },
  { icon: <Globe />, label: 'Searched the web' },
];

const STREAMING_STEPS = [
  { icon: <Brain />, label: 'Thinking...', done: 'Thought for 5s' },
  {
    icon: <Search />,
    label: 'Searching for blocked requests...',
    done: 'Searched for blocked requests',
  },
  { icon: <Database />, label: 'Querying attack events...', done: 'Queried attack events' },
  { icon: <FilePlus />, label: 'Creating a rule draft...', done: 'Created a rule draft' },
];

/** A step that mounts as `running` fades in; steps that mount `done` (history) appear at once. */
export const Streaming: Story = () => {
  const [count, setCount] = useState(1);
  const finished = count > STREAMING_STEPS.length;
  const handleClick = () => {
    setCount(count + 1);
  };
  // DS: Streaming (from components/ChainOfThought/ChainOfThought.stories.tsx)
  const [dsCount, setDsCount] = useState(1);
  const dsFinished = dsCount > STREAMING_STEPS.length;
  const handleDsClick = () => {
    setDsCount(dsCount + 1);
  };
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='flex flex-col gap-12'>
        <p className={label}>Lab</p>
        <ChainOfThought data-testid='cot'>
          {HISTORY_STEPS.map(step => (
            <ChainOfThoughtStep key={step.label} icon={step.icon} label={step.label} />
          ))}
          {STREAMING_STEPS.slice(0, count).map((step, i) => {
            const running = i === count - 1;
            return (
              <ChainOfThoughtStep
                key={step.done}
                icon={step.icon}
                label={running ? step.label : step.done}
                status={running ? 'running' : 'done'}
              />
            );
          })}
        </ChainOfThought>
        <div>
          <Button
            variant='secondary'
            color='neutral'
            size='small'
            disabled={finished}
            onClick={handleClick}
            data-testid='next-step'
          >
            {count === STREAMING_STEPS.length ? 'Finish' : 'Next step'}
          </Button>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex flex-col gap-12'>
          <DS.ChainOfThought data-testid='cot'>
            {HISTORY_STEPS.map(step => (
              <DS.ChainOfThoughtStep key={step.label} icon={step.icon} label={step.label} />
            ))}
            {STREAMING_STEPS.slice(0, dsCount).map((step, i) => {
              const running = i === dsCount - 1;
              return (
                <DS.ChainOfThoughtStep
                  key={step.done}
                  icon={step.icon}
                  label={running ? step.label : step.done}
                  status={running ? 'running' : 'done'}
                />
              );
            })}
          </DS.ChainOfThought>
          <div>
            <DS.Button
              variant='secondary'
              color='neutral'
              size='small'
              disabled={dsFinished}
              onClick={handleDsClick}
              data-testid='next-step'
            >
              {dsCount === STREAMING_STEPS.length ? 'Finish' : 'Next step'}
            </DS.Button>
          </div>
        </div>
      </div>
    </DS.VStack>
  );
};

/** `open` + `onOpenChange` drive the step from outside. */
export const Controlled: Story = () => {
  const [open, setOpen] = useState(false);
  // DS: Controlled (from components/ChainOfThought/ChainOfThought.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='flex flex-col gap-12'>
        <p className={label}>Lab</p>
        <ChainOfThought data-testid='cot'>
          <ChainOfThoughtStep
            icon={<Brain />}
            label='Thought for 5s'
            open={open}
            onOpenChange={setOpen}
          >
            <p>Reasoning goes here.</p>
          </ChainOfThoughtStep>
        </ChainOfThought>
        <code className='text-xs text-text-secondary'>open: {String(open)}</code>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex flex-col gap-12'>
          <DS.ChainOfThought data-testid='cot'>
            <DS.ChainOfThoughtStep
              icon={<Brain />}
              label='Thought for 5s'
              open={dsOpen}
              onOpenChange={setDsOpen}
            >
              <p>Reasoning goes here.</p>
            </DS.ChainOfThoughtStep>
          </DS.ChainOfThought>
          <code className='text-xs text-text-secondary'>open: {String(dsOpen)}</code>
        </div>
      </div>
    </DS.VStack>
  );
};

/** `data-analytics-*` on a collapsible step lands on the row `<button>`, not the `<li>`. */
export const Analytics: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ChainOfThought data-testid='cot'>
        <ChainOfThoughtStep
          icon={<Brain />}
          label='Thought for 5s'
          data-analytics-id='COT_STEP_TOGGLE'
          data-analytics-props='{"type":"thinking"}'
        >
          <p>Reasoning goes here.</p>
        </ChainOfThoughtStep>
      </ChainOfThought>
    </div>
    {/* DS: Analytics (from components/ChainOfThought/ChainOfThought.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ChainOfThought data-testid='cot'>
        <DS.ChainOfThoughtStep
          icon={<Brain />}
          label='Thought for 5s'
          data-analytics-id='COT_STEP_TOGGLE'
          data-analytics-props='{"type":"thinking"}'
        >
          <p>Reasoning goes here.</p>
        </DS.ChainOfThoughtStep>
      </DS.ChainOfThought>
    </div>
  </DS.VStack>
);
