// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// What hears every instance on the page, like `@ui-sdk/core/agent` and
// `@ui-sdk/core/observe`, and how an instance joins them while its framework
// keeps it, including one kept before anything listened. Ours: kept means
// connected (`onConnect`), and the record is realm-global, so two copies of the
// kernel on one page share it.

import { DEV, recordChange } from '#dev';

import type { Instance } from './definePrimitive';
import { isRecord, shared } from './narrow';
import type {
  AgentSurface,
  ChangeDetails,
  ChangeSource,
  CommitDetails,
  PrimitiveContext,
  PropSpec,
} from './types';

/**
 * A bound element of an instance: its slot, its key (a string `value` prop, else `''`) and its
 * latest committed props.
 * @experimental
 */
export interface Part {
  slot: string;
  key: string;
  readonly props: Record<string, unknown>;
  el: HTMLElement;
}

/** What a watcher learns about an instance's definition. */
export interface WatchedDefinition {
  controlled: readonly string[];
  commits: readonly string[];
  agent?: AgentSurface<unknown, unknown>;
  schema: Readonly<Record<string, PropSpec>>;
}

/**
 * An instance as the watchers hear it, of any primitive: its `primitive` left out, whose config
 * names its own state keys.
 * @experimental
 */
export type WatchedInstance = Omit<Instance<unknown, unknown, unknown>, 'primitive'>;
type AnyInstance = WatchedInstance;

interface Watchers {
  add?: (
    instance: AnyInstance,
    parts: ReadonlyMap<string, Part>,
    definition: WatchedDefinition,
  ) => () => void;
  change?: (
    id: string,
    key: string,
    value: unknown,
    details: ChangeDetails,
    previous: unknown,
  ) => void;
  commit?: (id: string, key: string, value: unknown, details: CommitDetails) => void;
}

// One record per realm (R253). Its shape is a protocol between package copies: change it only
// with a new key.
type Realm = {
  watchers: Watchers;
  earlier: Set<WeakRef<AnyInstance>>;
  watchLater: WeakMap<AnyInstance, () => void>;
};
const realm = shared(
  'wds.watchers@1',
  (value): value is Realm =>
    isRecord(value) &&
    isRecord(value.watchers) &&
    value.earlier instanceof Set &&
    value.watchLater instanceof WeakMap,
  (): Realm => ({ watchers: {}, earlier: new Set(), watchLater: new WeakMap() }),
);

/**
 * Hears every instance as it's made and destroyed, with the keys its
 * definition controls and commits, and every change that goes through and
 * every commit, once something sets them, like `@ui-sdk/core/agent` and
 * `@ui-sdk/core/observe`. Empty otherwise, so a page that imports neither pays
 * one property read per change and per commit, and a weak reference per instance.
 */
const watchers = realm.watchers;

// Instances made in a browser before anything watched, with how to start
// watching each, so an agent created later, like one a chat panel loads on
// demand, still finds the components already on the page.
const { earlier, watchLater } = realm;

/**
 * Lets the watchers hear the instance while it's connected, and, connected before any watcher
 * exists, once one does. Returns the `onConnect` setup.
 */
function watchWhileKept(
  instance: () => AnyInstance,
  parts: ReadonlyMap<string, Part>,
  definition: WatchedDefinition,
) {
  return () => {
    const kept = instance();
    let unwatch: (() => void) | undefined;
    let waiting: WeakRef<AnyInstance> | undefined;
    const untrack = () => {
      unwatch?.();
      unwatch = undefined;
      if (waiting) {
        earlier.delete(waiting);
        watchLater.delete(kept);
      }
      waiting = undefined;
    };
    if (watchers.add) {
      unwatch = watchers.add(kept, parts, definition);
    } else if (typeof document !== 'undefined') {
      earlier.add((waiting = new WeakRef(kept)));
      // Weakly held, by the instance, so the list never keeps one alive.
      watchLater.set(kept, () => {
        unwatch = watchers.add?.(kept, parts, definition);
      });
      // Instances a framework made and threw away are never destroyed. Their refs go now and then.
      if (earlier.size % 1000 === 0) {
        for (const old of earlier) {
          if (!old.deref()) {
            earlier.delete(old);
          }
        }
      }
    }
    return untrack;
  };
}

/** Starts watching the instances made before `watchers.add` was set. */
function watchEarlier() {
  for (const ref of earlier) {
    earlier.delete(ref);
    const instance = ref.deref();
    if (instance) {
      watchLater.get(instance)?.();
    }
  }
}

/**
 * Ours: what hears a change its callback canceled, by the instance's id, with its key and source,
 * so the agent can fail and report a canceled step (R267; upstream's `watchers.cancel`). A realm
 * record of its own, `wds.cancels@1`, since the watchers' shape is frozen under its key (R289): a
 * listener of an older copy ignores the source, and one here that hears none from an older kernel
 * reads it as `'programmatic'`. Empty unless an agent runs.
 */
const cancels = shared(
  'wds.cancels@1',
  (value): value is Set<(id: string, key: string, source: ChangeSource) => void> =>
    value instanceof Set,
  () => new Set<(id: string, key: string, source: ChangeSource) => void>(),
);

/**
 * What every accepted change runs after it lands: the watchers, then the instance's own
 * `onChange` listeners. `createChange` and `reportChange` both end here.
 */
function afterChange(
  ctx: Pick<PrimitiveContext<unknown, unknown>, 'id' | 'name' | 'changed'>,
  key: string,
  value: unknown,
  details: ChangeDetails,
  previous: unknown,
) {
  if (DEV) {
    const { name: component, id } = ctx;
    recordChange({ component, id, key, value, reason: details.reason, source: details.source });
  }
  watchers.change?.(ctx.id, key, value, details, previous);
  ctx.changed?.(key, value, details);
}

// `reportChange`: a change that does not go through `createChange`, like a menu checkbox item's,
// runs the same tail.
export {
  afterChange,
  afterChange as reportChange,
  cancels,
  watchEarlier,
  watchers,
  watchWhileKept,
};
