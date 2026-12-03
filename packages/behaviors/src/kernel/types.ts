import type { FocusableRole, StaticRole } from './roles';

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

/** @stable */
export interface ChangeDetails<R extends string = string> {
  reason: R;
  event?: Event;
  /** How the user caused it, like `keyboard`, or `agent`; for analytics and focus choices, never behavior. */
  readonly source: ChangeSource;
  cancel(): void;
  readonly canceled: boolean;
}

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
  /** The item's place in its list's visible order, for a virtualizer to scroll to; -1 for none. */
  index: number;
  /** The event behind it, if any. */
  event?: Event;
};

/** @stable */
export interface PrimitiveContext<O, S> {
  id: string;
  store: Store<S>;
  /** Committed options; attrs needing this render's value should read synced store state. */
  options(): O;
  /** The state keys an option of the same name controls (when defined). */
  controlled: readonly (keyof S & string)[];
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
 * @stable
 */
export type SlotProps<P> = readonly string[] & { readonly [inputs]?: P };
/**
 * The input props `slotProps` declared for a slot definition `D`; `unknown` when untyped.
 * @stable
 */
export type SlotInputs<D> = D extends { props?: infer L }
  ? L extends { readonly [inputs]?: infer P }
    ? P
    : unknown
  : unknown;
type PropsOf<P> = unknown extends P ? Record<string, unknown> : P;

/**
 * A slot's attributes; `style` takes an object of CSS properties (camel case), as React's.
 * @stable
 */
export type Attrs = Record<
  string,
  string | number | boolean | undefined | Readonly<Record<string, string>>
>;

/**
 * A focusable role must come with `focus` (how the slot takes focus); other roles may omit it.
 * `attrs().role` is checked only at runtime, in development.
 * @stable
 */
export type RoleFocus =
  | { role: FocusableRole; focus: Focus }
  | { role?: StaticRole; focus?: Focus };

/** @stable */
export type SlotDefinition<S, A, Pub = unknown, P = unknown> = SlotBehavior<S, A, Pub, P> &
  RoleFocus;

/** @stable */
export interface SlotBehavior<S, A, Pub = unknown, P = unknown> {
  /**
   * Part inputs that are not attributes: in `view.props`, never on the DOM. Declare them with
   * `slotProps<{ value: string }>({ value: true })` to type `view.props` and the part's props.
   */
  props?: SlotProps<P>;
  present?(state: S, view: SlotView<A, PropsOf<P>>): boolean;
  attrs?(state: S, view: SlotView<A, PropsOf<P>>): Attrs;
  state?(state: S, view: SlotView<A, PropsOf<P>>): Pub;
  press?(ctx: SlotEventContext<S, A, PropsOf<P>>, event?: Event): void;
  on?: {
    [K in keyof HTMLElementEventMap]?: SlotHandler<HTMLElementEventMap[K], S, A, PropsOf<P>>;
  };
  bind?(el: HTMLElement, ctx: SlotEventContext<S, A, PropsOf<P>>): void | (() => void);
  /** Runs after each later commit while bound (not the one `bind` ran in): the props may have changed. */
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
}
