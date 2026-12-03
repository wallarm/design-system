// The agent bridge entry (`@wallarm-org/behaviors/agent`): `createAgent`, `registerTools`,
// `agentTools`, `observe` and `elementOf`.

export { withSource } from '../kernel/source';
export {
  type Agent,
  type AgentAction,
  type AgentChange,
  type AgentComponent,
  type AgentOutcome,
  type AgentStep,
  type Allow,
  agentTools,
  createAgent,
  registerTools,
} from './agent';
export { elementOf, type ObservedChange, observe } from './observe';
