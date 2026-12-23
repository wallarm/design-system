import { type ControllerSubscription, createController } from '../../kernel/controller';
import { definePrimitive } from '../../kernel/definePrimitive';
import type { ChangeDetails, PrimitiveContext } from '../../kernel/types';
import {
  type CheckboxOptions,
  type CheckboxReason,
  type CheckboxState,
  checkboxWith,
} from '../checkbox/checkboxPrimitive';

/** @stable */
export type SwitchReason = CheckboxReason;

/** @experimental */
export interface SwitchOptions
  extends Omit<
    CheckboxOptions,
    'checked' | 'defaultChecked' | 'onCheckedChange' | 'parent' | 'controls'
  > {
  /** On or off; pass it with `onCheckedChange` to control it. */
  checked?: boolean;
  /** On or off at first, uncontrolled. */
  defaultChecked?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: boolean, details: ChangeDetails<SwitchReason>) => void;
}

/** @experimental */
export interface SwitchState extends CheckboxState<never> {}

// The checkbox on or off only: with no `indeterminate`, its state and api hold booleans.
const base = checkboxWith<never>('switch').config;
// No indicator: the thumb is a switch's mark.
const { indicator: _indicator, ...baseSlots } = base.slots;
const look = (state: SwitchState) => ({
  'data-state': state.checked ? 'checked' : 'unchecked',
  'data-disabled': state.disabled ? '' : undefined,
  'data-invalid': state.invalid ? '' : undefined,
  'data-readonly': state.readOnly ? '' : undefined,
  'data-required': state.required ? '' : undefined,
});

/**
 * Switch (APG): a native `input type="checkbox" role="switch"` inside a label, on or off. The
 * checkbox primitive with a `thumb` slot and no indeterminate state.
 * @experimental
 */
export const switchPrimitive = definePrimitive({
  ...base,
  state: (options: SwitchOptions): SwitchState => base.state(options),
  api: (ctx: PrimitiveContext<SwitchOptions, SwitchState>) => base.api(ctx),
  // No `parent`: a switch is never a group's "select all".
  options: { value: 'string', checked: 'boolean' },
  // The checkbox's `setChecked`.
  agent: base.agent,
  slots: {
    ...baseSlots,
    thumb: { attrs: state => ({ 'aria-hidden': true, ...look(state) }) },
    input: { ...base.slots.input, role: 'switch', focus: 'native' },
  },
});

/**
 * The switch's api, which a controller drives: the checkbox's `getChecked`, `setChecked`, `toggle`
 * and `focus`, on or off only.
 * @stable
 */
export type SwitchApi = ReturnType<(typeof switchPrimitive)['config']['api']>;

/**
 * A controller from `createSwitchController()`. Pass it as the Root's `controller`.
 * @stable
 */
export type SwitchController = SwitchApi & ControllerSubscription;

/**
 * Turns a switch on or off from outside it, like a keyboard shortcut or a test. Pass it as the
 * Root's `controller`.
 * @stable
 */
export const createSwitchController = (): SwitchController => createController<SwitchApi>();
