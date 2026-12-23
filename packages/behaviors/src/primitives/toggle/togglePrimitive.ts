// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import type { RovingScope } from '../../behaviors/focus-and-keys/rovingScope';
import { itemIconPart } from '../../collections/itemIcon';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import type { ChangeOptions } from '../../kernel/reasons';
import type { ChangeDetails } from '../../kernel/types';

/**
 * Why a toggle wants to be pressed or unpressed: a press, or a controller, `api` or agent call.
 * @stable
 */
export type TogglePressedChangeReason = 'press' | 'imperative';

/**
 * What the write methods take besides the value: `{ reason, event }`.
 * @stable
 */
export type ToggleChangeOptions = ChangeOptions<TogglePressedChangeReason>;

/**
 * Whether a toggle is pressed: `true`, `false` or `"mixed"`, for partly pressed.
 * @stable
 */
export type TogglePressedState = boolean | 'mixed';

/**
 * The options `toggle` takes. A component takes them as props on its root.
 * @stable
 */
export interface ToggleOptions {
  /**
   * Whether it's pressed. Pass it with `onPressedChange` to control the toggle. `"mixed"` shows it
   * as partly pressed, like Bold over text that's only partly bold, and a press asks for `true`.
   */
  pressed?: TogglePressedState;
  /** Whether it's pressed at first, when uncontrolled. Defaults to `false`. */
  defaultPressed?: TogglePressedState;
  /**
   * Runs when a press wants to change it, before it changes. `details.reason` says why, and
   * `details.cancel()` keeps it as it is.
   */
  onPressedChange?: (pressed: boolean, details: ChangeDetails<TogglePressedChangeReason>) => void;
  /** Stops presses. The toggle is natively disabled, unless `focusableWhenDisabled` is set. Defaults to `false`. */
  disabled?: boolean;
  /**
   * Keeps a disabled toggle in the tab order with `aria-disabled` instead of the native attribute,
   * so a tooltip can still say why it's disabled. Defaults to `false`.
   */
  focusableWhenDisabled?: boolean;
  /** Presses it from anywhere. Create one with `createToggleController()`. */
  controller?: ToggleController;
  /**
   * The roving group it joins, like the toolbar around it (`useToolbarScope()` in React): it
   * shares the group's one tab stop and arrows, and a disabled group disables it. Its own
   * `focusableWhenDisabled`, when given, wins over the group's. Read once, when it mounts. `null`
   * joins none (the React part joins the toolbar around on its own otherwise).
   */
  scope?: RovingScope | null;
}

/**
 * The toggle's state, which the root's attributes and a state reader receive.
 * @stable
 */
export interface ToggleState {
  /** Whether it's pressed: `true`, `false` or `"mixed"` (partly pressed; a press makes it pressed). */
  pressed: TogglePressedState;
  /** Its `disabled` option. */
  disabled: boolean;
  /** Disabled by a `<fieldset disabled>` around it. */
  formDisabled: boolean;
  /** Its `focusableWhenDisabled` option (in a `scope`, the scope's when it has none). */
  focusableWhenDisabled: boolean;
  /** In a `scope`: its tab index there (`undefined` until it joins), else `undefined`. */
  tabStop: 0 | -1 | undefined;
  /** In a `scope`: the scope is disabled (a disabled toolbar or toolbar group). */
  scopeDisabled: boolean;
  /** Whether it joins a `scope`. */
  inScope: boolean;
}

/**
 * What a controller of a toggle can do: the toggle's own methods.
 * @stable
 */
export interface ToggleControllerApi {
  /** Whether it's pressed. False while mixed. */
  isPressed(): boolean;
  /** Presses or unpresses it, as a user would; a disabled toggle ignores it. False when canceled. */
  setPressed(pressed: boolean, options?: ToggleChangeOptions): boolean;
  /** Presses it, or unpresses it. False when canceled or disabled. */
  toggle(options?: ToggleChangeOptions): boolean;
  /** Moves focus to it. */
  focus(): void;
  /** The roving group it joins (its `scope` option), if any. */
  scope(): RovingScope | null | undefined;
}

/**
 * A controller from `createToggleController()`. Pass it as the `controller` option.
 * @stable
 */
export type ToggleController = ToggleControllerApi & ControllerSubscription;

/**
 * Presses and inspects a toggle from outside it, like a keyboard shortcut or a test. Pass it as
 * the `controller` option.
 * @stable
 */
export const createToggleController = (): ToggleController =>
  createController<ToggleControllerApi>();

/**
 * Whether the toggle is disabled, by its option or a disabled fieldset around it.
 * @stable
 */
export const isToggleDisabled = (state: ToggleState): boolean =>
  state.disabled || state.formDisabled || state.scopeDisabled;

const settings = (options: ToggleOptions) => ({
  disabled: !!options.disabled,
  focusableWhenDisabled:
    options.focusableWhenDisabled ?? options.scope?.focusableWhenDisabled() ?? false,
  inScope: !!options.scope,
  scopeDisabled: !!options.scope?.disabled(),
});

// The toggle as a member of its scope, and its key there (unique per instance).
const member = (state: ToggleState) => ({
  disabled: isToggleDisabled(state),
  focusable: state.focusableWhenDisabled,
});

// Joins the scope: registers, and follows its stop and disabled into the toggle's state.
function joinScope(
  current: () => RovingScope | null | undefined,
  joined: RovingScope,
  key: string,
  el: HTMLElement,
  store: { get(): ToggleState; set(patch: Partial<ToggleState>): void },
) {
  // Read the scope live: a ToolbarGroup whose `disabled` flips hands a new one over the same toolbar.
  const follow = () => {
    const scope = current() ?? joined;
    const { focusableWhenDisabled } = store.get();
    const scopeDisabled = scope.disabled();
    const off = isToggleDisabled({ ...store.get(), scopeDisabled });
    store.set({
      scopeDisabled,
      tabStop: scope.tabIndex(scope.stop(), key, off && !focusableWhenDisabled),
    });
  };
  follow();
  const leave = joined.register(key, el, member(store.get()));
  const unfollow = joined.follow(follow);
  follow();
  return () => {
    unfollow();
    leave();
  };
}

/**
 * A button that stays pressed (APG button, toggle): a native `<button type="button">` with
 * `aria-pressed` and `data-pressed` (`aria-pressed="mixed"` and `data-mixed` while partly
 * pressed), pressed by a click, Enter or Space. It never submits a form.
 * Disabled, it is natively disabled, or with `focusableWhenDisabled` it stays focusable with
 * `aria-disabled` and ignores presses. The `icon` slot is the shared item icon: hidden from
 * assistive technology, flipped in right-to-left text with `mirror`, and `data-has-icon` on the
 * toggle (`data-has-icons` on a toggle group around it).
 *
 * Differs from UI SDK: no `data-state` (it would collide with the `data-state` a tooltip or popover
 * trigger writes on the same button under `asChild`), no group membership (a toggle group's items
 * are its own `item` parts), toolbar membership through the `scope` option (`RovingScope`; the
 * React part joins the toolbar around on its own) with no server claim, no `value` option, and a non-button `asChild` host gets `aria-disabled` and keyboard presses from
 * the adapter rather than `buttonRole`.
 * @stable
 */
export const toggle = definePrimitive({
  name: 'toggle',
  state: (options: ToggleOptions): ToggleState => ({
    pressed: options.pressed ?? options.defaultPressed ?? false,
    formDisabled: false,
    tabStop: undefined,
    ...settings(options),
  }),
  sync: settings,
  controlled: ['pressed'],
  options: {
    pressed: 'boolean',
    disabled: 'boolean',
    focusableWhenDisabled: 'boolean',
    scope: 'value',
  },
  api: ctx => {
    const change = createChange(ctx);
    const api = {
      /** Whether it's pressed. False while mixed. */
      isPressed: () => ctx.store.get().pressed === true,
      /** Presses or unpresses it, as a user would; a disabled toggle ignores it. False when canceled. */
      setPressed: (pressed: boolean, { reason = 'imperative', event }: ToggleChangeOptions = {}) =>
        !isToggleDisabled(ctx.store.get()) && change('pressed', pressed, { reason, event }),
      /** Presses it, or unpresses it; a mixed toggle becomes pressed. */
      toggle: (options?: ToggleChangeOptions) =>
        api.setPressed(ctx.store.get().pressed !== true, options),
      /** Moves focus to it. */
      focus: () => {
        for (const part of ctx.parts()) if (part.slot === 'root') part.el.focus();
      },
      /** The roving group it joins (its `scope` option), if any. */
      scope: () => ctx.options().scope,
    };
    return api;
  },
  agent: {
    actions: { setPressed: (api, pressed: boolean) => api.setPressed(pressed) },
  },
  slots: {
    root: {
      focus: 'tab-stop',
      typeOnButtonHost: true,
      attrs: state => {
        const off = isToggleDisabled(state);
        return {
          // Never "submit": a toggle changes state, it doesn't send a form.
          type: 'button',
          disabled: (off && !state.focusableWhenDisabled) || undefined,
          'aria-disabled': off && state.focusableWhenDisabled ? 'true' : undefined,
          'aria-pressed': String(state.pressed),
          // In a scope: its stop there; before it joins (a server render), a stop unless native.
          tabIndex: state.inScope
            ? (state.tabStop ?? (off && !state.focusableWhenDisabled ? -1 : 0))
            : undefined,
          'data-pressed': state.pressed === true ? '' : undefined,
          'data-mixed': state.pressed === 'mixed' ? '' : undefined,
          'data-disabled': off ? '' : undefined,
        };
      },
      press: (ctx, event) => {
        // A focusable disabled toggle still clicks; the click does nothing, like a disabled button's.
        if (isToggleDisabled(ctx.store.get())) return event?.preventDefault();
        ctx.api.toggle({ reason: 'press', event });
      },
      on: {
        keydown: (event, ctx) => ctx.api.scope()?.keydown(event),
      },
      bind: (el, ctx) => {
        const unwatch = watchFieldsets(el, formDisabled => ctx.store.set({ formDisabled }));
        // ponytail: joined once here (only its disabled is read live); another toolbar needs a remount.
        const scope = ctx.api.scope();
        const leave = scope
          ? joinScope(ctx.api.scope, scope, ctx.id('root'), el, ctx.store)
          : undefined;
        return () => {
          leave?.();
          unwatch();
        };
      },
      update: (_el, ctx) => ctx.api.scope()?.update(ctx.id('root'), member(ctx.store.get())),
    },
    // An icon inside the toggle (or a toggle group's item); the group gets `data-has-icons`.
    icon: itemIconPart<ToggleState, unknown>({
      item: '[aria-pressed]',
      list: '[data-slot="toggle-group"]',
    }),
  },
});
