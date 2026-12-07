import {
  type ChangeDetails,
  createChange,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

// 'move-to-chosen' and 'move-to-available' aren't shared reasons.
export type TransferListReason = 'move-to-chosen' | 'move-to-available' | 'imperative';
export type TransferListSide = 'available' | 'chosen';

export interface TransferListOptions {
  /** The items in the chosen (right) list, in order. */
  value?: string[] | undefined;
  defaultValue?: string[] | undefined;
  onValueChange?:
    | ((value: string[], details: ChangeDetails<TransferListReason>) => void)
    | undefined;
  disabled?: boolean | undefined;
}

export interface TransferListState {
  value: string[];
  /** What is selected in each list, waiting to move. */
  selected: Record<TransferListSide, string[]>;
  disabled: boolean;
}

const target = (side: TransferListSide): TransferListSide =>
  side === 'available' ? 'chosen' : 'available';

/** Two multi-select lists side by side; the move buttons carry the selection across. */
export const transferList = definePrimitive({
  name: 'transfer-list',
  state: (options: TransferListOptions): TransferListState => ({
    value: options.value ?? options.defaultValue ?? [],
    selected: { available: [], chosen: [] },
    disabled: false,
  }),
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'list', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const set = (value: string[], reason: TransferListReason, event?: Event) =>
      change('value', value, { reason, event });
    /** Moves `keys` (default: the selection) out of the list `from`. */
    const move = (from: TransferListSide, keys?: string[], event?: Event) => {
      const { value, selected, disabled } = ctx.store.get();
      const moving = keys ?? selected[from];
      if (disabled || moving.length === 0) return;
      const next =
        from === 'available'
          ? [...value, ...moving.filter(key => !value.includes(key))]
          : value.filter(key => !moving.includes(key));
      set(next, from === 'available' ? 'move-to-chosen' : 'move-to-available', event);
      ctx.store.set({ selected: { ...ctx.store.get().selected, [from]: [] } });
    };
    return {
      set,
      move,
      select: (side: TransferListSide, keys: string[]) =>
        ctx.store.set({ selected: { ...ctx.store.get().selected, [side]: keys } }),
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string[]) => api.set(value, 'imperative'),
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
    actions: {},
    'move-button': {
      role: 'button',
      focus: 'native',
      props: slotProps<{ from: TransferListSide }>({ from: true }),
      attrs: (state, view) => {
        const from = view.props.from;
        // aria-disabled, not disabled: the button keeps focus after its move empties the selection.
        const idle = state.disabled || state.selected[from].length === 0;
        return {
          type: 'button',
          'aria-disabled': idle || undefined,
          'data-direction': `to-${target(from)}`,
        };
      },
      press: (ctx, event) => ctx.api.move(ctx.props.from, undefined, event),
    },
  },
});
