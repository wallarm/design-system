// The agent bridge entry (`@wallarm-org/behaviors/agent`): `createAgent`, `observe` and `elementOf`.

export { withSource } from '../kernel/source';
export {
  type Agent,
  type AgentAction,
  type AgentComponent,
  type Allow,
  createAgent,
} from './agent';
export { elementOf, type ObservedChange, observe } from './observe';
