import type { ComponentProps } from 'react';
import type { CheckedState } from '../../../behaviors/checked';
import type { ChangeDetails } from '../../../kernel/types';
import {
  type CheckboxReason,
  checkbox,
  checkboxGroup,
} from '../../../primitives/checkbox/checkboxPrimitive';
import { createParts } from '../../createParts';

const single = createParts(checkbox, {
  root: 'label',
  control: 'div',
  label: 'span',
  description: 'p',
  input: 'input',
});
const group = createParts(checkboxGroup, { root: 'div' });

/**
 * Unstyled Checkbox parts on the behaviors kernel; published from `./react` as `Checkbox<Part>`
 * and `CheckboxGroupRoot` (see `react/primitives.ts`).
 * @stable
 */
export const { Control, Label, Description, Input } = single;
/** @stable */
export const GroupRoot = group.Root;
/**
 * `select(state, api)` of the enclosing checkbox Root (e.g. its `checked`, for an icon).
 * @stable
 */
export const useCheckboxState = single.useRoot;

/**
 * The checkbox label, owning its state. Inside a GroupRoot its `checked` and `name` come from the
 * group, keyed by `value`, and its `disabled`, `invalid` and `readOnly` are ORed with the group's;
 * its own `onCheckedChange` runs first and may cancel.
 * @stable
 */
export function Root(props: ComponentProps<typeof single.Root>) {
  const key = props.value ?? 'on';
  const item = group.useRoot((state, api) => ({
    checked: state.value.includes(key),
    disabled: state.disabled,
    invalid: state.invalid,
    readOnly: state.readOnly,
    name: state.name,
    press: api.press,
  }));
  if (!item) return <single.Root {...props} />;

  const handleCheckedChange = (checked: CheckedState, details: ChangeDetails<CheckboxReason>) => {
    props.onCheckedChange?.(checked, details);
    // The group resets itself; an item's reset would toggle it a second time.
    if (!details.canceled && details.reason === 'press') item.press(key, details.event);
  };
  return (
    <single.Root
      {...props}
      checked={item.checked}
      name={item.name}
      disabled={item.disabled || props.disabled}
      invalid={item.invalid || props.invalid}
      readOnly={item.readOnly || props.readOnly}
      onCheckedChange={handleCheckedChange}
    />
  );
}

Root.displayName = 'CheckboxRoot';
