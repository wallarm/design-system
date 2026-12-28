// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: the slot helpers of `foundation/lists/listbox-parts.ts` and `listbox-popup.ts` that
// autocomplete needs, as plain slot definitions for our `definePrimitive` (`attrs`, `bind`, `props`
// through `slotProps`; no `live`, `keys`, `roles` or `connect`). Ids come from `view.id`. A flag a
// part keeps while bound is a store write in `bind` and its cleanup (`flagWhileBound`,
// `keyWhileBound`). Not ported here: the form root and hidden inputs (C10, a later step), the item
// indicator, the arrow (R338), the content's sheet and positioning (each primitive wires our
// overlay), `warnIfUnnamed` (the kernel's `checkName` warns for every unnamed combobox) and
// `stashContent` (web components).
// Parts the listbox components share: item registration, groups and their
// labels, separators, the empty and status messages of a filtered list, and the
// list inside a popup.
import type { AsyncOptionsStatus } from '../behaviors/lists/asyncOptions';
import { slotProps } from '../kernel/definePrimitive';
import { targetElement, viewOf } from '../kernel/narrow';
import { entry } from '../kernel/store';
import type { SlotDefinition, Store } from '../kernel/types';
import { type ListNameState, listName } from './fieldName';
import type { ItemMeta, Listbox, ListEmptyState, ListStatusState } from './listboxEngine';
import type { ListData } from './listData';

// What a control keeps for its form.
type FormState = {
  disabled: boolean;
  formDisabled: boolean;
  readOnly: boolean;
  required: boolean;
};

// Disabled by itself or by a `<fieldset>` (upstream `forms/form` `isDisabled`).
const isDisabled = (state: { disabled: boolean; formDisabled: boolean }): boolean =>
  state.disabled || state.formDisabled;

// Disabled or read-only: nothing can be cleared or removed.
const isLocked = (state: Omit<FormState, 'required'>): boolean =>
  isDisabled(state) || state.readOnly;

// The form state every part of the control reflects.
const formAttrs = (state: FormState) => ({
  'data-disabled': isDisabled(state) ? '' : undefined,
  'data-readonly': state.readOnly ? '' : undefined,
  'data-required': state.required ? '' : undefined,
});

// An item's place among all items, for virtualized lists that render only some.
function positionAttrs(index: number | undefined, listbox: Listbox) {
  if (index === undefined) {
    return {};
  }
  return {
    'aria-posinset': String(index + 1),
    'aria-setsize': String(listbox.entries().length),
  };
}

// Ours: what an option's attributes read besides its own props (`SlotDefinition.reads`).
const optionReads = (
  state: { highlighted: string | null; focusInList: boolean },
  key: string,
  props: ItemMeta,
  listbox: Listbox,
) =>
  [
    state.highlighted === key,
    state.focusInList,
    listbox.matches(key, props),
    props.index === undefined ? '' : listbox.entries().length,
  ].join();

// The props an item registers with.
type ItemProps = {
  value: string;
  label?: string;
  keywords?: string[];
  disabled?: boolean;
  group?: string;
  index?: number;
};

// What a list with an input needs from its component for the shared parts:
// the engine, the latest props of an item, the text it filters by, and
// whether nothing matches.
type OptionListApi<State = never> = {
  listbox: Listbox;
  internal: {
    itemProps: (key: string) => ItemMeta | undefined;
    filterQuery: () => string;
    isEmpty: (state: State) => boolean;
    itemCount: () => number;
  };
};

type OptionListState = {
  items: ListData | undefined;
  status: AsyncOptionsStatus;
  query: string;
};

// Registers an item with the listbox, reading its latest props live, so a
// changed label or disabled state applies at once.
function registerItem(
  el: HTMLElement,
  {
    api,
    key,
    props,
  }: {
    api: Pick<OptionListApi, 'listbox'> & {
      internal: Pick<OptionListApi['internal'], 'itemProps'>;
    };
    key: string;
    props: ItemMeta;
  },
): () => void {
  return api.listbox.register(key, el, () => {
    const latest = api.internal.itemProps(key) ?? props;
    return {
      value: latest.value,
      label: latest.label,
      keywords: latest.keywords,
      disabled: latest.disabled,
      group: latest.group,
      index: latest.index,
    };
  });
}

type GroupLabelsState = { groupLabels: readonly string[] };

// A group is named by its label only while one is in the page, so an
// unlabeled group points at no missing id.
const groupLabelledBy = (
  state: GroupLabelsState,
  id: (slot: string, key?: string) => string,
  group: string,
) => (state.groupLabels.includes(group) ? id('group-label', group) : undefined);

// Ours (`keyWhileBound`): a key in a state list while its part is bound.
function keyWhileBound<K extends string>(
  store: Store<Record<K, readonly string[]>>,
  name: K,
  key: string,
) {
  store.set(entry(name, [...store.get()[name], key]));
  return () =>
    store.set(
      entry(
        name,
        store.get()[name].filter(item => item !== key),
      ),
    );
}

// Ours (`flagWhileBound`): a state flag that's true while its part is bound.
function flagWhileBound<K extends string>(store: Store<Record<K, boolean>>, name: K) {
  store.set(entry(name, true));
  return () => store.set(entry(name, false));
}

// A group of items, named by its label, and hidden while none of its items match.
function optionGroupPart<
  State extends GroupLabelsState,
  Api extends { listbox: Listbox },
>(): SlotDefinition<State, Api, unknown, { id?: string }> {
  return {
    // Its id is made for it, and names the group its items and label are in.
    props: slotProps<{ id?: string }>({ id: 'id' }),
    role: 'group',
    attrs: (state, view) => {
      const key = String(view.key);
      return {
        'aria-labelledby': groupLabelledBy(state, view.id, key),
        hidden: view.api.listbox.groupMatches(key) ? undefined : true,
      };
    },
  };
}

function groupLabelPart<State extends GroupLabelsState, Api>(): SlotDefinition<
  State,
  Api,
  unknown,
  { id?: string; group?: string }
> {
  return {
    // Its group is the one it's inside, which every renderer fills in. The
    // group's id keys it too, so labels of two groups are two parts.
    props: slotProps<{ id?: string; group?: string }>({
      id: { kind: 'string', from: 'group.id', required: true },
      group: { kind: 'string', from: 'group.id', required: true },
    }),
    attrs: (_state, view) => ({ id: view.id('group-label', String(view.props.group)) }),
    bind: (_el, { store, props }) =>
      keyWhileBound<'groupLabels'>(store, 'groupLabels', String(props.group)),
  };
}

// A listbox may only hold options and groups, so separators are hidden from
// assistive technology. Composed separators hide while the list is filtered.
function optionSeparatorPart<
  State extends OptionListState,
  Api extends OptionListApi,
>(): SlotDefinition<State, Api> {
  return {
    role: 'none',
    attrs: (state, view) => ({
      'aria-hidden': 'true',
      hidden: view.api.internal.filterQuery() && !state.items ? true : undefined,
    }),
  };
}

// Shown while no item matches. It stays in the page, so its message is announced when it appears.
function emptyPart<
  State extends OptionListState,
  Api extends OptionListApi<State>,
>(): SlotDefinition<State, Api, ListEmptyState> {
  const isEmpty = (state: State, api: Api) => api.internal.isEmpty(state);
  return {
    state: (state, view) => ({
      loading: state.status === 'loading',
      empty: isEmpty(state, view.api),
      query: state.query,
    }),
    role: 'status',
    attrs: (state, view) => ({
      'aria-live': 'polite',
      'aria-atomic': 'true',
      'data-empty': isEmpty(state, view.api) ? '' : undefined,
      'data-loading': state.status === 'loading' ? '' : undefined,
    }),
  };
}

// A polite live region for loading and result counts. Its content is yours.
function statusPart<State extends OptionListState, Api extends OptionListApi>(): SlotDefinition<
  State,
  Api,
  ListStatusState
> {
  return {
    state: (state, view) => ({
      status: state.status,
      loading: state.status === 'loading',
      count: view.api.internal.itemCount(),
    }),
    role: 'status',
    attrs: state => ({
      'aria-live': 'polite',
      'aria-atomic': 'true',
      'data-loading': state.status === 'loading' ? '' : undefined,
    }),
  };
}

type FieldState = FormState & { open: boolean };

// What the field and the button that opens the list show.
const inputState = (state: FieldState) => ({
  open: state.open,
  disabled: isDisabled(state),
  readOnly: state.readOnly,
  required: state.required,
});

// The id of the element the field controls: the list part's, or the content's.
const listId = (state: { listed: boolean }, id: (slot: string) => string): string =>
  id(state.listed ? 'list' : 'content');

// The listbox inside the content, when the content holds more than the list.
function listPart<
  State extends ListNameState & { labeled: boolean; listed: boolean; status: AsyncOptionsStatus },
  Api,
>(): SlotDefinition<State, Api> {
  return {
    role: 'listbox',
    attrs: (state, view) => ({
      id: view.id('list'),
      ...listName(state, view.id),
      'aria-busy': state.status === 'loading' ? 'true' : undefined,
    }),
    bind: (_el, { store }) => flagWhileBound<'listed'>(store, 'listed'),
  };
}

// Upstream `forms/form`: the text fields that keep Enter from submitting a form with no button.
const blocksImplicitSubmission = new Set([
  'text',
  'search',
  'url',
  'tel',
  'email',
  'password',
  'date',
  'month',
  'week',
  'time',
  'datetime-local',
  'number',
]);

function defaultButton(form: HTMLFormElement) {
  const view = viewOf(form);
  const root = form.getRootNode();
  // The form's document or shadow root, or its own tree while it's out of the page.
  const scope =
    root instanceof view.Document || root instanceof view.DocumentFragment ? root : form;
  return Array.from(scope.querySelectorAll('button, input[type=submit], input[type=image]')).find(
    (el): el is HTMLButtonElement | HTMLInputElement =>
      (el instanceof view.HTMLButtonElement || el instanceof view.HTMLInputElement) &&
      el.form === form &&
      (el.type === 'submit' || el.type === 'image'),
  );
}

// Submits the form the way Enter in it would: it clicks the default button, or
// submits a form without one when nothing else claims Enter (upstream `forms/form`; ours: no
// date segments to leave out).
function submitImplicitly(form: HTMLFormElement | null | undefined): void {
  if (!form) {
    return;
  }
  const button = defaultButton(form);
  if (button) {
    if (!button.disabled) {
      button.click();
    }
    return;
  }
  const blocking = Array.from(form.elements).filter(
    el => el instanceof HTMLInputElement && blocksImplicitSubmission.has(el.type),
  );
  if (blocking.length <= 1) {
    form.requestSubmit();
  }
}

const touchPressWait = 1000;

/** A touch press on a list in progress, from `createTouchPress`. */
type TouchPress = ReturnType<typeof createTouchPress>;

// From `foundation/focus/press-keeps-focus.ts` (2b8c1074). Some touch browsers, like iOS in-app
// webviews, still blur the field at the end of a tap whose pointerdown was canceled, before the
// tap's click. Acting on that blur once the press ends lets the click land on what was pressed.
function createTouchPress() {
  let stop: (() => void) | undefined;
  let held: (() => void) | undefined;

  function cancel() {
    stop?.();
    stop = undefined;
    held = undefined;
  }

  function end() {
    const leave = held;
    cancel();
    // After the click's own handlers, which a framework may run later in the same dispatch.
    if (leave) setTimeout(leave);
  }

  return {
    start: (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      const doc = targetElement(event)?.ownerDocument ?? document;
      const types = ['click', 'pointercancel', 'pointerdown'] as const;
      for (const type of types) doc.addEventListener(type, end, { capture: true });
      stop = () => {
        for (const type of types) doc.removeEventListener(type, end, { capture: true });
      };
    },
    // Runs `leave` once the touch press in progress ends, and says whether one is.
    hold(leave: () => void) {
      if (!stop) return false;
      held = leave;
      const timer = setTimeout(end, touchPressWait);
      const unlisten = stop;
      stop = () => {
        unlisten();
        clearTimeout(timer);
      };
      return true;
    },
    cancel,
  };
}

// Listens for touch presses on a list's content. A native listener: items cancel their
// pointerdown, and part handlers skip a canceled event.
function bindTouchPress(el: HTMLElement, touchPress: TouchPress): () => void {
  el.addEventListener('pointerdown', touchPress.start);
  return () => {
    el.removeEventListener('pointerdown', touchPress.start);
    touchPress.cancel();
  };
}

// From `foundation/lists/listbox-popup.ts` (2b8c1074): a field's `focusout` closes its list unless
// focus went into the field's own parts or the list, or left the page. A blur to nothing during a
// touch press on the list waits for the press to end. Ours: no sheet presentation.
function leaveField(
  event: FocusEvent,
  {
    api,
    store,
  }: {
    api: {
      internal: {
        ownsElement: (target: Node) => boolean;
        contentElement: () => HTMLElement | undefined;
        touchPress: TouchPress;
        hide: (reason: 'focus-out', event?: Event) => unknown;
      };
    };
    store: Store<{ open: boolean }>;
  },
): void {
  const { internal } = api;
  const inside = (target: Node | null) =>
    !!target && (internal.ownsElement(target) || !!internal.contentElement()?.contains(target));
  const leave = () => internal.hide('focus-out', event);
  const { relatedTarget: related } = event;
  const next = related instanceof viewOf(internal.contentElement()).Node ? related : null;
  if (!store.get().open || inside(next)) return;
  if (next) {
    leave();
    return;
  }
  // Focus leaving the page, like to another window, is the layer's to decide.
  if (!document.hasFocus()) return;
  const held = internal.touchPress.hold(() => {
    if (store.get().open && !inside(document.activeElement)) leave();
  });
  if (!held) leave();
}

export {
  bindTouchPress,
  createTouchPress,
  emptyPart,
  type FormState,
  flagWhileBound,
  formAttrs,
  groupLabelledBy,
  groupLabelPart,
  type ItemProps,
  inputState,
  isDisabled,
  isLocked,
  keyWhileBound,
  leaveField,
  listId,
  listPart,
  optionGroupPart,
  optionReads,
  optionSeparatorPart,
  positionAttrs,
  registerItem,
  statusPart,
  submitImplicitly,
  type TouchPress,
};
