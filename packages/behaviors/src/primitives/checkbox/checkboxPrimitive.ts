import { type CheckedState, clickOwnInput, nextChecked } from '../../behaviors/checked';
import { createSelection } from '../../behaviors/selection';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import type { ChangeDetails, Store } from '../../kernel/types';

/** @stable */
export type CheckboxReason = 'press' | 'reset';
/** @stable */
export type CheckboxGroupReason = 'item-press' | 'reset';

/** @experimental */
export interface CheckboxOptions {
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: CheckedState, details: ChangeDetails<CheckboxReason>) => void;
  disabled?: boolean;
  required?: boolean;
  /** `aria-invalid` on the input, `data-invalid` on the parts. */
  invalid?: boolean;
  /** Blocks a press and keeps focus; `data-readonly` on the parts, nothing on the input (Zag). */
  readOnly?: boolean;
  name?: string;
  /** Sent as `name=value` while checked. Defaults to "on". Inside a group, the item's key. */
  value?: string;
}

/** @experimental */
export interface CheckboxState {
  checked: CheckedState;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
  readOnly: boolean;
  name: string | undefined;
  formValue: string;
  /** Pointer over the label / pressed on it / keyboard focus on the input: the control's look. */
  hover: boolean;
  active: boolean;
  focusVisible: boolean;
  /** A Label / Description is mounted, so the input may reference it. */
  labelled: boolean;
  described: boolean;
}

const present = (flag: unknown) => (flag ? '' : undefined);
const stateOf = (checked: CheckedState) =>
  checked === 'indeterminate' ? 'indeterminate' : checked ? 'checked' : 'unchecked';
const look = (state: CheckboxState) => ({
  'data-state': stateOf(state.checked),
  'data-disabled': present(state.disabled),
  'data-invalid': present(state.invalid),
  'data-readonly': present(state.readOnly),
  'data-required': present(state.required),
});
// A mounted part the input references: set while it's in the DOM.
const mounted = (store: Store<CheckboxState>, key: 'labelled' | 'described') => {
  store.set({ [key]: true });
  return () => store.set({ [key]: false });
};

/**
 * Keeps the input's `checked` and `indeterminate` on the state: `indeterminate` is a DOM property
 * only, and a click or a form reset changes both before (or without) the state following.
 */
function bindInput(
  el: HTMLInputElement,
  store: Store<CheckboxState>,
  reset: () => void,
): () => void {
  const sync = () => {
    const { checked } = store.get();
    el.indeterminate = checked === 'indeterminate';
    el.checked = checked === true;
  };
  sync();
  const unsubscribe = store.subscribe(sync);
  const { form } = el;
  // The reset event comes before the form resets its controls: put the state back after it.
  const onReset = () => {
    reset();
    setTimeout(sync);
  };
  form?.addEventListener('reset', onReset);
  return () => {
    unsubscribe();
    form?.removeEventListener('reset', onReset);
  };
}

/**
 * Checkbox (APG): a native `input type="checkbox"` inside a label, tri-state.
 * @experimental
 */
export const checkbox = definePrimitive({
  name: 'checkbox',
  state: (options: CheckboxOptions): CheckboxState => ({
    checked: options.checked ?? options.defaultChecked ?? false,
    disabled: false,
    required: false,
    invalid: false,
    readOnly: false,
    name: undefined,
    formValue: 'on',
    hover: false,
    active: false,
    focusVisible: false,
    labelled: false,
    described: false,
  }),
  sync: options => ({
    disabled: options.disabled ?? false,
    required: options.required ?? false,
    invalid: options.invalid ?? false,
    readOnly: options.readOnly ?? false,
    name: options.name,
    formValue: options.value ?? 'on',
  }),
  controlled: ['checked'],
  options: { value: 'string', checked: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    // What a form reset goes back to: the first render's state (controlled or default).
    const initial = ctx.store.get().checked;
    return {
      toggle(event?: Event) {
        const { checked, disabled, readOnly } = ctx.store.get();
        if (!disabled && !readOnly)
          change('checked', nextChecked(checked), { reason: 'press', event });
      },
      /** Sets it as a press would (reason `press`); whether that state is now in effect. */
      setChecked(checked: CheckedState, event?: Event) {
        const { disabled, readOnly } = ctx.store.get();
        return !disabled && !readOnly && change('checked', checked, { reason: 'press', event });
      },
      reset: () => change('checked', initial, { reason: 'reset' }),
    };
  },
  agent: { actions: { setChecked: (api, checked: CheckedState) => api.setChecked(checked) } },
  slots: {
    root: {
      attrs: look,
      // ponytail: hover/press tracked per checkbox; a shared interaction behavior (hover, press,
      // focus-visible) replaces it when more primitives draw these states.
      on: {
        pointerenter: (_event, ctx) => ctx.store.set({ hover: !ctx.store.get().disabled }),
        pointerleave: (_event, ctx) => ctx.store.set({ hover: false, active: false }),
        pointerdown: (_event, ctx) => ctx.store.set({ active: !ctx.store.get().disabled }),
        pointerup: (_event, ctx) => ctx.store.set({ active: false }),
        click: (event, ctx) => clickOwnInput(event, ctx.el),
      },
    },
    control: {
      attrs: state => ({
        'aria-hidden': true,
        ...look(state),
        'data-hover': present(state.hover),
        'data-active': present(state.active),
        'data-focus-visible': present(state.focusVisible),
      }),
    },
    label: {
      attrs: (state, view) => ({ id: view.id('label'), ...look(state) }),
      bind: (_el, ctx) => mounted(ctx.store, 'labelled'),
    },
    description: {
      attrs: (_state, view) => ({ id: view.id('description') }),
      bind: (_el, ctx) => mounted(ctx.store, 'described'),
    },
    input: {
      attrs: (state, view) => ({
        type: 'checkbox',
        checked: state.checked === true,
        disabled: state.disabled || undefined,
        required: state.required || undefined,
        name: state.name,
        value: state.formValue,
        'aria-labelledby': state.labelled ? view.id('label') : undefined,
        'aria-describedby': state.described ? view.id('description') : undefined,
        'aria-invalid': state.invalid ? 'true' : undefined,
      }),
      on: {
        change: (event, ctx) => {
          ctx.api.toggle(event);
          // A canceled or ignored change (read-only too): the click already flipped the DOM.
          const { checked } = ctx.store.get();
          (ctx.el as HTMLInputElement).indeterminate = checked === 'indeterminate';
        },
        focus: (_event, ctx) => ctx.store.set({ focusVisible: ctx.el.matches(':focus-visible') }),
        blur: (_event, ctx) => ctx.store.set({ focusVisible: false }),
      },
      bind: (el, ctx) => bindInput(el as HTMLInputElement, ctx.store, ctx.api.reset),
    },
  },
});

/** @experimental */
export interface CheckboxGroupOptions {
  /** The checked items' values. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails<CheckboxGroupReason>) => void;
  /** Disables every item. */
  disabled?: boolean;
  /** Marks every item invalid. */
  invalid?: boolean;
  /** Makes every item read-only (Ark passes it to each item); nothing on the group itself. */
  readOnly?: boolean;
  /** Every item's input name. */
  name?: string;
}

/** @experimental */
export interface CheckboxGroupState {
  value: string[];
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  name: string | undefined;
}

/**
 * A group of checkboxes over one `string[]` value (multiple selection). Its items are `checkbox`
 * Roots inside it, keyed by their `value` (see `Checkbox.tsx`).
 * @experimental
 */
export const checkboxGroup = definePrimitive({
  name: 'checkbox-group',
  options: { value: 'list' },
  state: (options: CheckboxGroupOptions): CheckboxGroupState => ({
    value: options.value ?? options.defaultValue ?? [],
    disabled: false,
    invalid: false,
    readOnly: false,
    name: undefined,
  }),
  sync: options => ({
    disabled: options.disabled ?? false,
    invalid: options.invalid ?? false,
    readOnly: options.readOnly ?? false,
    name: options.name,
  }),
  api: ctx => {
    const selection = createSelection(ctx, { key: 'value', mode: () => 'multiple' });
    const change = createChange(ctx);
    const initial = ctx.store.get().value;
    return {
      selection,
      /** An item pressed: toggles its key. */
      press: (key: string, event?: Event) => selection.press(key, event),
      reset: () => change('value', initial, { reason: 'reset' }),
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string | string[]) =>
        api.selection.set(typeof value === 'string' ? [value] : value),
    },
  },
  slots: {
    root: {
      // No data-disabled, as Ark: its items carry the disabled state.
      role: 'group',
      bind: (el, ctx) => {
        const form = el.closest('form');
        const onReset = () => ctx.api.reset();
        form?.addEventListener('reset', onReset);
        return () => form?.removeEventListener('reset', onReset);
      },
    },
  },
});
