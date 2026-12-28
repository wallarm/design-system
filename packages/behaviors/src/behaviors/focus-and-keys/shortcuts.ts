// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Keyboard shortcuts for a whole app, scoped to the layers that are open: one key listener, one
// set per page even when two copies of the package load. A modal dialog pauses the page's
// shortcuts and keeps its own. From `foundation/shortcuts/{create-shortcuts,shortcut-order,
// shortcuts}.ts` and `bindPartShortcut` of `shortcut-slot.ts`. Seams: a layer's order is its
// `index() + 1` (the page is 0), modal and Escape come from `layerFlags`, a duplicate warns
// `WDS-B060`, and `owner` names who registered a shortcut. Ours: key sequences (`"g then d"`).
// Fixes from c0159a7b: c615d15f (one key listener per document, like an iframe's).
import { DEV, devWarn, exposeShortcuts } from '#dev';

import { isComposing } from '../../kernel/events';
import { isRecord, shared } from '../../kernel/narrow';
import type { Store } from '../../kernel/types';
import {
  activeLayers,
  escapeLayerOf,
  type Layer,
  layerFlags,
  layerOf,
  persistentLayers,
} from '../popups-and-layers/layers';
import {
  adoptPlatform,
  ariaKeyshortcuts,
  formatShortcut,
  hasCommandModifier,
  isApple,
  matchedShortcut,
} from './shortcut';

/**
 * Runs when a shortcut's keys are pressed. The key press is already marked handled.
 * @experimental
 */
export type ShortcutHandler = (event: KeyboardEvent) => void;

/**
 * Where and when a registered shortcut runs.
 * @experimental
 */
export type ShortcutOptions = {
  /**
   * A named scope, like `"editor"`. The shortcut runs only while `setScope(name, true)` is in effect.
   * @defaultValue undefined, so it runs in every scope
   */
  scope?: string;
  /**
   * An element inside a popup, or a function that returns one. The shortcut belongs to that popup:
   * it runs only while the popup is open, and keeps running while a modal is open above the page.
   * An element on the page makes it a page shortcut, which a modal pauses. An element in a
   * persistent layer, like a toast region, keeps it running over every modal. The shortcut hears
   * key presses in that element's document, like an iframe's, as it is when the shortcut is
   * registered.
   * @defaultValue undefined, a page shortcut
   */
  layer?: Element | (() => Element | null | undefined);
  /**
   * Whether it runs while focus is in a text field: `true` always, `false` never, and
   * `"modifier"` only when the keys hold Command, Control or Option.
   * @defaultValue "modifier"
   */
  allowInInput?: boolean | 'modifier';
  /**
   * Whether it runs again while the keys are held down, like `j` moving through a list.
   * @defaultValue false, so it runs once per press
   */
  repeat?: boolean;
  /** Checked each time the keys are pressed, and by `list()`. The shortcut runs only while it returns true. */
  when?: () => boolean;
  /** What the shortcut does, for a help screen that lists them. */
  description?: string;
  /** Who registered it, like a test id, for `list()`. */
  owner?: string;
};

/**
 * A registered shortcut, as `list()` describes it for a help screen.
 * @experimental
 */
export type ShortcutInfo = {
  /** The keys it was registered with, like `"mod+k"`. */
  keys: string;
  /** The keys formatted for this platform: `⌘K` on Apple platforms and `Ctrl+K` elsewhere. */
  hint: string;
  /** The keys as `aria-keyshortcuts` names them, like `"Meta+K"`. */
  ariaKeyshortcuts: string;
  /** What it does, from `description`. */
  description?: string;
  /** Its named scope, from `scope`. */
  scope?: string;
  /** Who registered it, from `owner`. */
  owner?: string;
};

/**
 * Keys like `"mod+k"`, or a function read on every key press, for keys that change. Nothing turns
 * it off. Several shortcuts for one action go in one string with a space between, like
 * `"mod+shift+z mod+y"`; hints show the first. Keys pressed one after another are a sequence:
 * `"g then d"` runs on G, then D within a second; each step's press is marked handled,
 * and another key starts over (ours, not in UI SDK).
 * @experimental
 */
export type ShortcutKeys = string | (() => string | null | undefined);

/**
 * A set of keyboard shortcuts, like the shared `shortcuts`.
 * @experimental
 */
export interface Shortcuts {
  /**
   * Registers a shortcut, like `register("mod+k", openSearch)`. Keys are `+`-separated: `mod` is
   * Command on Apple platforms and Control elsewhere. Returns a function that unregisters it.
   */
  register(keys: ShortcutKeys, handler: ShortcutHandler, options?: ShortcutOptions): () => void;
  /** The shortcuts that would run now, oldest first, formatted for this platform. */
  list(): ShortcutInfo[];
  /** Turns a named scope on or off. Shortcuts registered with that `scope` run only while it's on. */
  setScope(name: string, active: boolean): void;
  /** Whether a named scope is on. */
  isScopeActive(name: string): boolean;
  /** Unregisters every shortcut and stops listening. */
  destroy(): void;
}

type Entry = {
  keys: ShortcutKeys;
  handler: ShortcutHandler;
  options: ShortcutOptions;
  id: number;
  doc?: Document;
  // How far each of its sequences got, and when its last step was pressed.
  progress?: { step: number; at: number }[];
};

// How long a key sequence waits for its next key, in milliseconds (the DS NavRail's).
const SEQUENCE_TIMEOUT = 1000;

// "g then d mod+k" is the sequence [g, d] and the single shortcut "mod+k".
function splitKeys(keys: string) {
  const sequences: string[][] = [];
  const singles: string[] = [];
  const tokens = keys.trim().split(/\s+/);
  let at = 0;
  while (at < tokens.length) {
    const steps = [tokens[at] ?? ''];
    at++;
    for (let next = tokens[at + 1]; tokens[at] === 'then' && next !== undefined;) {
      steps.push(next);
      at += 2;
      next = tokens[at + 1];
    }
    if (steps.length > 1) sequences.push(steps);
    else singles.push(...steps);
  }
  return { sequences, singles: singles.join(' ') };
}
const splits = new Map<string, ReturnType<typeof splitKeys>>();
const split = (keys: string) => {
  let found = splits.get(keys);
  if (!found) splits.set(keys, (found = splitKeys(keys)));
  return found;
};

const rawKeysOf = (entry: Entry) =>
  (typeof entry.keys === 'function' ? entry.keys() : entry.keys) || undefined;
// The keys a single press matches, without the sequences.
const keysOf = (entry: Entry) => {
  const keys = rawKeysOf(entry);
  return keys && (keys.includes(' then ') ? split(keys).singles || undefined : keys);
};

const orderOf = (layer: Layer) => layer.index() + 1;

// A shortcut hears the keys of its layer element's document, like a trigger's
// in an iframe, whose keys never reach the page's document.
const documentOf = (layer: ShortcutOptions['layer']) =>
  (typeof layer === 'function' ? layer() : layer)?.ownerDocument ?? document;

// Whether a key press happened in the document the shortcut listens to.
const hears = (entry: Entry, event: KeyboardEvent) => {
  const target: Partial<Node> | null = event.target;
  const from = target?.ownerDocument ?? target;
  return !from || !entry.doc || entry.doc === from;
};

/**
 * Where a shortcut stands among the open layers: the order of the layer it belongs to, 0 for the
 * page, or null when it belongs to an element that left the page. One in a persistent layer, like
 * a toast region, stands above every layer, so no modal pauses it.
 */
export function shortcutOrder(
  layer: ShortcutOptions['layer'],
  find: (el: Element) => { order?: number } | undefined,
  persistent: (el: Element) => boolean = () => false,
  inPopup: (el: Element) => boolean = () => false,
): number | null {
  if (!layer) return 0;
  const el = typeof layer === 'function' ? layer() : layer;
  if (!el || !el.isConnected) return null;
  if (persistent(el)) return Number.POSITIVE_INFINITY;
  const open = find(el);
  if (open) return open.order ?? 0;
  return inPopup(el) ? null : 0;
}

/**
 * Whether a shortcut at `order` may run while the topmost blocking layer, like a modal dialog,
 * opened at `blocking`. Shortcuts of that layer and of layers opened after it run.
 */
export function isShortcutAllowed(order: number | null, blocking: number | undefined): boolean {
  if (order === null) return false;
  return blocking === undefined || order >= blocking;
}

/** Whether a key press happened while typing text, where letters are text. */
export function isTypingIn(target: EventTarget | null | undefined): boolean {
  if (!target) return false;
  // Read by its fields, so an element of another frame counts.
  const el: Partial<HTMLInputElement> = target;
  if (!el.tagName) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName !== 'INPUT') return false;
  return !/^(button|checkbox|radio|submit|reset|range|color|file|image)$/.test(el.type ?? '');
}

// Whether a key press activates the focused control itself, like Enter on a button or Space on a
// checkbox (UI SDK 9d8eb4d8).
function activatesControl(target: EventTarget | null | undefined, key: string) {
  if ((key !== 'Enter' && key !== ' ') || !target) return false;
  const el: Partial<HTMLInputElement> = target;
  if (!el.tagName) return false;
  if (el.tagName === 'BUTTON' || el.tagName === 'SUMMARY') return true;
  if (el.tagName === 'A' || el.tagName === 'AREA') {
    return key === 'Enter' && el.hasAttribute?.('href') === true;
  }
  if (el.tagName !== 'INPUT') return false;
  const type = el.type ?? '';
  return (
    /^(button|submit|reset|image|file|color)$/.test(type) ||
    (key === ' ' && /^(checkbox|radio)$/.test(type))
  );
}

const findLayer = (el: Element) => {
  const layer = layerOf(el);
  return layer && { order: orderOf(layer) };
};
const inPersistentLayer = (el: Element) => persistentLayers().some(p => p.contains(el));

// Escape closes the topmost layer first, like an open tooltip, even when the
// layers started listening after the shortcuts did.
function escapesLayerAbove(order: number, doc?: Document) {
  const top = escapeLayerOf(doc);
  return !!top && layerFlags(top).takesEscape && orderOf(top) > order;
}

function topBlocking() {
  let blocking: number | undefined;
  for (const layer of activeLayers()) {
    if (!layerFlags(layer).modal) continue;
    const order = orderOf(layer);
    if (blocking === undefined || order > blocking) blocking = order;
  }
  return blocking;
}

// The same keys on every platform, to tell conflicting registrations apart.
function normalize(keys: string) {
  return ariaKeyshortcuts(keys, true)
    .split(' ')
    .map(one => one.split('+').sort().join('+'));
}

// Each set's matching, for the primitives, kept off the public `Shortcuts`.
const claimants = new WeakMap<Shortcuts, (event: KeyboardEvent) => boolean>();

/**
 * Creates a set of keyboard shortcuts with one key listener per document, which starts with that
 * document's first registration and stops after its last. The page has one set, the shared
 * `shortcuts`, which components and apps register into.
 * @experimental
 */
export function createShortcuts(): Shortcuts {
  const entries: Entry[] = [];
  const scopes = new Set<string>();
  let next = 0;
  const listening = new Map<Document, () => void>();

  // A shortcut's place among the layers, if it may run at all right now.
  function runnable(entry: Entry, blocking: number | undefined) {
    const { scope, when, layer } = entry.options;
    if (scope !== undefined && !scopes.has(scope)) return null;
    if (when && !when()) return null;
    // ponytail: no `inPopup` check (UI SDK's closed-popup-still-in-the-page case); closed lab
    // contents unmount. Pass one once a primitive keeps closed content mounted (keepMounted, R257a).
    const order = shortcutOrder(layer, findLayer, inPersistentLayer);
    return isShortcutAllowed(order, blocking) ? order : null;
  }

  // The shortcut this key press runs, if any.
  function shortcutFor(event: KeyboardEvent) {
    if (event.defaultPrevented || isComposing(event)) return;
    // Read only once some keys match, so typing that matches nothing allocates nothing.
    let context: { typing: boolean; activates: boolean; blocking: number | undefined } | undefined;
    let best: { entry: Entry; order: number } | undefined;
    const apple = isApple();
    for (const entry of entries) {
      if (!hears(entry, event)) continue;
      const keys = keysOf(entry);
      const matched = keys && matchedShortcut(event, keys, apple);
      if (!matched) continue;
      context ??= {
        typing: isTypingIn(event.composedPath()[0]),
        activates: activatesControl(event.composedPath()[0], event.key),
        blocking: topBlocking(),
      };
      const allow = entry.options.allowInInput ?? 'modifier';
      if (context.typing && !(allow === 'modifier' ? hasCommandModifier(matched) : allow)) continue;
      if (context.activates && !hasCommandModifier(matched)) continue;
      const order = runnable(entry, context.blocking);
      if (order === null) continue;
      // The topmost layer's shortcut wins, then the newest registration.
      if (!best || order > best.order || (order === best.order && entry.id > best.entry.id)) {
        best = { entry, order };
      }
    }
    if (
      !best ||
      (event.repeat && !best.entry.options.repeat) ||
      (event.key === 'Escape' && escapesLayerAbove(best.order, best.entry.doc))
    ) {
      return;
    }
    return best.entry;
  }

  // Moves every runnable sequence on by this press, or back to its start; the first one it
  // completes runs. True when the press was a step of one.
  function sequenceFor(event: KeyboardEvent) {
    if (event.defaultPrevented || event.repeat || isComposing(event)) return {};
    const apple = isApple();
    const now = Date.now();
    let context: { typing: boolean; blocking: number | undefined } | undefined;
    let done: Entry | undefined;
    let stepped = false;
    for (const entry of entries) {
      const keys = rawKeysOf(entry);
      if (!keys?.includes(' then ') || !hears(entry, event)) continue;
      const { sequences } = split(keys);
      context ??= { typing: isTypingIn(event.composedPath()[0]), blocking: topBlocking() };
      const allow = entry.options.allowInInput ?? 'modifier';
      const live = runnable(entry, context.blocking) !== null;
      entry.progress = sequences.map((steps, i) => {
        const was = entry.progress?.[i];
        const step = was && now - was.at <= SEQUENCE_TIMEOUT ? was.step : 0;
        const matched = live && matchedShortcut(event, steps[step] ?? '', apple);
        if (
          !matched ||
          (context?.typing && !(allow === 'modifier' ? hasCommandModifier(matched) : allow))
        ) {
          return { step: 0, at: now };
        }
        stepped = true;
        if (step + 1 < steps.length) return { step: step + 1, at: now };
        done ??= entry;
        return { step: 0, at: now };
      });
    }
    return { done, stepped };
  }

  function onKeydown(event: KeyboardEvent) {
    const { done, stepped } = sequenceFor(event);
    if (stepped) event.preventDefault();
    if (done) {
      done.handler(event);
      return;
    }
    const entry = shortcutFor(event);
    if (entry) {
      event.preventDefault();
      entry.handler(event);
    }
  }

  function listen(doc: Document | undefined) {
    if (!doc || listening.has(doc)) return;
    // `__WDS__.shortcuts()` lists the shared ones in development. Ours: from here, not as the module
    // loads, which may have no side effects (R324).
    if (DEV) exposeShortcuts(() => shortcuts.list());
    doc.addEventListener('keydown', onKeydown);
    listening.set(doc, () => doc.removeEventListener('keydown', onKeydown));
  }

  const set: Shortcuts = {
    register(keys, handler, options = {}) {
      // Development builds only, so production skips the scan.
      const taken =
        DEV && typeof keys === 'string' && !keys.includes(' then ') && !options.when
          ? normalize(keys).find(key =>
              entries.some(
                entry =>
                  typeof entry.keys === 'string' &&
                  normalize(entry.keys).includes(key) &&
                  entry.options.scope === options.scope &&
                  entry.options.layer === options.layer &&
                  !entry.options.when,
              ),
            )
          : undefined;
      if (taken && typeof keys === 'string') {
        devWarn(
          'WDS-B060',
          `The shortcut "${keys}" is registered twice in the same scope. The newest one wins.`,
        );
      }
      const doc = typeof document === 'undefined' ? undefined : documentOf(options.layer);
      const entry = { keys, handler, options, id: next++, doc };
      entries.push(entry);
      listen(doc);
      return () => {
        const index = entries.indexOf(entry);
        if (index !== -1) entries.splice(index, 1);
        if (doc && !entries.some(other => other.doc === doc)) {
          listening.get(doc)?.();
          listening.delete(doc);
        }
      };
    },
    list() {
      const blocking = typeof document === 'undefined' ? undefined : topBlocking();
      const apple = isApple();
      return entries.flatMap(entry => {
        const keys = rawKeysOf(entry);
        if (!keys || runnable(entry, blocking) === null) return [];
        const { description, scope, owner } = entry.options;
        const { sequences, singles } = keys.includes(' then ')
          ? split(keys)
          : { sequences: [], singles: keys };
        return [
          {
            keys,
            // A sequence's hint names each key, like `G then D`; aria-keyshortcuts has no sequences.
            hint: singles
              ? formatShortcut(singles, apple)
              : (sequences[0] ?? []).map(step => formatShortcut(step, apple)).join(' then '),
            ariaKeyshortcuts: singles ? ariaKeyshortcuts(singles, apple) : '',
            description,
            scope,
            owner,
          },
        ];
      });
    },
    setScope(name, active) {
      if (active) scopes.add(name);
      else scopes.delete(name);
    },
    isScopeActive: name => scopes.has(name),
    destroy() {
      entries.length = 0;
      scopes.clear();
      for (const stop of listening.values()) stop();
      listening.clear();
    },
  };
  claimants.set(set, event => !!shortcutFor(event));
  return set;
}

/**
 * Whether a shortcut in `set` would run for this key press, like a modified Enter a list's field
 * leaves to the app's shortcuts. A set from another copy of the package answers `false`.
 * @experimental
 */
export const runsShortcut = (set: Shortcuts, event: KeyboardEvent): boolean =>
  claimants.get(set)?.(event) ?? false;

// The record is the protocol between package copies: change its shape only with a new key.
/**
 * The shared shortcuts every component registers into. One per page, even when two copies of the
 * package load. It listens only once something registers.
 * @experimental
 */
export const shortcuts: Shortcuts = shared(
  'wds.shortcuts@1',
  (value): value is Shortcuts =>
    isRecord(value) &&
    ['register', 'list', 'setScope', 'isScopeActive', 'destroy'].every(
      name => typeof value[name] === 'function',
    ),
  createShortcuts,
);

/**
 * Registers a shortcut in the shared `shortcuts`, like `registerShortcut("mod+k", open)`.
 * Returns a function that unregisters it.
 * @experimental
 */
export function registerShortcut(
  keys: ShortcutKeys,
  handler: ShortcutHandler,
  options?: ShortcutOptions,
): () => void {
  return shortcuts.register(keys, handler, options);
}

// The `onProps` seam (R304): `bindSlotShortcut` (from a slot's `bind`) keeps its updater here, and
// the slot's `update(el)`, which runs after every commit, calls `partPropsChanged(el)`.
// ponytail: one updater per element; two shortcut slots on one element (asChild) would need a Set,
// but two overlay triggers on one element already fail WDS-B022 (both set an id).
const propsListeners = new WeakMap<HTMLElement, () => void>();

export const partPropsChanged = (el: HTMLElement): void => propsListeners.get(el)?.();

// A part's `shortcut` prop: runs `run` on its keys while the part is bound, in the layer `el` is in
// (a trigger's page, an item's menu), and adopts the client's platform into `state.apple`. A
// disabled part ignores its keys, as a disabled button ignores clicks (upstream's `if (props.disabled)`).
export function bindSlotShortcut(
  el: HTMLElement,
  ctx: { readonly props: { shortcut?: string }; store: Store<{ apple: boolean }> },
  run: ShortcutHandler,
): () => void {
  const onProps = (listener: () => void) => {
    propsListeners.set(el, listener);
    return () => {
      if (propsListeners.get(el) === listener) propsListeners.delete(el);
    };
  };
  const guarded: ShortcutHandler = event => {
    if (el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true') return;
    run(event);
  };
  return bindPartShortcut(() => ctx.props.shortcut, guarded, { layer: el }, onProps, ctx.store);
}

// A part's `aria-keyshortcuts` for its `shortcut` prop on this platform.
export const shortcutAttr = (shortcut: string | undefined, apple: boolean): string | undefined =>
  shortcut ? ariaKeyshortcuts(shortcut, apple) : undefined;

// Registers the shortcut a part's props name while they name one, and again whenever they change
// it (`onProps` from the part's `bind`). A page of triggers without shortcuts then costs a key
// press nothing.
export function bindPartShortcut(
  keys: () => string | null | undefined,
  handler: ShortcutHandler,
  options: ShortcutOptions,
  onProps: (listener: () => void) => () => void,
  store?: Store<{ apple: boolean }>,
): () => void {
  let current: string | undefined;
  let off: (() => void) | undefined;
  const update = () => {
    const next = keys() || undefined;
    if (next === current) return;
    off?.();
    current = next;
    if (next) {
      if (store) adoptPlatform(store);
      off = shortcuts.register(next, handler, options);
    } else {
      off = undefined;
    }
  };
  update();
  const unwatch = onProps(update);
  return () => {
    unwatch();
    off?.();
  };
}
