// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// What every move through a draft shares, in a list, a tree or between lists:
// the draft in state, which renders as the item moves, a drop that commits it
// through the primitive's change and says where it landed, and a cancel that
// puts it back. Focus follows a keyboard move, since the framework moving the
// focused element drops its focus.
import { createSettle } from '../../kernel/draft';
import { entry } from '../../kernel/store';
import type { Store } from '../../kernel/types';
import { keepFocus } from '../focus-and-keys/keepFocus';
import { focusables } from '../focus-and-keys/tabbable';

// What ended a move: a pointer letting go, or a key.
type DropReason = 'drag' | 'move-key';

// Where focus is in an item: on it (-1), or on which of the elements inside
// it that take focus, like its drag handle.
function focusIn(item: HTMLElement | undefined) {
  const active = item?.ownerDocument.activeElement;
  return item && active && item.contains(active)
    ? [...item.querySelectorAll(focusables)].indexOf(active)
    : undefined;
}

// Puts focus back at `at` in the item once the framework has rendered it,
// maybe as a new element.
function refocus(item: () => HTMLElement | undefined, at: number) {
  keepFocus(() => {
    const el = item();
    const target = el?.querySelectorAll<HTMLElement>(focusables)[at];
    return target && !target.matches(':disabled') ? target : el;
  });
}

// A `move()` from a control in the item, like a Move up button, keeps focus
// there as a keyboard drop does. It's read first: the change can move the item.
function keepingFocus(item: () => HTMLElement | undefined, change: () => boolean) {
  const at = focusIn(item());
  const done = change();
  if (done && at !== undefined) {
    refocus(item, at);
  }
  return done;
}

/** @internal */
function createDraftMove<
  State extends Record<DraftKey, Draft | null> & Record<ValueKey, Value>,
  Draft extends { key: string; pointer: boolean },
  Value,
  DraftKey extends string,
  ValueKey extends string,
>({
  store,
  draft: draftKey,
  value: valueKey,
  shown,
  same,
  putDown,
  rebase,
  commit,
  say,
  element,
  onConnect,
}: {
  store: Store<State>;
  // The state keys of the draft and of the value it commits.
  draft: DraftKey;
  value: ValueKey;
  // The value as the draft shows it.
  shown: (draft: Draft) => Value;
  // Whether two values are the same, so a drop that moved nothing commits nothing.
  same: (a: Value, b: Value) => boolean;
  // The dropped draft as it waits for its value, with no item marked as moving.
  putDown: (draft: Draft) => Draft;
  // The draft over a value the owner changed mid-move: picked up from it again,
  // put where the user moved it if they did, or null when the item is gone.
  rebase: (draft: Draft, value: Value, moved: boolean) => Draft | null;
  // Commits a moved draft. Returns false when the change was canceled.
  commit: (draft: Draft, details: { reason: DropReason; event?: Event }) => boolean;
  // Tells screen readers the item dropped or went back, in the value it's shown in.
  say: (type: 'drop' | 'cancel', draft: Draft, shownValue: Value) => void;
  element: (key: string) => HTMLElement | undefined;
  // Ours: the context's `onConnect`, where UI SDK takes `onDestroy`; the watchers stop on each
  // disconnect, and a reconnect picks up a dropped draft's wait.
  onConnect: (connect: () => () => void) => void;
}) {
  const drafts: Store<Record<DraftKey, Draft | null>> = store;
  const values: Store<Record<ValueKey, Value>> = store;
  const stored = () => drafts.get()[draftKey];
  const value = () => values.get()[valueKey];
  // A dropped draft isn't held, so keys and drags leave it alone.
  let held = false;
  const draft = () => (held ? stored() : null);
  let moved = false;
  // Read when the item is picked up, since a drag can render it as a new element before it ends.
  let grabbedAt: number | undefined;
  let stopWatchingFocus: (() => void) | undefined;
  const setDraft = (next: Draft | null) => {
    const holding = !!next && next !== resting();
    if (holding && !draft()) {
      grabbedAt = focusIn(element(next.key));
    }
    // A move the app ended by removing the item leaves its watcher behind.
    if (!holding || !draft()) {
      stopWatchingFocus?.();
    }
    moved = holding && !!draft();
    held = holding;
    drafts.set(entry(draftKey, next));
  };
  // Keeps the draft until a controlled value's new value arrives.
  const { settle, latest, resting, stop, resume } = createSettle({
    store,
    value,
    draft: stored,
    setDraft,
    shown,
    same,
    putDown,
  });
  onConnect(() => {
    resume();
    return () => {
      stopWatchingFocus?.();
      stop();
    };
  });
  // A framework that renders the item as a new element gets focus in the same place.
  const focusLater = (key: string) =>
    refocus(() => element(key), focusIn(element(key)) ?? grabbedAt ?? -1);

  // Focus landing outside an item the keyboard picked up puts it back, as Tab does.
  function cancelWhenFocusLeaves(key: string) {
    const doc = element(key)?.ownerDocument;
    if (!doc) {
      return;
    }
    stopWatchingFocus?.();
    const listener = (event: FocusEvent) => {
      const item = element(key);
      if (!item || !event.composedPath().includes(item)) {
        stopWatchingFocus?.();
        cancel(false);
      }
    };
    doc.addEventListener('focusin', listener, true);
    stopWatchingFocus = () => {
      doc.removeEventListener('focusin', listener, true);
      stopWatchingFocus = undefined;
    };
  }

  // Ours: a store subscription where UI SDK registers `deriveState`, which also runs it in the
  // render pass of options a framework hands over late. Our `setOptions` sets the store at once.
  let last = value();
  store.subscribe(() => {
    const now = value();
    if (now === last) return;
    last = now;
    const current = draft();
    if (!current || !held) {
      return;
    }
    const next = rebase(current, latest(now), moved);
    if (next && same(shown(next), shown(current))) {
      return;
    }
    drafts.set(entry(draftKey, next));
  });

  function drop(reason: DropReason, event?: Event) {
    const current = draft();
    if (!current) {
      return;
    }
    held = false;
    stopWatchingFocus?.();
    const before = value();
    const changed = !same(shown(current), latest());
    if (changed && !commit(current, { reason, event })) {
      setDraft(resting());
      say('cancel', current, latest());
    } else {
      say('drop', current, shown(current));
      if (!changed) {
        setDraft(resting());
      } else if (value() !== before) {
        setDraft(null);
      } else {
        settle(current, before);
      }
    }
    if (!current.pointer) {
      focusLater(current.key);
    }
  }

  function cancel(refocus = true) {
    const current = draft();
    if (!current) {
      return;
    }
    setDraft(resting());
    say('cancel', current, latest());
    if (!current.pointer && refocus) {
      focusLater(current.key);
    }
  }

  return {
    draft,
    latest,
    setDraft,
    focusLater,
    cancelWhenFocusLeaves,
    drop,
    cancel,
  };
}

export { createDraftMove, type DropReason, keepingFocus };
