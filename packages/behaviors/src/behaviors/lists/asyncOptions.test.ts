// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The first three cases are UI SDK's "async options" tests (packages/core/test/listbox.test.ts); the rest are ours.
import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { createAsyncOptions } from './asyncOptions';

afterEach(() => {
  rs.useRealTimers();
});

describe('createAsyncOptions', () => {
  // UI SDK bfa44706 (packages/core/test/async-options-composing.test.ts).
  test("text an input method is still composing loads once it's committed", async () => {
    rs.useFakeTimers();
    const asked: string[] = [];
    const options = createAsyncOptions(
      (query: string) => {
        asked.push(query);
        return Promise.resolve([query]);
      },
      { debounce: 0 },
    );
    options.setQuery('とうk', { composing: true });
    options.setQuery('東京', { composing: true });
    await rs.advanceTimersByTimeAsync(10);
    expect(asked).toEqual([]);
    expect(options.getState().status).toBe('idle');
    options.setQuery('東京', { composing: false });
    await rs.advanceTimersByTimeAsync(10);
    expect(asked).toEqual(['東京']);
  });

  // UI SDK 8d970b52 (packages/core/test/async-options-choice.test.ts).
  test('a chosen label loads the full list instead of searching for it', async () => {
    rs.useFakeTimers();
    const asked: string[] = [];
    const options = createAsyncOptions(
      (query: string) => {
        asked.push(query);
        return Promise.resolve([query]);
      },
      { debounce: 0 },
    );
    options.setQuery('Ro', { reason: 'input-change' });
    await rs.advanceTimersByTimeAsync(10);
    options.setQuery('Rome', { reason: 'item-press' });
    await rs.advanceTimersByTimeAsync(10);
    options.setQuery('Mi', { reason: 'imperative' });
    await rs.advanceTimersByTimeAsync(10);
    expect(asked).toEqual(['Ro', '', 'Mi']);
  });

  // UI SDK 91bea177 (packages/core/test/async-options-empty-result.test.ts).
  test('a loader that resolves to nothing leaves no items and stops loading', async () => {
    rs.useFakeTimers();
    const options = createAsyncOptions(() => Promise.resolve(null as unknown as string[]), {
      debounce: 0,
    });
    options.setQuery('pa');
    await rs.advanceTimersByTimeAsync(10);
    expect(options.getState()).toMatchObject({ status: 'idle', items: [] });
  });

  test('a loader that resolves nothing leaves the list idle and empty', async () => {
    rs.useFakeTimers();
    const options = createAsyncOptions(() => Promise.resolve(undefined as unknown as string[]), {
      debounce: 0,
    });
    options.setQuery('pa');
    await rs.advanceTimersByTimeAsync(10);
    expect(options.getState()).toMatchObject({ status: 'idle', items: [], hasMore: false });
  });

  test('waits for typing to pause and lands only the latest answer', async () => {
    rs.useFakeTimers();
    const calls: string[] = [];
    const options = createAsyncOptions(
      (query, { signal }) =>
        new Promise<string[]>(resolve => {
          calls.push(query);
          const timer = setTimeout(() => resolve([`${query}-result`]), query === 'a' ? 500 : 100);
          signal.addEventListener('abort', () => clearTimeout(timer));
        }),
      { debounce: 200 },
    );
    options.setQuery('a');
    await rs.advanceTimersByTimeAsync(250);
    expect(options.getState().status).toBe('loading');
    options.setQuery('ab');
    await rs.advanceTimersByTimeAsync(100);
    options.setQuery('abc');
    await rs.advanceTimersByTimeAsync(400);
    expect(calls).toEqual(['a', 'abc']);
    expect(options.getState()).toMatchObject({
      query: 'abc',
      items: ['abc-result'],
      status: 'idle',
    });
  });

  test('reports loading while typing pauses, before the load starts', async () => {
    rs.useFakeTimers();
    const options = createAsyncOptions(async (query: string) => [query], { debounce: 200 });
    options.setQuery('b');
    expect(options.getState().status).toBe('loading');
    await rs.advanceTimersByTimeAsync(250);
    expect(options.getState()).toMatchObject({ items: ['b'], status: 'idle' });
    options.setQuery('ba');
    options.cancel();
    expect(options.getState().status).toBe('idle');
  });

  test('keeps the last items while loading, reports errors, and loads more pages', async () => {
    rs.useFakeTimers();
    let fail = false;
    const options = createAsyncOptions(
      async (query, { page }) => {
        if (fail) throw new Error('offline');
        return { items: [`${query}-${page}`], hasMore: page < 1 };
      },
      { debounce: 0 },
    );
    options.setQuery('x');
    await rs.advanceTimersByTimeAsync(1);
    expect(options.getState().items).toEqual(['x-0']);
    options.loadMore();
    await rs.advanceTimersByTimeAsync(1);
    expect(options.getState()).toMatchObject({ items: ['x-0', 'x-1'], hasMore: false });
    fail = true;
    options.setQuery('y');
    await rs.advanceTimersByTimeAsync(0);
    expect(options.getState().items).toEqual(['x-0', 'x-1']);
    await rs.advanceTimersByTimeAsync(1);
    expect(options.getState().status).toBe('error');
  });

  test('defaults the debounce to 200 ms', async () => {
    rs.useFakeTimers();
    const load = rs.fn(async (query: string) => [query]);
    const options = createAsyncOptions(load);
    options.setQuery('a');
    await rs.advanceTimersByTimeAsync(199);
    expect(load).not.toHaveBeenCalled();
    await rs.advanceTimersByTimeAsync(1);
    expect(load).toHaveBeenCalledTimes(1);
  });

  test('an error keeps the items and hasMore, and says why', async () => {
    const reason = new Error('offline');
    let fail = false;
    const options = createAsyncOptions(async (_query: string, { page }) => {
      if (fail) throw reason;
      return { items: [page], hasMore: true };
    });
    options.reload();
    await Promise.resolve();
    fail = true;
    options.loadMore();
    await Promise.resolve();
    await Promise.resolve();
    expect(options.getState()).toMatchObject({
      items: [0],
      hasMore: true,
      status: 'error',
      error: reason,
    });
  });

  test('loadMore does nothing without more pages or while loading', async () => {
    const load = rs.fn(async () => ({ items: ['a'], hasMore: false }));
    const options = createAsyncOptions(load);
    options.reload();
    // While the first page loads.
    options.loadMore();
    expect(load).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(options.getState().hasMore).toBe(false);
    options.loadMore();
    expect(load).toHaveBeenCalledTimes(1);
  });

  test('a failed page is requested again, not skipped (R105)', async () => {
    const pages: number[] = [];
    let fail = false;
    const options = createAsyncOptions(async (_query: string, { page }) => {
      pages.push(page);
      if (fail) throw new Error('offline');
      return { items: [`p${page}`], hasMore: true };
    });
    options.reload();
    await Promise.resolve();
    fail = true;
    options.loadMore();
    await Promise.resolve();
    expect(options.getState().status).toBe('error');
    fail = false;
    options.loadMore();
    await Promise.resolve();
    expect(pages).toEqual([0, 1, 1]);
    expect(options.getState()).toMatchObject({ items: ['p0', 'p1'], status: 'idle' });
  });

  test('a failed first page of new text is requested again and replaces the old items (R105)', async () => {
    rs.useFakeTimers();
    const calls: string[] = [];
    let fail = false;
    const options = createAsyncOptions(async (query: string, { page }) => {
      calls.push(`${query}:${page}`);
      if (fail) throw new Error('offline');
      return { items: [`${query}${page}`], hasMore: true };
    });
    options.reload();
    await Promise.resolve();
    options.loadMore();
    await Promise.resolve();
    fail = true;
    options.setQuery('y');
    await rs.advanceTimersByTimeAsync(200);
    expect(options.getState().status).toBe('error');
    fail = false;
    options.loadMore();
    await Promise.resolve();
    expect(calls).toEqual([':0', ':1', 'y:0', 'y:0']);
    expect(options.getState()).toMatchObject({ items: ['y0'], status: 'idle' });
  });

  test('a failed immediate first load is retried by loadMore, though hasMore is false (R105)', async () => {
    const calls: string[] = [];
    let fail = true;
    const options = createAsyncOptions(
      async (query: string, { page }) => {
        calls.push(`${query}:${page}`);
        if (fail) throw new Error('offline');
        return { items: [`${query}${page}`], hasMore: false };
      },
      { immediate: true },
    );
    await Promise.resolve();
    expect(options.getState()).toMatchObject({ status: 'error', hasMore: false });
    fail = false;
    options.loadMore();
    await Promise.resolve();
    expect(calls).toEqual([':0', ':0']);
    expect(options.getState()).toMatchObject({ items: ['0'], status: 'idle' });
  });

  test('a failed page 0 of new text after a list with no more pages is retried by loadMore (R105)', async () => {
    rs.useFakeTimers();
    const calls: string[] = [];
    let fail = false;
    const options = createAsyncOptions(async (query: string, { page }) => {
      calls.push(`${query}:${page}`);
      if (fail) throw new Error('offline');
      return { items: [`${query}${page}`], hasMore: false };
    });
    options.reload();
    await Promise.resolve();
    fail = true;
    options.setQuery('y');
    await rs.advanceTimersByTimeAsync(200);
    expect(options.getState()).toMatchObject({ status: 'error', hasMore: false });
    fail = false;
    options.loadMore();
    await Promise.resolve();
    expect(calls).toEqual([':0', 'y:0', 'y:0']);
    expect(options.getState()).toMatchObject({ items: ['y0'], status: 'idle' });
  });

  test('setQuery with the same text while loading does nothing', async () => {
    rs.useFakeTimers();
    const signals: AbortSignal[] = [];
    const load = rs.fn(
      (_query: string, { signal }: { signal: AbortSignal }) =>
        new Promise<string[]>(() => {
          signals.push(signal);
        }),
    );
    const options = createAsyncOptions(load);
    options.setQuery('a');
    await rs.advanceTimersByTimeAsync(100);
    // Still debouncing: the timer is not restarted.
    options.setQuery('a');
    await rs.advanceTimersByTimeAsync(100);
    expect(load).toHaveBeenCalledTimes(1);
    // Loading: the request is not replaced.
    options.setQuery('a');
    await rs.advanceTimersByTimeAsync(300);
    expect(load).toHaveBeenCalledTimes(1);
    expect(signals.map(signal => signal.aborted)).toEqual([false]);
  });

  test('reload runs page 0 now, without the debounce', async () => {
    rs.useFakeTimers();
    const load = rs.fn(async (query: string, { page }: { page: number }) => ({
      items: [`${query}-${page}`],
      hasMore: true,
    }));
    const options = createAsyncOptions(load, { query: 'q' });
    options.reload();
    await rs.advanceTimersByTimeAsync(0);
    options.loadMore();
    await rs.advanceTimersByTimeAsync(0);
    expect(options.getState().items).toEqual(['q-0', 'q-1']);
    options.reload();
    expect(load).toHaveBeenCalledTimes(3);
    expect(load.mock.calls[2]?.[1]).toMatchObject({ page: 0 });
    await rs.advanceTimersByTimeAsync(0);
    expect(options.getState().items).toEqual(['q-0']);
  });

  test('immediate loads the first text at once, and subscribers hear every change', async () => {
    const load = rs.fn(async (query: string) => [query]);
    const options = createAsyncOptions(load, { query: 'start', immediate: true });
    expect(load).toHaveBeenCalledWith('start', expect.objectContaining({ page: 0 }));
    const heard = rs.fn();
    const unsubscribe = options.subscribe(heard);
    await Promise.resolve();
    expect(heard).toHaveBeenCalledTimes(1);
    expect(options.getState()).toMatchObject({ items: ['start'], status: 'idle' });
    unsubscribe();
    options.reload();
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

// UI SDK's packages/core/test/async-options-min-length.test.ts (b7a82a20).
describe('createAsyncOptions minLength', () => {
  const search = (calls: string[]) => (query: string) => {
    calls.push(query);
    return new Promise<string[]>(resolve => setTimeout(() => resolve([`${query}-result`]), 50));
  };

  test('text shorter than minLength loads nothing and clears the items', async () => {
    rs.useFakeTimers();
    const calls: string[] = [];
    const options = createAsyncOptions(search(calls), { debounce: 20, minLength: 3 });
    options.setQuery('pa');
    expect(options.getState()).toMatchObject({ status: 'idle', items: [] });
    options.setQuery('par');
    expect(options.getState().status).toBe('loading');
    await rs.advanceTimersByTimeAsync(100);
    expect(options.getState().items).toEqual(['par-result']);
    options.setQuery('pa ');
    await rs.advanceTimersByTimeAsync(100);
    expect(calls).toEqual(['par']);
    expect(options.getState()).toMatchObject({ query: 'pa ', items: [], status: 'idle' });
  });

  test('going below minLength aborts a load in flight', async () => {
    rs.useFakeTimers();
    const aborted = rs.fn();
    const options = createAsyncOptions(
      (_query, { signal }) => {
        signal.addEventListener('abort', aborted);
        return new Promise<string[]>(() => undefined);
      },
      { debounce: 0, minLength: 2 },
    );
    options.setQuery('pa');
    await rs.advanceTimersByTimeAsync(10);
    options.setQuery('p');
    expect(aborted).toHaveBeenCalledTimes(1);
    expect(options.getState().status).toBe('idle');
  });

  test('an immediate load or a reload for short text loads nothing', () => {
    const calls: string[] = [];
    const options = createAsyncOptions(search(calls), { immediate: true, minLength: 1 });
    options.reload();
    expect(calls).toEqual([]);
    expect(options.getState().status).toBe('idle');
  });
});
