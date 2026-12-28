// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The end of a draft: a drag or keyboard move that shows a value before it commits.

// How long a controlled value can take to arrive after a change asks for it,
// like while a save answers. A dropped draft waits this long, and development
// warns after it.
const lateValueWait = 1000;

/**
 * Clears a draft once the value it committed arrives, so a controlled value
 * never renders its old state between the drop and its new value. `before`
 * is the value from before the commit: an uncontrolled store has already
 * moved on, so `clear` runs now. A parent that passes the value back later,
 * after a save, keeps the draft until it does, and one that kept the old
 * value shows it again a second later. `clear` should check the draft is
 * still the one dropped, since another can start before the value arrives.
 * Returns a function that stops the wait without clearing, for a destroy.
 * @experimental
 */
function settleDraft(
  store: { subscribe: (listener: () => void) => () => void },
  value: () => unknown,
  before: unknown,
  clear: () => void,
) {
  if (value() !== before) {
    clear();
    return (): void => undefined;
  }
  const stop = () => {
    unsubscribe();
    clearTimeout(timer);
  };
  const done = () => {
    stop();
    clear();
  };
  const unsubscribe = store.subscribe(() => {
    if (value() !== before) done();
  });
  const timer = setTimeout(done, lateValueWait);
  return stop;
}

// Puts a dropped draft down until its controlled value arrives: it shows over
// the value from before it, marks nothing as moving, and is what the next
// move starts from.
function createSettle<Draft, Value>({
  store,
  value,
  draft,
  setDraft,
  shown,
  same,
  putDown,
}: {
  store: { subscribe: (listener: () => void) => () => void };
  value: () => Value;
  draft: () => Draft | null;
  setDraft: (draft: Draft | null) => void;
  shown: (draft: Draft) => Value;
  same: (a: Value, b: Value) => boolean;
  putDown: (draft: Draft) => Draft;
}) {
  let resting: Draft | null = null;
  // Boxed, since the value itself may be `undefined`.
  let stale: { value: Value } | undefined;
  // What earlier drops showed, when a second drop lands before the first's
  // value arrives: their values come first and keep the last drop on screen.
  let earlier: Value[] = [];
  let stopWaiting = (): void => undefined;

  const latest = (now = value()) =>
    resting && (now === stale?.value || earlier.some(earlierValue => same(earlierValue, now)))
      ? shown(resting)
      : now;

  function wait(before: Value) {
    stale = { value: before };
    stopWaiting = settleDraft(store, value, before, () => {
      const now = value();
      const answered = earlier.findIndex(earlierValue => same(earlierValue, now));
      if (now !== before && answered >= 0) {
        earlier = earlier.slice(answered + 1);
        return wait(now);
      }
      const dropped = resting;
      resting = null;
      earlier = [];
      if (draft() === dropped) {
        setDraft(null);
      }
    });
  }

  function settle(current: Draft, before: Value) {
    stopWaiting();
    earlier = resting ? [...earlier, shown(resting)] : [];
    resting = putDown(current);
    setDraft(resting);
    wait(before);
  }

  return {
    settle,
    latest,
    resting: () => resting,
    stop: () => stopWaiting(),
    // Ours: an instance can connect again after a disconnect stopped the wait
    // (a hidden `<Activity>`), so the wait picks up where it was.
    resume: () => {
      if (resting && stale) wait(stale.value);
    },
  };
}

export { createSettle, lateValueWait, settleDraft };
