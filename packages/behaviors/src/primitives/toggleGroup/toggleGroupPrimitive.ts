// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { watchFieldsets } from '../../behaviors/form';
import { createRovingFocus } from '../../behaviors/rovingFocus';
import { createSelection } from '../../behaviors/selection';
import { itemIconPart } from '../../collections/itemIcon';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';

/** @stable */
export type ToggleGroupReason = 'item-press' | 'imperative';

interface ToggleGroupCommon {
  /** Disables every item. They stay focusable with `aria-disabled`, unless `focusableWhenDisabled` is false. */
  disabled?: boolean;
  /**
   * Whether a disabled item stays focusable and in the arrows' reach, marked `aria-disabled` (UI
   * SDK). `false` disables it natively and skips it (Ark). Defaults to true.
   */
  focusableWhenDisabled?: boolean;
  /** Which arrows move focus, and `data-orientation`. Defaults to horizontal. */
  orientation?: 'horizontal' | 'vertical';
  /** Whether the arrows wrap at the ends. Defaults to `true`. */
  loop?: boolean;
  /**
   * Whether the group roves focus itself (one tab stop, arrows). Defaults to `true`; `false` inside
   * a toolbar, whose items (each toggle item wrapped in one) rove instead (as Radix).
   */
  rovingFocus?: boolean;
}

/**
 * `multiple` absent: one pressed item or none; `multiple`: any set of them.
 * @experimental
 */
export type ToggleGroupOptions = ToggleGroupCommon &
  (
    | {
        /** Any set of items can be pressed. Default false. */
        multiple?: false;
        /** The pressed item; `null` presses none. */
        value?: string | null;
        /** The pressed item at first, uncontrolled. */
        defaultValue?: string | null;
        /** Called before the change; `details.cancel()` keeps the current value. */
        onValueChange?: (value: string | null, details: ChangeDetails<ToggleGroupReason>) => void;
        /** Whether pressing the pressed item clears it. Defaults to `true`. */
        deselectable?: boolean;
      }
    | {
        multiple: true;
        value?: string[];
        defaultValue?: string[];
        onValueChange?: (value: string[], details: ChangeDetails<ToggleGroupReason>) => void;
        deselectable?: never;
      }
  );

/** @experimental */
export interface ToggleGroupState {
  value: string | null | string[];
  /** The item holding the tab stop; seeded from the value so the first render has one. */
  stop: string | null;
  disabled: boolean;
  /** Inside a disabled `<fieldset>`, which an agent can't press in either. */
  formDisabled: boolean;
  orientation: 'horizontal' | 'vertical';
  rovingFocus: boolean;
  /** Disabled items stay focusable (`focusableWhenDisabled`). */
  focusable: boolean;
}

const present = (flag: unknown) => (flag ? '' : undefined);
const keysOf = (value: ToggleGroupState['value']) =>
  Array.isArray(value) ? value : value === null ? [] : [value];
const isOff = (state: ToggleGroupState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
const rovingItem = (state: ToggleGroupState, props: { disabled?: boolean }) => ({
  disabled: isOff(state, props),
  focusable: state.focusable,
});

/**
 * Toggle group (as Ark and Radix): `button`s with `aria-pressed` in a `role="group"`, one tab stop
 * and arrows between them, so it nests inside a toolbar. The APG has no pattern of its own for it.
 * As UI SDK, a disabled item stays focusable with `aria-disabled`, and a disabled group keeps its
 * tab stop; `focusableWhenDisabled: false` is Ark's native disabled. Items carry `aria-pressed` and
 * `data-pressed` (UI SDK), no `data-state` (it collided with a tooltip trigger's around an item); a
 * controller (`createToggleGroupController`) and the agent's `setValue` and `toggle` report reason
 * `imperative`. Differs from UI SDK: the value is `string | null` (or `string[]` with `multiple`),
 * and items are the group's own `item` parts, not `toggle` members (no member `onPressedChange`).
 * @experimental
 */
export const toggleGroup = definePrimitive({
  name: 'toggle-group',
  state: (options: ToggleGroupOptions): ToggleGroupState => {
    const value = options.value ?? options.defaultValue ?? (options.multiple ? [] : null);
    return {
      value,
      stop: keysOf(value)[0] ?? null,
      disabled: false,
      formDisabled: false,
      orientation: 'horizontal',
      rovingFocus: true,
      focusable: true,
    };
  },
  sync: options => ({
    disabled: options.disabled ?? false,
    orientation: options.orientation ?? 'horizontal',
    rovingFocus: options.rovingFocus ?? true,
    focusable: options.focusableWhenDisabled ?? true,
  }),
  options: {
    multiple: 'boolean',
    deselectable: 'boolean',
    loop: 'boolean',
    focusableWhenDisabled: 'boolean',
    value: 'value',
  },
  api: ctx => {
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => ctx.store.get().orientation,
      loop: () => ctx.options().loop ?? true,
      // The first pressed item in document order would need the items; the first in the value
      // is what a reader of `value` expects and what the server render can know.
      preferred: state => keysOf(state.value)[0] ?? null,
    });
    const selection = createSelection(ctx, {
      key: 'value',
      mode: () => (ctx.options().multiple ? 'multiple' : 'single'),
      deselect: () => ctx.options().deselectable ?? true,
    });
    const itemOf = (key: string) => {
      for (const part of ctx.parts()) if (part.slot === 'item' && part.key === key) return part;
      return undefined;
    };
    return {
      roving,
      selection,
      /** The pressed item, `null`, or the pressed items with `multiple`. */
      getValue: () => ctx.store.get().value,
      /** Sets the pressed items, each once (after UI SDK 926c640e); single mode keeps the first. False when canceled. */
      setValue: (value: string | string[] | null) =>
        selection.set(value === null ? [] : [...new Set([value].flat())]),
      /** Whether the item with this value is pressed. */
      isPressed: (value: string) => keysOf(ctx.store.get().value).includes(value),
      /**
       * Presses an item, or unpresses a pressed one, as a user would. A disabled item or group, a
       * value no item has, and unpressing with `deselectable: false` refuse it (false).
       */
      toggle(value: string) {
        const state = ctx.store.get();
        const keys = keysOf(state.value);
        const on = keys.includes(value);
        const item = itemOf(value);
        // UI SDK: a value no item on the page has is one a person can't press.
        if ((!item && !on) || state.formDisabled || isOff(state, item?.props ?? {})) return false;
        const { multiple, deselectable } = ctx.options();
        if (on && !multiple && deselectable === false) return false;
        const next = on ? keys.filter(key => key !== value) : multiple ? [...keys, value] : [value];
        return selection.set(next);
      },
      /** Moves focus to an item, or to the one that holds the group's tab stop. */
      focus(value?: string) {
        const state = ctx.store.get();
        const key = value ?? state.stop ?? keysOf(state.value)[0];
        if (key === undefined || key === null) return;
        if (state.rovingFocus) roving.focus(key);
        else itemOf(key)?.el.focus();
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string | string[] | null) => api.setValue(value),
      toggle: (api, value: string) => api.toggle(value),
    },
    closed: true,
  },
  slots: {
    root: {
      role: 'group',
      attrs: state => ({
        'data-orientation': state.orientation,
        'data-disabled': present(state.disabled),
      }),
      // The browser disables the items; only the agent bridge reads the state.
      bind: (el, ctx) => watchFieldsets(el, formDisabled => ctx.store.set({ formDisabled })),
    },
    item: {
      focus: 'roving',
      props: slotProps<{ value: string; disabled?: boolean }>({ value: true, disabled: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const on = keysOf(state.value).includes(key);
        const off = isOff(state, view.props);
        return {
          type: 'button',
          'aria-pressed': on,
          tabIndex: state.rovingFocus
            ? view.api.roving.tabIndex(state.stop, key, off && !state.focusable)
            : undefined,
          disabled: (off && !state.focusable) || undefined,
          'aria-disabled': off && state.focusable ? 'true' : undefined,
          // UI SDK's `data-pressed`, not `data-state`: a tooltip trigger around an item writes that.
          'data-pressed': present(on),
          'data-disabled': present(off),
          'data-orientation': state.orientation,
        };
      },
      press: (ctx, event) => {
        if (!isOff(ctx.store.get(), ctx.props)) ctx.api.selection.press(String(ctx.key), event);
      },
      on: {
        keydown: (event, ctx) => {
          if (ctx.store.get().rovingFocus) ctx.api.roving.keydown(event);
        },
      },
      // ponytail: read once at bind; flipping rovingFocus on a mounted group needs a remount.
      bind: (el, ctx) =>
        ctx.store.get().rovingFocus
          ? ctx.api.roving.register(String(ctx.key), el, rovingItem(ctx.store.get(), ctx.props))
          : undefined,
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), rovingItem(ctx.store.get(), ctx.props)),
    },
    // The toggle's icon part, inside an item; the group gets `data-has-icons`.
    'item-icon': itemIconPart<ToggleGroupState, unknown>({
      item: '[aria-pressed]',
      list: '[data-slot="toggle-group"]',
    }),
  },
});

/**
 * The toggle group's api, which a controller drives (UI SDK's methods on our value shape: `string |
 * null`, or `string[]` with `multiple`). Writes report reason `imperative`.
 * @experimental
 */
export type ToggleGroupApi = ReturnType<(typeof toggleGroup)['config']['api']>;

/**
 * A controller from `createToggleGroupController()`. Pass it as the Root's `controller`.
 * @experimental
 */
export type ToggleGroupController = ToggleGroupApi & ControllerSubscription;

/**
 * Presses and inspects a toggle group's items from outside it: a shortcut, a "Reset formatting"
 * button or a test. Pass it as the Root's `controller`.
 * @experimental
 */
export const createToggleGroupController = (): ToggleGroupController =>
  createController<ToggleGroupApi>();
