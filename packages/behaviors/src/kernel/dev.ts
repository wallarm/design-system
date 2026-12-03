// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Development checks: stable `WDS-B` codes, the controlled-state checks and the `__WDS__` console
// view. Ours: one `DEV` flag instead of a `#dev` subpath; warnings print with their code and are
// never thrown. The checks are not folded out of production bundles yet: `DEV` is the result of a
// call, which a minifier keeps. They drop once C2's `#dev` import lands (phase 2).
import type { ChangeSource } from './types';

/**
 * Dev checks run only where `process.env.NODE_ENV` exists and is not `'production'`.
 * `readEnv` throws a ReferenceError in unbundled ESM without `process` (a browser); there DEV
 * is false — checks off, the safe default for production.
 */
export function isDev(readEnv: () => string | undefined): boolean {
  try {
    const env = readEnv();
    return env !== undefined && env !== 'production';
  } catch {
    return false;
  }
}

// Keep the literal `process.env.NODE_ENV`: bundlers (Rsbuild, Vite, webpack) replace only that
// expression, so a browser dev build gets DEV on and a production build DEV off (not a folded
// constant, so the checks' code still ships; see the header).
export const DEV = isDev(() => process.env.NODE_ENV);

/** A development message's stable code, like `WDS-B020`. @experimental */
export type DevCode = `WDS-B${number}`;

/**
 * Every development message's code with its one-line meaning (R260). A code is never reused for
 * another meaning. `B012` (missing required ARIA) and `B013` (missing required part) are reserved
 * for phase 2 (R260a).
 * @experimental
 */
export const DEV_CODES: Readonly<Record<DevCode, string>> = {
  'WDS-B001': 'A controlled option became undefined; the component keeps its last value.',
  'WDS-B002': 'A controlled change was asked for, and the owner never passed the new value back.',
  'WDS-B003': 'Both an option and its `default` option were passed.',
  'WDS-B004': "A change's event is not one its reason lists.",
  'WDS-B005': 'An option is ignored in the mode the component is in.',
  'WDS-B006': 'List or menu data has entries that cannot render; they are left out.',
  'WDS-B010': 'A control has no accessible name.',
  'WDS-B011': 'A label names no element.',
  'WDS-B020': 'A part was made for a slot the primitive does not have.',
  'WDS-B021': 'A slot handles an event the adapter does not know.',
  'WDS-B022': 'A consumer `id` on a part whose id other parts reference.',
  'WDS-B023': "A slot's `attrs` set an attribute the kernel owns.",
  'WDS-B024': 'A part that inherits a required prop is outside the part it inherits from.',
  'WDS-B025': 'A slot with a focusable role declares no `focus`.',
  'WDS-B026': 'A part is outside its Root or the part it belongs to.',
  'WDS-B027': '`asChild` needs a single React element child.',
  'WDS-B028': "A hand-written part sets a role other than its slot's.",
  'WDS-B030': 'A controller method was called before its component attached.',
  'WDS-B040': 'An overlay opened, and no host renders it.',
  'WDS-B041': "A popup's content renders inside a form.",
  'WDS-B050':
    'A `data-agent-*` attribute is one or two letters off an agent mark, so it does nothing.',
  'WDS-B051': "`registerTools` couldn't register a tool with the browser's WebMCP.",
  'WDS-B060': 'A shortcut is registered twice in the same scope; the newest one wins.',
};

/** A change `__WDS__.changes()` lists. @experimental */
export interface DevChange {
  component: string;
  id: string;
  key: string;
  value: unknown;
  reason: string;
  source: ChangeSource;
}

const LIMIT = 500;

// Kept per realm, like the layer stack, so two copies of the kernel on one page share one history.
// Its shape is a protocol between package copies: change it only with a new key.
const history = ((globalThis as Record<symbol, unknown>)[Symbol.for('wds.devtools.history@1')] ??= {
  changes: [],
  warnings: [],
}) as { changes: DevChange[]; warnings: string[] };

function keep<T>(list: T[], item: T) {
  list.push(item);
  if (list.length > LIMIT) list.splice(0, list.length - LIMIT);
}

// The console view: `__WDS__.changes({ component: 'menu' })` and `__WDS__.warnings()`.
if (DEV) {
  (globalThis as { __WDS__?: unknown }).__WDS__ ??= {
    changes: (filter: { component?: string } = {}) =>
      history.changes.filter(change => !filter.component || change.component === filter.component),
    warnings: () => [...history.warnings],
  };
}

/** Records an accepted change for `__WDS__.changes()`. */
export function recordChange(change: DevChange): void {
  keep(history.changes, change);
}

/** Prints `message (code)` as a development warning and records it for `__WDS__.warnings()`. */
export function devWarn(code: DevCode, message: string): void {
  const text = `${message} (${code})`;
  keep(history.warnings, text);
  // biome-ignore lint/suspicious/noConsole: the one place development warnings print
  console.warn(text);
}

/** The error a development check throws: `message (code)`. */
export function devError(code: DevCode, message: string): Error {
  return new Error(`${message} (${code})`);
}

// How many single-character edits turn `a` into `b`.
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        (row[j] as number) + 1,
        (next[j - 1] as number) + 1,
        (row[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return row[b.length] as number;
}

/** The first candidate within two edits of `name`, for a "did you mean" hint. */
export function closest(name: string, candidates: readonly string[]): string | undefined {
  return candidates.find(candidate => distance(name, candidate) <= 2);
}

const pascal = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);

/**
 * Warns once per instance and key when both `key` and `default<Key>` are passed. Ours: only the
 * "both" rule of upstream's `checkControlled`; a controlled key going undefined is `B001`.
 */
export function checkBoth(component: string, keys: readonly string[], options: object): void {
  const values = options as Record<string, unknown>;
  for (const key of keys) {
    const fallback = `default${pascal(key)}`;
    if (values[key] !== undefined && values[fallback] !== undefined) {
      devWarn(
        'WDS-B003',
        `[behaviors] ${component}: got \`${key}\` and \`${fallback}\`. Pass one.`,
      );
    }
  }
}

// What a stuck controlled change looks like: the component asked for a new value, and the owner
// never passed it back. Each key waits with the value it had when asked.
const pending = new WeakMap<
  object,
  Map<string, { timer: ReturnType<typeof setTimeout>; before: unknown }>
>();

/**
 * Warns when a controlled change was requested and the option it controls still has the old value
 * a second later, like a controlled `open` the owner never updates in `onOpenChange`. A second
 * leaves time for a navigation or a save that passes the value back once it's done.
 */
export function expectControlled(
  instance: object,
  info: { component: string; key: string; value: unknown; reason: string; source: ChangeSource },
  current: () => unknown,
): void {
  const waiting = pending.get(instance) ?? new Map();
  pending.set(instance, waiting);
  clearTimeout(waiting.get(info.key)?.timer);
  const before = current();
  const timer = setTimeout(() => {
    waiting.delete(info.key);
    if (!Object.is(current(), before) || Object.is(before, info.value)) return;
    const asked =
      info.key === 'open'
        ? info.value
          ? 'to open'
          : 'to close'
        : `for \`${info.key}\` ${JSON.stringify(info.value)}`;
    const callback = `on${pascal(info.key)}Change`;
    devWarn(
      'WDS-B002',
      `[behaviors] ${info.component}: asked ${asked} (\`${info.reason}\`, \`${info.source}\`), and \`${info.key}\` stayed ${JSON.stringify(before)}. Update it in \`${callback}\`, right away even when a save or navigation follows, or call \`details.cancel()\` there to refuse.`,
    );
  }, 1000);
  waiting.set(info.key, { timer, before });
}

/**
 * Stops waiting for each controlled value the owner passed something else for, so one that opens
 * and closes again before the check, like a palette closed by its own command, doesn't warn.
 */
export function heardControlled(instance: object, options: object): void {
  const waiting = pending.get(instance);
  if (!waiting) return;
  const values = options as Record<string, unknown>;
  for (const [key, { timer, before }] of waiting) {
    if (!Object.is(values[key], before)) {
      clearTimeout(timer);
      waiting.delete(key);
    }
  }
}

/** Stops waiting for a controlled value, like when the instance leaves the page. */
export function forgetControlled(instance: object): void {
  for (const { timer } of pending.get(instance)?.values() ?? []) clearTimeout(timer);
  pending.delete(instance);
}
