// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// How a change came about: the source every details object carries, from its
// reason, its event and the change that caused it. `kernel/modality.ts` reads
// the source of an event.
import { sourceOf } from './modality';
import type { ChangeDetails, ChangeSource } from './types';

/**
 * Reasons no person causes directly: they report `programmatic`, whatever the event (an agent's
 * cause still wins). UI SDK's (`timeout` and `resize` nothing of ours reports), and our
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
  'unmount',
]);

// The source of the change being dispatched, for changes it causes in turn,
// like a submenu closing because its parent did. Ours: one per realm, so an agent's `withSource`
// from one copy of behaviors reaches the components another copy made. Its shape is a protocol
// between package copies: change it only with a new key.
const realm = ((globalThis as Record<symbol, unknown>)[Symbol.for('wds.source@1')] ??= {
  cause: undefined,
}) as { cause: ChangeSource | undefined };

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
    return 'programmatic';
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

/**
 * Runs `run` as part of an interaction made with `source`, and returns what it
 * returns. The changes it makes report what they would have during the
 * interaction itself, so an agent's stay the agent's. An action that awaits
 * runs on after its press ended, so wrap what it changes after the `await`
 * with the source the action received.
 *
 * @example
 * async function save(event: MouseEvent, { source }: CommitDetails) {
 *   await saveDraft();
 *   withSource(source, () => status.setValue('Saved'));
 * }
 * @experimental
 */
export function withSource<T>(source: ChangeSource | undefined, run: () => T): T {
  const outer = realm.cause;
  realm.cause = source;
  try {
    return run();
  } finally {
    realm.cause = outer;
  }
}

/**
 * Clicks `el` for a person's key, like Enter on a menu item, at once or a microtask `later`, so the
 * click's changes keep the key's source: a script's `click()` is untrusted.
 */
export function clickForKey(el: HTMLElement, event: Event, later = false): void {
  const source = changeSource('', event);
  const click = () => withSource(source, () => el.click());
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
  // built from a generic reason, and the cast happens once, here (as UI SDK's).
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
