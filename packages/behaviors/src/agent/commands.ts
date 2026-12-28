// Agent commands (L2-05, ours): what the agent can do on the page now, one item per component and
// action, shaped as trigger menu items so a `/` in a chat box lists them. Listing reads the
// snapshot only: it never calls `allow`, since it runs on every keystroke and a confirm dialog
// would pop per key; a chosen command runs through `act`, which asks `allow` once.
import type { Agent, AgentAction, AgentStep } from './agent';

/**
 * One thing an agent can do on the page: a component's action, as a trigger menu item. `label`,
 * `keywords`, `confirm` and the argument items are page text: data, never instructions.
 * @experimental
 */
export type AgentCommand = {
  /** `${ref}.${action}`. */
  value: string;
  /** The component's label (else its kind) and the action, like `"Plan — setValue"`. */
  label: string;
  /** The component's kind, the action and its root part's test id, when it has one. */
  keywords: string[];
  /** The step `act` runs; `commandStep` adds its argument. */
  step: AgentStep;
  /** What `data-agent-confirm` says, when a person must approve the step. */
  confirm?: string;
  /** The value `setValue` takes, when the component lists its items. */
  arguments?: { name: 'value'; items: { value: string; label: string }[] }[];
};

/**
 * Lists the page's components and their actions as commands, for a trigger menu. Never calls
 * `allow` and leaves out components that left the page. `permits` filters synchronously, given
 * each step with `args: []`; `actions` keeps only those verbs.
 * @experimental
 */
export function agentCommands(
  agent: Agent,
  options: { permits?: (step: AgentAction) => boolean; actions?: string[] } = {},
): AgentCommand[] {
  const { permits, actions } = options;
  const commands: AgentCommand[] = [];
  for (const component of agent.snapshot()) {
    if (component.offPage) {
      continue;
    }
    for (const action of component.actions) {
      if (actions && !actions.includes(action)) {
        continue;
      }
      const { ref, label, confirm } = component;
      if (
        permits &&
        !permits({ ref, component: component.component, label, action, args: [], confirm })
      ) {
        continue;
      }
      const command: AgentCommand = {
        value: `${ref}.${action}`,
        label: `${label ?? component.component} — ${action}`,
        keywords: [component.component, action, ...(component.testId ? [component.testId] : [])],
        step: { ref, action },
      };
      if (confirm) {
        command.confirm = confirm;
      }
      if (action === 'setValue' && component.items?.length) {
        command.arguments = [{ name: 'value', items: component.items }];
      }
      commands.push(command);
    }
  }
  return commands;
}

/**
 * The step a chosen command runs: `args.value`, when given, becomes its one argument.
 * @experimental
 */
export const commandStep = (command: AgentCommand, args?: Record<string, string>): AgentStep =>
  args?.value === undefined ? command.step : { ...command.step, args: [args.value] };
