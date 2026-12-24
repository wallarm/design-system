import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  slotProps,
  spatialMove,
  type TransferDraft,
  type TransferLists,
  type TransferReason,
  transferMessage,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, ChevronLeft, ChevronRight, Lock } from '../../../../icons';
import {
  avatarRecipe,
  badgeRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
  listPanelClasses,
  menuItemRecipe,
  tableBodyCellRecipe,
  tableHeadCellRecipe,
} from '../../../../recipes';

// The lists of the "createTransfer" page, ported from UI SDK's transfer examples
// (examples/behaviors/react/transfer*.tsx at 64223f12) and built on our exports. Each one renders
// its lists from `transfer.lists(state)`, read with `useRoot` in a component inside the root.

const sizes = { size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false } as const;

// A DS list panel per list, with menu rows. A row picked up with the keyboard gets a brand
// outline; a dragged row stays in its list as a dashed placeholder, and its copy, at the end of
// the page's body, rides the pointer on a raised surface.
const lane = 'flex min-w-0 flex-1 flex-col gap-6';
const laneHead = 'flex items-center justify-between px-4 text-xs font-medium text-text-secondary';
const list = cn(listPanelClasses, 'flex min-h-[120px] flex-col gap-1 p-6');
const row = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'relative cursor-grab gap-8',
  'aria-selected:not-data-dragging:outline-1 aria-selected:not-data-dragging:outline-solid',
  'aria-selected:not-data-dragging:-outline-offset-1 aria-selected:not-data-dragging:outline-border-brand',
  'aria-selected:not-data-dragging:bg-bg-light-brand!',
  'data-dragging:bg-bg-light-brand! data-dragging:text-text-secondary data-dragging:outline-1',
  'data-dragging:-outline-offset-1 data-dragging:outline-border-brand data-dragging:outline-dashed',
  'data-drag-preview:bg-bg-surface-2! data-drag-preview:text-text-primary! data-drag-preview:shadow-lg',
  'data-drag-preview:ring-1 data-drag-preview:ring-border-primary-light',
);
const hint = 'text-xs text-text-secondary tabular-nums';
const end = cn(hint, 'ms-auto');
const iconButton = cn(
  buttonBaseRecipe({ ...sizes, iconOnly: true }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

// ---------------------------------------------------------------------------------------------
// Teams: the staffing board at the top of the page.

const TEAMS: Record<string, string> = {
  unassigned: 'Unassigned',
  design: 'Design',
  support: 'Support',
};
const PEOPLE: Record<string, { name: string; role: string }> = {
  ana: { name: 'Ana', role: 'Designer' },
  ben: { name: 'Ben', role: 'Writer' },
  chloe: { name: 'Chloe', role: 'Designer' },
  dev: { name: 'Dev', role: 'Analyst' },
  emi: { name: 'Emi', role: 'Engineer' },
  finn: { name: 'Finn', role: 'Engineer' },
  gus: { name: 'Gus', role: 'Manager' },
};

interface StaffingState {
  lists: TransferLists;
  focused: string | null;
  moving: TransferDraft | null;
}

const staffing = definePrimitive({
  name: 'staffing',
  state: (): StaffingState => ({
    lists: {
      unassigned: ['ana', 'ben', 'emi', 'finn'],
      design: ['chloe', 'dev'],
      support: ['gus'],
    },
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      transfer: createTransfer<StaffingState>(ctx, {
        key: 'lists',
        draft: 'moving',
        set: (value, details) => change('lists', value, details),
        order: () => Object.keys(TEAMS),
        label: key => PEOPLE[key]?.name,
        listLabel: team => TEAMS[team],
        message: message =>
          message.type !== 'drop'
            ? transferMessage(message)
            : message.list === TEAMS.unassigned
              ? `${message.label} is unassigned.`
              : `${message.label} joined ${message.list}.`,
        createAutoScroll: false,
      }),
    };
  },
  slots: {
    root: { role: 'group' },
    team: {
      role: 'listbox',
      props: slotProps<{ value: string }>({ value: true }),
      bind: (el, ctx) => ctx.api.transfer.bindList(el, String(ctx.key)),
    },
    person: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-selected': view.api.transfer.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': view.api.transfer.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.transfer.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.transfer.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.transfer.bindItem(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Staffing = createParts(staffing, { root: 'div', team: 'div', person: 'div' });

const initial = cn(
  avatarRecipe({ size: 'sm' }),
  'flex shrink-0 items-center justify-center bg-bg-light-brand text-xs font-medium text-text-primary',
);

function StaffingTeams() {
  const lists = Staffing.useRoot((state, api) => api.transfer.lists(state)) ?? {};
  return (
    <>
      {Object.keys(TEAMS).map(team => (
        <div key={team} className={lane}>
          <span className={laneHead}>
            {TEAMS[team]}
            <span className='tabular-nums'>{lists[team]?.length}</span>
          </span>
          <Staffing.Team value={team} aria-label={TEAMS[team]} className={list}>
            {lists[team]?.map(person => (
              <Staffing.Person key={person} value={person} className={row}>
                <span aria-hidden className={initial}>
                  {PEOPLE[person]?.name[0]}
                </span>
                {PEOPLE[person]?.name}
                <span className={end}>{PEOPLE[person]?.role}</span>
              </Staffing.Person>
            ))}
          </Staffing.Team>
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Packing: the lists "Use it" builds.

const PACKING_NAMES: Record<string, string> = { closet: 'Closet', bag: 'Bag' };

interface PackingOptions {
  defaultLists?: TransferLists;
  onListsChange?: (lists: TransferLists, details: ChangeDetails<TransferReason>) => void;
}

interface PackingState {
  lists: TransferLists;
  focused: string | null;
  moving: TransferDraft | null;
}

const packing = definePrimitive({
  name: 'packing',
  options: { defaultLists: 'value' },
  state: (options: PackingOptions): PackingState => ({
    lists: options.defaultLists ?? {},
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      transfer: createTransfer<PackingState>(ctx, {
        key: 'lists',
        draft: 'moving',
        set: (value, details) => change('lists', value, details),
      }),
    };
  },
  slots: {
    root: {},
    list: {
      role: 'listbox',
      props: slotProps<{ value: string }>({ value: true }),
      bind: (el, ctx) => ctx.api.transfer.bindList(el, String(ctx.key)),
    },
    item: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-selected': view.api.transfer.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': view.api.transfer.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.transfer.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.transfer.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.transfer.bindItem(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Packing = createParts(packing, { root: 'div', list: 'div', item: 'div' });

function PackingLists() {
  const lists = Packing.useRoot((state, api) => api.transfer.lists(state)) ?? {};
  return (
    <>
      {Object.entries(lists).map(([name, items]) => (
        <div key={name} className={lane}>
          <span className={laneHead}>{PACKING_NAMES[name]}</span>
          <Packing.List value={name} aria-label={PACKING_NAMES[name]} className={list}>
            {items.map(item => (
              <Packing.Item key={item} value={item} className={row}>
                {item}
              </Packing.Item>
            ))}
          </Packing.List>
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Board: Doing holds two cards, Billing stays put, and a check moves a card to Done.

const COLUMNS: Record<string, string> = { todo: 'To do', doing: 'Doing', done: 'Done' };
const BLOCKED = 'Billing';
const TAGS: Record<string, string> = {
  Search: 'Feature',
  Billing: 'Blocked',
  Login: 'Bug',
  Docs: 'Chore',
  Icons: 'Design',
};

interface BoardState {
  lists: TransferLists;
  focused: string | null;
  moving: TransferDraft | null;
}

const board = definePrimitive({
  name: 'board',
  state: (): BoardState => ({
    lists: { done: ['Icons'], todo: ['Search', 'Billing', 'Login'], doing: ['Docs'] },
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      transfer: createTransfer<BoardState>(ctx, {
        key: 'lists',
        draft: 'moving',
        set: (value, details) => change('lists', value, details),
        order: () => ['todo', 'doing', 'done'],
        accepts: (key, column) =>
          column !== 'doing' ||
          (ctx.store.get().lists.doing ?? []).filter(card => card !== key).length < 2,
        disabled: key => key === BLOCKED,
        label: key => key,
        listLabel: column => COLUMNS[column],
        message: message =>
          message.type === 'drop'
            ? `${message.label} is in ${message.list} now.`
            : transferMessage(message),
        createAutoScroll: false,
      }),
    };
  },
  slots: {
    root: {},
    column: {
      role: 'listbox',
      props: slotProps<{ value: string }>({ value: true }),
      bind: (el, ctx) => ctx.api.transfer.bindList(el, String(ctx.key)),
    },
    card: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-selected': view.api.transfer.moving(state, key),
          'aria-disabled': key === BLOCKED || undefined,
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': view.api.transfer.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.transfer.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.transfer.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.transfer.bindItem(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    finish: {
      role: 'button',
      focus: { none: 'The card holds focus; the check is for the pointer.' },
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({
        type: 'button',
        tabIndex: -1,
        'aria-label': `Move ${view.key} to Done`,
      }),
      on: { pointerdown: event => event.preventDefault() },
      press: ctx => ctx.api.transfer.move(String(ctx.key), 'done', 0),
    },
  },
});

const Board = createParts(board, { root: 'div', column: 'div', card: 'div', finish: 'button' });

const cardRow = cn(
  row,
  'h-auto flex-col items-stretch gap-4 py-8',
  'aria-disabled:cursor-not-allowed aria-disabled:text-text-secondary',
);
const tag = badgeRecipe({ color: 'neutral', size: 'small' });

function BoardColumns() {
  const lists = Board.useRoot((state, api) => api.transfer.lists(state)) ?? {};
  return (
    <>
      {Object.keys(COLUMNS).map(column => (
        <div key={column} className={lane}>
          <span className={laneHead}>
            {COLUMNS[column]}
            {column === 'doing' && <span>Max 2</span>}
          </span>
          <Board.Column value={column} aria-label={COLUMNS[column]} className={list}>
            {lists[column]?.map(card => (
              <Board.Card key={card} value={card} className={cardRow}>
                {card}
                <span className='flex items-center justify-between'>
                  <span className={tag}>{TAGS[card]}</span>
                  {column !== 'done' && card !== BLOCKED && (
                    <Board.Finish value={card} className={iconButton}>
                      <Check aria-hidden />
                    </Board.Finish>
                  )}
                </span>
              </Board.Card>
            ))}
          </Board.Column>
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Columns: a column chooser over a table.

const TABLE_COLUMNS: Record<string, string> = {
  name: 'Name',
  role: 'Role',
  team: 'Team',
  status: 'Status',
  city: 'City',
  joined: 'Joined',
};
const SIDES: Record<string, string> = { hidden: 'Hidden', shown: 'Shown' };
const LOCKED = 'name';
const MEMBERS: Record<string, string>[] = [
  {
    name: 'Ana',
    role: 'Designer',
    team: 'Design',
    status: 'Active',
    city: 'Lisbon',
    joined: '2021',
  },
  { name: 'Ben', role: 'Writer', team: 'Support', status: 'Away', city: 'Oslo', joined: '2023' },
  {
    name: 'Chloe',
    role: 'Engineer',
    team: 'Mobile',
    status: 'Active',
    city: 'Lima',
    joined: '2019',
  },
];

interface ChooserState {
  lists: TransferLists;
  focused: string | null;
  picked: string | null;
  moving: TransferDraft | null;
}

const chooser = definePrimitive({
  name: 'column-chooser',
  state: (): ChooserState => ({
    lists: { hidden: ['city', 'joined'], shown: ['name', 'role', 'team', 'status'] },
    focused: null,
    picked: null,
    moving: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const transfer = createTransfer<ChooserState>(ctx, {
      key: 'lists',
      draft: 'moving',
      set: (value, details) => change('lists', value, details),
      order: () => Object.keys(SIDES),
      accepts: (key, side) => key !== LOCKED || side === 'shown',
      label: key => TABLE_COLUMNS[key],
      listLabel: side => `${SIDES[side]} columns`,
      createAutoScroll: false,
    });
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      transfer,
      pick: (key: string) => store.set({ picked: key }),
      send(to: string) {
        const { picked, lists } = store.get();
        const from = lists[to === 'shown' ? 'hidden' : 'shown'] ?? [];
        if (!picked || !from.includes(picked)) return;
        if (!transfer.move(picked, to, lists[to]?.length ?? 0)) return;
        const at = from.indexOf(picked);
        store.set({ picked: from[at + 1] ?? from[at - 1] ?? picked });
      },
    };
  },
  slots: {
    root: { role: 'group' },
    list: {
      role: 'listbox',
      props: slotProps<{ value: string }>({ value: true }),
      bind: (el, ctx) => ctx.api.transfer.bindList(el, String(ctx.key)),
    },
    column: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-selected': state.picked === key,
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.transfer.moving(state, key) || undefined,
          'data-dragging': view.api.transfer.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        focus: (_event, ctx) => ctx.api.pick(String(ctx.key)),
        keydown: (event, ctx) => {
          if (!ctx.api.transfer.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.transfer.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.transfer.bindItem(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    show: {
      role: 'button',
      focus: 'native',
      attrs: state => ({
        type: 'button',
        'aria-label': 'Show column',
        'aria-disabled': !(state.picked && state.lists.hidden?.includes(state.picked)),
      }),
      press: ctx => ctx.api.send('shown'),
    },
    hide: {
      role: 'button',
      focus: 'native',
      attrs: state => ({
        type: 'button',
        'aria-label': 'Hide column',
        'aria-disabled': !(
          state.picked &&
          state.picked !== LOCKED &&
          state.lists.shown?.includes(state.picked)
        ),
      }),
      press: ctx => ctx.api.send('hidden'),
    },
  },
});

const Chooser = createParts(chooser, {
  root: 'div',
  list: 'div',
  column: 'div',
  show: 'button',
  hide: 'button',
});

// In the chooser, the picked column is the selected option, and moving it has the brand outline.
const chooserRow = cn(
  row,
  'aria-selected:not-data-dragging:bg-states-primary-default-alt! aria-selected:not-data-dragging:outline-none',
  'data-moving:not-data-dragging:outline-1 data-moving:not-data-dragging:outline-border-brand data-moving:not-data-dragging:outline-solid',
);

function ChooserSides() {
  const lists = Chooser.useRoot((state, api) => api.transfer.lists(state)) ?? {};
  const shown = lists.shown ?? [];
  return (
    <>
      <div className='flex items-stretch gap-8'>
        {Object.keys(SIDES).map(side => (
          <div key={side} className='contents'>
            <div className={lane}>
              <span className={laneHead}>
                {SIDES[side]}
                <span className='tabular-nums'>{lists[side]?.length}</span>
              </span>
              <Chooser.List value={side} aria-label={`${SIDES[side]} columns`} className={list}>
                {lists[side]?.map(column => (
                  <Chooser.Column key={column} value={column} className={chooserRow}>
                    {TABLE_COLUMNS[column]}
                    {column === LOCKED && (
                      <Lock role='img' aria-label='Always shown' className='ms-auto' />
                    )}
                  </Chooser.Column>
                ))}
              </Chooser.List>
            </div>
            {side === 'hidden' && (
              <div className='flex flex-col justify-center gap-4'>
                <Chooser.Show className={iconButton}>
                  <ChevronRight aria-hidden className='rtl:-scale-x-100' />
                </Chooser.Show>
                <Chooser.Hide className={iconButton}>
                  <ChevronLeft aria-hidden className='rtl:-scale-x-100' />
                </Chooser.Hide>
              </div>
            )}
          </div>
        ))}
      </div>
      <div role='region' aria-label='Preview' className={cn(listPanelClasses, 'overflow-x-auto')}>
        <table aria-label='Members' className='w-full'>
          <thead>
            <tr>
              {shown.map(column => (
                <th key={column} scope='col' className={tableHeadCellRecipe()}>
                  {TABLE_COLUMNS[column]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MEMBERS.map(member => (
              <tr key={member.name}>
                {shown.map(column => (
                  <td key={column} className={tableBodyCellRecipe()}>
                    {member[column]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Meals: two dinners a day, and Up and Down carry a dish through the week.

const DAYS: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
};
const DISHES: Record<string, { name: string; minutes: number }> = {
  soup: { name: 'Tomato soup', minutes: 25 },
  salad: { name: 'Greek salad', minutes: 10 },
  tacos: { name: 'Bean tacos', minutes: 20 },
  curry: { name: 'Veggie curry', minutes: 40 },
  pasta: { name: 'Lemon pasta', minutes: 15 },
  pizza: { name: 'Pizza night', minutes: 35 },
};
const ROOM = 2;
const fits = (lists: TransferLists, dish: string, day: string) =>
  (lists[day] ?? []).filter(other => other !== dish).length < ROOM;

interface PlanState {
  lists: TransferLists;
  focused: string | null;
  moving: TransferDraft | null;
}

const plan = definePrimitive({
  name: 'meal-plan',
  state: (): PlanState => ({
    lists: {
      mon: ['soup', 'salad'],
      tue: ['tacos'],
      wed: [],
      thu: ['curry', 'pasta'],
      fri: ['pizza'],
    },
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const week = Object.keys(DAYS);
    const transfer = createTransfer<PlanState>(ctx, {
      key: 'lists',
      draft: 'moving',
      set: (value, details) => change('lists', value, details),
      order: () => week,
      accepts: (dish, day) => fits(store.get().lists, dish, day),
      label: key => DISHES[key]?.name,
      listLabel: day => DAYS[day],
      createAutoScroll: false,
    });
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      transfer,
      // Up on a day's first dish and Down on its last carry the dish into the next day that has room.
      carry(event: KeyboardEvent, key: string) {
        const { moving } = store.get();
        const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
        if (!step || moving?.key !== key || moving.dropped || moving.pointer) return false;
        const from = week.findIndex(day => moving.lists[day]?.includes(key));
        const day = week[from];
        if (day === undefined || moving.lists[day]?.at(step < 0 ? 0 : -1) !== key) return false;
        event.preventDefault();
        for (let to = from + step, next = week[to]; next; to += step, next = week[to]) {
          const at = step < 0 ? (moving.lists[next]?.length ?? 0) : 0;
          if (transfer.moveTo(next, at)) break;
        }
        return true;
      },
    };
  },
  slots: {
    root: { role: 'group' },
    day: {
      role: 'listbox',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'data-full':
          (state.moving &&
            !state.moving.dropped &&
            !fits(state.lists, state.moving.key, String(view.key))) ||
          undefined,
      }),
      bind: (el, ctx) => ctx.api.transfer.bindList(el, String(ctx.key)),
    },
    dish: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-selected': view.api.transfer.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': view.api.transfer.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          const key = String(ctx.key);
          if (!ctx.api.carry(event, key) && !ctx.api.transfer.keydown(event, key)) {
            ctx.api.roving.keydown(event);
          }
        },
        pointerdown: (event, ctx) => ctx.api.transfer.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.transfer.bindItem(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Plan = createParts(plan, { root: 'div', day: 'div', dish: 'div' });

// A full day is striped while a dish moves.
const dayList = cn(
  listPanelClasses,
  'flex min-h-40 flex-1 gap-4 p-4',
  'data-full:bg-[repeating-linear-gradient(-45deg,transparent_0_6px,var(--color-bg-light-primary)_6px_12px)]',
);
const dishRow = cn(row, 'flex-1');

function PlanDays() {
  const lists = Plan.useRoot((state, api) => api.transfer.lists(state)) ?? {};
  return (
    <>
      {Object.keys(DAYS).map(day => (
        <div key={day} className='flex items-center gap-8'>
          <span className='flex w-48 shrink-0 flex-col text-xs font-medium text-text-primary'>
            {DAYS[day]?.slice(0, 3)}
            <span className={hint}>
              {lists[day]?.length} of {ROOM}
            </span>
          </span>
          <Plan.Day value={day} aria-label={DAYS[day]} className={dayList}>
            {lists[day]?.map(dish => (
              <Plan.Dish key={dish} value={dish} className={dishRow}>
                {DISHES[dish]?.name}
                <span className={end}>{DISHES[dish]?.minutes} min</span>
              </Plan.Dish>
            ))}
          </Plan.Day>
        </div>
      ))}
    </>
  );
}

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/createTransfer',
  component: Packing.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Packing.Root>;

export default meta;

const surface = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'h-auto w-[560px] max-w-full items-stretch gap-12 p-12',
);

/** Drag a person onto a team. With the keyboard, focus someone and press Space to pick them up, Left and Right to change teams, and Up and Down to place them. Space drops them, and Escape puts them back. */
export const Teams: StoryFn<typeof meta> = () => (
  <Staffing.Root
    aria-label='Team assignments'
    className={cn(surface, 'flex-row')}
    data-testid='transfer-teams'
  >
    <StaffingTeams />
  </Staffing.Root>
);

/** Drag an item between packing lists. With the keyboard, pick it up with Space, use Left and Right to change lists and Up and Down to place it, then Space to drop it. */
export const Basic: StoryFn<typeof meta> = () => (
  <Packing.Root
    defaultLists={{ closet: ['Jacket', 'Boots', 'Scarf'], bag: ['Passport', 'Charger'] }}
    className='flex w-[400px] max-w-full gap-12'
    data-testid='transfer-packing'
  >
    <PackingLists />
  </Packing.Root>
);

/** Move cards between columns. Doing holds at most two cards, Billing can't be picked up, and the check on a card moves it straight to Done. */
export const KanbanBoard: StoryFn<typeof meta> = () => (
  <Board.Root className='flex w-[560px] max-w-full gap-12' data-testid='transfer-board'>
    <BoardColumns />
  </Board.Root>
);

/** Drag a column between Hidden and Shown, or click one and use the arrow buttons. Name can move up and down but always stays shown. With the keyboard, Space picks a column up and Left and Right carry it across. */
export const ColumnChooser: StoryFn<typeof meta> = () => (
  <Chooser.Root
    aria-label='Table columns'
    className='flex w-[520px] max-w-full flex-col gap-12'
    data-testid='transfer-columns'
  >
    <ChooserSides />
  </Chooser.Root>
);

/** Drag a dish to another day. Full days are striped and won't take it. With the keyboard, pick a dish up with Space and use Up and Down to carry it through the week, then Space to drop it. */
export const MealPlanner: StoryFn<typeof meta> = () => (
  <Plan.Root
    aria-label='Dinner plan'
    className='flex w-[480px] max-w-full flex-col gap-6'
    data-testid='transfer-meals'
  >
    <PlanDays />
  </Plan.Root>
);
