// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// How a change came about: the source every details object carries, from its
// reason, its event and the change that caused it. `kernel/modality.ts` reads
// the source of an event.
import { sourceOf } from './modality';
import { isRecord, shared } from './narrow';
import type { ChangeDetails, ChangeSource } from './types';

/**
 * Reasons no person causes directly: they report `programmatic`, whatever the event (an agent's
 * cause still wins). UI SDK's (`timeout` nothing of ours reports), and our
 * `page-size-reset`.
 */
export const PROGRAMMATIC_REASONS: ReadonlySet<string> = new Set([
  'imperative',
  'image-load',
  'image-error',
  'item-removed',
  'reset',
  'restore',
  'page-size-reset',
  'page-hide',
  'resize',
  'unmount',
]);

// The source of the change being dispatched, for changes it causes in turn,
// like a submenu closing because its parent did, and `given`, the source the app's own `withSource`
// gives: its controller calls report it, while one made from a change callback stays the code's.
// Ours: one per realm, so an agent's `withSource` from one copy of behaviors reaches the components
// another copy made. Its shape is a protocol between package copies: a field may be added, which
// an older copy ignores (it leaves `given` set across its own scopes), but a field's meaning
// changes only with a new key.
type Realm = { cause: ChangeSource | undefined; given?: ChangeSource };
const realm = shared(
  'wds.source@1',
  (value): value is Realm =>
    isRecord(value) && (value.cause === undefined || typeof value.cause === 'string'),
  (): Realm => ({ cause: undefined }),
);

/** The source of the change running now, if any: what a change without an event inherits. */
export function currentCause(): ChangeSource | undefined {
  return realm.cause;
}

/**
 * How a change came about, from its reason, the source of its event if it
 * has one, and the change that caused it. The event's source is read only
 * when the reason doesn't settle it, since reading it installs input tracking.
 */
export function resolveSource(reason: string, eventSource?: () => ChangeSource): ChangeSource {
  const { cause } = realm;
  // An agent's call, and every change it causes, reports the agent.
  if (cause === 'agent') {
    return cause;
  }
  if (PROGRAMMATIC_REASONS.has(reason)) {
    return reason === 'imperative' && realm.given ? realm.given : 'programmatic';
  }
  if (eventSource) {
    const source = eventSource();
    // An `el.click()` the kernel makes for a key, like Enter on a menu item, keeps the key's source.
    return source === 'programmatic' && cause ? cause : source;
  }
  return cause ?? 'programmatic';
}

/** How a change came about, from its reason, its event and the change that caused it. */
export const changeSource = (reason: string, event?: Event): ChangeSource =>
  resolveSource(reason, event && (() => sourceOf(event)));

// Runs `run` under `cause` and `given`, and puts the outer ones back after.
function within<T>(cause: ChangeSource | undefined, given: ChangeSource | undefined, run: () => T) {
  const { cause: outer, given: outerGiven } = realm;
  realm.cause = cause;
  realm.given = given;
  try {
    return run();
  } finally {
    realm.cause = outer;
    realm.given = outerGiven;
  }
}

/**
 * Runs `run` as the change with `source`, in a scope the kernel makes itself, like the one a
 * change's callbacks run in, so a controller call inside it is the code's, whatever the app's
 * `withSource` around it. UI SDK's internal `withSource`.
 */
export function withCause<T>(source: ChangeSource | undefined, run: () => T): T {
  return within(source, undefined, run);
}

/**
 * Runs `run` as part of an interaction made with `source`, and returns what it
 * returns. The changes it makes, controller calls included, report what they would have during the
 * interaction itself, so an agent's stay the agent's and a person's key stays `keyboard`. An
 * action that awaits runs on after its press ended, so wrap what it changes after the `await`
 * with the source the action received. A controller call made from a change callback still
 * reports `programmatic`.
 *
 * @example
 * async function save(event: MouseEvent, { source }: CommitDetails) {
 *   await saveDraft();
 *   withSource(source, () => status.setValue('Saved'));
 * }
 * @experimental
 */
export function withSource<T>(source: ChangeSource | undefined, run: () => T): T {
  return within(source, source, run);
}

/**
 * Clicks `el` for a person's key, like Enter on a menu item, at once or a microtask `later`, so the
 * click's changes keep the key's source: a script's `click()` is untrusted.
 */
export function clickForKey(el: HTMLElement, event: Event, later = false): void {
  const source = changeSource('', event);
  const click = () => withCause(source, () => el.click());
  if (later) queueMicrotask(click);
  else click();
}

/**
 * The details a change callback receives: the `reason`, the `event` and anything else `given`,
 * like which item changed, with how the user caused it, and `cancel()` / `canceled`. A commit's or
 * a notification's are `{ ...given, source }`, since those can't be canceled.
 */
// Outside any component: React Compiler bails out on object getters.
export function createDetails<G extends { reason: string; event?: Event }>(
  given: G,
  source: ChangeSource,
): Omit<G, 'source'> & ChangeDetails<G['reason']> {
  let canceled = false;
  // One object for every reason. The per-reason union only narrows for readers, so it can't be
  // built from a generic reason, and the cast happens once, here (as UI SDK's): callers hold an
  // `Event` for a reason, and `checkEvent` checks the pair in development (allowlisted).
  return {
    ...given,
    source,
    cancel: () => {
      canceled = true;
    },
    get canceled() {
      return canceled;
    },
  } as unknown as Omit<G, 'source'> & ChangeDetails<G['reason']>;
}
