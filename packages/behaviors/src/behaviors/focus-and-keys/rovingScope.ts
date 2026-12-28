// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A roving group that members of other primitives join, like toggles in a toolbar.
// UI SDK's foundation/focus/roving-scope.ts. Ours is a view over
// our `createRovingFocus` (`register`/`update` snapshots, a pure `tabIndex`), and a member follows
// the whole store (`follow`) rather than UI SDK's stop-to-or-from-its-key selection. No `claim`:
// before members register, every enabled one is a stop (`createRovingFocus.tabIndex`), so a server
// render stays reachable by Tab; it collapses to one stop on mount.
import { prop } from '../../kernel/narrow';
import type { PrimitiveContext } from '../../kernel/types';
import type { RovingFocus, RovingItem } from './rovingFocus';

/**
 * What a member from another primitive sees of a roving group, wherever the group lives: a toggle
 * in a toolbar, or a toggle group whose items join the toolbar's one tab stop. Pass it as the
 * member's `scope` option; the React adapter reads a toolbar's with `useToolbarScope()`.
 * @experimental
 */
export interface RovingScope {
  /** Joins a member from its slot's `bind` under a key unique in the group; returns the cleanup. */
  register(key: string, el: HTMLElement, member: RovingItem): () => void;
  /** Replaces a member's snapshot (its disabled changed); call it from the slot's `update`. */
  update(key: string, member: RovingItem): void;
  /** The key that holds the stop, or `null` until members register. */
  stop(): string | null;
  /** The member's `tabIndex` for a stop `stop()` returned. Pure, so `attrs` can call it. */
  tabIndex(stop: string | null, key: string, disabled?: boolean): 0 | -1;
  /** Moves focus for a key pressed on a member (the group's own rules, like a text field keeping its caret). */
  keydown(event: KeyboardEvent): void;
  /** Runs `listener` on every change of the group's state; returns the unsubscribe. */
  follow(listener: () => void): () => void;
  /** Which arrows move focus. */
  orientation(): 'horizontal' | 'vertical';
  /** Whether the whole group is disabled, like a disabled toolbar or a disabled toolbar group. */
  disabled(): boolean;
  /** Whether its disabled members stay focusable by default (a member's own option wins). */
  focusableWhenDisabled(): boolean;
}

/**
 * How the group around a scope reads itself.
 * @experimental
 */
export interface RovingScopeOptions<S> {
  /** The state field holding the stop key, as given to `createRovingFocus`. */
  key: keyof S & string;
  orientation: () => 'horizontal' | 'vertical';
  disabled: () => boolean;
  focusableWhenDisabled: () => boolean;
  /** The group's key handling; defaults to `roving.keydown`. */
  keydown?: (event: KeyboardEvent) => void;
}

/**
 * Opens a group's `createRovingFocus` to members of other primitives, so they share its one tab
 * stop and arrows (UI SDK `RovingScope`). Members register under keys of their own (prefix them
 * with their instance id), mirror `stop()` and `disabled()` into their state from `follow`, and
 * hand key presses to `keydown`.
 * @experimental
 */
export function createRovingScope<O, S>(
  ctx: PrimitiveContext<O, S>,
  roving: RovingFocus,
  options: RovingScopeOptions<S>,
): RovingScope {
  return {
    register: roving.register,
    update: roving.update,
    stop: () => {
      const stop = prop(ctx.store.get(), options.key);
      return typeof stop === 'string' ? stop : null;
    },
    tabIndex: roving.tabIndex,
    keydown:
      options.keydown ??
      (event => {
        roving.keydown(event);
      }),
    follow: listener => ctx.store.subscribe(listener),
    orientation: options.orientation,
    disabled: options.disabled,
    focusableWhenDisabled: options.focusableWhenDisabled,
  };
}

/**
 * The same scope, disabled: what the members of a disabled group inside it see (UI SDK
 * `disabledScope`). The group's disabled reaches them as the whole group's.
 * @experimental
 */
export const disabledScope = (scope: RovingScope): RovingScope => ({
  ...scope,
  disabled: () => true,
});
