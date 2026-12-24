// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Counts DOM calls per interaction by wrapping DOM prototypes, so shipped code stays free of
// instrumentation. Upstream injects this into a Playwright page; here it wraps jsdom's prototypes
// in the test's own realm. Counts don't depend on how fast the machine is, so they gate in rstest.

type Counts = Record<string, number>;

/** The counters `countCalls()` installed. */
export interface CallCounter {
  /** Calls counted since the last `reset()`, by name. */
  read(): Counts;
  /** Zeroes every counter, so what follows counts only the interaction. */
  reset(): void;
  /** Puts the DOM back. Call after unmounting: elements keep no stub assigned while counting. */
  restore(): void;
}

/**
 * Installs the counters. Call before `mount()`: `mount` assigns each part its own
 * `getBoundingClientRect`, which the counter catches only when it is already installed.
 */
export function countCalls(): CallCounter {
  let counts: Counts = {};
  const restores: (() => void)[] = [];
  const bump = (name: string) => {
    counts[name] = (counts[name] ?? 0) + 1;
  };

  // A method, counted whether it is the prototype's or one an element was given (`mount`'s boxes):
  // an accessor on the prototype turns `el.name = fn` into a stored stub, so its calls count too.
  const count = (target: object, name: string, counts = (_args: unknown[]) => true) => {
    const descriptor = Object.getOwnPropertyDescriptor(target, name);
    // jsdom's window functions are accessors in the test runner; read the function they hold.
    const original: unknown = descriptor?.value ?? descriptor?.get?.call(target);
    if (!descriptor || typeof original !== 'function') return;
    const native = original;
    const own = new WeakMap<object, (...args: unknown[]) => unknown>();
    function counted(this: object, ...args: unknown[]): unknown {
      if (counts(args)) bump(name);
      return ((this && own.get(this)) ?? native).apply(this, args);
    }
    Object.defineProperty(target, name, {
      configurable: true,
      get: () => counted,
      set(this: object, fn: (...args: unknown[]) => unknown) {
        own.set(this, fn);
      },
    });
    restores.push(() => Object.defineProperty(target, name, descriptor));
  };

  const countGetter = (target: object, name: string) => {
    const descriptor = Object.getOwnPropertyDescriptor(target, name);
    // oxlint-disable-next-line typescript/unbound-method -- a getter, called on its own receiver with `call`
    const get = descriptor?.get;
    if (!descriptor || !get) return;
    Object.defineProperty(target, name, {
      configurable: true,
      get(this: object) {
        bump(name);
        return get.call(this);
      },
    });
    restores.push(() => Object.defineProperty(target, name, descriptor));
  };

  // Ordering calls: the sort a collection does on each key.
  count(Node.prototype, 'compareDocumentPosition');
  // Steps of a walk that puts a long list in order, which costs as much as the sort it replaces.
  count(TreeWalker.prototype, 'nextNode');
  // Reading back one attribute per written one shows how many parts a store change reached.
  count(Element.prototype, 'getAttribute');
  // Layout reads. Positioning reads the trigger's and the popup's boxes on every update.
  count(Element.prototype, 'getBoundingClientRect');
  // Style reads. Positioning reads two per update (direction, z-index): its wakeups.
  count(window, 'getComputedStyle');
  // Frames asked for. Each keeps the page drawing frames, so the next key waits for its frame.
  // Ours: not the testing kit's own `settle()` frames, whose callback is a promise's native
  // `resolve`. Upstream reads its counts before the frames it waits for.
  count(window, 'requestAnimationFrame', ([callback]) => !/\[native code\]/.test(String(callback)));
  countGetter(HTMLElement.prototype, 'offsetWidth');
  countGetter(HTMLElement.prototype, 'offsetHeight');
  // Browsers find a control's labels by walking the whole document, so reading `labels` for every
  // control makes mounting many of them quadratic.
  for (const target of [
    HTMLInputElement.prototype,
    HTMLButtonElement.prototype,
    HTMLSelectElement.prototype,
    HTMLTextAreaElement.prototype,
  ]) {
    countGetter(target, 'labels');
  }

  return {
    read: () => ({ ...counts }),
    reset: () => {
      counts = {};
    },
    restore: () => {
      for (const restore of restores.splice(0).reverse()) restore();
    },
  };
}

// Item counts the gates run at. Set PERF_SIZES=10,500 to measure more for a report. The bound is
// the same at every size, so work that grows with the item count fails at the larger one. Upstream
// runs 10 and 500 in a browser; jsdom mounts 500 parts too slowly for the suite, so 10 and 100.
export const sizes = (process.env.PERF_SIZES ?? '10,100').split(',').map(Number);

/** Prints a gate's counts when PERF_REPORT is set. */
export function report(name: string, n: number, counts: Counts) {
  // oxlint-disable-next-line eslint/no-console -- the report PERF_REPORT asks for
  if (process.env.PERF_REPORT) console.log(`[perf] ${name} n=${n} ${JSON.stringify(counts)}`);
}

/**
 * A bound on one count: a number, the same at every size, or `{ base, perItem, perPair }` for work
 * known to grow with the item count (`perPair` with its square), which the budget names as a gap.
 */
export type Bound = number | { base?: number; perItem?: number; perPair?: number };

/** The counts of `result` over `budget`'s bounds at `n` items, as `name: got > most`. */
export function overBudget(result: Counts, budget: Record<string, Bound>, n: number): string[] {
  return Object.entries(budget).flatMap(([name, bound]) => {
    const most =
      typeof bound === 'number'
        ? bound
        : (bound.base ?? 0) + (bound.perItem ?? 0) * n + (bound.perPair ?? 0) * n * n;
    const got = result[name] ?? 0;
    return got > most ? [`${name}: ${got} > ${most}`] : [];
  });
}
