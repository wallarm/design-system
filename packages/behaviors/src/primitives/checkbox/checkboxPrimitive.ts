import { type CheckedState, labelInput, nextChecked } from '../../behaviors/checked';
import { createSelection } from '../../behaviors/selection';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { mounted } from '../../kernel/mounted';
import { inDocumentOrder } from '../../kernel/order';
import { changeSource, createDetails } from '../../kernel/source';
import type { ChangeDetails, Store } from '../../kernel/types';

/** @stable */
export type CheckboxReason = 'press' | 'reset' | 'imperative';
/** @stable */
export type CheckboxGroupReason = 'item-press' | 'reset' | 'imperative';

/** @experimental */
export interface CheckboxOptions {
  /** Checked, unchecked or `indeterminate`; pass it with `onCheckedChange` to control it. */
  checked?: CheckedState;
  /** The checked state at first, uncontrolled. */
  defaultChecked?: CheckedState;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: CheckedState, details: ChangeDetails<CheckboxReason>) => void;
  /** Disables the input; `data-disabled` on the parts. */
  disabled?: boolean;
  /** `required` on the input; `data-required` on the parts. */
  required?: boolean;
  /** `aria-invalid` on the input, `data-invalid` on the parts. */
  invalid?: boolean;
  /** Blocks a press and keeps focus; `data-readonly` on the parts, `aria-readonly` on the input (UI SDK). */
  readOnly?: boolean;
  /** The input's `name`: what a form submits it as. */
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
      /** Sets it from code or an agent (reason `imperative`, as UI SDK's); whether that state is now in effect. */
      setChecked(checked: CheckedState, event?: Event) {
        const { disabled, readOnly } = ctx.store.get();
        return (
          !disabled && !readOnly && change('checked', checked, { reason: 'imperative', event })
        );
      },
      reset: () => change('checked', initial, { reason: 'reset' }),
    };
  },
  agent: {
    actions: { setChecked: (api, checked: CheckedState) => api.setChecked(checked) },
    // After UI SDK cdc84c2c: the value it submits, which the agent leaves out while it's "on".
    read: state => ({ value: state.formValue }),
  },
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
        click: (_event, ctx) => labelInput(ctx.el, ctx.id('input')),
      },
      bind: (el, ctx) => labelInput(el, ctx.id('input')),
      update: (el, ctx) => labelInput(el, ctx.id('input')),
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
        'aria-readonly': state.readOnly ? 'true' : undefined,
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

type ItemCallback = (checked: CheckedState, details: ChangeDetails<CheckboxReason>) => void;

/** @experimental */
export interface CheckboxGroupOptions {
  /** The checked items' values. */
  value?: string[];
  /** The checked items at first, uncontrolled. */
  defaultValue?: string[];
  /** Called before an item is checked or unchecked; `details.cancel()` keeps the current value. */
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
    // After UI SDK 362a853e, 9827083a, 1f548040, 78a66e3a.
    // The checkboxes in the group, by value: their Roots register them (see `Checkbox.tsx`). An
    // item's element is its input, which its label names; a Root is a `label`, which names nothing.
    const children = new Map<string, { el: HTMLElement; own?: ItemCallback }>();
    const items = () =>
      inDocumentOrder([...children].map(([value, { el }]) => ({ value, el }))).map(
        ({ value, el }) => ({
          value,
          element: el.querySelector('input') ?? el,
          disabled: el.hasAttribute('data-disabled'),
        }),
      );
    // An agent presses as a person would, so each checkbox it changes hears first through its own
    // `onCheckedChange` and can cancel, as the checkbox's own press lets it.
    const heard = (next: string[]) => {
      const current = ctx.store.get().value;
      const changed = [
        ...next.filter(key => !current.includes(key)),
        ...current.filter(key => !next.includes(key)),
      ];
      return changed.every(key => {
        const own = children.get(key)?.own;
        if (!own) return true;
        const details = createDetails(
          { reason: 'imperative' as const },
          changeSource('imperative'),
        );

        own(next.includes(key), details);
        return !details.canceled;
      });
    };
    const agentSet = (next: string[]) => heard(next) && selection.set(next);
    return {
      selection,
      /** An item pressed: toggles its key. */
      press: (key: string, event?: Event) => selection.press(key, event),
      reset: () => change('value', initial, { reason: 'reset' }),
      /** @internal What the agent bridge and the checkbox Roots reach. */
      internal: {
        items,
        agentSet,
        /** Checks or unchecks every enabled checkbox; disabled ones keep their state. */
        setAll(checked: boolean) {
          if (ctx.store.get().disabled) return false;
          const current = ctx.store.get().value;
          const all = items();
          const next = checked
            ? [...new Set([...current, ...all.flatMap(item => (item.disabled ? [] : item.value))])]
            : current.filter(value => all.some(item => item.disabled && item.value === value));
          return agentSet(next);
        },
        /** A checkbox Root joins the group by its value, with its own `onCheckedChange`. */
        register(value: string, el: HTMLElement, own?: ItemCallback) {
          const child = { el, own };
          children.set(value, child);
          return () => {
            if (children.get(value) === child) children.delete(value);
          };
        },
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string | string[]) =>
        api.internal.agentSet(typeof value === 'string' ? [value] : value),
      setAll: (api, checked: boolean) => api.internal.setAll(checked),
    },
    closed: true,
    items: api => api.internal.items(),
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
