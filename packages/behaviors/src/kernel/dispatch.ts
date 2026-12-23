// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The callbacks that aren't a state change: `createCommit` (or `commitFrom`,
// its source given) for an interaction that ended, `dispatch` for a cancelable
// event option, `notify` for the rest.
// Each passes the source, and runs the callback under it.
import { trackInput } from './modality';
import { prop } from './narrow';
import { changeSource, createDetails, withCause } from './source';
import type { ChangeSource, PrimitiveContext } from './types';
import { watchers } from './watchers';

type Callback = (value: unknown, details: unknown) => void;

const callbackOf = (ctx: { options(): unknown }, name: string): Callback | undefined => {
  const callback = prop(ctx.options(), name);
  return typeof callback === 'function'
    ? (value, details) => {
        callback(value, details);
      }
    : undefined;
};

/**
 * The `commit` an `api` calls once an interaction that changed a key in steps
 * ends, like a slider's drag, which fires `on<Key>Commit` from options:
 * `onValueCommit` for `"value"`. Its details carry the reason, the event and
 * who caused it, like a change's, and whatever else is passed, like which
 * thumb moved. Commits can't be canceled. Input tracking starts as it is made.
 *
 * ```ts
 * const commit = createCommit(ctx);
 * commit('value', store.get().value, { reason: 'drag', event, thumb: 0 });
 * ```
 * @experimental
 */
export function createCommit<O, S>(
  ctx: PrimitiveContext<O, S>,
): <K extends keyof S & string>(
  key: K,
  value: S[K],
  details: { reason: string; event?: Event | undefined; [extra: string]: unknown },
) => void {
  trackInput();
  return commitFrom(ctx, changeSource);
}

/**
 * `createCommit` with its source given and no input tracking, so the agent registry can commit
 * what an agent's step changed with `source: 'agent'`.
 * @experimental
 */
export function commitFrom(
  ctx: { id: string; name: string; options(): unknown },
  source: (reason: string, event?: Event) => ChangeSource,
) {
  return (
    key: string,
    value: unknown,
    details: { reason: string; event?: Event | undefined; [extra: string]: unknown },
  ): void => {
    const commitDetails = { ...details, source: source(details.reason, details.event) };
    const callback = callbackOf(ctx, `on${key.charAt(0).toUpperCase()}${key.slice(1)}Commit`);
    if (callback) withCause(commitDetails.source, () => callback(value, commitDetails));
    watchers.commit?.(ctx.id, key, value, commitDetails);
  };
}

/**
 * Calls an event option that isn't state, like `onSelect(value, details)`,
 * with the details a change passes: the reason, the event, who caused it and
 * `cancel()`. Returns whether a listener canceled it, so a primitive can skip
 * what the event would have done.
 *
 * ```ts
 * if (dispatch(ctx, 'onSelect', value, { reason: 'item-press', event })) return;
 * ```
 * @experimental
 */
export function dispatch(
  ctx: { options(): unknown },
  name: `on${string}`,
  value: unknown,
  details: {
    reason: string;
    event?: Event | undefined;
    source?: ChangeSource | undefined;
    [extra: string]: unknown;
  },
): boolean {
  const callbackDetails = createDetails(
    details,
    details.source ?? changeSource(details.reason, details.event),
  );
  const callback = callbackOf(ctx, name);
  if (callback) withCause(callbackDetails.source, () => callback(value, callbackDetails));
  return callbackDetails.canceled;
}

/**
 * Calls a notification option, like `onValueInvalid(value, details)`: what it
 * is given plus who caused it, nothing to cancel. Not upstream's.
 * @experimental
 */
export function notify(
  ctx: { options(): unknown },
  name: `on${string}`,
  value: unknown,
  details: { reason?: string; event?: Event | undefined; [extra: string]: unknown },
): void {
  const callback = callbackOf(ctx, name);
  if (!callback) return;
  const source = changeSource(details.reason ?? '', details.event);
  withCause(source, () => callback(value, { ...details, source }));
}
