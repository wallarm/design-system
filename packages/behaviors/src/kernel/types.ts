import type { FocusableRole, StaticRole } from './roles';

export interface Store<S> {
  get(): S;
  set(patch: Partial<S>): void;
  subscribe(listener: () => void): () => void;
}

export interface ChangeDetails<R extends string = string> {
  reason: R;
  event?: Event;
  cancel(): void;
  readonly canceled: boolean;
}

export interface PrimitiveContext<O, S> {
  id: string;
  store: Store<S>;
  options(): O;
  /** The state keys an option of the same name controls (when defined). */
  controlled: readonly (keyof S & string)[];
  /**
   * Runs `setup` each time the instance connects (mounts, or shows again after `<Activity>` hid
   * it); the cleanup it returns runs on disconnect. Subscribe to the store here.
   */
  onConnect(setup: () => void | (() => void)): void;
}

export type Focus = 'roving' | 'tab-stop' | 'active-descendant' | 'native' | { none: string };

export interface SlotView<A> {
  /**
   * The id of a part: `view.id(slot, key)`. Build every id a slot renders or references through it,
   * so the root's `ids` option overrides all of them consistently.
   */
  id(slot: string, key?: string): string;
  key: string | undefined;
  props: Record<string, unknown>;
  api: A;
}

export interface SlotEventContext<S, A> extends SlotView<A> {
  el: HTMLElement;
  store: Store<S>;
}

// Method syntax keeps handler params bivariant, so a primitive with a concrete `A` still fits
// `Primitive<O, S, unknown, unknown>` (what `readState` and the adapter accept).
type SlotHandler<E, S, A> = { handle(event: E, ctx: SlotEventContext<S, A>): void }['handle'];

export type Attrs = Record<string, string | number | boolean | undefined>;

/**
 * A focusable role must come with `focus` (how the slot takes focus); other roles may omit it.
 * `attrs().role` is checked only at runtime, in development.
 */
export type RoleFocus =
  | { role: FocusableRole; focus: Focus }
  | { role?: StaticRole; focus?: Focus };

export type SlotDefinition<S, A, Pub = unknown> = SlotBehavior<S, A, Pub> & RoleFocus;

export interface SlotBehavior<S, A, Pub = unknown> {
  /** Part inputs that are not attributes (e.g. `['value', 'disabled']`): in `view.props`, never on the DOM. */
  props?: readonly string[];
  present?(state: S, view: SlotView<A>): boolean;
  attrs?(state: S, view: SlotView<A>): Attrs;
  state?(state: S, view: SlotView<A>): Pub;
  press?(ctx: SlotEventContext<S, A>, event?: Event): void;
  on?: { [K in keyof HTMLElementEventMap]?: SlotHandler<HTMLElementEventMap[K], S, A> };
  bind?(el: HTMLElement, ctx: SlotEventContext<S, A>): void | (() => void);
  /** Runs after each later commit while bound (not the one `bind` ran in): the props may have changed. */
  update?(el: HTMLElement, ctx: SlotEventContext<S, A>): void;
}
