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

// The tab or section the bridge opens to look behind and closes again after.
// A change a callback makes meanwhile to anything else stays.
let looking: string | undefined;
const withLook = <T>(ref: string, run: () => T): T => {
  const outer = looking;
  looking = ref;
  try {
    return run();
  } finally {
    looking = outer;
  }
};
const isLooking = (ref: string): boolean => looking === ref;

export { guardedActions, isLooking, withLook };
