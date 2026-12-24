// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Action handlers may return a Promise, which means the part that ran them is pending until it
// settles. `useAction` and a dialog's Close part share this. Ours: layer 1, since it announces; no
// `canceledAction`, which only upstream's web components return.
import { DEV, devWarn } from '#dev';

import { isRecord, shared } from '../../kernel/narrow';
import { withCause } from '../../kernel/source';
import type { ChangeSource } from '../../kernel/types';
import { announce } from '../platform/announce';

// What a pending part says by default, in English, once it has been pending
// for a second. A quick action that settles sooner says nothing, so screen
// readers hear only waits worth mentioning.
const DEFAULT_PENDING_ANNOUNCEMENT = 'Loading';
const PENDING_ANNOUNCE_DELAY = 1000;

/**
 * What an action receives after its event.
 * @experimental
 */
export interface ActionDetails {
  /**
   * How it was pressed, like `"mouse"`, `"keyboard"` or `"agent"`. A change the action makes after
   * an `await` comes once the press is over and reports `"programmatic"`: wrap it in
   * `withSource(source, …)` to keep the press's source.
   */
  source: ChangeSource;
}

// Ours: one record per realm, so a button, a dialog and an agent from different copies of behaviors
// (Module Federation) agree. Its shape is a protocol between package copies: change it only with a
// new key.
type Realm = { popupResults: WeakSet<object>; errors: WeakMap<Element, unknown> };
const realm = shared(
  'wds.actions@1',
  (value): value is Realm =>
    isRecord(value) && value.popupResults instanceof WeakSet && value.errors instanceof WeakMap,
  (): Realm => ({ popupResults: new WeakSet(), errors: new WeakMap() }),
);

/**
 * Ours: why the last action of a button failed, for the agent's step that pressed it. Deleted when
 * the button runs it again.
 * @internal
 */
export const actionErrors: WeakMap<Element, unknown> = realm.errors;

/**
 * Marks what an overlay's `open()` returned. A handler like `() => dialog.open()` opens something;
 * it isn't a wait, so its part doesn't go pending.
 * @internal
 */
export const popupResult = <T extends object>(promise: T): T => {
  realm.popupResults.add(promise);
  return promise;
};

/**
 * Whether a handler returned a Promise, which marks its part pending.
 * @internal
 */
export const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  (typeof value === 'object' || typeof value === 'function') &&
  value !== null &&
  'then' in value &&
  typeof value.then === 'function' &&
  !realm.popupResults.has(value);

/**
 * Runs an action handler with the source of the press that ran it. A returned Promise calls
 * `pending(true)` and, once it settles, `pending(false)`. Then `done` runs on success, as part of
 * the press, so what it changes after the wait, like closing a dialog, reports the press's source
 * too. `failed` runs with the reason when the handler throws or its Promise rejects: the rejection
 * is handled here, so it never surfaces as unhandled. Development builds still log it.
 * @experimental
 */
export function runAction(
  action: (details: ActionDetails) => unknown,
  source: ChangeSource,
  handlers: {
    pending(pending: boolean): void;
    done: () => void;
    failed(error: unknown): void;
  },
): void {
  const failed = (error: unknown) => {
    if (DEV) {
      devWarn(
        'WDS-B031',
        `[behaviors] An action failed; its error is in the part's state: ${String(error)}`,
      );
    }
    handlers.failed(error);
  };
  const done = () => withCause(source, handlers.done);
  let result: unknown;
  try {
    result = action({ source });
  } catch (error) {
    return failed(error);
  }
  if (!isPromise(result)) {
    return done();
  }
  handlers.pending(true);
  result.then(
    () => {
      handlers.pending(false);
      done();
    },
    error => {
      handlers.pending(false);
      failed(error);
    },
  );
}

/**
 * Says `text` politely, through the shared announcer, once a part has been pending for a second,
 * since screen readers don't read a change to `aria-busy`. Call the returned function when it
 * settles or leaves the page. Nothing is said on settle: what the action did says that. Ours: the
 * part calls it as it goes pending, instead of a store subscription.
 * @internal
 */
export function announcePending(text: string = DEFAULT_PENDING_ANNOUNCEMENT): () => void {
  const timer = setTimeout(() => announce(text), PENDING_ANNOUNCE_DELAY);
  return () => clearTimeout(timer);
}
