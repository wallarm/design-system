import { useState } from 'react';

import {
  allToggled,
  type ChangeDetails,
  createChange,
  createListbox,
  definePrimitive,
  foldText,
  type ListItemData,
  type ListSelectAllState,
  slotProps,
  toggledKeys,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Minus } from '../../../../icons';
import {
  checkboxClasses,
  cn,
  fieldLabelClasses,
  inputRecipe,
  menuItemIndicatorClasses,
  menuItemRecipe,
  menuPanelClasses,
} from '../../../../recipes';

// The primitive of the "createListbox" page, as the page writes it: a search field over a list
// of people, with virtual focus, filtering, several choices and a "Select all" option.

interface PeoplePickerOptions {
  people: ListItemData[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}

interface PeoplePickerState {
  /** What was typed in the field. */
  query: string;
  /** The highlighted option's key, or null. */
  highlighted: string | null;
  /** The chosen people. */
  value: string[];
}

/** The key of the "Select all" option. */
const ALL = 'all';

const peoplePicker = definePrimitive({
  name: 'people-picker',
  state: (options: PeoplePickerOptions): PeoplePickerState => ({
    query: '',
    highlighted: null,
    value: options.value ?? options.defaultValue ?? [],
  }),
  controlled: ['value'],
  options: { people: 'list', value: 'list' },
  api: ctx => {
    const change = createChange(ctx);
    const people = () => ctx.options().people;
    const hit = (label: string, query: string) => foldText(label).includes(foldText(query.trim()));
    const listbox = createListbox(ctx, {
      key: 'highlighted',
      focus: 'virtual',
      items: () => [{ value: ALL, label: 'Select all' }, ...people()],
      query: () => ctx.store.get().query,
      // "Select all" stays while any person matches.
      filter: () => (item, query) =>
        item.value === ALL
          ? people().some(person => hit(person.label, query))
          : hit(item.label, query),
    });
    // The people the query leaves, without "Select all".
    const shown = () =>
      listbox
        .items()
        .flatMap(entry =>
          typeof entry === 'object' && 'value' in entry && entry.value !== ALL ? [entry.value] : [],
        );
    const selectAll = (value: string[]): ListSelectAllState => {
      const keys = shown();
      const picked = keys.filter(key => value.includes(key)).length;
      return {
        checked: keys.length > 0 && picked === keys.length ? true : picked > 0 ? 'mixed' : false,
        disabled: keys.length === 0,
      };
    };
    const choose = (key: string, event?: Event) => {
      const { value } = ctx.store.get();
      const next = key === ALL ? allToggled(value, shown()) : toggledKeys(value, key);
      change('value', next, { reason: 'press', event });
    };
    return {
      listbox,
      shown,
      selectAll,
      choose,
      search(query: string) {
        ctx.store.set({ query });
        listbox.move('first');
      },
    };
  },
  slots: {
    root: {},
    input: {
      focus: 'native',
      attrs: (state, view) => ({
        role: 'combobox',
        'aria-expanded': 'true',
        'aria-autocomplete': 'list',
        'aria-controls': view.id('list'),
        'aria-activedescendant': view.api.listbox.activeId(state),
      }),
      on: {
        input: (event, ctx) => {
          if (event.target instanceof HTMLInputElement) ctx.api.search(event.target.value);
        },
        keydown: (event, ctx) => {
          const { highlighted } = ctx.store.get();
          if (event.key === 'Enter' && highlighted !== null) {
            event.preventDefault();
            ctx.api.choose(highlighted, event);
            return;
          }
          ctx.api.listbox.keydown(event);
        },
      },
    },
    list: {
      role: 'listbox',
      attrs: (_state, view) => ({ id: view.id('list'), 'aria-multiselectable': 'true' }),
    },
    selectAll: {
      role: 'option',
      focus: 'active-descendant',
      present: (_state, view) => view.api.shown().length > 0,
      attrs: (state, view) => {
        const { checked } = view.api.selectAll(state.value);
        return {
          ...view.api.listbox.attrs(state, { key: ALL, props: {} }),
          'aria-selected': String(checked === true),
          'aria-checked': String(checked),
          'data-checked': checked === true ? '' : undefined,
          'data-indeterminate': checked === 'mixed' ? '' : undefined,
        };
      },
      press: (ctx, event) => ctx.api.choose(ALL, event),
      on: {
        // A press keeps focus in the field, so typing goes on.
        pointerdown: event => event.preventDefault(),
        pointermove: (event, ctx) => ctx.api.listbox.highlight(ALL, { event }),
      },
      bind: (el, ctx) => ctx.api.listbox.bind(el, { key: ALL, props: {} }),
    },
    item: {
      role: 'option',
      focus: 'active-descendant',
      props: slotProps<{ value: string }>({ value: true }),
      present: (_state, view) => view.api.shown().includes(String(view.key)),
      attrs: (state, view) => {
        const selected = state.value.includes(String(view.key));
        return {
          ...view.api.listbox.attrs(state, view),
          'aria-selected': String(selected),
          'data-selected': selected ? '' : undefined,
        };
      },
      press: (ctx, event) => ctx.api.choose(String(ctx.key), event),
      on: {
        pointerdown: event => event.preventDefault(),
        pointermove: (event, ctx) => ctx.api.listbox.highlight(ctx.key ?? null, { event }),
      },
      bind: (el, ctx) => ctx.api.listbox.bind(el, ctx),
    },
    empty: {
      present: (_state, view) => view.api.listbox.count() === 0,
    },
  },
});

const PeoplePicker = createParts(peoplePicker, {
  root: 'div',
  input: 'input',
  list: 'div',
  selectAll: 'div',
  item: 'div',
  empty: 'div',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/createListbox',
  component: PeoplePicker.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof PeoplePicker.Root>;

export default meta;

// The DS Input over the DS Select list, in the page: its panel without a floating shadow, its
// rows, and the DS checkbox, which reads `data-state` while these parts write `data-selected`,
// `data-checked` and `data-indeterminate`.
const stack = 'flex w-240 flex-col gap-4';
const input = inputRecipe({ error: false, size: 'default' });
const list = cn(menuPanelClasses, 'flex max-h-240 flex-col gap-1 overflow-y-auto shadow-none');
const row = cn(menuItemRecipe({ variant: 'default', inset: false }), 'group');
const box = cn(
  checkboxClasses,
  'my-0 ms-auto self-center',
  'group-data-selected:border-none group-data-selected:bg-bg-fill-brand',
  'group-data-checked:border-none group-data-checked:bg-bg-fill-brand',
  'group-data-indeterminate:border-none group-data-indeterminate:bg-bg-fill-brand',
);
const mark = 'hidden group-data-selected:flex group-data-checked:flex';
const dash = 'hidden group-data-indeterminate:flex';
const empty = 'px-8 py-6 text-sm text-text-secondary';
const note = 'text-sm text-text-secondary';

const PEOPLE: ListItemData[] = [
  { value: 'amara', label: 'Amara Okafor' },
  { value: 'bruno', label: 'Bruno Díaz' },
  { value: 'chen', label: 'Chen Wei' },
  { value: 'dana', label: 'Dana Novak' },
  { value: 'elif', label: 'Elif Şahin' },
  { value: 'farid', label: 'Farid Haddad' },
];

/** Type "da" in the field: Dana Novak and Farid Haddad stay, and the highlight moves to Select all. Press Enter: both are chosen and Select all shows a check. Clear the field: Select all shows a dash, since only some people are chosen. Up and Down move the highlight while focus stays in the field; Enter or a click toggles a person. Type "diaz": the accent doesn't matter, and Bruno Díaz is found. */
export const Assignees: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>([]);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <PeoplePicker.Root
      people={PEOPLE}
      value={value}
      onValueChange={handleValueChange}
      className={stack}
      data-testid='listbox-assignees'
    >
      <label htmlFor='listbox-assignees-field' className={fieldLabelClasses}>
        Assignees
      </label>
      <PeoplePicker.Input
        id='listbox-assignees-field'
        placeholder='Search people…'
        className={input}
      />
      <PeoplePicker.List aria-label='People' className={list}>
        <PeoplePicker.SelectAll className={row}>
          Select all
          <span aria-hidden='true' className={box}>
            <span className={mark}>
              <Check />
            </span>
            <span className={dash}>
              <Minus />
            </span>
          </span>
        </PeoplePicker.SelectAll>
        {PEOPLE.map(person => (
          <PeoplePicker.Item key={person.value} value={person.value} className={row}>
            {person.label}
            <span aria-hidden='true' className={box}>
              <span className={mark}>
                <Check />
              </span>
            </span>
          </PeoplePicker.Item>
        ))}
      </PeoplePicker.List>
      <PeoplePicker.Empty className={empty}>No people</PeoplePicker.Empty>
      <p className={note}>{value.length} chosen</p>
    </PeoplePicker.Root>
  );
};

// The "Move real focus" section's primitive: no field, so the highlight moves focus from option
// to option, and Home, End and typing a name move it too.

interface StatusListOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

interface StatusListState {
  highlighted: string | null;
  value: string;
}

const statusList = definePrimitive({
  name: 'status-list',
  state: (options: StatusListOptions): StatusListState => ({
    highlighted: null,
    value: options.value ?? options.defaultValue ?? '',
  }),
  controlled: ['value'],
  api: ctx => {
    const change = createChange(ctx);
    const listbox = createListbox(ctx, { key: 'highlighted' });
    return {
      listbox,
      choose(key: string, event?: Event) {
        change('value', key, { reason: 'press', event });
      },
    };
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: () => ({ tabIndex: -1 }),
      on: {
        keydown: (event, ctx) => {
          if (ctx.api.listbox.keydown(event) !== undefined) return;
          const { highlighted } = ctx.store.get();
          if ((event.key === 'Enter' || event.key === ' ') && highlighted !== null) {
            event.preventDefault();
            ctx.api.choose(highlighted, event);
          }
        },
      },
    },
    item: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string; disabled?: boolean }>({ value: true, disabled: true }),
      attrs: (state, view) => {
        const selected = state.value === view.key;
        return {
          ...view.api.listbox.attrs(state, view),
          // React spells it tabIndex. The chosen option is the one Tab reaches.
          tabindex: undefined,
          tabIndex: selected ? 0 : -1,
          'aria-selected': String(selected),
          'data-selected': selected ? '' : undefined,
          'data-disabled': view.props.disabled ? '' : undefined,
        };
      },
      press: (ctx, event) => {
        if (!ctx.props.disabled) ctx.api.choose(String(ctx.key), event);
      },
      bind: (el, ctx) => ctx.api.listbox.bind(el, ctx),
    },
  },
});

const StatusList = createParts(statusList, { root: 'div', item: 'div' });

const STATUSES = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'todo', label: 'To do' },
  { value: 'progress', label: 'In progress' },
  { value: 'review', label: 'In review', disabled: true },
  { value: 'done', label: 'Done' },
];

const radio = cn(menuItemIndicatorClasses, 'ms-auto hidden group-data-selected:flex');

/** Press Tab to focus To do, the chosen status. Up and Down move focus and skip In review, which is disabled. Home and End jump to Backlog and Done, and typing "d" jumps to Done. Enter, Space or a click chooses. */
export const Status: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('todo');
  const handleValueChange = (next: string) => setValue(next);
  return (
    <div className={stack} data-testid='listbox-status'>
      <span id='listbox-status-label' className={fieldLabelClasses}>
        Status
      </span>
      <StatusList.Root
        value={value}
        onValueChange={handleValueChange}
        aria-labelledby='listbox-status-label'
        className={cn(menuPanelClasses, 'flex flex-col gap-1 shadow-none')}
      >
        {STATUSES.map(status => (
          <StatusList.Item
            key={status.value}
            value={status.value}
            disabled={status.disabled}
            className={row}
          >
            {status.label}
            <span aria-hidden='true' className={radio}>
              <Check />
            </span>
          </StatusList.Item>
        ))}
      </StatusList.Root>
    </div>
  );
};
