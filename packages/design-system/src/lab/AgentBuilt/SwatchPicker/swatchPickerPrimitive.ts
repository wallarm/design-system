import {
  type ChangeDetails,
  type ChangeSource,
  createChange,
  createRovingFocus,
  definePrimitive,
  type PopoverReason,
  type RovingFocusMoveContext,
  slotProps,
} from '@wallarm-org/behaviors';
import type { badgeRecipe } from '../../../recipes';

/** The DS categorical colors (`Badge`'s `color`). */
export type BadgeColor = NonNullable<NonNullable<Parameters<typeof badgeRecipe>[0]>['color']>;

/** The DS categorical colors, named in words: a swatch's name is its color's name, never a hex. */
export const colorNames: Record<BadgeColor, string> = {
  slate: 'Slate',
  red: 'Red',
  'w-orange': 'Orange',
  amber: 'Amber',
  yellow: 'Yellow',
  lime: 'Lime',
  green: 'Green',
  emerald: 'Emerald',
  teal: 'Teal',
  cyan: 'Cyan',
  sky: 'Sky',
  blue: 'Blue',
  indigo: 'Indigo',
  violet: 'Violet',
  fuchsia: 'Fuchsia',
  pink: 'Pink',
  rose: 'Rose',
  gray: 'Gray',
  zinc: 'Zinc',
  neutral: 'Neutral',
  stone: 'Stone',
};

const isColor = (value: unknown): value is BadgeColor =>
  typeof value === 'string' && Object.hasOwn(colorNames, value);

export type SwatchPickerValueReason = 'item-press';
export type SwatchPickerOpenReason = PopoverReason;

export interface SwatchPickerOptions {
  value?: BadgeColor | null | undefined;
  defaultValue?: BadgeColor | null | undefined;
  onValueChange?:
    | ((value: BadgeColor, details: ChangeDetails<SwatchPickerValueReason>) => void)
    | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?:
    | ((open: boolean, details: ChangeDetails<SwatchPickerOpenReason>) => void)
    | undefined;
}

export interface SwatchPickerState {
  value: BadgeColor | null;
  open: boolean;
  /** The swatch holding the grid's tab stop. */
  stop: string | null;
}

/** Arrows over swatches that flow into rows: rows are the swatches' `role="row"` parents. */
const gridMove = (event: KeyboardEvent, { from, items, rtl }: RovingFocusMoveContext) => {
  const rows: (typeof items)[number][][] = [];
  let rowEl: Element | null = null;
  for (const item of items) {
    const parent = item.el.closest('[role="row"]');
    if (parent !== rowEl || rows.length === 0) {
      rows.push([]);
      rowEl = parent;
    }
    rows.at(-1)?.push(item);
  }
  const row = rows.findIndex(r => r.some(item => item.key === from.key));
  const column = rows[row]?.findIndex(item => item.key === from.key) ?? -1;
  if (row < 0 || column < 0) return undefined;
  const corner = event.ctrlKey || event.metaKey;
  const last = rows.length - 1;
  const to = (
    {
      ArrowRight: [row, column + (rtl ? -1 : 1)],
      ArrowLeft: [row, column + (rtl ? 1 : -1)],
      ArrowDown: [row + 1, column],
      ArrowUp: [row - 1, column],
      Home: corner ? [0, 0] : [row, 0],
      End: corner ? [last, Infinity] : [row, Infinity],
    } as Record<string, [number, number]>
  )[event.key];
  if (!to) return undefined;
  const target = rows[to[0]];
  if (!target || to[1] < 0) return from.key;
  // A short last row: down from a column it lacks lands on its last swatch.
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft')
    return target[to[1]]?.key ?? from.key;
  return target[Math.min(to[1], target.length - 1)]?.key ?? from.key;
};

/** A label-color picker: a trigger that opens a popover with an APG grid of swatches. */
export const swatchPicker = definePrimitive({
  name: 'swatch-picker',
  state: (options: SwatchPickerOptions): SwatchPickerState => ({
    value: options.value ?? options.defaultValue ?? null,
    open: options.open ?? options.defaultOpen ?? false,
    stop: options.value ?? options.defaultValue ?? null,
  }),
  options: { value: 'string', open: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      move: gridMove,
      preferred: state => state.value,
      remember: false, // reopening lands on the chosen swatch
    });
    const setOpen = (
      open: boolean,
      reason: SwatchPickerOpenReason,
      event?: Event,
      source?: ChangeSource,
    ) => change('open', open, { reason, event, ...(source ? { source } : {}) });
    return {
      roving,
      setOpen,
      /** Picks a color and closes the popover; an unknown color changes nothing. */
      select: (value: unknown, event?: Event) => {
        if (!isColor(value)) return false;
        const ok = change('value', value, { reason: 'item-press', event });
        if (ok) setOpen(false, 'item-press', event);
        return ok;
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: BadgeColor) => api.select(value),
      setOpen: (api, open: boolean) => api.setOpen(open, 'trigger-press'),
    },
  },
  slots: {
    root: {
      role: 'group',
      attrs: (_state, view) => ({ 'aria-labelledby': view.id('label') }),
    },
    label: {
      attrs: (_state, view) => ({ id: view.id('label') }),
    },
    grid: {
      role: 'grid',
      attrs: (_state, view) => ({ 'aria-labelledby': view.id('label') }),
    },
    row: { role: 'row', props: slotProps<{ value: string }>({ value: true }) },
    swatch: {
      role: 'gridcell',
      focus: 'roving',
      props: slotProps<{ value: BadgeColor }>({ value: true }),
      attrs: (state, view) => ({
        'aria-label': isColor(view.key) ? colorNames[view.key as BadgeColor] : undefined,
        'aria-selected': state.value === view.key,
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      press: (ctx, event) => ctx.api.select(ctx.key, event),
      on: {
        keydown: (event, ctx) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            ctx.api.select(ctx.key, event);
            return;
          }
          ctx.api.roving.keydown(event);
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});
