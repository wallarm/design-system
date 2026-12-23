// Test-only reading of what the agent bridge answers, so agent tests never cast it: `query`
// resolves to `unknown`, and a call the compiler doesn't check answers `unknown` too.
import type { Agent, AgentActionDetail, AgentComponent } from '../agent/index';
import { isRecord, prop } from '../kernel/narrow';

const optional = (value: unknown, kind: 'string' | 'number' | 'boolean') =>
  value === undefined || typeof value === kind;
const strings = (value: unknown) =>
  Array.isArray(value) && value.every(each => typeof each === 'string');

/** Whether `value` has every typed field of an `AgentComponent` as its type says. */
export const isAgentComponent = (value: unknown): value is AgentComponent =>
  isRecord(value) &&
  typeof value.ref === 'string' &&
  typeof value.component === 'string' &&
  strings(value.actions) &&
  ['label', 'row', 'testId', 'error', 'section', 'confirm', 'source'].every(key =>
    optional(value[key], 'string'),
  ) &&
  optional(value.more, 'number') &&
  optional(value.pending, 'boolean') &&
  optional(value.offPage, 'boolean') &&
  (value.text === undefined || strings(value.text)) &&
  (value.buttons === undefined || strings(value.buttons)) &&
  (value.items === undefined ||
    (Array.isArray(value.items) &&
      value.items.every(
        item => typeof prop(item, 'value') === 'string' && typeof prop(item, 'label') === 'string',
      )));

/** The components a `query` found, else a thrown error with what it said instead. */
export function listOf(result: unknown): AgentComponent[] {
  if (!Array.isArray(result)) throw new Error(String(prop(result, 'error') ?? result));
  const found: unknown[] = result;
  return found.map(each => {
    if (!isAgentComponent(each)) throw new Error(`Not a component: ${JSON.stringify(each)}`);
    return each;
  });
}

/** What `act` answers a caller the compiler doesn't check, like a page script or a model's JSON. */
export const actUntyped = (agent: Pick<Agent, 'act'>, input: unknown): Promise<unknown> =>
  Reflect.apply(agent.act, agent, [input]);

/** The message of a failed `act`'s `error`, if any. */
export const errorMessage = (outcome: unknown): unknown => prop(prop(outcome, 'error'), 'message');

/** Whether `value` is what a `wds:agent-action` carries, every field as its type says. */
export const isAgentActionDetail = (value: unknown): value is AgentActionDetail =>
  isRecord(value) &&
  value.source === 'agent' &&
  typeof value.component === 'string' &&
  typeof value.action === 'string' &&
  (value.reason === null || typeof value.reason === 'string') &&
  typeof value.ok === 'boolean' &&
  typeof value.canceled === 'boolean';

/** The detail of a `wds:agent-action` event, else a thrown error. */
export function agentActionDetail(event: Event): AgentActionDetail {
  const detail: unknown = event instanceof CustomEvent ? event.detail : undefined;
  if (!isAgentActionDetail(detail)) throw new Error(`Not an agent action: ${event.type}`);
  return detail;
}
