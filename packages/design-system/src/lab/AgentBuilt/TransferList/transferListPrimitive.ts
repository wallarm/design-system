import {
  accessibleName,
  announce,
  type ChangeDetails,
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  type RovingFocusMoveContext,
  slotProps,
  spatialMove,
  type TransferDraft,
  type TransferReason,
} from '@wallarm-org/behaviors';

export type TransferListSide = 'available' | 'chosen';
/** The item keys in each list, in order. */
export type TransferListValue = Record<TransferListSide, string[]>;
/**
 * `drag` and `move-key` come from a drag or a keyboard drop, `move-to-chosen` and
 * `move-to-available` from a move button, `imperative` from code or an agent.
 */
export type TransferListReason = TransferReason | 'move-to-chosen' | 'move-to-available';
export type TransferListChangeDetails = ChangeDetails<TransferListReason> & {
  /** The items that moved. */
  keys: string[];
  from: TransferListSide;
  to: TransferListSide;
  /** Where the first of them landed in `to`. */
  index: number;
};

export interface TransferListOptions {
  value?: TransferListValue | undefined;
  defaultValue?: TransferListValue | undefined;
  onValueChange?:
    | ((value: TransferListValue, details: TransferListChangeDetails) => void)
    | undefined;
  disabled?: boolean | undefined;
}

export interface TransferListState {
  value: TransferListValue;
  /** The item a move button moves out of each list: the one focused there last. */
  picked: Record<TransferListSide, string | null>;
  /** The item focused last, in either list; one roving focus covers both. */
  focused: string | null;
  /** The item being moved and the lists as they show meanwhile. */
  moving: TransferDraft | null;
  disabled: boolean;
}

const SIDES: TransferListSide[] = ['available', 'chosen'];
const other = (side: TransferListSide): TransferListSide =>
  side === 'available' ? 'chosen' : 'available';
const isSide = (side: string): side is TransferListSide =>
  side === 'available' || side === 'chosen';
// `createTransfer` hands back the lists it was given, keyed by side: the value's own shape.
const isValue = (lists: Record<string, string[]>): lists is TransferListValue =>
  Array.isArray(lists.available) && Array.isArray(lists.chosen);
const sideOf = (lists: Partial<Record<string, string[]>>, key: string): TransferListSide =>
  lists.chosen?.includes(key) ? 'chosen' : 'available';
const nearest = spatialMove();
/**
 * Up, Down, Home and End stay in the focused item's list; Left and Right go to the nearest item in
 * the other, as UI SDK's column chooser. One roving focus for both lists, so an item that remounts
 * in the other list mid-move keeps focus (two would each recover focus to a neighbour of their own).
 */
const moveFocus = (event: KeyboardEvent, group: RovingFocusMoveContext) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    return nearest(event, group) ?? group.from.key;
  const box = group.from.el.closest('[role="listbox"]');
  const keys = group.items
    .filter(item => item.el.closest('[role="listbox"]') === box)
    .map(item => item.key);
  const at = keys.indexOf(group.from.key);
  const to = { ArrowUp: keys[at - 1], ArrowDown: keys[at + 1], Home: keys[0], End: keys.at(-1) }[
    event.key
  ];
  return event.key.startsWith('Arrow') ? (to ?? group.from.key) : to;
};

/**
 * Two lists side by side. Drag an item across or within them, or pick it up with Space or Enter,
 * move it with the arrows and drop it with Space or Enter; the move buttons send the focused item
 * across.
 */
export const transferList = definePrimitive({
  name: 'transfer-list',
  state: (options: TransferListOptions): TransferListState => ({
    value: options.value ?? options.defaultValue ?? { available: [], chosen: [] },
    picked: { available: null, chosen: null },
    focused: null,
    moving: null,
    disabled: false,
  }),
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'value', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const nameOf = (slot: string, key: string) => {
      const el = [...ctx.parts()].find(part => part.slot === slot && part.key === key)?.el;
      return (el && accessibleName(el)) || undefined;
    };
    const transfer = createTransfer<TransferListState>(ctx, {
      key: 'value',
      draft: 'moving',
      set: (value, { key, from, to, index, ...details }) =>
        isValue(value) &&
        isSide(from) &&
        isSide(to) &&
        change('value', value, { ...details, keys: [key], from, to, index }),
      order: () => SIDES,
      disabled: () => ctx.store.get().disabled,
      listLabel: list => nameOf('list', list),
    });
    const roving = createRovingFocus(ctx, { key: 'focused', move: moveFocus });
    /** Moves `keys` (default: the picked item) out of the list `from`, to the end of the other. */
    const move = (from: TransferListSide, keys?: string[], event?: Event) => {
      const { value, picked, disabled } = ctx.store.get();
      const list = value[from];
      const moving = (keys ?? (picked[from] ? [picked[from]] : [])).filter(key =>
        list.includes(key),
      );
      if (disabled || moving.length === 0) return false;
      const to = other(from);
      const kept = list.filter(key => !moving.includes(key));
      const added = [...value[to], ...moving];
      const next: TransferListValue =
        from === 'available'
          ? { available: kept, chosen: added }
          : { chosen: kept, available: added };
      const ok = change('value', next, {
        reason: keys ? 'imperative' : from === 'available' ? 'move-to-chosen' : 'move-to-available',
        event,
        keys: moving,
        from,
        to,
        index: value[to].length,
      });
      if (!ok) return false;
      // As UI SDK's column chooser: the next item takes the pick, so the button can go on.
      const at = list.indexOf(moving[0] ?? '');
      const rest = next[from];
      ctx.store.set({
        picked: { ...ctx.store.get().picked, [from]: rest[at] ?? rest[at - 1] ?? null },
      });
      const names = moving.map(key => nameOf('option', key) ?? key).join(', ');
      announce(`Moved ${names} to ${nameOf('list', to) ?? to}.`);
      return true;
    };
    return {
      transfer,
      roving,
      move,
      set: (value: TransferListValue) =>
        change('value', value, {
          reason: 'imperative',
          keys: [],
          from: 'available',
          to: 'chosen',
          index: 0,
        }),
      pick: (side: TransferListSide, key: string) =>
        ctx.store.set({ picked: { ...ctx.store.get().picked, [side]: key } }),
    };
  },
  agent: {
    actions: {
      setValue: (api, value: TransferListValue) => api.set(value),
      moveToChosen: (api, keys: string[]) => api.move('available', keys),
      moveToAvailable: (api, keys: string[]) => api.move('chosen', keys),
    },
  },
  slots: {
    root: {
      role: 'group',
      attrs: state => ({
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
    },
    list: {
      role: 'listbox',
      props: slotProps<{ value: TransferListSide }>({ value: true }),
      attrs: (state, view) => {
        const moving = state.moving;
        return {
          'aria-disabled': state.disabled || undefined,
          // A pointer drag highlights the list it would drop into.
          'data-drop-target':
            moving?.pointer &&
            !moving.dropped &&
            moving.lists[view.props.value]?.includes(moving.key)
              ? ''
              : undefined,
        };
      },
      bind: (el, { api, key }) => api.transfer.bindList(el, String(key)),
    },
    option: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const lists = view.api.transfer.lists(state);
        const side = sideOf(lists, key);
        const items = lists[side] ?? [];
        // Each list is a tab stop of its own: the item picked there, else its first.
        const stop = items.includes(state.picked[side] ?? '') ? state.picked[side] : items[0];
        return {
          tabIndex: !state.disabled && stop === key ? 0 : -1,
          'aria-selected': state.picked[side] === key,
          'aria-disabled': state.disabled || undefined,
          'data-disabled': state.disabled ? '' : undefined,
          // Picked up from the keyboard, or the place a pointer drag would drop it.
          'data-moving': view.api.transfer.moving(state, key) ? '' : undefined,
          'data-dragging': view.api.transfer.dragging(state, key) ? '' : undefined,
        };
      },
      on: {
        focus: (_event, { api, key, store }) =>
          api.pick(sideOf(api.transfer.lists(store.get()), String(key)), String(key)),
        keydown: (event, { api, key }) => {
          if (!api.transfer.keydown(event, String(key))) api.roving.keydown(event);
        },
        pointerdown: (event, { api, key }) => api.transfer.pointerdown(event, String(key)),
      },
      bind: (el, { api, key, store }) => {
        const cleanups = [
          api.roving.register(String(key), el, { disabled: store.get().disabled }),
          api.transfer.bindItem(el, String(key)),
        ];
        return () => {
          for (const cleanup of cleanups) cleanup();
        };
      },
    },
    actions: {},
    'move-button': {
      role: 'button',
      focus: 'native',
      props: slotProps<{ from: TransferListSide }>({ from: true }),
      attrs: (state, view) => {
        const from = view.props.from;
        const picked = state.picked[from];
        // aria-disabled, not disabled: the button keeps focus once its list runs out.
        const idle = state.disabled || !picked || !state.value[from].includes(picked);
        return {
          type: 'button',
          'aria-disabled': idle || undefined,
          'data-direction': `to-${other(from)}`,
        };
      },
      press: (ctx, event) => ctx.api.move(ctx.props.from, undefined, event),
    },
  },
});
