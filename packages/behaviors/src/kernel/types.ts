import type { EventOf } from './reasons';
import type { FocusableRole, StaticRole } from './roles';
import type { Part } from './watchers';

/** @stable */
export interface Store<S> {
  get(): S;
  set(patch: Partial<S>): void;
  subscribe(listener: () => void): () => void;
}

/**
 * What caused a change (UI SDK's union): an input kind, a script (`programmatic`) or an agent.
 * @stable
 */
export type ChangeSource =
  | 'mouse'
  | 'touch'
  | 'pen'
  | 'keyboard'
  | 'virtual'
  | 'programmatic'
  | 'agent';

/**
 * What every `on<Key>Change` callback receives after the new value. One member per reason (UI
 * SDK's), so checking `reason` narrows `event`: `escape-key` gives a `KeyboardEvent`.
 * @stable
 */
export type ChangeDetails<R extends string = string> = { [K in R]: ReasonDetails<K> }[R];

/**
 * One reason's member of `ChangeDetails`.
 * @stable
 */
export interface ReasonDetails<R extends string> {
  /** Why it changed, like `escape-key`. */
  reason: R;
  /** The DOM event behind it, typed by `reason`. Undefined for controllers and cascades. */
  event?: EventOf<R>;
  /** How the user caused it, like `keyboard`, or `agent`; for analytics and focus choices, never behavior. */
  readonly source: ChangeSource;
  /** Stops the change. A controlled component ignores it, since the next value comes from you. */
  cancel(): void;
  /** Whether `cancel()` was called. */
  readonly canceled: boolean;
}

/**
 * The details of a change to text the user types, like an autocomplete's value (UI SDK's).
 * @experimental
 */
export type TextChangeDetails<R extends string = string> = ChangeDetails<R> & {
  /** Whether an input method is still converting the text, like a half-typed `とうk` on its way to `東京`. Search once it's `false`: when a conversion ends, its text is reported again with `false`. Android keyboards and Hangul compose plain typing, so it stays `false` for them. */
  readonly composing: boolean;
};

/**
 * What an `on<Key>Commit` callback receives after the value: why and how the interaction that
 * ended changed it. Commits can't be canceled.
 * @stable
 */
export interface CommitDetails<R extends string = string> {
  reason: R;
  event?: Event;
  readonly source: ChangeSource;
}

/**
 * What `onHighlight` receives besides the value: where the item is (UI SDK's).
 * @stable
 */
export type ListHighlightDetails = {
  /**
   * The item's place in its list's visible order, for a virtualizer to scroll to. With `items`,
   * options pinned around them, like select all or create, don't count. -1 when nothing is
   * highlighted, or a pinned option is.
   */
  index: number;
  /** The event behind it, if any. */
  event?: Event;
};

/** @stable */
export interface PrimitiveContext<O, S> {
  id: string;
  /** The primitive's `name`, for diagnostics and the changes it reports. */
  name: string;
  store: Store<S>;
  /** Committed options; attrs needing this render's value should read synced store state. */
  options(): O;
  /** The state keys an option of the same name controls (when defined). */
  controlled: readonly string[];
  /**
   * Runs `setup` each time the instance connects (mounts, or shows again after `<Activity>` hid
   * it); the cleanup it returns runs on disconnect. Subscribe to the store here.
   */
  onConnect(setup: () => void | (() => void)): void;
  /**
   * Calls `listener` after each `setOptions` (every commit), for work an option change needs that
   * no state change triggers. Returns the unsubscribe; subscribe in `onConnect`.
   */
  onOptions(listener: () => void): () => void;
  /**
   * Calls `listener` after each accepted change of the instance (from `createChange` and
   * `reportChange`), with its details. Returns the unsubscribe.
   * @experimental
   */
  onChange(listener: (key: string, value: unknown, details: ChangeDetails) => void): () => void;
  /**
   * The instance's bound parts, in no order, for a behavior that looks at a slot's elements.
   * @experimental
   */
  parts(): Iterable<Part>;
  /**
   * Internal (`afterChange`): tells the `onChange` listeners about an accepted change.
   * @internal
   */
  changed?(key: string, value: unknown, details: ChangeDetails): void;
  /**
   * Internal (`createChange`): `read` gets each `setOptions` patch before it lands and returns the
   * source of the change that asked for it, which the patch then lands under.
   * @internal
   */
  syncedSource?(read: (synced: Partial<S>) => ChangeSource | undefined): void;
}

/** @stable */
export type Focus = 'roving' | 'tab-stop' | 'active-descendant' | 'native' | { none: string };

/** @stable */
export interface SlotView<A, P = Record<string, unknown>> {
  /**
   * The id of a part: `view.id(slot, key)`. Build every id a slot renders or references through it,
   * so the root's `ids` option overrides all of them consistently.
   */
  id(slot: string, key?: string): string;
  key: string | undefined;
  /** The part's props (typed by the slot's `props` declaration when it has one). */
  props: P;
  api: A;
}

/** @stable */
export interface SlotEventContext<S, A, P = Record<string, unknown>> extends SlotView<A, P> {
  el: HTMLElement;
  store: Store<S>;
}

// Method syntax keeps handler params bivariant, so a primitive with a concrete `A` still fits
// `Primitive<O, S, unknown, unknown>` (what `readState` and the adapter accept).
type SlotHandler<E, S, A, P> = {
  handle(event: E, ctx: SlotEventContext<S, A, P>): void;
}['handle'];

declare const inputs: unique symbol;
/**
 * A slot's input prop names, typed as `P` (see `slotProps`). A plain string array leaves them untyped.
 * `specs` holds the props declared with a kind rather than `true`, like an inherited one.
 * @stable
 */
export type SlotProps<P> = readonly string[] & {
  readonly [inputs]?: P;
  readonly specs?: Readonly<Record<string, PropSpec>>;
};
/**
 * The input props `slotProps` declared for a slot definition `D`; `unknown` when untyped.
 * @stable
 */
export type SlotInputs<D> = D extends { props?: infer L }
  ? L extends { readonly [inputs]?: infer P }
    ? P
    : unknown
  : unknown;
type PropsOf<P> = unknown extends P ? Record<string, unknown> : P & Record<string, unknown>;

/**
 * A slot's attributes; `style` takes an object of CSS properties (camel case), as React's.
 * @stable
 */
export type Attrs = Record<
  string,
  string | number | boolean | undefined | Readonly<Record<string, string>>
>;

/**
 * How a slot takes focus, or a function of the state for one that takes it only sometimes, like a
 * read-only input's segment. The method type keeps the params bivariant, as `attrs`' are.
 * @experimental
 */
export type SlotFocus<S = unknown, A = unknown, P = Record<string, unknown>> =
  | Focus
  | { bivarianceHack(state: S, view: SlotView<A, P>): Focus }['bivarianceHack'];

/**
 * A focusable role must come with `focus` (how the slot takes focus); other roles may omit it.
 * `attrs().role` is checked only at runtime, in development.
 * @stable
 */
export type RoleFocus<S = unknown, A = unknown, P = Record<string, unknown>> =
  | { role: FocusableRole; focus: SlotFocus<S, A, P> }
  | { role?: StaticRole; focus?: SlotFocus<S, A, P> };

/** @stable */
export type SlotDefinition<S, A, Pub = unknown, P = unknown> = SlotBehavior<S, A, Pub, P> &
  RoleFocus<S, A, PropsOf<P>>;

/** @stable */
export interface SlotBehavior<S, A, Pub = unknown, P = unknown> {
  /**
   * Part inputs that are not attributes: in `view.props`, never on the DOM. Declare them with
   * `slotProps<{ value: string }>({ value: true })` to type `view.props` and the part's props.
   */
  props?: SlotProps<P>;
  present?(state: S, view: SlotView<A, PropsOf<P>>): boolean;
  attrs?(state: S, view: SlotView<A, PropsOf<P>>): Attrs;
  /**
   * Everything `attrs` and `present` read besides the part's own props and ids, as one string: the
   * state, and what they read through `view.api`. While it stays the same, a part keeps its last
   * attributes, so a change in a long list computes only the items it touches. Optional; one string
   * must never stand for two results.
   * @experimental
   */
  reads?(state: S, view: SlotView<A, PropsOf<P>>): string;
  state?(state: S, view: SlotView<A, PropsOf<P>>): Pub;
  /**
   * Activation: a click, Enter or Space on any element. `event` is what caused it: a button's
   * keyboard press is its click with `detail` 0, another element's the Enter keydown or Space keyup.
   */
  press?(ctx: SlotEventContext<S, A, PropsOf<P>>, event?: MouseEvent | KeyboardEvent): void;
  on?: {
    [K in keyof HTMLElementEventMap]?: SlotHandler<HTMLElementEventMap[K], S, A, PropsOf<P>>;
  };
  /**
   * Runs when the part's element mounts; return a cleanup. In one commit, parts bind children
   * first, so a root's `bind` runs after its items have bound and its `api` sees them.
   */
  bind?(el: HTMLElement, ctx: SlotEventContext<S, A, PropsOf<P>>): void | (() => void);
  /**
   * Runs after each later commit while bound: the props or state may have changed. In the commit
   * `bind` ran in, only when it also brought the root new options, which `bind` ran too early to see.
   */
  update?(el: HTMLElement, ctx: SlotEventContext<S, A, PropsOf<P>>): void;
  /**
   * A value of the state the part also re-renders on (compared with `Object.is`), so `update` runs
   * after the commit that changed it even when no attribute did: a watch, as Zag's `track`.
   */
  track?(state: S): unknown;
  /**
   * The adapter drops the built-in `type` unless the rendered host is a `<button>` (an `asChild`
   * `<a>` gets none, as with Ark). A component child keeps it until it binds; its element decides.
   */
  typeOnButtonHost?: boolean;
  /**
   * A consumer `type` (on the part, or on its `asChild` child) beats the built-in one: a tooltip only
   * describes its trigger, so an `asChild` `<button type='submit'>` stays a submit button, as with Ark.
   */
  typeYieldsToUser?: boolean;
}

/**
 * The kind of value an option or a slot prop takes (UI SDK's), which `valueFor` reads to check an
 * agent's `set<Key>` argument: `string`, `number`, `boolean`, `list` (strings), `value` (any other
 * value), `callback` (a function the component calls), `action` (a function whose return value
 * matters, like `validate`), `id` (a string made unique when left out) and `key` (a list item's value).
 * @experimental
 */
export type PropKind =
  | 'string'
  | 'number'
  | 'boolean'
  | 'list'
  | 'value'
  | 'callback'
  | 'action'
  | 'id'
  | 'key';

/**
 * An option or slot prop's kind. With `from`, a part nested in a part of that slot takes the prop
 * from it when it's left out: `'item'` takes the prop of the same name, like a trigger's `value`
 * from its item, and `'group.id'` names the parent's prop. With `required`, a part left outside
 * that slot throws in development.
 * @experimental
 */
export type PropSpec = PropKind | { kind: PropKind; from: string; required?: boolean };

/**
 * A primitive's options by name with their kinds: the options it keeps off the DOM and the state
 * keys options control (`checked: 'boolean'`), whose kinds check an agent's `set<Key>` argument.
 * @experimental
 */
export type OptionSchema<O, S> = { readonly [K in (keyof O | keyof S) & string]?: PropSpec };

/**
 * What a primitive tells an agent: the actions it takes (`api` first, then the agent's arguments),
 * what it reads beside the controlled state, its items, whether it shows, and how it hides.
 * Method syntax keeps the params bivariant, so a primitive with a concrete `A` still fits
 * `Primitive<O, S, unknown, unknown>`.
 * @experimental
 */
export interface AgentSurface<S, A> {
  actions?: Record<string, { bivarianceHack(api: A, ...args: never[]): unknown }['bivarianceHack']>;
  read?(state: S, api: A): Record<string, unknown>;
  items?(api: A, state: S): unknown;
  shown?(state: S): boolean;
  /** Its value is always one of its items, so text that names none is a mistake to refuse. */
  closed?: boolean;
  /** Its closed items hide other components, like tabs, which a step can open first. */
  reveals?: boolean;
  /** Its value never reaches the agent (a password). */
  secret?: boolean;
  /**
   * It fires its own commit, like an OTP input once its last cell fills, so an agent's step adds
   * none; others commit what a step changed once, as it ends. @experimental
   */
  commitsItself?: boolean;
}

/**
 * A root's options as props: an optional one takes `undefined` too, so a wrapper forwards its own
 * optional props under `exactOptionalPropertyTypes`.
 * @experimental
 */
export type ForwardableOptions<O> = {
  [K in keyof O]: Record<never, never> extends Pick<O, K> ? O[K] | undefined : O[K];
};

/**
 * The keys of `State` that hold a `Value` (what they hold reads as a `Value`), for an option that
 * names where a value lives.
 * @internal
 */
export type StateKey<State, Value> = {
  [K in keyof State]-?: State[K] extends Value ? K : never;
}[keyof State] &
  string;

/**
 * The keys of `S` a `V` can be written to, for an option that names the field a behavior writes.
 * @internal
 */
export type FieldOf<S, V> = { [P in keyof S]-?: [V] extends [S[P]] ? P : never }[keyof S] & string;
