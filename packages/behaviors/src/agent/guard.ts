// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import type { AgentStep, createAgent } from './agent';

// Keying the original act method preserves the guard through object spreads and reactive proxies.
const guardedActions = new WeakMap<
  object,
  // Ours: `by` says whose restoration it is (R282).
  (
    steps: AgentStep[],
    guard: () => boolean,
    by?: 'agent' | 'person',
  ) => ReturnType<ReturnType<typeof createAgent>['act']>
>();

export { guardedActions };
