// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Hears changes through `observe` and puts values back through the agent
// bridge, so it wires to no control. A change made after seeking back drops
// the entries after it, like undo in an editor.
import type { Agent } from './agent';
import { guardedActions, isLooking } from './guard';
import { type ObservedChange, observe } from './observe';
import { entries as registered, setterOf } from './registry';

/**
 * One change in the history.
 * @experimental
 */
type HistoryEntry = {
  id: string;
  ref: string;
  label: string;
  key: string;
  value: unknown;
  /** The value before the change, which stepping back over it restores. */
  previous: unknown;
  /** Who made it: `agent`, or how a person did, like `mouse` or `keyboard`. */
  source: string;
  reason: string;
  /** Reverted by `undoSource`, and left out of the page's state. */
  reverted?: boolean;
  /**
   * A password, card or one-time-code field's change, or one inside
   * `data-agent-secret`, whose `value` and `previous` read `"[redacted]"`.
   * Seeking and undoing never put it back, and report it as not put back.
   */
  redacted?: boolean;
};

/**
 * What `createHistory` records.
 * @experimental
 */
type HistoryOptions = {
  /** Hears only components inside this element, like one panel. Defaults to the whole page. */
  within?: Element | (() => Element | null | undefined);
  /** Keys worth an entry. @defaultValue ["value", "checked", "pressed"] */
  keys?: string[];
  /**
   * Folds a drag, or a run of key presses, on one control into one entry.
   * False records every step, even of a drag that commits once. @defaultValue true
   */
  coalesce?: boolean;
};

/**
 * What `createHistory` returns.
 * @experimental
 */
type History = ReturnType<typeof createHistory>;

const idOf = (change: { ref: string; key: string }) => `${change.ref}:${change.key}`;

// A component's value for a key now, like a checkbox's `checked`.
// Ours: the instance's state is its store's.
const current = ({ ref, key }: { ref: string; key: string }) =>
  (registered.get(ref)?.instance.deref()?.store.get() as Record<string, unknown> | undefined)?.[
    key
  ];
const round = (value: unknown): unknown =>
  typeof value === 'number'
    ? Math.round(value * 100) / 100
    : value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, round(inner)]))
      : value;
// Whether two values are the same, like a date range a setter copied.
// Ours: `Object.is` stands in for the kernel's `sameValue`, whose array case JSON covers.
const same = (a: unknown, b: unknown) => Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);
const show = (value: unknown) =>
  Array.isArray(value)
    ? value.join(', ') || 'none'
    : typeof value === 'object' && value
      ? JSON.stringify(round(value)).replace(/"/g, '')
      : String(round(value));

/**
 * A change in words, like "Agent set Region to Frankfurt".
 * @experimental
 */
function describeEntry(entry: HistoryEntry): string {
  return `${entry.source === 'agent' ? 'Agent' : 'You'} set ${entry.label} to ${show(entry.value)}`;
}

// A key's value after the first `position` entries, skipping reverted ones.
function valueAt(entries: readonly HistoryEntry[], position: number, id: string) {
  let value: unknown;
  let seen = false;
  for (const [index, entry] of entries.entries()) {
    if (idOf(entry) !== id) {
      continue;
    }
    if (!seen) {
      value = entry.previous;
    }
    seen = true;
    if (index >= position) {
      break;
    }
    if (!entry.reverted) {
      value = entry.value;
    }
  }
  return value;
}

type Step = { ref: string; key: string; value: unknown };

// Ours: whose restoration it is (R282).
type RestoreOptions = {
  /**
   * Who asked for it. `"person"`, for their Undo button: the changes report the source
   * `"programmatic"`, and nothing is announced or sent as a `wds:agent-action`. What an agent may
   * not change stays as it is either way. @defaultValue "agent"
   */
  by?: 'agent' | 'person';
};

/**
 * Starts recording changes, and returns the history. `entries()` and
 * `position()` read it, `subscribe` hears it change, `seek(n)` puts the page
 * back to how it was after `n` entries, and `destroy()` stops recording.
 * Pass an agent with its original `act` method so restoration checks run after permission resolves.
 *
 * ```ts
 * const history = createHistory(agent, { within: () => panel })
 * history.subscribe(() => render(history.entries(), history.position()))
 * await history.seek(0) // the page as it was when recording started
 * await history.undoSource("agent", { by: "person" }) // only what the agent did, from an Undo button
 * ```
 * @experimental
 */
function createHistory(agent: Agent, options: HistoryOptions = {}) {
  const act = guardedActions.get(agent.act);
  if (!act) {
    throw new Error(
      'createHistory requires an agent with the original act method returned by createAgent.',
    );
  }
  const keys = options.keys ?? ['value', 'checked', 'pressed'];
  let entries: HistoryEntry[] = [];
  let position = 0;
  let count = 0;
  // The keys the running seek or undo is putting back, less any someone else changed meanwhile.
  let restoring = new Set<string>();
  // Ours: whether a person's restoration is making a change now. Its changes are `programmatic`, as
  // the app's own are, which supersede it while it waits for permission (R282).
  let writing = false;
  const own = ({ source }: ObservedChange) =>
    source === 'agent' || (writing && source === 'programmatic');
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };
  const update = (next: HistoryEntry[], at: number) => {
    entries = next;
    position = at;
    emit();
  };

  const heard = (observed: ObservedChange) => {
    if (!keys.includes(observed.key)) {
      return;
    }
    // The bridge looking behind a closed tab or section puts it back after.
    if (isLooking(observed.ref)) {
      return;
    }
    const id = idOf(observed);
    // The agent changing a key being put back is the history's own write.
    if (own(observed) && restoring.has(id)) {
      return;
    }
    // Anyone else's change is later than the restore, so it stays and the restore leaves that key.
    restoring.delete(id);
    const entry: HistoryEntry = {
      id: `e${++count}`,
      ref: observed.ref,
      label: observed.label ?? observed.component,
      key: observed.key,
      value: observed.value,
      previous: observed.previous,
      source: observed.source,
      reason: observed.reason,
    };
    if (registered.get(observed.ref)?.secret) {
      entry.redacted = true;
    }
    // A change made from the past drops the future it replaces.
    const kept = entries.slice(0, position);
    const last = kept[kept.length - 1];
    if (
      options.coalesce !== false &&
      last &&
      !last.reverted &&
      last.ref === entry.ref &&
      last.key === entry.key &&
      last.source === entry.source &&
      last.reason === entry.reason &&
      entry.reason !== 'item-press' &&
      entry.reason !== 'imperative'
    ) {
      return update([...kept.slice(0, -1), { ...last, value: entry.value }], kept.length);
    }
    update([...kept, entry], kept.length + 1);
  };
  // A drag that commits arrives settled, as one change, unless every step is wanted.
  const stop = observe(heard, {
    within: options.within,
    live: options.coalesce === false,
  });

  // One act per key, so one that's refused or left the page doesn't stop the
  // rest. Resolves with the ones that didn't go back. A redacted key never
  // does: its values read "[redacted]", which would land in the field.
  const restore = async (steps: Step[], by: RestoreOptions['by']) => {
    restoring = new Set(steps.map(idOf));
    // An in-progress edit must supersede restoration before its coalesced history entry commits.
    const stopGuard = observe(
      change => {
        if (!own(change)) {
          restoring.delete(idOf(change));
        }
      },
      { within: options.within, live: true },
    );
    const redacted = new Set(entries.filter(entry => entry.redacted).map(idOf));
    const failed: Step[] = [];
    try {
      for (const step of steps) {
        const done =
          step.value !== undefined &&
          !redacted.has(idOf(step)) &&
          restoring.has(idOf(step)) &&
          (
            await act(
              [{ ref: step.ref, action: setterOf(step.key), args: [step.value] }],
              () => {
                const still = restoring.has(idOf(step));
                writing = by === 'person' && still;
                // The write runs before any microtask. A change later is the app's, while the step settles.
                queueMicrotask(() => {
                  writing = false;
                });
                return still;
              },
              by,
            )
          ).ok &&
          // A change callback or a controlled owner can refuse a write the agent still calls done.
          same(current(step), step.value);
        if (!done) {
          failed.push(step);
        }
      }
    } finally {
      stopGuard();
      restoring = new Set();
    }
    return failed;
  };

  // One seek or undo at a time, each planned from where the last left the page.
  let turn: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(run: () => Promise<T>) => {
    const next = turn.then(run);
    turn = next.catch(() => undefined);
    return next;
  };

  return {
    /** Every entry, oldest first. */
    entries: (): readonly HistoryEntry[] => entries,
    /** How many entries are applied: `entries().length` is now, 0 is the start. */
    position: (): number => position,
    /** Calls `listener` whenever the entries or the position change, until the returned function runs. */
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /**
     * Puts the page back to how it was after `to` entries, or forward again,
     * and resolves with the changes it couldn't put back. When none went
     * back, the position stays where it was.
     */
    seek: (to: number, { by }: RestoreOptions = {}): Promise<Step[]> =>
      inTurn(async () => {
        const target = Math.max(0, Math.min(entries.length, to));
        if (target === position) {
          return [];
        }
        const from = position;
        const before = entries;
        // Every key the skipped stretch touched goes to its value at the target.
        // Going back, newest first, so a control inside a tab goes back before the tab closes.
        const skipped = entries.slice(Math.min(target, from), Math.max(target, from));
        const touched = new Map<string, { ref: string; key: string }>();
        for (const entry of target < from ? skipped.reverse() : skipped) {
          touched.set(idOf(entry), { ref: entry.ref, key: entry.key });
        }
        // At the target while it writes, so a change made meanwhile drops the future it replaces.
        update(entries, target);
        const failed = await restore(
          [...touched].map(([id, step]) => ({
            ...step,
            value: valueAt(entries, target, id),
          })),
          by,
        );
        // Nothing went back and nothing new was recorded, so the page is still where it was.
        if (failed.length === touched.size && entries === before) {
          update(entries, from);
        }
        return failed;
      }),
    /**
     * Reverts every applied change one source made, like `"agent"`, keeps the
     * rest, and resolves with the changes it couldn't put back, whose entries
     * stay applied.
     */
    undoSource: (source: string, { by }: RestoreOptions = {}): Promise<Step[]> =>
      inTurn(async () => {
        const undone = new Set<HistoryEntry>();
        const values = new Map<string, unknown>();
        for (const entry of entries.slice(0, position)) {
          const id = idOf(entry);
          if (!values.has(id)) {
            values.set(id, entry.previous);
          }
          if (entry.reverted) {
            continue;
          }
          if (entry.source === source) {
            undone.add(entry);
          } else {
            values.set(id, entry.value);
          }
        }
        // Newest first, like seeking back.
        const touched = new Set([...undone].reverse().map(idOf));
        if (!touched.size) {
          return [];
        }
        const failed = await restore(
          [...touched].map(id => {
            const [ref = '', key = ''] = id.split(':');
            return { ref, key, value: values.get(id) };
          }),
          by,
        );
        const stayed = new Set(failed.map(idOf));
        update(
          entries.map(entry =>
            undone.has(entry) && !stayed.has(idOf(entry)) ? { ...entry, reverted: true } : entry,
          ),
          position,
        );
        return failed;
      }),
    /** Forgets every entry, keeping the page as it is. */
    clear(): void {
      update([], 0);
    },
    /** Stops recording. */
    destroy(): void {
      stop();
      listeners.clear();
    },
  };
}

export { type StagedChange, stageChanges } from './stage';
export { createHistory, describeEntry, type History, type HistoryEntry, type HistoryOptions };
