import { watchFieldsets } from '../../behaviors/form';
import { createRovingFocus } from '../../behaviors/rovingFocus';
import { createSelection } from '../../behaviors/selection';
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
 * tab stop; `focusableWhenDisabled: false` is Ark's native disabled.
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
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => ctx.store.get().orientation,
      loop: () => ctx.options().loop ?? true,
      // The first pressed item in document order would need the items; the first in the value
      // is what a reader of `value` expects and what the server render can know.
      preferred: state => keysOf(state.value)[0] ?? null,
    }),
    selection: createSelection(ctx, {
      key: 'value',
      mode: () => (ctx.options().multiple ? 'multiple' : 'single'),
      deselect: () => ctx.options().deselectable ?? true,
    }),
  }),
  agent: {
    actions: {
      // After UI SDK 926c640e: each value once.
      setValue: (api, value: string | string[] | null) =>
        api.selection.set(value === null ? [] : [...new Set([value].flat())]),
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
          'data-state': on ? 'on' : 'off',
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
  },
});
