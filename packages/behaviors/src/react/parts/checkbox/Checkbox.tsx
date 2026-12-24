// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import type { ComponentProps } from 'react';

import type { CheckedState } from '../../../behaviors/selection/checked';
import type { ChangeDetails } from '../../../kernel/types';
import {
  type CheckboxReason,
  checkbox,
  checkboxGroup,
} from '../../../primitives/checkbox/checkboxPrimitive';
import { createParts } from '../../createParts';
import { useMergedRef } from '../../mergeProps';

const single = createParts(checkbox, {
  root: 'label',
  control: 'div',
  indicator: 'span',
  label: 'span',
  description: 'p',
  input: 'input',
});
const group = createParts(checkboxGroup, { root: 'div', input: 'input' });

/**
 * Unstyled Checkbox parts on the behaviors kernel; published from `./react` as `Checkbox<Part>`
 * and `CheckboxGroup<Part>` (see `react/primitives.ts`).
 * @stable
 */
export const { Control, Label, Description, Input } = single;
/**
 * The mark inside `Control` (`aria-hidden`): shown while checked, or with `indeterminate` while
 * indeterminate, `hidden` otherwise, as Ark's `Checkbox.Indicator`.
 * @stable
 */
export const Indicator = single.Indicator;
/** @stable */
export const GroupRoot = group.Root;
/**
 * The group's hidden checkbox that carries its `required`: render it inside a `GroupRoot` whose
 * `required` should block a submit until an enabled item is checked.
 * @stable
 */
export const GroupInput = group.Input;
/**
 * `select(state, api)` of the enclosing checkbox Root (e.g. its `checked`, for an icon).
 * @stable
 */
export const useCheckboxState = single.useRoot;

/**
 * The checkbox label, owning its state. Inside a GroupRoot its `checked`, `name` and `form` come
 * from the group, keyed by `value`, and its `disabled`, `invalid` and `readOnly` are ORed with the
 * group's; its own `onCheckedChange` runs first and may cancel. With `parent` it is the group's
 * "select all": its state comes from the items, its press checks or unchecks them all, and its input
 * names them in `aria-controls`.
 * @stable
 */
export function Root({ ref, ...props }: ComponentProps<typeof single.Root>) {
  const key = props.value ?? 'on';
  const parent = !!props.parent;
  const item = group.useRoot((state, api) => ({
    checked: parent ? api.parentChecked() : state.value.includes(key),
    disabled: parent ? api.parentDisabled() : state.disabled,
    invalid: state.invalid,
    readOnly: state.readOnly,
    // A parent stands for the others, so it submits nothing.
    name: parent ? undefined : state.name,
    form: state.form,
    controls: parent ? state.itemIds || undefined : undefined,
    api,
  }));
  // After UI SDK 362a853e, 78a66e3a. Inside a group the Root joins it by its value, so an agent
  // reads it as one of the group's items and an agent's change to the group runs its own
  // `onCheckedChange` first. A parent joins as one, so the items get ids it can name.
  const internal = item?.api.internal;
  const own = props.onCheckedChange;
  const joins = internal
    ? (el: HTMLLabelElement | null) =>
        el ? (parent ? internal.joinParent() : internal.register(key, el, own)) : undefined
    : undefined;
  const joined = useMergedRef(ref, joins);
  if (!item) return <single.Root {...props} ref={ref} />;

  const { api } = item;
  const handleCheckedChange = (checked: CheckedState, details: ChangeDetails<CheckboxReason>) => {
    props.onCheckedChange?.(checked, details);
    // The group resets itself; an item's reset would toggle it a second time.
    if (details.canceled || details.reason === 'reset') return;
    const { reason, event } = details;
    if (parent) {
      // Each item restores its own state, so a parent's would undo theirs.
      if (reason === 'press') api.pressParent({ reason: 'item-press', event });
      // UI SDK: a mixed parent checks the rest; when only disabled ones are left unchecked, it
      // unchecks instead.
      else if (reason === 'imperative') {
        api.setAll(checked === true && !api.allEnabledChecked(), { event });
      }
      return;
    }
    if (reason === 'press') api.press(key, event);
    else api.setChild(key, checked === true, { reason, event });
  };
  return (
    <single.Root
      {...props}
      ref={joined}
      checked={item.checked}
      name={item.name}
      form={props.form ?? item.form}
      controls={item.controls}
      disabled={item.disabled || props.disabled}
      invalid={item.invalid || props.invalid}
      readOnly={item.readOnly || props.readOnly}
      onCheckedChange={handleCheckedChange}
    />
  );
}

Root.displayName = 'CheckboxRoot';
