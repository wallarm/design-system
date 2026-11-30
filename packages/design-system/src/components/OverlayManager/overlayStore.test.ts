import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { createDeferred } from './__tests__/createDeferred';
import { defineOverlay, type InternalOverlayDefinition } from './defineOverlay';
import {
  createOverlayStore,
  type OverlayStore,
  REMOVE_FALLBACK_MS,
  reportOverlayError,
} from './overlayStore';
import type { ErasedOverlayComponent, OverlayProps } from './types';

const Overlay = (() => null) as unknown as ErasedOverlayComponent;
const definitionOf = (load: () => Promise<ErasedOverlayComponent>): InternalOverlayDefinition => ({
  load,
  preload: async () => undefined,
  '~types': undefined,
});
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

/** A definition whose code is available at once (the store still inserts it a microtask later). */
const eager = () => definitionOf(async () => Overlay);

const newestId = (store: OverlayStore) => {
  const instance = store.getSnapshot().at(-1);
  if (!instance) throw new Error('the snapshot is empty');
  return instance.id;
};

/** Opens an overlay and waits until the store has inserted it. */
const openLoaded = async (
  store: OverlayStore,
  payload?: object,
  definition = eager(),
): Promise<{ result: Promise<unknown>; id: number }> => {
  const result = store.open(definition, payload);
  await flush();
  return { result, id: newestId(store) };
};

/** Detached after each test, so that a closed instance's fallback never fires into a later one. */
const stores: OverlayStore[] = [];
const createStore = () => {
  const store = createOverlayStore();
  stores.push(store);
  return store;
};

const spyOnWarn = () => rs.spyOn(console, 'warn').mockImplementation(() => undefined);

describe('overlayStore', () => {
  afterEach(() => {
    for (const store of stores.splice(0)) store.detach();
    rs.useRealTimers();
    rs.unstubAllGlobals();
    rs.restoreAllMocks();
  });

  it('inserts an open instance with its payload once the code loads', async () => {
    const store = createStore();
    store.open(eager(), { name: 'Jane' });
    expect(store.getSnapshot()).toEqual([]);

    await flush();

    expect(store.getSnapshot()).toEqual([
      { id: expect.any(Number), Component: Overlay, payload: { name: 'Jane' }, open: true },
    ]);
  });

  it('resolves the value passed to close and keeps the instance until removed', async () => {
    const store = createStore();
    const { result, id } = await openLoaded(store);

    store.close(id, true);

    await expect(result).resolves.toBe(true);
    expect(store.getSnapshot()).toMatchObject([{ id, open: false }]);
    store.remove(id);
    expect(store.getSnapshot()).toEqual([]);
  });

  it('settles once: a later close is a no-op', async () => {
    const store = createStore();
    const { result, id } = await openLoaded(store);

    store.close(id, true);
    const closing = store.getSnapshot();
    store.close(id, false);

    await expect(result).resolves.toBe(true);
    expect(store.getSnapshot()).toBe(closing);
  });

  it('resolves undefined on close without a value', async () => {
    const store = createStore();
    const { result, id } = await openLoaded(store);

    store.close(id);

    await expect(result).resolves.toBeUndefined();
  });

  it('resolves undefined and reports when close() gets a rejecting promise', async () => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    const { result, id } = await openLoaded(store);
    const error = new Error('save');

    store.close(id, Promise.reject(error));

    await expect(result).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('resolves undefined and reports when reading then from the close() result throws', async () => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    const { result, id } = await openLoaded(store);
    const error = new Error('then');
    const unreadable = Object.defineProperty({}, 'then', {
      get: () => {
        throw error;
      },
    });

    store.close(id, unreadable);

    await expect(result).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('follows a promise passed to close()', async () => {
    const store = createStore();
    const { result, id } = await openLoaded(store);
    const saved = createDeferred<string>();

    store.close(id, saved.promise);
    // The exit ends before the promise does: the close settled first, so its value still wins.
    store.remove(id);
    saved.resolve('saved');

    await expect(result).resolves.toBe('saved');
  });

  it('settles a plain close() result with no extra microtask', async () => {
    const store = createStore();
    const { result, id } = await openLoaded(store);
    const onSettled = rs.fn();
    result.then(onSettled);

    store.close(id, { saved: true });
    await Promise.resolve();

    expect(onSettled).toHaveBeenCalledExactlyOnceWith({ saved: true });
  });

  it('drops a closed instance after REMOVE_FALLBACK_MS without an exit signal', async () => {
    const warn = spyOnWarn();
    const store = createStore();
    const { id } = await openLoaded(store);
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    store.close(id);
    rs.advanceTimersByTime(REMOVE_FALLBACK_MS - 1);
    expect(store.getSnapshot()).toHaveLength(1);
    rs.advanceTimersByTime(1);

    expect(store.getSnapshot()).toEqual([]);
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('Overlay was removed by the 1 s fallback'),
    );
  });

  it('warns once per component in each store', async () => {
    const warn = spyOnWarn();
    const definition = eager();
    const pair = [createStore(), createStore()];
    const closeAndWaitOutTheFallback = async () => {
      for (const store of pair) await openLoaded(store, undefined, definition);
      rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      for (const store of pair) store.close(newestId(store));
      rs.advanceTimersByTime(REMOVE_FALLBACK_MS);
      rs.useRealTimers();
    };

    await closeAndWaitOutTheFallback();
    expect(warn).toHaveBeenCalledTimes(2);
    await closeAndWaitOutTheFallback();

    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('remove clears the fallback timer', async () => {
    const store = createStore();
    const { id } = await openLoaded(store);
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    store.close(id);
    expect(rs.getTimerCount()).toBe(1);
    store.remove(id);
    expect(rs.getTimerCount()).toBe(0);
    rs.advanceTimersByTime(REMOVE_FALLBACK_MS);

    expect(store.getSnapshot()).toEqual([]);
  });

  it('remove settles an instance that was never closed', async () => {
    const store = createStore();
    const { result, id } = await openLoaded(store);

    store.remove(id);

    await expect(result).resolves.toBeUndefined();
    expect(store.getSnapshot()).toEqual([]);
  });

  it('replaces an open of the same definition that is still loading', async () => {
    const store = createStore();
    const gate = createDeferred<ErasedOverlayComponent>();
    const definition = definitionOf(() => gate.promise);

    const first = store.open(definition, { a: 1 });
    const second = store.open(definition, { a: 2 });
    await expect(first).resolves.toBeUndefined();
    gate.resolve(Overlay);
    await flush();

    expect(store.getSnapshot()).toMatchObject([{ payload: { a: 2 }, open: true }]);
    store.close(newestId(store), 'second');
    await expect(second).resolves.toBe('second');
  });

  it('leaves a still-loading open of another definition alone', async () => {
    const store = createStore();
    const gate = createDeferred<ErasedOverlayComponent>();

    const first = store.open(
      definitionOf(() => gate.promise),
      { a: 1 },
    );
    store.open(eager(), { b: 1 });
    await flush();
    gate.resolve(Overlay);
    await flush();

    expect(store.getSnapshot()).toMatchObject([{ payload: { b: 1 } }, { payload: { a: 1 } }]);
    store.close(newestId(store), 'first');
    await expect(first).resolves.toBe('first');
  });

  it('resolves undefined and reports when reading the payload throws, replacing nothing', async () => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    const gate = createDeferred<ErasedOverlayComponent>();
    const definition = definitionOf(() => gate.promise);
    const revoked = new Error('revoked');
    const unreadable = Object.defineProperty({}, 'a', {
      enumerable: true,
      get: () => {
        throw revoked;
      },
    });

    const first = store.open(definition, { a: 1 });
    await expect(store.open(definition, unreadable)).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledExactlyOnceWith(revoked);
    gate.resolve(Overlay);
    await flush();

    expect(store.getSnapshot()).toMatchObject([{ payload: { a: 1 }, open: true }]);
    store.close(newestId(store), 'first');
    await expect(first).resolves.toBe('first');
  });

  it('warns when the payload is a class instance', async () => {
    const warn = spyOnWarn();
    const store = createStore();
    const definition = eager();
    class UserRow {
      id = 'u1';
      get label() {
        return `User ${this.id}`;
      }
    }

    store.open(definition, new UserRow());
    store.open(definition, new UserRow());
    await flush();

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      '[OverlayManager] open() got a UserRow instance as its payload. The payload is spread into props, so pass a plain object: a class instance loses its prototype getters and methods.',
    );
    expect(store.getSnapshot()).toMatchObject([{ payload: { id: 'u1' }, open: true }]);
  });

  it('does not warn for a plain object, a null-prototype object or no payload', async () => {
    const warn = spyOnWarn();
    const store = createStore();
    const nullPrototype: object = Object.assign(Object.create(null), { b: 1 });

    store.open(eager(), { a: 1 });
    store.open(eager(), nullPrototype);
    store.open(eager());
    await flush();

    expect(warn).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toHaveLength(3);
  });

  it('opens a payload whose prototype cannot be read, without a warning', async () => {
    const warn = spyOnWarn();
    const store = createStore();
    const payload = new Proxy(
      { a: 1 },
      {
        getPrototypeOf: () => {
          throw new Error('no prototype');
        },
      },
    );

    store.open(eager(), payload);
    await flush();

    expect(warn).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toMatchObject([{ payload: { a: 1 }, open: true }]);
  });

  describe('an onError that throws', () => {
    const thrown = new Error('onError threw');
    /** A store whose onError throws, and the global reportError its throw may reach. */
    const throwingStore = () => {
      const reportError = rs.fn();
      rs.stubGlobal('reportError', reportError);
      const store = createStore();
      store.setOnError(() => {
        throw thrown;
      });
      return { store, reportError };
    };

    it('goes to reportError for a payload that throws, and open() still resolves', async () => {
      const { store, reportError } = throwingStore();
      const unreadable = Object.defineProperty({}, 'a', {
        enumerable: true,
        get: () => {
          throw new Error('revoked');
        },
      });

      await expect(store.open(eager(), unreadable)).resolves.toBeUndefined();
      expect(reportError).toHaveBeenCalledExactlyOnceWith(thrown);
    });

    it('goes to reportError for a failed load', async () => {
      const { store, reportError } = throwingStore();
      const failing = definitionOf(() => Promise.reject(new Error('chunk')));

      await expect(store.open(failing)).resolves.toBeUndefined();
      expect(reportError).toHaveBeenCalledExactlyOnceWith(thrown);
    });

    it('goes to reportError for a rejected promise passed to close()', async () => {
      const { store, reportError } = throwingStore();
      const { result, id } = await openLoaded(store);

      store.close(id, Promise.reject(new Error('save')));

      await expect(result).resolves.toBeUndefined();
      expect(reportError).toHaveBeenCalledExactlyOnceWith(thrown);
    });

    it('still throws from fail, so a render error reaches the boundary above the provider', async () => {
      const { store, reportError } = throwingStore();
      const { result, id } = await openLoaded(store);

      expect(() => store.fail(id, new Error('render'))).toThrow(thrown);
      await expect(result).resolves.toBeUndefined();
      expect(reportError).not.toHaveBeenCalled();
    });
  });

  it('keeps two instances of the same definition once its code is cached', async () => {
    const store = createStore();
    const definition = eager();
    const first = await openLoaded(store, undefined, definition);
    const second = await openLoaded(store, undefined, definition);

    expect(store.getSnapshot()).toHaveLength(2);
    store.close(first.id, true);
    store.close(second.id, false);

    await expect(first.result).resolves.toBe(true);
    await expect(second.result).resolves.toBe(false);
  });

  it('resolves undefined, reports and inserts nothing when the loader rejects', async () => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    const error = new Error('chunk');

    const result = store.open(definitionOf(() => Promise.reject(error)));

    await expect(result).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(store.getSnapshot()).toEqual([]);
  });

  // The open() already resolved undefined when it gave way, and nobody waits for its load.
  it.each<[string, (store: OverlayStore, definition: InternalOverlayDefinition) => void]>([
    [
      'a replace',
      (store, definition) => {
        store.open(definition);
      },
    ],
    ['a closeOnChange sweep', store => store.setCloseKey('b')],
    ['a detach', store => store.detach()],
  ])('does not report a load that rejects after %s', async (_, giveWay) => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    store.setCloseKey('a');
    const gate = createDeferred<ErasedOverlayComponent>();
    // The first load waits for the gate; a replacing open() loads at once.
    const load = rs
      .fn<() => Promise<ErasedOverlayComponent>>()
      .mockReturnValueOnce(gate.promise)
      .mockResolvedValue(Overlay);
    const definition = definitionOf(load);
    const result = store.open(definition);

    giveWay(store, definition);
    gate.reject(new Error('chunk'));
    await flush();

    await expect(result).resolves.toBeUndefined();
    expect(onError).not.toHaveBeenCalled();
  });

  it('runs the loader again on the next open after a failed load', async () => {
    const store = createStore();
    store.setOnError(rs.fn());
    const Component = (_: OverlayProps) => null;
    const load = rs
      .fn<() => Promise<typeof Component>>()
      .mockRejectedValueOnce(new Error('chunk'))
      .mockResolvedValueOnce(Component);
    const definition = defineOverlay(load) as unknown as InternalOverlayDefinition;

    await expect(store.open(definition)).resolves.toBeUndefined();
    store.open(definition);
    await flush();

    expect(load).toHaveBeenCalledTimes(2);
    expect(store.getSnapshot()).toMatchObject([{ Component, open: true }]);
  });

  // A definition not made by defineOverlay, such as a mocked definitions module.
  it('resolves undefined and reports when the loader throws synchronously', async () => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    const error = new Error('no load');

    const result = store.open(
      definitionOf(() => {
        throw error;
      }),
    );

    await expect(result).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(store.getSnapshot()).toEqual([]);
  });

  it('fail settles undefined, drops the instance and reports', async () => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    const { result, id } = await openLoaded(store);
    const error = new Error('render');

    store.fail(id, error);

    await expect(result).resolves.toBeUndefined();
    expect(store.getSnapshot()).toEqual([]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('fail during closing only drops the instance', async () => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    const { result, id } = await openLoaded(store);
    const error = new Error('render');
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    store.close(id, true);
    store.fail(id, error);

    await expect(result).resolves.toBe(true);
    expect(store.getSnapshot()).toEqual([]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(rs.getTimerCount()).toBe(0);
  });

  it('close after fail on the same id is a no-op, and open() settles once', async () => {
    const store = createStore();
    const onError = rs.fn();
    store.setOnError(onError);
    const { result, id } = await openLoaded(store);
    const onSettled = rs.fn();
    result.then(onSettled);
    const listener = rs.fn();
    store.subscribe(listener);
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    store.fail(id, new Error('render'));
    const failed = store.getSnapshot();
    store.close(id, true);

    expect(store.getSnapshot()).toBe(failed);
    expect(listener).toHaveBeenCalledOnce();
    expect(rs.getTimerCount()).toBe(0);
    await expect(result).resolves.toBeUndefined();
    expect(onSettled).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('setCloseKey records the first key and ignores an unchanged one', async () => {
    const store = createStore();
    await openLoaded(store);

    store.setCloseKey('a');
    store.setCloseKey('a');

    expect(store.getSnapshot()).toMatchObject([{ open: true }]);
  });

  it('setCloseKey closes open instances and drops loading ones created before the change', async () => {
    const store = createStore();
    const { result: a, id: aId } = await openLoaded(store);
    const gate = createDeferred<ErasedOverlayComponent>();
    const b = store.open(definitionOf(() => gate.promise));

    store.setCloseKey('a');
    store.setCloseKey('b');

    await expect(a).resolves.toBeUndefined();
    await expect(b).resolves.toBeUndefined();
    expect(store.getSnapshot()).toMatchObject([{ id: aId, open: false }]);
    gate.resolve(Overlay);
    await flush();
    expect(store.getSnapshot()).toHaveLength(1);
  });

  it('setCloseKey treats null as a key: a change to it sweeps, a repeat does not', async () => {
    const store = createStore();
    store.setCloseKey('u1');
    const { result } = await openLoaded(store);

    store.setCloseKey(null);
    await expect(result).resolves.toBeUndefined();
    const { id } = await openLoaded(store);
    store.setCloseKey(null);

    expect(store.getSnapshot()).toMatchObject([{ open: false }, { id, open: true }]);
  });

  // By Object.is, as React compares effect dependencies: NaN equals NaN.
  it('setCloseKey does not sweep on a repeated NaN', async () => {
    const store = createStore();
    store.setCloseKey(Number.NaN);
    const { id } = await openLoaded(store);

    store.setCloseKey(Number.NaN);

    expect(store.getSnapshot()).toMatchObject([{ id, open: true }]);
  });

  it.each<[string, string, boolean]>([
    ['the same key does not sweep', 'a', true],
    ['another key sweeps', 'b', false],
  ])('keeps the recorded key across a detach and re-attach: %s', async (_, key, open) => {
    const store = createStore();
    store.setCloseKey('a');
    store.detach();
    store.attach();
    const { id } = await openLoaded(store);

    store.setCloseKey(key);

    expect(store.getSnapshot()).toMatchObject([{ id, open }]);
  });

  it('leaves an instance opened after the key change alone', async () => {
    const store = createStore();
    store.setCloseKey('a');
    store.setCloseKey('b');

    const { result, id } = await openLoaded(store);

    expect(store.getSnapshot()).toMatchObject([{ id, open: true }]);
    store.close(id, 'kept');
    await expect(result).resolves.toBe('kept');
  });

  it('detach settles everything and blocks late inserts; a re-attach drops the instances', async () => {
    const store = createStore();
    const { result: a } = await openLoaded(store);
    const gate = createDeferred<ErasedOverlayComponent>();
    const b = store.open(definitionOf(() => gate.promise));

    store.detach();

    await expect(a).resolves.toBeUndefined();
    await expect(b).resolves.toBeUndefined();
    gate.resolve(Overlay);
    await flush();
    // Kept for an <Activity> reveal, which renders this snapshot before the re-attach.
    expect(store.getSnapshot()).toHaveLength(1);
    store.attach();
    expect(store.getSnapshot()).toHaveLength(1);
    await Promise.resolve();
    expect(store.getSnapshot()).toEqual([]);
  });

  it('open after detach resolves undefined without loading', async () => {
    const store = createStore();
    const load = rs.fn(async () => Overlay);

    store.detach();

    await expect(store.open(definitionOf(load))).resolves.toBeUndefined();
    expect(load).not.toHaveBeenCalled();
  });

  it('attach after detach makes the store usable again', async () => {
    const store = createStore();

    store.detach();
    store.attach();
    store.open(eager());
    await flush();

    expect(store.getSnapshot()).toMatchObject([{ open: true }]);
  });

  it('release followed by attach in the same tick does not detach', async () => {
    const store = createStore();
    const { result, id } = await openLoaded(store);

    store.release();
    store.attach();
    await flush();

    expect(store.getSnapshot()).toMatchObject([{ id, open: true }]);
    store.close(id, 'kept');
    await expect(result).resolves.toBe('kept');
  });

  it('release without attach detaches after a microtask and settles its opens undefined', async () => {
    const store = createStore();
    const { result: a } = await openLoaded(store);
    const gate = createDeferred<ErasedOverlayComponent>();
    const b = store.open(definitionOf(() => gate.promise));

    store.release();
    await Promise.resolve();

    await expect(a).resolves.toBeUndefined();
    await expect(b).resolves.toBeUndefined();
    await expect(store.open(eager())).resolves.toBeUndefined();
  });

  it('detach clears the fallback timers', async () => {
    const store = createStore();
    const { id } = await openLoaded(store);
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    store.close(id);
    store.detach();

    expect(rs.getTimerCount()).toBe(0);
  });

  it('ignores close, remove and fail for unknown ids', async () => {
    const store = createStore();
    const onError = rs.fn();
    const listener = rs.fn();
    store.setOnError(onError);
    await openLoaded(store);
    store.subscribe(listener);
    const before = store.getSnapshot();

    store.close(999, true);
    store.remove(999);
    store.fail(999, new Error('late'));

    expect(store.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('keeps the snapshot reference while nothing changes', async () => {
    const store = createStore();
    const empty = store.getSnapshot();
    expect(store.getSnapshot()).toBe(empty);

    const { id } = await openLoaded(store);
    const loaded = store.getSnapshot();
    expect(loaded).not.toBe(empty);
    expect(store.getSnapshot()).toBe(loaded);

    store.close(id);
    expect(store.getSnapshot()).not.toBe(loaded);
  });

  it('notifies subscribers on insert, close and remove', async () => {
    const store = createStore();
    const listener = rs.fn();
    const unsubscribe = store.subscribe(listener);

    store.open(eager());
    expect(listener).not.toHaveBeenCalled();
    await flush();
    expect(listener).toHaveBeenCalledTimes(1);

    const id = newestId(store);
    store.close(id);
    expect(listener).toHaveBeenCalledTimes(2);
    store.remove(id);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    store.open(eager());
    await flush();
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('notifies subscribers on fail, and once for a closeOnChange sweep', async () => {
    const store = createStore();
    store.setOnError(rs.fn());
    store.setCloseKey('a');
    const failing = await openLoaded(store);
    await openLoaded(store);
    await openLoaded(store);
    const listener = rs.fn();
    store.subscribe(listener);

    store.fail(failing.id, new Error('render'));
    expect(listener).toHaveBeenCalledTimes(1);
    store.setCloseKey('b');

    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.getSnapshot()).toMatchObject([{ open: false }, { open: false }]);
  });

  // By design: detach keeps the snapshot for an <Activity> reveal, so a subscriber has nothing new
  // to read. The re-attach that drops the settled instances is what notifies.
  it('does not notify on detach, only when the re-attach drops its instances', async () => {
    const store = createStore();
    await openLoaded(store);
    const listener = rs.fn();
    store.subscribe(listener);

    store.detach();
    expect(listener).not.toHaveBeenCalled();
    store.attach();
    await Promise.resolve();

    expect(listener).toHaveBeenCalledOnce();
    expect(store.getSnapshot()).toEqual([]);
  });
});

describe('reportOverlayError', () => {
  afterEach(() => {
    rs.unstubAllGlobals();
    rs.restoreAllMocks();
  });

  it('hands the error to reportError when the environment has it', () => {
    const reportError = rs.fn();
    rs.stubGlobal('reportError', reportError);
    const error = new Error('boom');

    reportOverlayError(error);

    expect(reportError).toHaveBeenCalledExactlyOnceWith(error);
  });

  it('falls back to console.error when there is no reportError', () => {
    rs.stubGlobal('reportError', undefined);
    const consoleError = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new Error('boom');

    reportOverlayError(error);

    expect(consoleError).toHaveBeenCalledExactlyOnceWith(error);
  });
});
