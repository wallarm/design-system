import { useEffect, useRef, useState } from 'react';

import type { ChangeDetails } from '@wallarm-org/behaviors';
import {
  AGENT_ACTION_EVENT,
  type AgentAction,
  createAgent,
  isAgentEvent,
  stageChanges,
} from '@wallarm-org/behaviors/agent';
import {
  CheckboxControl,
  CheckboxInput,
  CheckboxLabel,
  CheckboxRoot,
  SwitchControl,
  SwitchInput,
  SwitchLabel,
  SwitchRoot,
  SwitchThumb,
  ToolbarItem,
  ToolbarRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check } from '../../../../icons';
import { buttonBaseRecipe, buttonRecipe, checkboxClasses, cn } from '../../../../recipes';

const meta = {
  title: 'Behaviors/Examples/Tools/Agent bridge',
  component: CheckboxRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof CheckboxRoot>;

export default meta;

// The DS Checkbox look, as on the Checkbox page.
const checkboxRoot = 'flex items-center gap-x-8 font-sans not-data-disabled:cursor-pointer';
const checkboxControl = cn(checkboxClasses, 'group');
const checkIcon = 'group-not-data-[state=checked]:hidden';
const label = 'text-sm font-normal text-text-primary';
// The DS Switch look, as on the Switch page: there is no switch recipe yet.
const switchRoot = 'flex items-center gap-x-8 font-sans not-data-disabled:cursor-pointer';
const switchControl = cn(
  'overlay relative my-2 flex h-20 w-34 items-center self-start overflow-hidden rounded-8 transition-all',
  'bg-component-switcher-bg data-[state=checked]:bg-bg-fill-brand',
  'data-focus-visible:ring-3 data-focus-visible:ring-focus-primary',
);
const switchThumb = cn(
  'relative z-[9] h-12 w-16 translate-x-4 rounded-4 bg-icon-primary-alt shadow-sm transition-all',
  'data-[state=checked]:translate-x-14 rtl:-translate-x-4 rtl:data-[state=checked]:-translate-x-14',
);
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const primary = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const toolbarItem = cn(
  buttonBaseRecipe({ size: 'large', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const column = 'flex w-600 max-w-full flex-col items-start gap-12';
const row = 'flex flex-wrap items-center gap-8';
const note = 'text-sm text-text-secondary';
// The DS CodeSnippet tokens, as the Agents guide's output uses them.
const output =
  'code-snippet-bg w-full overflow-auto rounded-6 p-12 font-mono text-xs leading-sm text-syntax-no-syntax max-h-320 empty:hidden';

const show = (value: unknown) => JSON.stringify(value, null, 2);

// Labels are unique on the docs page: every story's agent sees the whole page, and a step names
// its component by label.
const checkDigest = [{ ref: 'Send a weekly digest', action: 'setChecked', args: [true] }];
const payYearly = [{ ref: 'Pay yearly', action: 'setChecked', args: [true] }];
const pressItalic = [{ ref: 'Format', action: 'press', args: ['Italic'] }];
const suggestion = [
  { ref: 'Show charts', key: 'checked', value: true },
  { ref: 'Compact rows', key: 'checked', value: false },
];

/** Press Find it: the output lists the checkbox the agent sees, with its ref, `checked: false` and `actions: ["setChecked"]`. Press Let the agent check it: the box checks, the output shows the outcome, and the line reads `checked true, from agent`. Click the box yourself: it reads `from mouse`. */
export const Basic: StoryFn<typeof meta> = () => {
  // Created before the checkbox mounts, so the agent hears it.
  const [agent] = useState(() => createAgent());
  const [result, setResult] = useState<unknown>(null);
  const [last, setLast] = useState('none yet');

  const handleCheckedChange = (checked: unknown, details: ChangeDetails) =>
    setLast(`checked ${String(checked)}, from ${details.source}`);
  const handleFind = async () => setResult(await agent.query({ text: 'weekly digest' }));
  const handleAct = async () => setResult(await agent.act({ steps: checkDigest }));

  return (
    <div data-testid='tools-agent-basic' className={column}>
      <CheckboxRoot className={checkboxRoot} onCheckedChange={handleCheckedChange}>
        <CheckboxControl className={checkboxControl}>
          <Check className={checkIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>Send a weekly digest</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <div className={row}>
        <button type='button' className={button} onClick={handleFind}>
          Find it
        </button>
        <button type='button' className={button} onClick={handleAct}>
          Let the agent check it
        </button>
      </div>
      <output data-testid='tools-agent-basic-last' className={note}>
        Last change: {last}
      </output>
      <pre data-testid='tools-agent-basic-output' className={output}>
        {result === null ? '' : show(result)}
      </pre>
    </div>
  );
};

type Question = { text: string; resolve: (answer: boolean) => void };

/** Press Let the agent switch it: the switch stays off and the question `Change how this account is billed?` shows. Press Approve: Pay yearly turns on and the line reads `ok`. Turn it off, ask again and press Refuse: it stays off and the line reads `The person said no to "Change how this account is billed?".` */
export const Confirm: StoryFn<typeof meta> = () => {
  const [question, setQuestion] = useState<Question | null>(null);
  const [last, setLast] = useState('none yet');
  // A step inside `data-agent-confirm` waits for `allow`, which sees the mark's text as `confirm`.
  const [agent] = useState(() =>
    createAgent({
      allow: (step: AgentAction) =>
        step.confirm
          ? new Promise<boolean>(resolve => setQuestion({ text: step.confirm ?? '', resolve }))
          : true,
    }),
  );

  const handleAsk = async () => {
    const outcome = await agent.act({ steps: payYearly });
    setLast(outcome.ok ? 'ok' : (outcome.error?.message ?? 'failed'));
  };
  const handleApprove = () => {
    question?.resolve(true);
    setQuestion(null);
  };
  const handleRefuse = () => {
    question?.resolve(false);
    setQuestion(null);
  };

  return (
    <div data-testid='tools-agent-confirm' className={column}>
      <section aria-label='Billing' data-agent-confirm='Change how this account is billed?'>
        <SwitchRoot className={switchRoot} defaultChecked={false}>
          <SwitchControl className={switchControl}>
            <SwitchThumb className={switchThumb} />
          </SwitchControl>
          <SwitchLabel className={label}>Pay yearly</SwitchLabel>
          <SwitchInput className='sr-only' />
        </SwitchRoot>
      </section>
      <button type='button' className={button} onClick={handleAsk}>
        Let the agent switch it
      </button>
      {question && (
        <div data-testid='tools-agent-confirm-question' className={row}>
          <span className={label}>{question.text}</span>
          <button type='button' className={primary} onClick={handleApprove}>
            Approve
          </button>
          <button type='button' className={button} onClick={handleRefuse}>
            Refuse
          </button>
        </div>
      )}
      <output data-testid='tools-agent-confirm-last' className={note}>
        Last step: {last}
      </output>
    </div>
  );
};

/** Click Bold: the log adds `click FORMAT_BOLD`. Press Let the agent press Italic: the log adds `agent-action FORMAT_ITALIC press ok`, and no click line, because `isAgentEvent` skips the agent's click. */
export const Analytics: StoryFn<typeof meta> = () => {
  const [agent] = useState(() => createAgent());
  const [log, setLog] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const idOf = (event: Event) =>
      event.target instanceof Element
        ? event.target.closest('[data-analytics-id]')?.getAttribute('data-analytics-id')
        : undefined;
    const onClick = (event: MouseEvent) => {
      if (isAgentEvent(event)) return;
      const id = idOf(event);
      if (id) setLog(lines => [...lines, `click ${id}`]);
    };
    const onAgentAction = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail: unknown = event.detail;
      if (typeof detail !== 'object' || !detail || !('action' in detail) || !('ok' in detail)) {
        return;
      }
      const verdict = detail.ok ? 'ok' : 'failed';
      setLog(lines => [
        ...lines,
        `agent-action ${idOf(event)} ${String(detail.action)} ${verdict}`,
      ]);
    };
    el.addEventListener('click', onClick, true);
    el.addEventListener(AGENT_ACTION_EVENT, onAgentAction);
    return () => {
      el.removeEventListener('click', onClick, true);
      el.removeEventListener(AGENT_ACTION_EVENT, onAgentAction);
    };
  }, []);

  const handleAgentPress = () => agent.act({ steps: pressItalic });

  return (
    <div ref={rootRef} data-testid='tools-agent-analytics' className={column}>
      <ToolbarRoot aria-label='Format' className={row}>
        <ToolbarItem type='button' data-analytics-id='FORMAT_BOLD' className={toolbarItem}>
          Bold
        </ToolbarItem>
        <ToolbarItem type='button' data-analytics-id='FORMAT_ITALIC' className={toolbarItem}>
          Italic
        </ToolbarItem>
      </ToolbarRoot>
      <button type='button' className={button} onClick={handleAgentPress}>
        Let the agent press Italic
      </button>
      <pre data-testid='tools-agent-analytics-log' className={output}>
        {log.join('\n')}
      </pre>
    </div>
  );
};

type Staged = Awaited<ReturnType<typeof stageChanges>>;

/** Press Show the suggestion: Show charts checks, Compact rows unchecks, and the line reads `Staged 2 changes`. Press Take it back: both return to how they were. */
export const Stage: StoryFn<typeof meta> = () => {
  const [agent] = useState(() => createAgent());
  const [staged, setStaged] = useState<Staged | null>(null);

  const handleShow = async () => {
    if (staged) return;
    setStaged(await stageChanges(agent, suggestion));
  };
  const handleRevert = async () => {
    await staged?.revert();
    setStaged(null);
  };

  return (
    <div data-testid='tools-agent-stage' className={column}>
      <CheckboxRoot className={checkboxRoot}>
        <CheckboxControl className={checkboxControl}>
          <Check className={checkIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>Show charts</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <CheckboxRoot className={checkboxRoot} defaultChecked>
        <CheckboxControl className={checkboxControl}>
          <Check className={checkIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>Compact rows</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <div className={row}>
        <button type='button' className={button} onClick={handleShow}>
          Show the suggestion
        </button>
        <button type='button' className={button} disabled={!staged} onClick={handleRevert}>
          Take it back
        </button>
      </div>
      <output data-testid='tools-agent-stage-state' className={note}>
        {staged ? `Staged ${staged.applied.length} changes` : 'Nothing staged'}
      </output>
    </div>
  );
};
