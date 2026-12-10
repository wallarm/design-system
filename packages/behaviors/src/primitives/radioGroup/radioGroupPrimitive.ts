// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The radio group is ours (Zag's native radios); its toolbar membership (`scope`) is UI SDK 2d80edd8's.

import { createRovingFocus } from '../../behaviors/focus-and-keys/rovingFocus';
import type { RovingScope } from '../../behaviors/focus-and-keys/rovingScope';
import { bindSelectionIndicator } from '../../behaviors/lists/selectionIndicator';
import { labelInput } from '../../behaviors/selection/checked';
import { createSelection } from '../../behaviors/selection/selection';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { clickForKey } from '../../kernel/source';
import type { ChangeDetails, SlotEventContext, Store } from '../../kernel/types';

/** @stable */
export type RadioGroupReason = 'item-press' | 'list-navigation' | 'reset' | 'imperative';

/** @experimental */
export interface RadioGroupOptions {
  /** The checked item; `null` checks none (the first enabled radio then takes Tab). */
  value?: string | null;
  /** The checked item at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called before the change; `details.cancel()` keeps the current value. */
  onValueChange?: (value: string | null, details: ChangeDetails<RadioGroupReason>) => void;
  /** Disables every item. */
  disabled?: boolean;
  /** Every radio is `required` (native). */
  required?: boolean;
  /** `data-invalid` on the root and items, `aria-invalid` on the inputs (Zag). */
  invalid?: boolean;
  /** Every radio's input name. */
  name?: string;
  /** Every radio's input `form` (Zag). */
  form?: string;
  /**
   * `aria-readonly` on the root and `data-readonly` on the item parts; the radios stay focusable,
   * the arrows move focus, and the value is still submitted, but a click, Space or an arrow checks
   * nothing (UI SDK).
   */
  readOnly?: boolean;
  /**
   * Whether a read-only group's inputs stay enabled. `false` disables them natively, so they leave
   * Tab and the form (Zag). Defaults to true.
   */
  focusableWhenReadOnly?: boolean;
  /** `aria-orientation` and `data-orientation`; arrows on both axes move either way. Defaults to vertical. */
  orientation?: 'horizontal' | 'vertical';
  /**
   * Every enabled item (the label) is its own tab stop and the inputs leave Tab; Space or Enter on
   * an item checks it and moves focus to its input, where arrows work (Ark SegmentGroup).
   */
  itemTabStops?: boolean;
  /** Whether the arrow keys wrap from the last radio to the first (UI SDK). Defaults to true. */
  loop?: boolean;
  /**
   * The roving group its radios join, like the toolbar around it (`useToolbarScope()` in React,
   * UI SDK 2d80edd8): its one tab stop and arrows, which move without checking (Space and Enter
   * check), and its disabled, which leaves the radios focusable but checks nothing. `itemTabStops`
   * is off inside it. Read once, when a radio mounts. `null` joins none (the React part joins the
   * toolbar around on its own otherwise).
   */
  scope?: RovingScope | null;
}

/** @experimental */
export interface RadioGroupState {
  value: string | null;
  /** The radio holding the tab stop; seeded from the value so the first render has one. */
  stop: string | null;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
  name: string | undefined;
  form: string | undefined;
  readOnly: boolean;
  /** `focusableWhenReadOnly`. */
  readOnlyFocusable: boolean;
  orientation: 'horizontal' | 'vertical';
  itemTabStops: boolean;
  loop: boolean;
  /** The item under the pointer / pressed / whose input has keyboard focus: its control's look. */
  hover: string | null;
  active: string | null;
  focusVisible: string | null;
  /** Items whose ItemText / Description is mounted, so their input may reference it. */
  labelled: string[];
  described: string[];
  /** Whether its radios join a `scope`. */
  inScope: boolean;
  /** In a `scope`: the key there that holds the stop. */
  scopeStop: string | null;
  /** In a `scope`: the scope is disabled (a disabled toolbar or toolbar group). */
  scopeDisabled: boolean;
}

type ItemProps = { value: string; disabled?: boolean };
const itemProps = slotProps<ItemProps>({ value: true, disabled: true });
type ItemContext = SlotEventContext<RadioGroupState, unknown>;

const present = (flag: unknown) => (flag ? '' : undefined);
const isOff = (state: RadioGroupState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
// Disabled, read-only, or in a disabled scope: no change.
const isInert = (state: RadioGroupState, props: { disabled?: boolean }) =>
  isOff(state, props) || state.readOnly || state.scopeDisabled;
// Natively disabled: disabled, or read-only with `focusableWhenReadOnly: false` (Zag).
const isShut = (state: RadioGroupState, props: { disabled?: boolean }) =>
  isOff(state, props) || (state.readOnly && !state.readOnlyFocusable);
// A radio in a disabled scope stays focusable but never claims the stop while another can (UI SDK).
const rovingItem = (state: RadioGroupState, props: { disabled?: boolean }) => {
  const shut = isShut(state, props);
  return { disabled: shut || state.scopeDisabled, focusable: !shut };
};
const keyOf = (view: { key?: string }) => String(view.key);
const look = (state: RadioGroupState, key: string, props: ItemProps) => ({
  'data-state': state.value === key ? 'checked' : 'unchecked',
  'data-disabled': present(isOff(state, props) || state.scopeDisabled),
  'data-readonly': present(state.readOnly),
  'data-invalid': present(state.invalid),
  'data-orientation': state.orientation,
});
// A mounted part the input references: its key is listed once per part in the DOM, so a second
// part of the item keeps the reference, as `kernel/mounted.ts` counts them for a whole primitive.
const mounted = (store: Store<RadioGroupState>, field: 'labelled' | 'described', key: string) => {
  store.set({ [field]: [...store.get()[field], key] });
  return () => {
    const keys = store.get()[field];
    const at = keys.indexOf(key);
    store.set({ [field]: keys.filter((_, index) => index !== at) });
  };
};
// Hover / press of an item, off while it is disabled; only the main button presses.
const pointer = (field: 'hover' | 'active', on: boolean) => (event: Event, ctx: ItemContext) => {
  const key = String(ctx.key);
  const { store } = ctx;
  if (on && field === 'active' && (event as PointerEvent).button !== 0) return;
  const off = isOff(store.get(), ctx.props as ItemProps);
  const patch = on ? { [field]: off ? null : key } : { [field]: null };
  store.set(field === 'hover' && !on ? { hover: null, active: null } : patch);
};

/**
 * Radio group: native `input type="radio"`s inside labels, one tab stop, select follows focus; keys as native radios.
 * Its `indicator`, put inside the root, is the pill under the checked item (a segmented control):
 * Ark's inline style and `--left` / `--top` / `--width` / `--height`, `hidden` with nothing
 * checked, `data-activation-direction` and `data-moving` while it moves, as the tabs' indicator.
 * Position the root (`relative`).
 * @experimental
 */
export const radioGroup = definePrimitive({
  name: 'radio-group',
  state: (options: RadioGroupOptions): RadioGroupState => {
    const value = options.value ?? options.defaultValue ?? null;
    return {
      value,
      stop: value,
      disabled: false,
      required: false,
      invalid: false,
      name: undefined,
      form: undefined,
      readOnly: false,
      readOnlyFocusable: true,
      orientation: 'vertical',
      itemTabStops: false,
      loop: true,
      hover: null,
      active: null,
      focusVisible: null,
      labelled: [],
      described: [],
      inScope: false,
      scopeStop: null,
      scopeDisabled: false,
    };
  },
  sync: options => ({
    disabled: options.disabled ?? false,
    required: options.required ?? false,
    invalid: options.invalid ?? false,
    name: options.name,
    form: options.form,
    readOnly: options.readOnly ?? false,
    readOnlyFocusable: options.focusableWhenReadOnly ?? true,
    orientation: options.orientation ?? 'vertical',
    itemTabStops: options.itemTabStops ?? false,
    loop: options.loop ?? true,
    inScope: !!options.scope,
    scopeDisabled: !!options.scope?.disabled(),
  }),
  options: {
    orientation: 'string',
    focusableWhenReadOnly: 'boolean',
    value: 'string',
    scope: 'value',
  },
  api: ctx => {
    const change = createChange(ctx);
    // What a form reset goes back to: the first render's value (controlled or default).
    const initial = ctx.store.get().value;
    return {
      roving: createRovingFocus(ctx, {
        key: 'stop',
        orientation: () => 'both',
        loop: () => ctx.store.get().loop,
        preferred: state => state.value,
        remember: false,
      }),
      selection: createSelection(ctx, {
        key: 'value',
        mode: () => 'single',
        followFocus: () => true,
      }),
      reset: () => change('value', initial, { reason: 'reset' }),
      /** The roving group the radios join (the `scope` option), if any. */
      scope: () => ctx.options().scope,
      /** A radio's key in the `scope`, which holds members of other primitives too. */
      memberKey: (value: string) => `${ctx.id}:${value}`,
      /** The bound items (labels) by value, for the indicator. */
      items: () => {
        const items = new Map<string, HTMLElement>();
        for (const part of ctx.parts()) if (part.slot === 'item') items.set(part.key, part.el);
        return items;
      },
    };
  },
  agent: {
    actions: { setValue: (api, value: string) => api.selection.set([value]) },
    closed: true,
  },
  slots: {
    root: {
      role: 'radiogroup',
      attrs: state => ({
        'aria-orientation': state.orientation,
        'aria-disabled': state.disabled || state.scopeDisabled || undefined,
        'aria-required': state.required || undefined,
        'aria-readonly': state.readOnly || undefined,
        'data-orientation': state.orientation,
        'data-disabled': present(state.disabled || state.scopeDisabled),
        'data-invalid': present(state.invalid),
      }),
      bind: (el, ctx) => {
        const form = el.closest('form');
        // React puts each input's `checked` back after the native reset, as after an ignored click.
        const onReset = () => ctx.api.reset();
        form?.addEventListener('reset', onReset);
        // In a scope, its stop and disabled are the group's to show. Read the scope live: a
        // ToolbarGroup whose `disabled` flips hands a new one over the same toolbar.
        const follow = () => {
          const scope = ctx.api.scope();
          ctx.store.set({ scopeStop: scope?.stop() ?? null, scopeDisabled: !!scope?.disabled() });
        };
        follow();
        const unfollow = ctx.api.scope()?.follow(follow);
        return () => {
          unfollow?.();
          form?.removeEventListener('reset', onReset);
        };
      },
    },
    item: {
      props: itemProps,
      attrs: (state, view) => ({
        ...look(state, keyOf(view), view.props),
        tabIndex:
          state.itemTabStops && !state.inScope ? (isShut(state, view.props) ? -1 : 0) : undefined,
      }),
      // ponytail: hover/press tracked per group, as in checkbox; a shared interaction behavior
      // replaces both when more primitives draw these states.
      on: {
        pointerenter: pointer('hover', true),
        pointerleave: pointer('hover', false),
        pointerdown: pointer('active', true),
        pointerup: pointer('active', false),
        click: (_event, ctx) => labelInput(ctx.el, ctx.id('item-input', ctx.key)),
        keydown: (event, ctx) => {
          const { key } = event as KeyboardEvent;
          if (event.target !== ctx.el || (key !== ' ' && key !== 'Enter')) return;
          const state = ctx.store.get();
          if (!state.itemTabStops || state.inScope || isInert(state, ctx.props as ItemProps))
            return;
          event.preventDefault();
          const input = ctx.el.querySelector('input');
          input?.focus();
          if (input) clickForKey(input, event);
        },
      },
      bind: (el, ctx) => labelInput(el, ctx.id('item-input', ctx.key)),
      update: (el, ctx) => labelInput(el, ctx.id('item-input', ctx.key)),
    },
    indicator: {
      props: slotProps<{ followHover?: boolean }>({ followHover: true }),
      // Hidden until measured, as Ark's (the server render too); the indicator shows itself after.
      attrs: state => ({
        'aria-hidden': 'true',
        hidden: true,
        'data-orientation': state.orientation,
      }),
      bind: (el, ctx) =>
        bindSelectionIndicator(el, {
          list: () => el.parentElement,
          active: () => {
            const { value } = ctx.store.get();
            return value === null ? undefined : ctx.api.items().get(value);
          },
          items: () => ctx.api.items().values(),
          subscribe: listener => ctx.store.subscribe(listener),
          followHover: () => Boolean(ctx.props.followHover),
          orientation: () => ctx.store.get().orientation,
        }),
    },
    'item-control': {
      props: itemProps,
      attrs: (state, view) => {
        const key = keyOf(view);
        return {
          'aria-hidden': true,
          ...look(state, key, view.props),
          'data-hover': present(state.hover === key),
          'data-active': present(state.active === key),
          'data-focus-visible': present(state.focusVisible === key),
        };
      },
    },
    'item-text': {
      props: itemProps,
      attrs: (state, view) => ({
        id: view.id('item-text', keyOf(view)),
        ...look(state, keyOf(view), view.props),
      }),
      bind: (_el, ctx) => mounted(ctx.store, 'labelled', String(ctx.key)),
    },
    description: {
      props: itemProps,
      attrs: (_state, view) => ({ id: view.id('description', keyOf(view)) }),
      bind: (_el, ctx) => mounted(ctx.store, 'described', String(ctx.key)),
    },
    'item-input': {
      focus: 'roving',
      props: itemProps,
      attrs: (state, view) => {
        const key = keyOf(view);
        const off = isShut(state, view.props);
        return {
          type: 'radio',
          // Zag's: an unnamed group gets its own name, so the radios are one native group and submit.
          name: state.name ?? view.id('name'),
          form: state.form,
          value: key,
          checked: state.value === key,
          disabled: off || undefined,
          // A disabled scope checks nothing, so it can't leave the form missing a value either.
          required: (state.required && !state.scopeDisabled) || undefined,
          'aria-disabled': state.scopeDisabled && !off ? 'true' : undefined,
          'aria-invalid': state.invalid ? 'true' : undefined,
          tabIndex: state.inScope
            ? view.api.roving.tabIndex(state.scopeStop, view.api.memberKey(key), off)
            : state.itemTabStops
              ? -1
              : view.api.roving.tabIndex(state.stop, key, off),
          'aria-labelledby': state.labelled.includes(key) ? view.id('item-text', key) : undefined,
          'aria-describedby': state.described.includes(key)
            ? view.id('description', key)
            : undefined,
        };
      },
      on: {
        // A read-only radio that keeps focus (or one in a disabled scope): the click (a label's,
        // Space's) checks nothing.
        click: (event, ctx) => {
          const state = ctx.store.get();
          if (state.readOnly || state.scopeDisabled) event.preventDefault();
        },
        change: (event, ctx) => {
          if (!isInert(ctx.store.get(), ctx.props)) ctx.api.selection.press(String(ctx.key), event);
        },
        keydown: (event, ctx) => {
          // Space shows the press until keyup, as a pointer press does.
          if (event.key === ' ') ctx.store.set({ active: String(ctx.key) });
          const scope = ctx.api.scope();
          if (scope) {
            // In a scope, Enter checks, as Space does, and the arrows move without checking.
            if (event.key === 'Enter') {
              event.preventDefault();
              if (!isInert(ctx.store.get(), ctx.props))
                ctx.api.selection.press(String(ctx.key), event);
              return;
            }
            scope.keydown(event);
            // The native radios would check the next one.
            if (event.key.startsWith('Arrow')) event.preventDefault();
            return;
          }
          // Native radios: Home and End do nothing.
          if (event.key === 'Home' || event.key === 'End') return;
          const moved = ctx.api.roving.keydown(event);
          // An arrow at an end with `loop: false`: keep the native radio from wrapping.
          if (moved === undefined && !ctx.store.get().loop && event.key.startsWith('Arrow'))
            event.preventDefault();
          if (moved === undefined) return;
          // Focus moved by the keyboard is visible (jsdom can't tell for a radio still at tabindex -1).
          ctx.store.set({ focusVisible: moved });
          if (!ctx.store.get().readOnly) ctx.api.selection.focusMoved(moved, event);
        },
        keyup: (event, ctx) => {
          if (event.key === ' ') ctx.store.set({ active: null });
        },
        focus: (_event, ctx) =>
          ctx.store.set({
            focusVisible: ctx.el.matches(':focus-visible') ? String(ctx.key) : null,
          }),
        blur: (_event, ctx) => ctx.store.set({ focusVisible: null }),
      },
      // ponytail: the scope is read at bind; moving a mounted group into another needs a remount.
      bind: (el, ctx) => {
        const scope = ctx.api.scope();
        const item = rovingItem(ctx.store.get(), ctx.props);
        if (scope) return scope.register(ctx.api.memberKey(String(ctx.key)), el, item);
        return ctx.api.roving.register(String(ctx.key), el, item);
      },
      update: (_el, ctx) => {
        const scope = ctx.api.scope();
        const item = rovingItem(ctx.store.get(), ctx.props);
        if (scope) scope.update(ctx.api.memberKey(String(ctx.key)), item);
        else ctx.api.roving.update(String(ctx.key), item);
      },
    },
  },
});
