// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The queue cases of `packages/core/test/toast.test.ts` that apply, plus the Zag store oracle (O5, O7, removeDelay).
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import { createToastStore, defaultToastDuration, REMOVE_DELAY, sharedToastStore } from './toaster';

type Content = { title?: string; description?: string };

describe('the toast store', () => {
  beforeEach(() => {
    rs.useFakeTimers();
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  it('creates toasts newest first with a toast: id, an info type and a timer key', () => {
    const store = createToastStore<Content>();
    const first = store.create({ duration: 5000, content: { title: 'Saved' } });
    const second = store.create({ type: 'error', duration: 10000, content: { title: 'Failed' } });
    expect(first).toMatch(/^toast:/);
    expect(first).not.toBe(second);
    expect(store.toasts().map(toast => toast.id)).toEqual([second, first]);
    expect(store.toasts()[1]).toEqual({
      id: first,
      content: { title: 'Saved' },
      type: 'info',
      duration: 5000,
      state: 'open',
      version: 1,
      timerKey: 'info|5000',
    });
    expect(store.toasts()[0]?.timerKey).toBe('error|10000');
  });

  it('a create with an id that is present updates it in place, not adding again', () => {
    const store = createToastStore<Content>();
    store.create({ id: 'upload', duration: 5000, content: { title: 'Uploading' } });
    const other = store.create({ duration: 5000, content: { title: 'Other' } });
    expect(store.create({ id: 'upload', duration: 5000, content: { title: 'Uploaded' } })).toBe(
      'upload',
    );
    expect(store.toasts().map(toast => toast.id)).toEqual([other, 'upload']);
    expect(store.toasts()[1]).toMatchObject({
      content: { title: 'Uploaded' },
      version: 2,
      timerKey: 'info|5000',
    });
  });

  it('update merges type and duration, replaces content, bumps the version and the timer key', () => {
    const store = createToastStore<Content>();
    const id = store.create({ type: 'loading', duration: 5000, content: { title: 'Saving' } });
    const before = store.toasts();
    store.update(id, { type: 'success', content: { title: 'Saved' } });
    expect(store.toasts()).not.toBe(before);
    expect(store.toasts()[0]).toMatchObject({
      type: 'success',
      duration: 5000,
      content: { title: 'Saved' },
      version: 2,
      timerKey: 'success|5000',
    });
    store.update(id, { duration: 2000 });
    expect(store.toasts()[0]).toMatchObject({
      content: { title: 'Saved' },
      version: 3,
      timerKey: 'success|2000',
    });
  });

  it('a patch key holding undefined keeps the stored value', () => {
    const store = createToastStore<Content>();
    const id = store.create({ type: 'error', duration: 7000, content: { title: 'A' } });
    store.update(id, { type: undefined, duration: undefined });
    expect(store.toasts()[0]).toMatchObject({ type: 'error', duration: 7000 });
  });

  it('update after removal recreates the toast (O7), with the Zag type default duration', () => {
    const store = createToastStore<Content>();
    const id = store.create({ duration: 5000, content: { title: 'A' } });
    store.dismiss(id);
    rs.advanceTimersByTime(REMOVE_DELAY);
    expect(store.toasts()).toEqual([]);
    expect(store.update(id, { type: 'success', content: { title: 'Back' } })).toBe(id);
    expect(store.toasts()[0]).toMatchObject({
      id,
      type: 'success',
      duration: 2000,
      content: { title: 'Back' },
      state: 'open',
      version: 1,
    });
  });

  it('update of a missing toast without content creates nothing: it has nothing to show', () => {
    const store = createToastStore<Content>();
    expect(store.update('missing', { duration: 1 })).toBe('missing');
    expect(store.toasts()).toEqual([]);
    expect(store.update('missing', { duration: 1, content: { title: 'Here' } })).toBe('missing');
    expect(store.toasts()).toMatchObject([{ id: 'missing', content: { title: 'Here' } }]);
  });

  it('dismiss sets closed, then removes after the remove delay', () => {
    const store = createToastStore<Content>();
    const listener = rs.fn();
    store.subscribe(listener);
    const id = store.create({ duration: 5000, content: {} });
    listener.mockClear();
    store.dismiss(id);
    expect(store.toasts()[0]?.state).toBe('closed');
    expect(store.isVisible(id)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    rs.advanceTimersByTime(REMOVE_DELAY - 1);
    expect(store.toasts()).toHaveLength(1);
    rs.advanceTimersByTime(1);
    expect(store.toasts()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('dismiss without an id closes every open toast; a second dismiss is a no-op', () => {
    const store = createToastStore<Content>();
    const a = store.create({ duration: 5000, content: {} });
    const b = store.create({ duration: 5000, content: {} });
    store.dismiss();
    expect(store.toasts().map(toast => toast.state)).toEqual(['closed', 'closed']);
    const listener = rs.fn();
    store.subscribe(listener);
    store.dismiss(a);
    expect(listener).not.toHaveBeenCalled();
    rs.advanceTimersByTime(REMOVE_DELAY);
    expect(store.isVisible(a)).toBe(false);
    expect(store.isVisible(b)).toBe(false);
    expect(store.toasts()).toEqual([]);
  });

  it('create or update during the remove window replaces the leaving toast with a fresh one', () => {
    const store = createToastStore<Content>();
    const id = store.create({ type: 'error', duration: 7000, content: { title: 'A' } });
    store.dismiss(id);
    store.update(id, { content: { title: 'B' } });
    expect(store.toasts()).toHaveLength(1);
    expect(store.toasts()[0]).toMatchObject({
      state: 'open',
      type: 'info',
      duration: 5000,
      content: { title: 'B' },
      version: 1,
    });
    store.dismiss(id);
    rs.advanceTimersByTime(REMOVE_DELAY / 2);
    store.create({ id, duration: 5000, content: { title: 'C' } });
    // Neither stale removal timeout takes the fresh toast.
    rs.advanceTimersByTime(REMOVE_DELAY);
    expect(store.isVisible(id)).toBe(true);
    expect(store.toasts()[0]?.content).toEqual({ title: 'C' });
  });

  it('isVisible is true only for a present open toast', () => {
    const store = createToastStore<Content>();
    const id = store.create({ duration: 5000, content: {} });
    expect(store.isVisible(id)).toBe(true);
    expect(store.isVisible('nope')).toBe(false);
  });

  it('subscribe returns an unsubscribe', () => {
    const store = createToastStore<Content>();
    const listener = rs.fn();
    const stop = store.subscribe(listener);
    store.create({ duration: 5000, content: {} });
    stop();
    store.create({ duration: 5000, content: {} });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('the type default durations follow Zag', () => {
    expect(defaultToastDuration('success')).toBe(2000);
    expect(defaultToastDuration('loading')).toBe(Infinity);
    expect(defaultToastDuration('info')).toBe(5000);
  });
});

describe('the shared toast store', () => {
  it('two package copies share the realm store', async () => {
    const shared = sharedToastStore();
    rs.resetModules();
    const copy: typeof import('./toaster') = await import('./toaster');
    expect(copy.sharedToastStore()).toBe(shared);
    expect(copy.createToastStore()).not.toBe(shared);
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 toast fix, titled by its commit subject. Ours
// reads no joined announcement (each toast is its own `role="status"`, as Zag's), so 13e84a2f
// has nothing to probe.
describe('UI SDK 64223f12 toast fixes', () => {
  // ef6d8ce4, from packages/core/test/toast.test.ts. Ours keeps nothing off the store's public
  // object, so a second copy reads and closes the shared store's toasts through it.
  it('share toaster internals so a second copy of core finds the shared toast', async () => {
    const first = sharedToastStore();
    const id = first.create({ duration: Infinity, content: 'Saved' });
    rs.resetModules();
    const second: typeof import('./toaster') = await import('./toaster');
    const copy = second.sharedToastStore();
    expect(copy).toBe(first);
    expect(copy.isVisible(id)).toBe(true);
    copy.dismiss(id);
    expect(first.isVisible(id)).toBe(false);
  });
});
