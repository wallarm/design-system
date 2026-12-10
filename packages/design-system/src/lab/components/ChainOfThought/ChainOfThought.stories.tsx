import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import * as ArkStories from '../../../components/ChainOfThought/ChainOfThought.stories';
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

// The DS stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ChainOfThought data-testid='cot'>
        <ChainOfThoughtStep icon={<Brain />} label='Thought for 5s' />
        <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
        <ChainOfThoughtStep icon={<Database />} label='Queried attack events' />
        <ChainOfThoughtStep icon={<FileText />} label='Read the policy for api.example.com' />
      </ChainOfThought>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Basic />
    </div>
  </VStack>
);

/** Steps with children toggle open; a nested chain can hold its own collapsible steps. */
export const Nested: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Nested />
    </div>
  </VStack>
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
  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>DS</p>
        <Ark.Streaming />
      </div>
    </VStack>
  );
};

/** `open` + `onOpenChange` drive the step from outside. */
export const Controlled: Story = () => {
  const [open, setOpen] = useState(false);
  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>DS</p>
        <Ark.Controlled />
      </div>
    </VStack>
  );
};

/** `data-analytics-*` on a collapsible step lands on the row `<button>`, not the `<li>`. */
export const Analytics: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Analytics />
    </div>
  </VStack>
);
