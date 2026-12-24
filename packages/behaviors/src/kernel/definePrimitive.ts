// Defines a primitive: its state, options, api and slots, as one config the adapters render;
// an instance holds the store, the parts and the change events.

import { checkBoth, DEV, devWarn, forgetControlled, heardControlled } from '#dev';

import { connectController } from './controller';
import { isRecord, prop } from './narrow';
import { currentCause, withCause } from './source';
import { createStore } from './store';
import type {
  AgentSurface,
  ChangeDetails,
  ChangeSource,
  OptionSchema,
  PrimitiveContext,
  PropSpec,
  SlotDefinition,
  SlotProps,
  Store,
} from './types';
import { type Part, watchWhileKept } from './watchers';

/** @stable */
export interface PrimitiveConfig<O, S, A, Slots> {
  name: string;
  state(options: O): S;
  /** What options impose on state at render; `stored` lets it hand back an equal stored value. */
  sync?(options: O, stored: S): Partial<S>;
  /** State keys a parent may own. Defaults to `open`, `value` and `checked`, those the state has. */
  controlled?: (keyof S & string)[];
  /**
   * Whether a part of it is a native form field, like an input's, which a form reset returns to
   * its default, so `value` or `checked` may come with its default without a development warning.
   * @experimental
   */
  formField?: boolean;
  /**
   * Options by name with their kinds (`orientation: 'string'`, `onValueCommit: 'callback'`), and
   * the controlled state keys with theirs (`checked: 'boolean'`). Adapters keep the options that
   * are not controlled keys off the DOM (`default<Key>`/`on<Key>Change` are filtered anyway).
   * @experimental
   */
  options?: OptionSchema<O, S>;
  /** State keys whose changes end in a commit (`on<Key>Commit`). @experimental */
  commits?: (keyof S & string)[];
  /** What an agent may read and do with it. @experimental */
  agent?: AgentSurface<S, A>;
  api(ctx: PrimitiveContext<O, S>): A;
  slots: Slots;
}

/** @stable */
export interface Instance<O, S, A> {
  id: string;
  /** The primitive's `name`. @experimental */
  name: string;
  /** The primitive it was created from. @experimental */
  primitive: Primitive<O, S, A, AnySlots<S, A>>;
  store: Store<S>;
  api: A;
  /** Its bound parts, by `${slot}:${key}` (the key a string `value` prop, else `''`). @experimental */
  parts: Map<string, Part>;
  /** Its current options. @experimental */
  options(): O;
  setOptions(options: O): void;
  /** Runs the `onConnect` setups; a no-op while connected. */
  connect(): void;
  /** Runs their cleanups; `connect` sets them up again. */
  disconnect(): void;
}

/** @stable */
export interface Primitive<O, S, A, Slots> {
  name: string;
  /**
   * The schema's keys that are not controlled state keys, plus the kernel's own (`ids`,
   * `controller`): option props adapters keep off the DOM.
   */
  options: readonly string[];
  /** `config.options`: every option and controlled state key with its kind. @experimental */
  schema: Readonly<Record<string, PropSpec>>;
  config: PrimitiveConfig<O, S, A, Slots>;
  create(options: O, id: string): Instance<O, S, A>;
}

/**
 * The slots of any primitive: each slot's definition by name, its input props untyped.
 * @experimental
 */
export type AnySlots<S, A> = Readonly<Record<string, SlotDefinition<S, A>>>;

/**
 * Each slot's definition, typed by its declared input props (`P[K]`, `unknown` when untyped).
 * @stable
 */
export type SlotsOf<S, A, P> = { [K in keyof P]: SlotDefinition<S, A, unknown, P[K]> };

/**
 * Declares a slot's input props: `props: slotProps<{ value: string; disabled?: boolean }>({ value:
 * true, disabled: true })`. The record must list every key, so the runtime list matches the type.
 * @stable
 */
/*! @__NO_SIDE_EFFECTS__ */ export function slotProps<P extends object>(
  keys: Record<keyof P & string, true | PropSpec>,
): SlotProps<P> {
  const specs = Object.entries(keys).filter(
    (entry): entry is [string, PropSpec] => entry[1] !== true,
  );
  const names = Object.keys(keys);
  return specs.length ? Object.assign(names, { specs: Object.fromEntries(specs) }) : names;
}

// `Slots` is not a type parameter here: one whose constraint mentions `A` stops TS from inferring
// `A` (from `api`) into slot callbacks. `P` (each slot's input props) is inferred from the slots
// through a mapped type instead. Cost: each slot's `Pub` type is `unknown`.
/** @stable */
/*! @__NO_SIDE_EFFECTS__ */ export function definePrimitive<
  O,
  S,
  A,
  P extends Record<string, unknown>,
>(config: PrimitiveConfig<O, S, A, SlotsOf<S, A, P>>): Primitive<O, S, A, SlotsOf<S, A, P>> {
  type Self = Primitive<O, S, A, SlotsOf<S, A, P>>;
  const schema: Readonly<Record<string, PropSpec>> = { ...config.options };
  // `controlled` when given, else the default keys: a schema names only those the state has.
  const controlled: readonly string[] = config.controlled ?? DEFAULT_CONTROLLED;
  const primitive: Self = {
    name: config.name,
    options: [...Object.keys(schema).filter(key => !controlled.includes(key)), 'ids', 'controller'],
    schema,
    config,
    create(initialOptions, id) {
      let options = initialOptions;
      const setups: (() => void | (() => void))[] = [];
      let cleanups: (() => void)[] | null = null;
      const warned = new Set<string>();
      const optionListeners = new Set<() => void>();
      const syncedReaders: ((synced: Partial<S>) => ChangeSource | undefined)[] = [];
      const changeListeners = new Set<
        (key: string, value: unknown, details: ChangeDetails) => void
      >();
      const store = createStore<S>(readState(primitive, config.state(options), options));
      const parts = new Map<string, Part>();
      // First setup: the watchers hear the instance while it's connected (kept, upstream).
      setups.push(
        watchWhileKept(() => instance, parts, {
          controlled: controlledKeys(config.controlled, store.get()),
          commits: config.commits ?? [],
          agent: config.agent,
          schema,
        }),
      );
      const ctx: PrimitiveContext<O, S> = {
        id,
        name: config.name,
        store,
        options: () => options,
        controlled: controlledKeys(config.controlled, store.get()),
        onConnect: setup => {
          setups.push(setup);
          // Registered after connecting (a lazy api part): set it up now, like the others were.
          const cleanup = cleanups ? setup() : undefined;
          if (cleanup) cleanups?.push(cleanup);
        },
        onOptions: listener => {
          optionListeners.add(listener);
          return () => {
            optionListeners.delete(listener);
          };
        },
        syncedSource: read => {
          syncedReaders.push(read);
        },
        onChange: listener => {
          changeListeners.add(listener);
          return () => {
            changeListeners.delete(listener);
          };
        },
        parts: () => parts.values(),
        changed: (key, value, details) => {
          for (const listener of Array.from(changeListeners)) listener(key, value, details);
        },
      };
      // A form reset returns a native field to its default, so the two come together.
      if (DEV) {
        const paired = config.formField ? ['value', 'checked'] : [];
        const keys = ctx.controlled.filter(key => !paired.includes(key));
        checkBoth(config.name, keys, options);
      }
      const api = config.api(ctx);
      // Every primitive takes a `controller` option, which drives its api while it's connected.
      connectController(ctx, api);
      const instance: Instance<O, S, A> = {
        id,
        name: config.name,
        primitive,
        store,
        api,
        parts,
        options: () => options,
        setOptions(next) {
          if (DEV) {
            warnUncontrolled(primitive, store.get(), options, next, warned);
            heardControlled(ctx, next);
          }
          options = next;
          const synced = optionState(primitive, store.get(), next);
          // A controlled value the owner hands back lands under the source of the change that asked
          // for it, so what it sets off (a submenu's parent-close) reports that source too.
          let source: ChangeSource | undefined;
          for (const read of syncedReaders) source = read(synced) ?? source;
          withCause(source ?? currentCause(), () => store.set(synced));
          for (const listener of Array.from(optionListeners)) listener();
        },
        connect() {
          if (cleanups) return;
          cleanups = setups.map(setup => setup()).filter(cleanup => cleanup !== undefined);
        },
        disconnect() {
          for (const cleanup of cleanups ?? []) cleanup();
          cleanups = null;
          if (DEV) forgetControlled(ctx);
        },
      };
      return instance;
    },
  };
  return primitive;
}

// Keys controlled by default when `controlled` is omitted and the state has them (upstream's default).
const DEFAULT_CONTROLLED = ['open', 'value', 'checked'];

/** The state keys options control: `controlled`, or the defaults the state has. */
function controlledKeys<S>(
  controlled: readonly (keyof S & string)[] | undefined,
  state: S,
): readonly (keyof S & string)[] {
  return (
    controlled ??
    DEFAULT_CONTROLLED.filter((key): key is keyof S & string => isRecord(state) && key in state)
  );
}

/** Warns once per key when a controlled option goes to `undefined`: the store keeps its last value. */
function warnUncontrolled<O, S>(
  primitive: Primitive<O, S, unknown, unknown>,
  stored: S,
  previous: O,
  next: O,
  warned: Set<string>,
) {
  for (const key of controlledKeys(primitive.config.controlled, stored)) {
    if (prop(previous, key) === undefined || prop(next, key) !== undefined || warned.has(key)) {
      continue;
    }
    warned.add(key);
    devWarn(
      'WDS-B001',
      `[behaviors] ${primitive.name}: \`${key}\` is switching from controlled to uncontrolled; ` +
        'it keeps its last value. Pass a defined value for the whole lifetime, or never.',
    );
  }
}

/** What options impose on state: `sync(options)`, then each controlled key whose option is defined. */
function optionState<O, S>(
  primitive: Primitive<O, S, unknown, unknown>,
  stored: S,
  options: O,
): Partial<S> {
  // A controlled option holds its state key's value (`value` for `value`), by the primitive's own
  // types: written over the state as it is.
  const given: Record<string, unknown> = {};
  for (const key of controlledKeys(primitive.config.controlled, stored)) {
    const value = prop(options, key);
    if (value !== undefined) given[key] = value;
  }
  return { ...primitive.config.sync?.(options, stored), ...given };
}

/**
 * The state to render: `stored` with `sync(options)` and the defined controlled options over it.
 * Pure, so the adapter can call it in render.
 */
export function readState<O, S>(
  primitive: Primitive<O, S, unknown, unknown>,
  stored: S,
  options: O,
): S {
  return { ...stored, ...optionState(primitive, stored, options) };
}
