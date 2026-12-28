// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The toast queue: data only, no time or focus. A region runs timers for the toasts it shows.
// Zag store semantics (the DS oracle): `create` with a present id merges in place, `update` on a
// missing id creates (O7), `dismiss` closes and removes after REMOVE_DELAY.
import { overlays } from '../../behaviors/popups-and-layers/overlays';
import { isRecord, shared } from '../../kernel/narrow';

/** @stable */
export interface ToastRecord<C = unknown> {
  id: string;
  /** The lab's options object. */
  content: C;
  type: string;
  /** As resolved by the lab. Persistence is derived from `type` and `duration` at timer time, never stored. */
  duration: number;
  /** `'closed'` during the REMOVE_DELAY exit window. */
  state: 'open' | 'closed';
  /** Bumps on every update. */
  version: number;
  /** `${type}|${duration}`: a change restarts the timer. */
  timerKey: string;
}

/** @stable */
export interface ToastStore<C = unknown> {
  /** Upsert. New ids are `toast:<n>`, newest first. */
  create(input: { id?: string; type?: string; duration: number; content: C }): string;
  /**
   * Merges into a present toast, or creates it when missing and `patch` has `content` (O7). An
   * `undefined` value keeps the stored one.
   */
  update(id: string, patch: Partial<{ type: string; duration: number; content: C }>): string;
  /** Closes one toast, or every toast without an id, and removes it after REMOVE_DELAY. */
  dismiss(id?: string): void;
  /** Present and not closed. */
  isVisible(id: string): boolean;
  /** Newest first. The same array until something changes. */
  toasts: () => readonly ToastRecord<C>[];
  subscribe: (listener: () => void) => () => void;
}

/**
 * Zag `removeDelay`: how long a closed toast stays for its exit transition.
 * @stable
 */
export const REMOVE_DELAY = 200;

/**
 * Zag's duration for a type when none is given.
 * @stable
 */
export function defaultToastDuration(type: string): number {
  return type === 'success' ? 2000 : type === 'loading' ? Infinity : 5000;
}

/** @stable */
export function createToastStore<C>(): ToastStore<C> {
  let toasts: readonly ToastRecord<C>[] = [];
  let ids = 0;
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) listener();
  };

  function record(
    previous: ToastRecord<C> | undefined,
    id: string,
    type: string,
    duration: number,
    content: C,
  ) {
    return {
      id,
      content,
      type,
      duration,
      state: previous?.state ?? 'open',
      version: (previous?.version ?? 0) + 1,
      timerKey: `${type}|${duration}`,
    } satisfies ToastRecord<C>;
  }

  const store: ToastStore<C> = {
    create(input) {
      const id = input.id ?? `toast:${++ids}`;
      if (store.isVisible(id)) {
        return store.update(id, input);
      }
      // Zag removes a dismissed toast at once, so a closing record counts as absent: a fresh toast replaces it.
      toasts = [
        record(undefined, id, input.type ?? 'info', input.duration, input.content),
        ...toasts.filter(toast => toast.id !== id),
      ];
      notify();
      return id;
    },
    update(id, patch) {
      const index = toasts.findIndex(toast => toast.id === id && toast.state === 'open');
      const previous = toasts[index];
      if (!previous) {
        const { content } = patch;
        // Nothing to show without content: a missing toast is only made again from a full patch.
        if (content === undefined) return id;
        const type = patch.type ?? 'info';
        return store.create({
          id,
          type,
          duration: patch.duration ?? defaultToastDuration(type),
          content,
        });
      }
      const next = [...toasts];
      next[index] = record(
        previous,
        id,
        patch.type ?? previous.type,
        patch.duration ?? previous.duration,
        patch.content === undefined ? previous.content : patch.content,
      );
      toasts = next;
      notify();
      return id;
    },
    dismiss(id) {
      const closing = toasts.filter(
        toast => toast.state === 'open' && (id === undefined || toast.id === id),
      );
      if (!closing.length) return;
      // By identity: a toast re-created during the exit window is a new record the timeout must keep.
      const gone = new Set<ToastRecord<C>>();
      toasts = toasts.map(toast => {
        if (!closing.includes(toast)) return toast;
        const closed: ToastRecord<C> = { ...toast, state: 'closed' };
        gone.add(closed);
        return closed;
      });
      notify();
      setTimeout(() => {
        toasts = toasts.filter(toast => !gone.has(toast));
        notify();
      }, REMOVE_DELAY);
    },
    isVisible: id => toasts.some(toast => toast.id === id && toast.state === 'open'),
    toasts: () => toasts,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return store;
}

/**
 * The realm default, shared by every copy of the package. Any copy may write to it, so its
 * `content` is `unknown`: narrow it where you read it.
 * @stable
 */
export function sharedToastStore(): ToastStore {
  // One store for every copy and every content type: a reader narrows `content` itself.
  return shared('wds.toaster@1', isToastStore, () => registered(createToastStore<unknown>()));
}

// Another copy's store: the same methods.
const isToastStore = (value: unknown): value is ToastStore =>
  isRecord(value) &&
  ['create', 'update', 'dismiss', 'isVisible', 'toasts', 'subscribe'].every(
    key => typeof value[key] === 'function',
  );

// Each toast is an entry in the shared overlay registry while it is in the store (R274). A
// connected toast region is the host, so it counts as rendering it.
function registered(store: ToastStore): ToastStore {
  const mounted = new Map<string, string>();
  store.subscribe(() => {
    const toasts = store.toasts();
    const present = new Set(toasts.map(toast => toast.id));
    for (const [id, entry] of mounted) {
      if (present.has(id)) continue;
      mounted.delete(id);
      overlays.unmount(entry);
    }
    for (const toast of toasts) {
      if (!mounted.has(toast.id)) {
        mounted.set(
          toast.id,
          overlays.mount('toaster', toast, () => overlays.hasHost('toaster')),
        );
      }
    }
  });
  return store;
}
