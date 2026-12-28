import { describe, expect, it, rs } from '@rstest/core';

import { createLazyChildren, type LoadStatus } from './lazyChildren';

const deferred = <T>() => {
  // Both set before the promise returns: its executor runs at once.
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('createLazyChildren', () => {
  it('load calls once while in flight, then caches the result', async () => {
    const pending = deferred<string[]>();
    const load = rs.fn((_key: string) => pending.promise);
    const lazy = createLazyChildren({ load, onChange: rs.fn() });
    expect(lazy.load('a')).toBe(true);
    expect(lazy.load('a')).toBe(false);
    expect(lazy.status('a')).toBe('loading');
    expect(lazy.children('a')).toBeUndefined();
    pending.resolve(['x']);
    await flush();
    expect(lazy.status('a')).toBe('ready');
    expect(lazy.children('a')).toEqual(['x']);
    expect(lazy.load('a')).toBe(false);
    expect(lazy.retry('a')).toBe(false);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load.mock.calls[0]?.[0]).toBe('a');
  });

  it('a sync result is ready without a loading step', () => {
    const onChange = rs.fn();
    const lazy = createLazyChildren({ load: () => ['x'], onChange });
    expect(lazy.load('a')).toBe(true);
    expect(lazy.status('a')).toBe('ready');
    expect(lazy.children('a')).toEqual(['x']);
    expect(onChange.mock.calls).toEqual([['a', 'ready']]);
  });

  it('a rejection or a throw marks the key failed, and load does not retry it', async () => {
    const load = rs.fn((key: string) => {
      if (key === 'sync') throw new Error('boom');
      return Promise.reject(new Error('boom'));
    });
    const lazy = createLazyChildren({ load, onChange: rs.fn() });
    expect(lazy.load('sync')).toBe(true);
    expect(lazy.status('sync')).toBe('error');
    lazy.load('async');
    await flush();
    expect(lazy.status('async')).toBe('error');
    expect(lazy.children('async')).toBeUndefined();
    expect(lazy.load('sync')).toBe(false);
    expect(lazy.load('async')).toBe(false);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('retry clears the failure and loads again', async () => {
    let fail = true;
    const load = rs.fn(() => (fail ? Promise.reject(new Error('boom')) : Promise.resolve(['x'])));
    const onChange = rs.fn();
    const lazy = createLazyChildren({ load, onChange });
    lazy.load('a');
    await flush();
    fail = false;
    expect(lazy.retry('a')).toBe(true);
    expect(lazy.status('a')).toBe('loading');
    expect(lazy.retry('a')).toBe(false);
    await flush();
    expect(lazy.status('a')).toBe('ready');
    expect(lazy.children('a')).toEqual(['x']);
    expect(load).toHaveBeenCalledTimes(2);
    expect(lazy.retry('never')).toBe(true);
  });

  it('abort passes an aborted signal and ignores a later resolve', async () => {
    const pending = deferred<string[]>();
    let signal: AbortSignal | undefined;
    const onChange = rs.fn();
    const lazy = createLazyChildren<string>({
      load: (_key, details) => {
        signal = details.signal;
        return pending.promise;
      },
      onChange,
    });
    lazy.load('a');
    expect(signal?.aborted).toBe(false);
    onChange.mockClear();
    lazy.abort();
    expect(signal?.aborted).toBe(true);
    pending.resolve(['x']);
    await flush();
    expect(onChange).not.toHaveBeenCalled();
    expect(lazy.children('a')).toBeUndefined();
    // An aborted key is forgotten, so a later load starts it again.
    expect(lazy.status('a')).toBeUndefined();
    expect(lazy.load('a')).toBe(true);
  });

  it('onChange reports loading, then ready or error, per key', async () => {
    const ok = deferred<string[]>();
    const bad = deferred<string[]>();
    const calls: [string, LoadStatus][] = [];
    const lazy = createLazyChildren<string>({
      load: key => (key === 'ok' ? ok.promise : bad.promise),
      onChange: (key, status) => calls.push([key, status]),
    });
    lazy.load('ok');
    lazy.load('bad');
    bad.reject(new Error('boom'));
    await flush();
    ok.resolve([]);
    await flush();
    expect(calls).toEqual([
      ['ok', 'loading'],
      ['bad', 'loading'],
      ['bad', 'error'],
      ['ok', 'ready'],
    ]);
    expect(lazy.children('ok')).toEqual([]);
  });
});
