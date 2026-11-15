import { createRovingFocus } from '../../behaviors/rovingFocus';
import { createSelection, type SelectionReason } from '../../behaviors/selection';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';

export type ListboxReason = Exclude<SelectionReason, 'list-navigation'>;

interface ListboxCommon {
  /** Disables every option. */
  disabled?: boolean;
  /** Which arrows move focus, `aria-orientation` and `data-orientation`. Defaults to vertical. */
  orientation?: 'horizontal' | 'vertical';
  /** Whether the arrows wrap at the ends. Defaults to `false` (APG listbox). */
  loop?: boolean;
}

/** `multiple` absent: one selected option or none; `multiple`: any set, with Shift ranges and Ctrl+A. */
export type ListboxOptions = ListboxCommon &
  (
    | {
        multiple?: false;
        /** The selected option; `null` selects none. */
        value?: string | null;
        defaultValue?: string | null;
        /** Called before the change; `details.cancel()` keeps the current value. */
        onValueChange?: (value: string | null, details: ChangeDetails<ListboxReason>) => void;
        /** Whether pressing the selected option clears it. Defaults to `false`. */
        deselectable?: boolean;
      }
    | {
        multiple: true;
        value?: string[];
        defaultValue?: string[];
        onValueChange?: (value: string[], details: ChangeDetails<ListboxReason>) => void;
        deselectable?: never;
      }
  );

export interface ListboxState {
  value: string | null | string[];
  /** The option holding the tab stop; seeded from the value so the first render has one. */
  stop: string | null;
  disabled: boolean;
  orientation: 'horizontal' | 'vertical';
  multiple: boolean;
  /** Groups whose GroupLabel is mounted, so the group may reference it. */
  labelled: string[];
}

type ItemProps = { value: string; disabled?: boolean };
const itemProps = slotProps<ItemProps>({ value: true, disabled: true });

const present = (flag: unknown) => (flag ? '' : undefined);
const keysOf = (value: ListboxState['value']) =>
  Array.isArray(value) ? value : value === null ? [] : [value];
const isOff = (state: ListboxState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
const isOn = (state: ListboxState, key: string) => keysOf(state.value).includes(key);
// What an option's text, description and indicator repeat of it (as Ark's item parts).
const look = (state: ListboxState, key: string, props: ItemProps) => ({
  'data-state': isOn(state, key) ? 'checked' : 'unchecked',
  'data-disabled': present(isOff(state, props)),
});
const isRangeKey = (key: string) => key.startsWith('Arrow') || key === 'Home' || key === 'End';

/**
 * Listbox (APG): `role="option"`s in a named `role="listbox"`, one tab stop with arrows and
 * typeahead (no `aria-activedescendant`), single or multiple selection with Shift ranges.
 */
export const listbox = definePrimitive({
  name: 'listbox',
  state: (options: ListboxOptions): ListboxState => {
    const value = options.value ?? options.defaultValue ?? (options.multiple ? [] : null);
    return {
      value,
      stop: keysOf(value)[0] ?? null,
      disabled: false,
      orientation: 'vertical',
      multiple: false,
      labelled: [],
    };
  },
  sync: options => ({
    disabled: options.disabled ?? false,
    orientation: options.orientation ?? 'vertical',
    multiple: options.multiple ?? false,
  }),
  options: ['multiple', 'deselectable', 'loop', 'orientation'],
  api: ctx => {
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => ctx.store.get().orientation,
      loop: () => ctx.options().loop ?? false,
      // The first key of the value (as ToggleGroup): what the server render can know.
      preferred: state => keysOf(state.value)[0] ?? null,
      // APG listbox: focus comes back to the selected option, not to the one focused last.
      remember: false,
      typeahead: () => true,
    });
    const selection = createSelection(ctx, {
      key: 'value',
      mode: () => (ctx.options().multiple ? 'multiple' : 'single'),
      deselect: () => ctx.options().deselectable ?? false,
      // Ranges and select-all run over the options the keyboard reaches, so disabled ones are out.
      order: () => roving.keys(),
    });
    return { roving, selection };
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: state => ({
        'aria-orientation': state.orientation,
        'aria-multiselectable': state.multiple || undefined,
        'aria-disabled': state.disabled || undefined,
        'data-orientation': state.orientation,
        'data-disabled': present(state.disabled),
      }),
    },
    item: {
      role: 'option',
      focus: 'roving',
      props: itemProps,
      attrs: (state, view) => {
        const key = String(view.key);
        const off = isOff(state, view.props);
        return {
          ...look(state, key, view.props),
          'aria-selected': isOn(state, key),
          tabIndex: view.api.roving.tabIndex(state.stop, key, off),
          // A div takes no `disabled`: the adapter turns it into `aria-disabled`.
          disabled: off || undefined,
        };
      },
      press: (ctx, event) => {
        if (isOff(ctx.store.get(), ctx.props)) return;
        const modifiers = event as Partial<MouseEvent> | undefined;
        ctx.api.selection.press(String(ctx.key), event, {
          shift: Boolean(modifiers?.shiftKey),
          meta: Boolean(modifiers?.metaKey || modifiers?.ctrlKey),
        });
      },
      on: {
        keydown: (event, ctx) => {
          const { multiple } = ctx.store.get();
          // A disabled option can still hold focus (a click): arrows move on from it.
          const off = isOff(ctx.store.get(), ctx.props);
          if (
            !off &&
            multiple &&
            (event.ctrlKey || event.metaKey) &&
            event.key.toLowerCase() === 'a'
          ) {
            event.preventDefault();
            ctx.api.selection.selectAll(ctx.api.roving.keys(), event);
            return;
          }
          const from = String(ctx.key);
          const moved = ctx.api.roving.keydown(event);
          // Shift+arrow (multiple): focus moves and the range from the anchor follows it (APG optional).
          if (moved !== undefined && multiple && event.shiftKey && isRangeKey(event.key))
            ctx.api.selection.press(moved, event, { shift: true, from });
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, {
          disabled: isOff(ctx.store.get(), ctx.props),
        }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: isOff(ctx.store.get(), ctx.props) }),
    },
    'item-text': {
      props: itemProps,
      attrs: (state, view) => look(state, String(view.key), view.props),
    },
    'item-description': {
      props: itemProps,
      attrs: (state, view) => look(state, String(view.key), view.props),
    },
    'item-indicator': {
      props: itemProps,
      attrs: (state, view) => {
        const on = isOn(state, String(view.key));
        return {
          'aria-hidden': true,
          'data-state': on ? 'checked' : 'unchecked',
          // Shown when selected (a check), always with multiple (a box, checked or not), as Ark.
          hidden: on || state.multiple ? undefined : true,
        };
      },
    },
    group: {
      role: 'group',
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-labelledby': state.labelled.includes(key) ? view.id('group-label', key) : undefined,
        };
      },
    },
    'group-label': {
      attrs: (_state, view) => ({ id: view.id('group-label', String(view.key)) }),
      bind: (_el, ctx) => {
        const key = String(ctx.key);
        const { store } = ctx;
        store.set({ labelled: [...store.get().labelled, key] });
        return () => store.set({ labelled: store.get().labelled.filter(item => item !== key) });
      },
    },
  },
});
