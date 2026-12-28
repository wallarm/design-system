// Leak checks: what a component left on the page after it closed or unmounted.
import { activeLayers } from '../behaviors/popups-and-layers/layers';

/**
 * What `trackLeaks()` sees on the page now.
 * @experimental
 */
export interface LeakCounts {
  /** Listeners on the window and the document, by `<target> <type>`, like `'window keydown'`. */
  listeners: Record<string, number>;
  /** Animation frames requested, not yet run or canceled. */
  frames: number;
  /** Mutation, resize and intersection observers still observing. */
  observers: number;
  /** Open layers. */
  layers: number;
}

interface Listener {
  name: string;
  target: EventTarget;
  type: string;
  callback: EventListenerOrEventListenerObject;
  capture: boolean;
}

const captures = (options?: boolean | EventListenerOptions) =>
  typeof options === 'object' ? Boolean(options?.capture) : Boolean(options);

/**
 * Counts the listeners, frames, observers and layers code leaves on the page. Start it after the
 * fake timers, read it before and after, compare with `leaked` and call `restore`. Listeners,
 * frames and observers from before the start aren't counted.
 * @experimental
 */
export function trackLeaks(): { read(): LeakCounts; restore(): void } {
  const undo: (() => void)[] = [];
  function wrap<T extends object, K extends keyof T>(
    owner: T,
    key: K,
    make: (native: T[K]) => T[K],
  ) {
    const own = Object.hasOwn(owner, key);
    const native = owner[key];
    owner[key] = make(native);
    undo.push(() => {
      if (own) owner[key] = native;
      else delete owner[key];
    });
  }

  const listeners = new Set<Listener>();
  const targets: [string, EventTarget][] = [
    ['window', window],
    ['document', document],
  ];
  for (const [name, target] of targets) {
    const find = (type: string, callback: unknown, capture: boolean) =>
      [...listeners].find(
        entry =>
          entry.target === target &&
          entry.type === type &&
          entry.callback === callback &&
          entry.capture === capture,
      );
    wrap(target, 'addEventListener', native => (type, callback, options) => {
      const { once, signal } = typeof options === 'object' ? (options ?? {}) : {};
      const capture = captures(options);
      if (callback && !signal?.aborted && !find(type, callback, capture)) {
        const entry = { name: `${name} ${type}`, target, type, callback, capture };
        const forget = () => {
          listeners.delete(entry);
        };
        listeners.add(entry);
        signal?.addEventListener('abort', forget, { once: true });
        // Runs right before the listener itself, so one that adds itself again is counted again.
        if (once) native.call(target, type, forget, { capture, once, signal });
      }
      native.call(target, type, callback, options);
    });
    wrap(target, 'removeEventListener', native => (type, callback, options) => {
      const entry = find(type, callback, captures(options));
      if (entry) listeners.delete(entry);
      native.call(target, type, callback, options);
    });
  }

  const frames = new Set<number>();
  wrap(window, 'requestAnimationFrame', native => callback => {
    const id = native.call(window, time => {
      frames.delete(id);
      callback(time);
    });
    frames.add(id);
    return id;
  });
  wrap(window, 'cancelAnimationFrame', native => id => {
    frames.delete(id);
    native.call(window, id);
  });

  // On the prototypes, so an observer made before the start counts once it observes again.
  const observed = new Map<object, Set<Node>>();
  type Observer = Pick<MutationObserver, 'disconnect'> & {
    observe(target: Node, ...rest: never[]): void;
  };
  type Unobserving = Observer & Pick<ResizeObserver, 'unobserve'>;
  // A test DOM may lack some of them.
  const unobserving: (Unobserving | undefined)[] = [
    globalThis.ResizeObserver?.prototype,
    globalThis.IntersectionObserver?.prototype,
  ];
  const observers: (Observer | undefined)[] = [
    globalThis.MutationObserver?.prototype,
    ...unobserving,
  ];
  for (const prototype of observers) {
    if (!prototype) continue;
    wrap(
      prototype,
      'observe',
      native =>
        function (this: Observer, ...args) {
          native.apply(this, args);
          observed.set(this, (observed.get(this) ?? new Set()).add(args[0]));
        },
    );
    wrap(
      prototype,
      'disconnect',
      native =>
        function (this: Observer) {
          native.call(this);
          observed.delete(this);
        },
    );
  }
  for (const prototype of unobserving) {
    if (!prototype) continue;
    wrap(
      prototype,
      'unobserve',
      native =>
        function (this: Unobserving, target) {
          native.call(this, target);
          const targets = observed.get(this);
          targets?.delete(target);
          if (targets?.size === 0) observed.delete(this);
        },
    );
  }

  return {
    read() {
      const counts: Record<string, number> = {};
      for (const { name } of listeners) counts[name] = (counts[name] ?? 0) + 1;
      return {
        listeners: counts,
        frames: frames.size,
        observers: observed.size,
        layers: activeLayers().length,
      };
    },
    restore() {
      for (const run of undo.splice(0).reverse()) run();
    },
  };
}

/**
 * What grew between two `read()`s of `trackLeaks()`, like `['window keydown: +1']`. Empty when
 * nothing leaked.
 * @experimental
 */
export function leaked(before: LeakCounts, after: LeakCounts): string[] {
  const flat = ({ listeners, ...rest }: LeakCounts) => ({ ...listeners, ...rest });
  const was: Record<string, number> = flat(before);
  return Object.entries(flat(after)).flatMap(([name, count]) => {
    const grown = count - (was[name] ?? 0);
    return grown > 0 ? [`${name}: +${grown}`] : [];
  });
}
