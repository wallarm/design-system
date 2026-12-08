// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { watchFieldsets } from '../../behaviors/form';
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
 * The options `toggle` takes. A component takes them as props on its root.
 * @stable
 */
export interface ToggleOptions {
  /** Whether it's pressed. Pass it with `onPressedChange` to control the toggle. */
  pressed?: boolean;
  /** Whether it's pressed at first, when uncontrolled. Defaults to `false`. */
  defaultPressed?: boolean;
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
}

/**
 * The toggle's state, which the root's attributes and a state reader receive.
 * @stable
 */
export interface ToggleState {
  /** Whether it's pressed. */
  pressed: boolean;
  /** Its `disabled` option. */
  disabled: boolean;
  /** Disabled by a `<fieldset disabled>` around it. */
  formDisabled: boolean;
  /** Its `focusableWhenDisabled` option. */
  focusableWhenDisabled: boolean;
}

/**
 * What a controller of a toggle can do: the toggle's own methods.
 * @stable
 */
export interface ToggleControllerApi {
  /** Whether it's pressed. */
  isPressed(): boolean;
  /** Presses or unpresses it, as a user would; a disabled toggle ignores it. False when canceled. */
  setPressed(pressed: boolean, options?: ToggleChangeOptions): boolean;
  /** Presses it, or unpresses it. False when canceled or disabled. */
  toggle(options?: ToggleChangeOptions): boolean;
  /** Moves focus to it. */
  focus(): void;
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
  state.disabled || state.formDisabled;

const settings = (options: ToggleOptions) => ({
  disabled: !!options.disabled,
  focusableWhenDisabled: !!options.focusableWhenDisabled,
});

/**
 * A button that stays pressed (APG button, toggle): a native `<button type="button">` with
 * `aria-pressed` and `data-pressed`, pressed by a click, Enter or Space. It never submits a form.
 * Disabled, it is natively disabled, or with `focusableWhenDisabled` it stays focusable with
 * `aria-disabled` and ignores presses. The `icon` slot is the shared item icon: hidden from
 * assistive technology, flipped in right-to-left text with `mirror`, and `data-has-icon` on the
 * toggle (`data-has-icons` on a toggle group around it).
 *
 * Differs from UI SDK: no `data-state` (it would collide with the `data-state` a tooltip or popover
 * trigger writes on the same button under `asChild`), no group or toolbar membership yet (a toggle
 * group's items are its own `item` parts; a toolbar wraps a toggle in a `ToolbarItem asChild`),
 * no `value` option, and a non-button `asChild` host gets `aria-disabled` and keyboard presses from
 * the adapter rather than `buttonRole`.
 * @stable
 */
export const toggle = definePrimitive({
  name: 'toggle',
  state: (options: ToggleOptions): ToggleState => ({
    pressed: options.pressed ?? options.defaultPressed ?? false,
    formDisabled: false,
    ...settings(options),
  }),
  sync: settings,
  controlled: ['pressed'],
  options: { pressed: 'boolean', disabled: 'boolean', focusableWhenDisabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const api = {
      /** Whether it's pressed. */
      isPressed: () => ctx.store.get().pressed,
      /** Presses or unpresses it, as a user would; a disabled toggle ignores it. False when canceled. */
      setPressed: (pressed: boolean, { reason = 'imperative', event }: ToggleChangeOptions = {}) =>
        !isToggleDisabled(ctx.store.get()) && change('pressed', pressed, { reason, event }),
      /** Presses it, or unpresses it. */
      toggle: (options?: ToggleChangeOptions) => api.setPressed(!ctx.store.get().pressed, options),
      /** Moves focus to it. */
      focus: () => {
        for (const part of ctx.parts()) if (part.slot === 'root') part.el.focus();
      },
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
          'aria-pressed': state.pressed ? 'true' : 'false',
          'data-pressed': state.pressed ? '' : undefined,
          'data-disabled': off ? '' : undefined,
        };
      },
      press: (ctx, event) => {
        // A focusable disabled toggle still clicks; the click does nothing, like a disabled button's.
        if (isToggleDisabled(ctx.store.get())) return event?.preventDefault();
        ctx.api.toggle({ reason: 'press', event });
      },
      bind: (el, ctx) => watchFieldsets(el, formDisabled => ctx.store.set({ formDisabled })),
    },
    // An icon inside the toggle (or a toggle group's item); the group gets `data-has-icons`.
    icon: itemIconPart<ToggleState, unknown>({
      item: '[aria-pressed]',
      list: '[data-slot="toggle-group"]',
    }),
  },
});
