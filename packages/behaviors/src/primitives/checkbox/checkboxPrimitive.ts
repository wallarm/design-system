// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.

import { VISUALLY_HIDDEN } from '../../behaviors/fields-and-forms/formControl';
import {
  type CheckedState,
  groupChecked,
  labelInput,
  nextChecked,
} from '../../behaviors/selection/checked';
import { createSelection } from '../../behaviors/selection/selection';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { mounted } from '../../kernel/mounted';
import { viewOf } from '../../kernel/narrow';
import { inDocumentOrder } from '../../kernel/order';
import type { ChangeOptions } from '../../kernel/reasons';
import { changeSource, createDetails } from '../../kernel/source';
import type { ChangeDetails, Store } from '../../kernel/types';

/**
 * Why a checkbox wants to change: a press, a form reset, the browser restoring it (back navigation,
 * autofill), or a controller, `api` or agent call.
 * @stable
 */
export type CheckboxReason = 'press' | 'reset' | 'restore' | 'imperative';
/**
 * Why a checkbox group's value wants to change: an item's (or the parent's) press, a form reset,
 * the browser restoring an item, or a controller, `api` or agent call.
 * @stable
 */
export type CheckboxGroupReason = 'item-press' | 'reset' | 'restore' | 'imperative';
/**
 * What a checkbox's write methods take besides the value: `{ reason, event }`.
 * @stable
 */
export type CheckboxChangeOptions = ChangeOptions<CheckboxReason>;
/**
 * What a checkbox group's write methods take besides the value: `{ reason, event }`.
 * @stable
 */
export type CheckboxGroupChangeOptions = ChangeOptions<CheckboxGroupReason>;

/**
 * `Mixed` is `'indeterminate'` for a checkbox, `never` for a control that is only on or off.
 * @experimental
 */
export interface CheckboxOptions<Mixed extends 'indeterminate' = 'indeterminate'> {
  /** Checked, unchecked or `indeterminate`; pass it with `onCheckedChange` to control it. */
  checked?: boolean | Mixed;
  /** The checked state at first, uncontrolled. */
  defaultChecked?: boolean | Mixed;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: boolean | Mixed, details: ChangeDetails<CheckboxReason>) => void;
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
  /** The id of a form the input belongs to, when it sits outside it. Inside a group, the group's. */
  form?: string;
  /**
   * Inside a `CheckboxGroupRoot`: makes it the group's parent ("select all"). It shows checked,
   * unchecked or indeterminate from the group, checks or unchecks every enabled checkbox in it, names
   * them in `aria-controls` and submits nothing. Outside a group it does nothing.
   */
  parent?: boolean;
  /** The input's `aria-controls`: the ids of the checkboxes a parent checks (set by the parts). */
  controls?: string;
}

/** @experimental */
export interface CheckboxState<Mixed extends 'indeterminate' = 'indeterminate'> {
  checked: boolean | Mixed;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
  readOnly: boolean;
  name: string | undefined;
  formValue: string;
  form: string | undefined;
  controls: string | undefined;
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
  restore: (checked: boolean) => void,
): () => void {
  const sync = () => {
    const { checked } = store.get();
    el.indeterminate = checked === 'indeterminate';
    el.checked = checked === true;
  };
  // After UI SDK toggle-control `restore`: the browser put back a checkedness the page rendered
  // otherwise (back navigation, autofill) before this bind. The checkbox takes it
  // (reason `restore`), rather than writing over it.
  if (el.checked !== el.defaultChecked && el.defaultChecked === (store.get().checked === true)) {
    restore(el.checked);
  }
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
 * A checkbox primitive named `name`, tri-state with `Mixed` = `'indeterminate'`, on or off only
 * with `never` (a switch).
 * @internal
 */
/*! @__NO_SIDE_EFFECTS__ */ export function checkboxWith<Mixed extends 'indeterminate'>(
  name: string,
) {
  return definePrimitive({
    name,
    state: (options: CheckboxOptions<Mixed>): CheckboxState<Mixed> => ({
      checked: options.checked ?? options.defaultChecked ?? false,
      disabled: false,
      required: false,
      invalid: false,
      readOnly: false,
      name: undefined,
      formValue: 'on',
      form: undefined,
      controls: undefined,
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
      form: options.form,
      controls: options.controls,
    }),
    controlled: ['checked'],
    options: { value: 'string', checked: 'boolean', parent: 'boolean' },
    api: ctx => {
      const change = createChange(ctx);
      // What a form reset goes back to: the first render's state (controlled or default).
      const initial = ctx.store.get().checked;
      const api = {
        /** Whether it's checked: `true`, `false` or `"indeterminate"`. */
        getChecked: () => ctx.store.get().checked,
        /** Sets it, as a user would (reason `imperative` by default); disabled or read-only ignores it. */
        setChecked(
          checked: boolean | Mixed,
          { reason = 'imperative', event }: CheckboxChangeOptions = {},
        ): boolean {
          const { disabled, readOnly } = ctx.store.get();
          return !disabled && !readOnly && change('checked', checked, { reason, event });
        },
        /** Checks it, or unchecks it; an indeterminate checkbox becomes checked. */
        toggle: (options?: CheckboxChangeOptions) =>
          api.setChecked(nextChecked(ctx.store.get().checked), options),
        /** Moves focus to its input. */
        focus: () => {
          for (const part of ctx.parts()) if (part.slot === 'input') part.el.focus();
        },
        reset: () => change('checked', initial, { reason: 'reset' }),
        /** @internal The browser's restored checkedness; applies while disabled or read-only, as a native input's. */
        restore: (checked: boolean) => change('checked', checked, { reason: 'restore' }),
      };
      return api;
    },
    agent: {
      actions: { setChecked: (api, checked: boolean | Mixed) => api.setChecked(checked) },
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
      // Ark's: inside the control, `hidden` unless the state is checked (or, with `indeterminate`,
      // indeterminate).
      indicator: {
        props: slotProps<{ indeterminate?: boolean }>({ indeterminate: 'boolean' }),
        attrs: (state, { props }) => ({
          'aria-hidden': true,
          hidden:
            (props.indeterminate ? state.checked !== 'indeterminate' : state.checked !== true) ||
            undefined,
          ...look(state),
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
          form: state.form,
          'aria-controls': state.controls,
          'aria-labelledby': state.labelled ? view.id('label') : undefined,
          'aria-describedby': state.described ? view.id('description') : undefined,
          'aria-invalid': state.invalid ? 'true' : undefined,
        }),
        on: {
          change: (event, ctx) => {
            ctx.api.toggle({ reason: 'press', event });
            // A canceled or ignored change (read-only too): the click already flipped the DOM.
            const { checked } = ctx.store.get();
            const { el } = ctx;
            if (el instanceof viewOf(el).HTMLInputElement) {
              el.indeterminate = checked === 'indeterminate';
            }
          },
          focus: (_event, ctx) => ctx.store.set({ focusVisible: ctx.el.matches(':focus-visible') }),
          blur: (_event, ctx) => ctx.store.set({ focusVisible: false }),
        },
        bind: (el, ctx) =>
          // A controlled checkbox (a group's item too) hears the restore, and its owner decides.
          el instanceof viewOf(el).HTMLInputElement
            ? bindInput(el, ctx.store, ctx.api.reset, ctx.api.restore)
            : undefined,
      },
    },
  });
}

/**
 * Checkbox (APG): a native `input type="checkbox"` inside a label, tri-state.
 * @experimental
 */
export const checkbox = checkboxWith<'indeterminate'>('checkbox');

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
  /** The id of a form every item belongs to, when the group isn't inside it. */
  form?: string;
  /**
   * Blocks form submission until at least one enabled item is checked, with the browser's own
   * message: render the `Input` part (a hidden checkbox that carries it).
   */
  required?: boolean;
  /**
   * Every value a parent checkbox checks. Without it, the parent checks the items in the group.
   * Pass it to render the parent right on the server.
   */
  allValues?: string[];
  /**
   * What a parent checkbox counts. `'all'` (UI SDK): every item, so a disabled unchecked one keeps
   * it indeterminate. `'enabled'` (DS Selection's select all): only enabled items, and the parent is
   * disabled while none is. Either way a parent's press keeps disabled items as they are.
   * Defaults to `'all'`.
   */
  parentCounts?: 'all' | 'enabled';
}

/** @experimental */
export interface CheckboxGroupState {
  value: string[];
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  name: string | undefined;
  form: string | undefined;
  required: boolean;
  allValues: string[] | undefined;
  parentCounts: 'all' | 'enabled';
  /** The values of the items in the page, in document order (they join as they mount). */
  inPage: string[];
  /** The disabled ones among them. */
  locked: string[];
  /** Their inputs' ids, for a parent's `aria-controls`. */
  itemIds: string;
}

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);
// The values a parent counts and checks.
const counted = (state: CheckboxGroupState) => {
  const all = state.allValues ?? state.inPage;
  return state.parentCounts === 'enabled'
    ? all.filter(value => !state.locked.includes(value))
    : all;
};
const groupSettings = (options: CheckboxGroupOptions) => ({
  disabled: options.disabled ?? false,
  invalid: options.invalid ?? false,
  readOnly: options.readOnly ?? false,
  name: options.name,
  form: options.form,
  required: options.required ?? false,
  allValues: options.allValues,
  parentCounts: options.parentCounts ?? 'all',
});

/**
 * A group of checkboxes over one `string[]` value (multiple selection). Its items are `checkbox`
 * Roots inside it, keyed by their `value` (see `Checkbox.tsx`). A Root with `parent` is its "select
 * all" (UI SDK `checkbox-group` parent): checked, unchecked or indeterminate from the items, its
 * press checks every enabled item (unchecks them once all are), and its input's `aria-controls`
 * names theirs. The `input` slot is a hidden checkbox that carries `required`.
 *
 * Differs from UI SDK: a parent's press goes through `onValueChange` with reason `item-press` and
 * no item's own callback (an agent's `setAll` asks each item's own first, as before); no restore of
 * the whole group (each item restores its own); `parentCounts: 'enabled'` is ours, for DS
 * Selection, whose select all also drops selected disabled items — kept here (they keep their state).
 * @experimental
 */
export const checkboxGroup = definePrimitive({
  name: 'checkbox-group',
  options: { value: 'list', allValues: 'list' },
  state: (options: CheckboxGroupOptions): CheckboxGroupState => ({
    value: options.value ?? options.defaultValue ?? [],
    ...groupSettings(options),
    inPage: [],
    locked: [],
    itemIds: '',
  }),
  sync: groupSettings,
  api: ctx => {
    const selection = createSelection(ctx, { key: 'value', mode: () => 'multiple' });
    const change = createChange(ctx);
    const initial = ctx.store.get().value;
    // After UI SDK 362a853e, 9827083a, 1f548040, 78a66e3a.
    // The checkboxes in the group, by value: their Roots register them (see `Checkbox.tsx`). An
    // item's element is its input, which its label names; a Root is a `label`, which names nothing.
    const children = new Map<string, { el: HTMLElement; own?: ItemCallback }>();
    const items = () =>
      inDocumentOrder(
        [...children].flatMap(([value, { el }]) => (el.isConnected ? [{ value, el }] : [])),
      ).map(({ value, el }) => ({
        value,
        element: el.querySelector('input') ?? el,
        disabled: el.hasAttribute('data-disabled'),
      }));
    // The items in the page, a microtask after one joins, leaves or changes (UI SDK `refreshChildren`).
    let queued = false;
    // Parents and required inputs in the page: only they read the items, so a group without one
    // keeps no list (no render) and gives its items no ids (Ark).
    let parents = 0;
    let readers = 0;
    const refresh = () => {
      if (queued || !(parents || readers)) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        const list = items();
        const next = {
          inPage: list.map(item => item.value),
          locked: list.flatMap(item => (item.disabled ? [item.value] : [])),
          itemIds: (parents ? list : [])
            .map(({ value, element }) => {
              element.id ||= `${ctx.id}-${value.replace(/[\s%]/g, encodeURIComponent)}`;
              return element.id;
            })
            .join(' '),
        };
        const state = ctx.store.get();
        if (
          !same(next.inPage, state.inPage) ||
          !same(next.locked, state.locked) ||
          next.itemIds !== state.itemIds
        ) {
          ctx.store.set(next);
        }
      });
    };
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
    const write = (next: string[], { reason = 'imperative', event }: CheckboxGroupChangeOptions) =>
      !ctx.store.get().disabled && change('value', next, { reason, event });
    // Every enabled value checked or none, after UI SDK `setAll`: disabled items keep their state,
    // and values outside the parent's (not an item's, not in `allValues`) drop.
    const allNext = (checked: boolean) => {
      const list = items();
      const locked = new Set(list.flatMap(item => (item.disabled ? [item.value] : [])));
      const { value, allValues } = ctx.store.get();
      const kept = value.filter(key => locked.has(key));
      const all = allValues ?? list.map(item => item.value);
      return checked ? [...kept, ...all.filter(key => !locked.has(key))] : kept;
    };
    const api = {
      selection,
      /** The checked values. */
      getValue: () => ctx.store.get().value,
      /** Sets the checked values, as a user would. A disabled group ignores it. */
      setValue: (value: string[], options: CheckboxGroupChangeOptions = {}) =>
        write([...value], options),
      /** Checks or unchecks every enabled item; disabled ones keep their state. */
      setAll: (checked: boolean, options: CheckboxGroupChangeOptions = {}) =>
        write(allNext(checked), options),
      /** Checks or unchecks one item (an item's own change: an `api` call or the browser's restore). */
      setChild: (key: string, checked: boolean, options: CheckboxGroupChangeOptions = {}) => {
        const rest = ctx.store.get().value.filter(item => item !== key);
        return write(checked ? [...rest, key] : rest, options);
      },
      /** A parent checkbox's state: checked when every value it counts is, indeterminate when some are. */
      parentChecked: (): CheckedState =>
        groupChecked(counted(ctx.store.get()), ctx.store.get().value),
      /** Whether a parent checkbox is disabled: the group is, or it counts enabled items and none is. */
      parentDisabled: () => {
        const state = ctx.store.get();
        return state.disabled || (state.parentCounts === 'enabled' && !counted(state).length);
      },
      /** Whether every enabled item a parent counts is checked, so its press can only uncheck (UI SDK). */
      allEnabledChecked() {
        const state = ctx.store.get();
        return counted(state).every(key => state.locked.includes(key) || state.value.includes(key));
      },
      /**
       * A parent's press: checks every enabled item, or unchecks them all when no enabled one is
       * left unchecked (UI SDK). Pass reason `item-press` for a person's press.
       */
      pressParent: (options: CheckboxGroupChangeOptions = {}) =>
        write(allNext(!api.allEnabledChecked()), options),
      /** An item pressed: toggles its key. */
      press: (key: string, event?: Event) => selection.press(key, event),
      /** Moves focus to the first enabled item. */
      focus: () =>
        items()
          .find(item => !item.disabled)
          ?.element.focus(),
      reset: () => change('value', initial, { reason: 'reset' }),
      /** @internal What the agent bridge and the checkbox Roots reach. */
      internal: {
        items,
        agentSet,
        refresh,
        /** Checks or unchecks every enabled checkbox; disabled ones keep their state. */
        setAll(checked: boolean) {
          return !ctx.store.get().disabled && agentSet(allNext(checked));
        },
        /** A parent checkbox joins the group, so the items get ids for its `aria-controls`. */
        joinParent() {
          parents += 1;
          refresh();
          return () => {
            parents -= 1;
          };
        },
        /** The required input reads the items too. */
        joinReader() {
          readers += 1;
          refresh();
          return () => {
            readers -= 1;
          };
        },
        /** A checkbox Root joins the group by its value, with its own `onCheckedChange`. */
        register(value: string, el: HTMLElement, own?: ItemCallback) {
          const child = { el, own };
          children.set(value, child);
          refresh();
          return () => {
            if (children.get(value) === child) children.delete(value);
            refresh();
          };
        },
      },
    };
    return api;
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
        const { form: id } = ctx.store.get();
        const form = id ? el.ownerDocument.getElementById(id) : el.closest('form');
        const onReset = () => ctx.api.reset();
        form?.addEventListener('reset', onReset);
        // An item disabled or enabled: read the items again (UI SDK `refreshChildren`).
        const observer = new MutationObserver(ctx.api.internal.refresh);
        observer.observe(el, { subtree: true, attributeFilter: ['data-disabled'] });
        return () => {
          observer.disconnect();
          form?.removeEventListener('reset', onReset);
        };
      },
    },
    // UI SDK `group-input`: a hidden, unnamed checkbox that carries the group's `required`, so the
    // browser blocks a submit until an enabled item is checked. The items submit the values.
    input: {
      attrs: state => ({
        type: 'checkbox',
        form: state.form,
        required: state.required || undefined,
        disabled: state.disabled || undefined,
        'aria-hidden': true,
        tabIndex: -1,
        style: VISUALLY_HIDDEN,
      }),
      bind: (el, ctx) => {
        const input = el;
        if (!(input instanceof viewOf(input).HTMLInputElement)) return;
        const sync = () => {
          const { value, inPage, locked } = ctx.store.get();
          input.checked = value.some(key => inPage.includes(key) && !locked.includes(key));
        };
        sync();
        const unsubscribe = ctx.store.subscribe(sync);
        const leave = ctx.api.internal.joinReader();
        // The browser focuses it to show its message: focus goes on to the first enabled item.
        const onFocus = () => ctx.api.focus();
        input.addEventListener('focus', onFocus);
        return () => {
          leave();
          unsubscribe();
          input.removeEventListener('focus', onFocus);
        };
      },
    },
  },
});

/**
 * The checkbox's api, which a controller drives: `getChecked`, `setChecked(checked, options)`,
 * `toggle(options)` and `focus` (UI SDK's), with reason `imperative` by default.
 * @stable
 */
export type CheckboxApi = ReturnType<(typeof checkbox)['config']['api']>;

/**
 * A controller from `createCheckboxController()`. Pass it as the Root's `controller`.
 * @stable
 */
export type CheckboxController = CheckboxApi & ControllerSubscription;

/**
 * Toggles and inspects a checkbox from outside it, like a keyboard shortcut or a test. Pass it as
 * the Root's `controller`.
 * @stable
 */
export const createCheckboxController = (): CheckboxController => createController<CheckboxApi>();

/**
 * The checkbox group's api, which a controller drives: `getValue`, `setValue(value, options)`,
 * `setAll(checked, options)` and `focus` (UI SDK's), with reason `imperative` by default.
 * @stable
 */
export type CheckboxGroupApi = ReturnType<(typeof checkboxGroup)['config']['api']>;

/**
 * A controller from `createCheckboxGroupController()`. Pass it as the Root's `controller`.
 * @stable
 */
export type CheckboxGroupController = CheckboxGroupApi & ControllerSubscription;

/**
 * Checks and inspects a checkbox group from outside it. Pass it as the Root's `controller`.
 * @stable
 */
export const createCheckboxGroupController = (): CheckboxGroupController =>
  createController<CheckboxGroupApi>();
