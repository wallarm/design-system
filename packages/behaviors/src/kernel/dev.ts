// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Development checks: stable `WDS-B` codes, the controlled-state checks and the `__WDS__` console
// view. Sources import it as `#dev`, a conditional subpath import (`package.json` `imports`): the
// `development` condition resolves this file, every other build resolves `devStub.ts`, so a
// production bundle ships none of it (C2, from 64223f12). Ours: `DEV` still reads
// `process.env.NODE_ENV`, so a development-condition build run in production keeps the checks
// off; warnings print with their code and are never thrown.
import type { DevCode } from './devCodes';
import { lateValueWait } from './draft';
import { isRecord, prop, shared } from './narrow';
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
// expression, so a browser dev build gets DEV on and a production build DEV off.
export const DEV = isDev(() => process.env.NODE_ENV);

export { DEV_CODES, type DevCode } from './devCodes';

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
type History = { changes: DevChange[]; warnings: string[]; shortcuts?: () => unknown[] };
const history = shared(
  'wds.devtools.history@1',
  (value): value is History =>
    isRecord(value) && Array.isArray(value.changes) && Array.isArray(value.warnings),
  (): History => ({ changes: [], warnings: [] }),
);

// The layer stack's record (`behaviors/layers.ts`), read here so the kernel imports no behavior.
type Layer = { owner?: string; index(): number };
const isLayer = (layer: unknown): layer is Layer => {
  const owner = prop(layer, 'owner');
  return (
    typeof prop(layer, 'index') === 'function' && (owner === undefined || typeof owner === 'string')
  );
};
const layers = (): Layer[] => {
  const list = prop(prop(globalThis, Symbol.for('wds.layers@1')), 'layers');
  return Array.isArray(list) ? list.filter(isLayer) : [];
};

function keep<T>(list: T[], item: T) {
  list.push(item);
  if (list.length > LIMIT) list.splice(0, list.length - LIMIT);
}

// The console view: `__WDS__.changes({ component: 'menu' })`, `layers()`, `shortcuts()` and
// `warnings()`.
declare global {
  /** The development console view (`__WDS__.changes()`), set by the first copy that loads. */
  var __WDS__: unknown;
}

if (DEV) {
  globalThis.__WDS__ ??= {
    changes: (filter: { component?: string } = {}) =>
      history.changes.filter(change => !filter.component || change.component === filter.component),
    layers: () => layers().map(layer => ({ owner: layer.owner, index: layer.index() })),
    shortcuts: () => history.shortcuts?.() ?? [],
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

/** Lets `__WDS__.shortcuts()` list the shared shortcut manager's shortcuts. */
export function exposeShortcuts(list: () => unknown[]): void {
  history.shortcuts = list;
}

/** The error a development check throws: `message (code)`. */
export function devError(code: DevCode, message: string): Error {
  return new Error(`${message} (${code})`);
}

// Callbacks already warned that `details.event.preventDefault()` didn't stop their change.
const preventedOnce = new Set<string>();

/**
 * `details.event.preventDefault()` stops the browser's default, like a link navigating, and the
 * change still happens, so this says so once per callback.
 */
export function checkPrevented(
  name: string,
  prevented: boolean,
  details: { event?: Event; canceled: boolean },
  from: string,
): void {
  if (prevented || !details.event?.defaultPrevented || details.canceled) return;
  const key = `${from}:${name}`;
  if (preventedOnce.has(key)) return;
  preventedOnce.add(key);
  devWarn(
    'WDS-B008',
    `[behaviors] ${from}: \`details.event.preventDefault()\` in \`${name}\` stopped the browser's default, not the change. Call \`details.cancel()\` to stop the change.`,
  );
}

const focusesOnItsOwn =
  'button, input, select, textarea, a[href], summary, iframe, [contenteditable]:not([contenteditable="false"])';

// Ours: the timer as the module loaded, so a test's fake timers never hold the check back, and each
// element is checked once, so a ref that detaches and attaches again (StrictMode) warns once.
const later = globalThis.setTimeout;
const focusChecked = new WeakSet<Element>();

/**
 * Checks a bound element can take focus the way its slot says, a task later, once the adapter has
 * written its attributes.
 */
export function checkFocus(focus: unknown, slot: string, el: HTMLElement, from: string): void {
  if (typeof focus !== 'string') return;
  later(() => {
    // A part that isn't meant to take focus now, like an option of a disabled list, has no tabindex on purpose.
    if (
      !el.isConnected ||
      focusChecked.has(el) ||
      el.closest('[aria-disabled="true"], [disabled], [inert], [hidden]')
    ) {
      return;
    }
    focusChecked.add(el);
    const tag = `<${el.localName}>`;
    const part = `[behaviors] ${from}: the "${slot}" part's focus is "${focus}", but`;
    // Ours: "native" accepts a tabindex too. The adapter presses a host that isn't a control itself,
    // so an `asChild` element given one works.
    const focusable = el.matches(focusesOnItsOwn) || el.hasAttribute('tabindex');
    if (focus === 'native' && !focusable) {
      devWarn(
        'WDS-B029',
        `${part} a ${tag} doesn't take focus on its own. Render a native control, or use "roving" or "tab-stop" with a tabindex.`,
      );
    } else if ((focus === 'roving' || focus === 'tab-stop') && !focusable) {
      devWarn('WDS-B029', `${part} its ${tag} has no tabindex, so it can't take focus.`);
    } else if (focus === 'active-descendant' && !el.id) {
      devWarn('WDS-B029', `${part} it has no id for \`aria-activedescendant\` to point at.`);
    }
  });
}

const pascal = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);

/**
 * Warns once per instance and key when both `key` and `default<Key>` are passed. Ours: only the
 * "both" rule of upstream's `checkControlled`; a controlled key going undefined is `B001`.
 */
export function checkBoth(component: string, keys: readonly string[], options: unknown): void {
  for (const key of keys) {
    const fallback = `default${pascal(key)}`;
    if (prop(options, key) !== undefined && prop(options, fallback) !== undefined) {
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
  }, lateValueWait);
  waiting.set(info.key, { timer, before });
}

/**
 * Stops waiting for each controlled value the owner passed something else for, so one that opens
 * and closes again before the check, like a palette closed by its own command, doesn't warn.
 */
export function heardControlled(instance: object, options: unknown): void {
  const waiting = pending.get(instance);
  if (!waiting) return;
  for (const [key, { timer, before }] of waiting) {
    if (!Object.is(prop(options, key), before)) {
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
