// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A "select all" option for lists with `multiple`. It selects every item that
// matches what's typed and can be chosen, in its group or in the whole list,
// and unselects them once they all are. It reads as checked, unchecked or
// indeterminate, like a checkbox over the items.
// Ours: a plain slot definition for our `definePrimitive` (no `selectAllFeature`: the component's
// `choose` applies `toggledAll` itself); the part takes its group as `group` (from `group.id`) and
// builds its key with `selectAllKey`; its id is `view.id('select-all', group)` (`selectAllId`);
// `data-highlighted` is an attr (no `live`); its state is `{ checked, disabled }` with `checked`
// `'mixed'` for some (R339), not upstream's `checked`/`indeterminate`/`highlighted`, and the
// checkbox-like `data-checked`/`data-unchecked`/`data-indeterminate` are written inline.
import { slotProps } from '../kernel/definePrimitive';
import type { SlotDefinition } from '../kernel/types';
import { textOf } from '../text/typeahead';
import type { Listbox } from './listboxEngine';
import { SELECT_ALL, selectAllKey } from './listboxKeys';
import type { ValueSelection } from './listboxValue';

/**
 * What a select-all option reads: whether its items are selected, all (`true`), some (`'mixed'`)
 * or none (`false`), and whether it can't be used.
 * @experimental
 */
type ListSelectAllState = {
  /** Whether every item it covers is selected, some of them (`'mixed'`), or none. */
  checked: boolean | 'mixed';
  /** Whether it can't be used: nothing it covers can be chosen, or choosing them all would pass `maxSelected`. */
  disabled: boolean;
};

// The group a select-all key covers, or undefined for the whole list.
const groupOf = (key: string): string | undefined =>
  key === SELECT_ALL ? undefined : key.slice(SELECT_ALL.length + 1);

// What counting and toggling the covered items needs from a component.
type CoverageApi = {
  listbox: Listbox;
  internal: {
    selection: ValueSelection;
    // How many values may be selected, with `maxSelected`.
    limit?: () => number | undefined;
  };
};

// What the select-all part needs from a component.
type SelectAllApi = CoverageApi & {
  internal: {
    choose: (key: string, event?: Event) => void;
    hover: (key: string, event: PointerEvent) => void;
  };
};

// The items a select-all option covers, and how many are selected.
function coverage(api: CoverageApi, key: string) {
  const { selection, limit } = api.internal;
  const keys = api.listbox.selectable(groupOf(key));
  let selected = 0;
  for (const item of keys) {
    if (selection.isSelected(item)) {
      selected++;
    }
  }
  const max = limit?.();
  const fits = max === undefined || selection.keys().length + keys.length - selected <= max;
  return { keys, selected, fits };
}

/** The state of a select-all option. */
function selectAllState(api: CoverageApi, key: string): ListSelectAllState {
  const { keys, selected, fits } = coverage(api, key);
  const all = keys.length > 0 && selected === keys.length;
  return {
    checked: all ? true : selected > 0 ? 'mixed' : false,
    disabled: !keys.length || (!all && !fits),
  };
}

// The value after pressing a select-all option: its items added, or removed
// once they're all selected. Undefined when it can't be used.
function toggledAll(api: CoverageApi, key: string): unknown[] | undefined {
  const { listbox } = api;
  const { selection } = api.internal;
  const { keys, selected, fits } = coverage(api, key);
  if (!keys.length) {
    return undefined;
  }
  if (selected === keys.length) {
    const removed = new Set(keys);
    return selection.values().filter(value => {
      const [valueKey] = selection.keysOf([value]);
      return valueKey === undefined || !removed.has(valueKey);
    });
  }
  if (!fits) {
    return undefined;
  }
  const added = keys.filter(item => !selection.isSelected(item));
  // Their labels outlive the list, for chips.
  for (const item of added) {
    const entry = listbox.find(item);
    if (entry) {
      listbox.remember(item, entry.label, entry.value);
    }
  }
  return [...selection.values(), ...added.map(item => listbox.valueOf(item))];
}

type SelectAllOwnerState = {
  multiple: boolean;
  highlighted: string | null;
  focusInList: boolean;
};

type SelectAllProps = { group?: string };

const keyOf = (props: SelectAllProps) => selectAllKey(props.group);

/** The id of a select-all option's element, from its key. */
const selectAllId = (id: (slot: string, key?: string) => string, key: string): string =>
  id('select-all', groupOf(key));

// Upstream `pressKeepsFocus`: a press takes no focus, so typing goes on in the input.
const keepFocus = (event: Event) => event.preventDefault();

// The option itself: checked, unchecked or mixed, never filtered and never
// counted as a result. It takes focus as the component's items do.
function selectAllPart<
  State extends SelectAllOwnerState,
  Api extends SelectAllApi,
>(): SlotDefinition<State, Api, ListSelectAllState, SelectAllProps> {
  return {
    props: slotProps<SelectAllProps>({ group: { kind: 'string', from: 'group.id' } }),
    present: state => state.multiple,
    state: (_state, { api, props }) => selectAllState(api, keyOf(props)),
    role: 'option',
    focus: 'active-descendant',
    attrs: (state, { id, api, props }) => {
      const key = keyOf(props);
      const { checked, disabled } = selectAllState(api, key);
      return {
        id: selectAllId(id, key),
        tabIndex: state.focusInList ? -1 : undefined,
        'aria-selected': String(checked === true),
        'aria-checked': String(checked),
        'aria-disabled': disabled ? 'true' : undefined,
        'data-disabled': disabled ? '' : undefined,
        'data-checked': checked === true ? '' : undefined,
        'data-unchecked': checked === false ? '' : undefined,
        'data-indeterminate': checked === 'mixed' ? '' : undefined,
        'data-highlighted': state.highlighted === key ? '' : undefined,
      };
    },
    on: {
      pointerdown: keepFocus,
      mousedown: keepFocus,
      pointermove: (event, { api, props }) => api.internal.hover(keyOf(props), event),
    },
    press: ({ api, props }, event) => api.internal.choose(keyOf(props), event),
    bind: (el, { api, props }) =>
      api.listbox.register(keyOf(props), el, () => ({
        value: keyOf(props),
        label: textOf(el),
        pinned: true,
      })),
  };
}

export { type ListSelectAllState, selectAllId, selectAllPart, selectAllState, toggledAll };
