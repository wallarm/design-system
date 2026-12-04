// The agent bridge entry (`@wallarm-org/behaviors/agent`): `createAgent`, `registerTools`,
// `agentTools`, `observe`, `elementOf`, the history: `createHistory` and `stageChanges`, and
// provenance: the `wds:agent-action` event and `isAgentEvent`; `agentCommands` for a trigger menu.

export { withSource } from '../kernel/source';
export {
  AGENT_ACTION_EVENT,
  type Agent,
  type AgentAction,
  type AgentActionDetail,
  type AgentChange,
  type AgentComponent,
  type AgentOutcome,
  type AgentStep,
  type Allow,
  agentTools,
  createAgent,
  isAgentEvent,
  registerTools,
} from './agent';
export { type AgentCommand, agentCommands, commandStep } from './commands';
export {
  createHistory,
  describeEntry,
  type History,
  type HistoryEntry,
  type HistoryOptions,
  type StagedChange,
  stageChanges,
} from './history';
export { elementOf, type ObservedChange, observe } from './observe';
