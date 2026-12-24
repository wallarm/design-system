// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// From `loadChildren` in components/tree/tree-api.ts: an AbortController per key,
// a sync result is ready at once, a sync throw or a rejection fails the key, an
// aborted result is ignored, and loaded children are cached with no invalidation.
// Unlike UI SDK, `load` returns the children (R39), a second load while one runs
// is a no-op instead of a cancel, and a failed key reloads only through `retry` (R40).
import { prop } from '../../kernel/narrow';

/** @experimental */
export type LoadStatus = 'loading' | 'error' | 'ready';

/** @experimental */
export interface LazyChildrenOptions<T> {
  load: (key: string, details: { signal: AbortSignal }) => T[] | Promise<T[]>;
  /** A status or a result changed. */
  onChange: (key: string, status: LoadStatus) => void;
}

/** @experimental */
export interface LazyChildren<T> {
  /** Starts a load unless `key` is loading, loaded or failed (R40); true when one started. */
  load(key: string): boolean;
  /** Re-runs a failed (or never asked) key. */
  retry(key: string): boolean;
  children(key: string): T[] | undefined;
  status: (key: string) => LoadStatus | undefined;
  /**
   * Aborts every running load, or only `key`'s; their results are ignored (R41) and the keys
   * forgotten, so a later `load` starts again (a tree's second expand cancels, as UI SDK's).
   */
  abort(key?: string): void;
}

const isPromise = <T>(value: T[] | Promise<T[]>): value is Promise<T[]> =>
  typeof prop(value, 'then') === 'function';

/** @experimental */
export function createLazyChildren<T>(options: LazyChildrenOptions<T>): LazyChildren<T> {
  const statuses = new Map<string, LoadStatus>();
  const results = new Map<string, T[]>();
  const loads = new Map<string, AbortController>();

  const settle = (key: string, children: T[] | undefined) => {
    if (children) results.set(key, children);
    const status = children ? 'ready' : 'error';
    statuses.set(key, status);
    options.onChange(key, status);
  };

  const start = (key: string) => {
    const controller = new AbortController();
    let result: T[] | Promise<T[]>;
    try {
      result = options.load(key, { signal: controller.signal });
    } catch {
      settle(key, undefined);
      return true;
    }
    if (!isPromise(result)) {
      settle(key, result);
      return true;
    }
    loads.set(key, controller);
    statuses.set(key, 'loading');
    options.onChange(key, 'loading');
    const done = (children: T[] | undefined) => {
      if (controller.signal.aborted) return;
      loads.delete(key);
      settle(key, children);
    };
    result.then(done, () => done(undefined));
    return true;
  };

  return {
    load: key => !statuses.has(key) && start(key),
    retry: key => {
      const status = statuses.get(key);
      return (status === undefined || status === 'error') && start(key);
    },
    children: key => results.get(key),
    status: key => statuses.get(key),
    abort: only => {
      for (const [key, controller] of loads) {
        if (only !== undefined && key !== only) continue;
        controller.abort();
        // Forgotten, so a later connect loads the key again.
        statuses.delete(key);
        loads.delete(key);
      }
    },
  };
}
