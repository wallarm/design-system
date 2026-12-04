import { warn } from '../render/warn';
import type { GenUiAction, GenUiActionHandler } from './define';

/**
 * A generated action as a step, the shape the `allow` of behaviors' agent bridge decides on, so one
 * app policy covers both.
 * @experimental
 */
export interface GateStep {
  ref: string;
  component: string;
  label?: string;
  action: string;
  args: unknown[];
  /** What a person must approve: the action's own `confirm`. */
  confirm?: string;
}

/** @experimental */
export interface GateOptions {
  /** The only actions that may run; any other is dropped without asking. */
  actions: readonly GenUiAction[];
  /** Gets each allowed action, once. */
  onAction: GenUiActionHandler;
  /** Whether the action may run. A throw or a rejection refuses it. */
  allow: (step: GateStep, context: { signal: AbortSignal }) => boolean | Promise<boolean>;
}

/**
 * An `onAction` for a surface that asks the app's policy before each action reaches the app.
 * @experimental
 */
export const gateActions =
  ({ actions, onAction, allow }: GateOptions): GenUiActionHandler =>
  async (name, params) => {
    const action = actions.find(a => a.name === name);
    if (!action) return warn(`dropped action '${name}', not in the allowlist`);
    // Nothing here gives up on a waiting answer, so the signal never aborts.
    const { signal } = new AbortController();
    let approved: typeof params;
    try {
      // A surface may pass live data that changes while a person decides: what was asked is what runs.
      approved = structuredClone(params);
      const step: GateStep = {
        ref: 'gen-ui',
        component: 'gen-ui',
        label: action.description,
        action: name,
        args: [structuredClone(approved)],
        ...(action.confirm && { confirm: action.confirm }),
      };
      if (!(await allow(step, { signal }))) return;
    } catch (error) {
      return warn(`refused action '${name}'`, error);
    }
    onAction(name, approved);
  };
