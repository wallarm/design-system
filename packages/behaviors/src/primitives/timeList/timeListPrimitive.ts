// Ours: the list of times under a date or time input's segments (DS `TemporalCore/TimeDropdown`), on
// `createListbox`'s virtual highlight. UI SDK's `bindScrollPicker` doesn't fit: scrolling selects
// and focus moves into the list, while here focus stays in the segments and only a click or Enter
// picks.
import { createListbox, type ListboxBehavior } from '../../behaviors/lists/listbox';
import { revealInList } from '../../collections/listboxEngine';
import { type ISOTime, timeOptions, timeParts } from '../../date/time';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { dispatch } from '../../kernel/dispatch';
import { isComposing } from '../../kernel/events';
import { slotId } from '../../kernel/ids';
import type { ChangeDetails } from '../../kernel/types';

/**
 * Why the list opens or closes, or a time is picked: `trigger-focus` (focus came into the
 * control), `trigger-press` (Enter on the closed control), `focus-out`, `escape-key`,
 * `item-press` (a click or Enter on an option) and `imperative`.
 * @experimental
 */
export type TimeListReason =
  | 'trigger-focus'
  | 'trigger-press'
  | 'focus-out'
  | 'escape-key'
  | 'item-press'
  | 'imperative';

/**
 * The options `timeList` takes. A component takes them as props on its root.
 * @experimental
 */
export interface TimeListOptions {
  /**
   * The input's value: an ISO time or date-time, or `null`. The option at its hour and minute is
   * selected, and a new value highlights the option closest to it.
   */
  value?: string | null;
  /** Minutes between options, a positive whole number. Defaults to 30. */
  step?: number;
  /** The labels' clock: `14:30`, or `02:30 PM` with 12. Defaults to 24. */
  hourCycle?: 12 | 24;
  /** Nothing opens it. */
  disabled?: boolean;
  /** Whether it's open; pass it with `onOpenChange` to control it. */
  open?: boolean;
  /** Whether it starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called before it opens or closes; `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: ChangeDetails<TimeListReason>) => void;
  /**
   * A time was picked, by a click or Enter; the list closes after. Building the value from it is
   * yours, like a date-time that keeps its date. `details.cancel()` keeps the list open.
   */
  onPick?: (time: ISOTime, details: ChangeDetails<'item-press'>) => void;
}

/**
 * The state `timeList` keeps. Parts and `useTimeListState` read it.
 * @experimental
 */
export interface TimeListState {
  open: boolean;
  /** The highlighted option's time, which the focused element names with `aria-activedescendant`. */
  highlighted: string | null;
  value: string | null;
  step: number;
  hourCycle: 12 | 24;
  disabled: boolean;
}

/**
 * An option as the api lists it.
 * @experimental
 */
export interface TimeListOption {
  /** Its time, `HH:mm`. */
  value: ISOTime;
  /** Its label on the list's clock. */
  label: string;
  /** Whether it's the value's hour and minute. */
  selected: boolean;
}

/**
 * What the parts and `useTimeListState` reach.
 * @experimental
 */
export interface TimeListApi {
  /** Opens or closes it through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: TimeListReason, event?: Event): boolean;
  /** Picks a time as a click does: `onPick`, then it closes. */
  pick(time: ISOTime, event?: Event): void;
  /** Highlights an option, or none with `null`. */
  highlight(time: string | null, event?: Event): void;
  /** The options for a state, in order. */
  options(state: TimeListState): TimeListOption[];
  /**
   * The attributes of the element that keeps focus while the list is open, like the focused
   * segment: `aria-expanded`, `aria-controls` and `aria-activedescendant`. Empty while closed.
   */
  anchorAttrs(state: TimeListState): {
    'aria-expanded'?: boolean;
    'aria-controls'?: string;
    'aria-activedescendant'?: string;
  };
  /**
   * Binds the element around the field and the list: focus coming in opens, focus leaving closes,
   * and its keys (capture phase, so a segment never sees them) move the highlight, pick and close.
   * Returns the cleanup. The Control part calls it; a component that draws its own element can too.
   */
  bindControl(el: HTMLElement): () => void;
}

/** What the parts reach besides `TimeListApi`; not published from the root. */
export interface TimeListInternals extends TimeListApi {
  /** The list element, for scrolling the highlighted option into view. @internal */
  bindList(el: HTMLElement): () => void;
  /** The highlight behind the options. @internal */
  listbox: ListboxBehavior<TimeListState>;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * A time's label on a clock: `14:30`, or `02:30 PM` on a 12 hour one (DS `formatTime`).
 * @experimental
 */
export function timeLabel(time: ISOTime, hourCycle: 12 | 24 = 24): string {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  if (hourCycle === 24) return `${pad(hour)}:${pad(minute)}`;
  return `${pad(hour % 12 || 12)}:${pad(minute)} ${hour >= 12 ? 'PM' : 'AM'}`;
}

// The value's hour and minute as an option's time, seconds dropped.
const valueTime = (value: string | null): string | null => {
  const parts = value === null ? undefined : timeParts(value);
  return parts ? `${pad(parts.hour)}:${pad(parts.minute)}` : null;
};

// DS `findClosestIndex`: by minutes of the day, the first on a tie; none without a value.
function closest(times: ISOTime[], value: string | null): string | null {
  const time = valueTime(value);
  if (time === null) return null;
  const minutesOf = (item: string) => {
    const [hour = 0, minute = 0] = item.split(':').map(Number);
    return hour * 60 + minute;
  };
  const target = minutesOf(time);
  let best: string | null = null;
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const item of times) {
    const diff = Math.abs(minutesOf(item) - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = item;
    }
  }
  return best;
}

const stepOf = (step: number | undefined) => step ?? 30;

function settings(options: TimeListOptions) {
  return {
    value: options.value ?? null,
    step: stepOf(options.step),
    hourCycle: options.hourCycle === 12 ? (12 as const) : (24 as const),
    disabled: !!options.disabled,
  };
}

/**
 * A list of times every `step` minutes under a date or time input (WAI-ARIA listbox with virtual
 * focus): focus stays in the input's segments, and the focused one names the list and its
 * highlighted option through `anchorAttrs`. Focus into the Control opens it, focus out of it
 * closes it; while open, ArrowUp and ArrowDown move the highlight (wrapping), Enter picks and
 * Escape closes (both `preventDefault`, so a layer around it keeps its Escape); closed, Enter
 * opens. The highlight is the option closest to the value, set again whenever the value or step
 * changes; closing keeps a highlight the keys moved (DS). A press on the list keeps the focus where
 * it is. Picking builds no value: `onPick` gets the time.
 * @experimental
 */
export const timeList = definePrimitive({
  name: 'timeList',
  options: {
    value: 'string',
    step: 'number',
    hourCycle: 'number',
    disabled: 'boolean',
    open: 'boolean',
    defaultOpen: 'boolean',
    onOpenChange: 'callback',
    onPick: 'callback',
  },
  state: (options: TimeListOptions): TimeListState => ({
    ...settings(options),
    open: options.open ?? options.defaultOpen ?? false,
    highlighted: closest(timeOptions(stepOf(options.step)), options.value ?? null),
  }),
  sync: settings,
  controlled: ['open'],
  api: (ctx): TimeListInternals => {
    const { store, options } = ctx;
    const change = createChange(ctx);
    const listbox = createListbox(ctx, {
      key: 'highlighted',
      focus: 'virtual',
      items: () => timeOptions(store.get().step),
      loop: () => true,
    });
    let list: HTMLElement | undefined;
    let cached: { state: TimeListState; options: TimeListOption[] } | undefined;
    const shown = (state: TimeListState) => state.open && !state.disabled;
    const listId = () => slotId(ctx.id, options(), 'list');

    // A new value or step highlights the option closest to the value (DS: closing keeps a moved
    // highlight, so Escape and Enter reopen on it); opening or a new value shows the highlight once
    // the options are in the page.
    ctx.onConnect(() => {
      let last = store.get();
      return store.subscribe(() => {
        const state = store.get();
        const before = last;
        last = state;
        const moved = before.value !== state.value || before.step !== state.step;
        if (moved) store.set({ highlighted: closest(timeOptions(state.step), state.value) });
        if (shown(state) && (moved || !shown(before))) queueMicrotask(reveal);
      });
    });
    const reveal = () => {
      const id = listbox.activeId(store.get());
      const el = id === undefined ? null : (list?.ownerDocument.getElementById(id) ?? null);
      if (el && list) revealInList(el, list);
    };

    const setOpen = (open: boolean, reason: TimeListReason = 'imperative', event?: Event) =>
      change('open', open, { reason, event });
    const pick = (time: ISOTime, event?: Event) => {
      if (dispatch(ctx, 'onPick', time, { reason: 'item-press', event })) return;
      setOpen(false, 'item-press', event);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const state = store.get();
      if (state.disabled || event.defaultPrevented || isComposing(event)) return;
      if (!state.open) {
        if (event.key === 'Enter') {
          event.preventDefault();
          setOpen(true, 'trigger-press', event);
        }
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') listbox.keydown(event);
      else if (event.key === 'Enter') {
        event.preventDefault();
        if (state.highlighted !== null) pick(state.highlighted as ISOTime, event);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false, 'escape-key', event);
      }
    };

    return {
      setOpen,
      pick,
      highlight: (time, event) => listbox.highlight(time, { event }),
      options: state => {
        if (
          cached &&
          cached.state.step === state.step &&
          cached.state.hourCycle === state.hourCycle &&
          cached.state.value === state.value
        )
          return cached.options;
        const selected = valueTime(state.value);
        const list = timeOptions(state.step).map(time => ({
          value: time,
          label: timeLabel(time, state.hourCycle),
          selected: time === selected,
        }));
        cached = { state, options: list };
        return list;
      },
      anchorAttrs: state =>
        shown(state)
          ? {
              'aria-expanded': true,
              'aria-controls': listId(),
              'aria-activedescendant': listbox.activeId(state),
            }
          : {},
      bindControl: el => {
        const onFocusIn = (event: FocusEvent) => {
          if (!store.get().disabled && !store.get().open) setOpen(true, 'trigger-focus', event);
        };
        const onFocusOut = (event: FocusEvent) => {
          const to = event.relatedTarget;
          if (!(to instanceof Node && el.contains(to)) && store.get().open)
            setOpen(false, 'focus-out', event);
        };
        el.addEventListener('focusin', onFocusIn);
        el.addEventListener('focusout', onFocusOut);
        el.addEventListener('keydown', onKeyDown, true);
        return () => {
          el.removeEventListener('focusin', onFocusIn);
          el.removeEventListener('focusout', onFocusOut);
          el.removeEventListener('keydown', onKeyDown, true);
        };
      },
      bindList: el => {
        list = el;
        queueMicrotask(reveal);
        return () => {
          if (list === el) list = undefined;
        };
      },
      listbox,
    };
  },
  // An agent sets the input's value; the list only offers times.
  agent: { shown: () => false },
  slots: {
    root: {},
    control: { bind: (el, { api }) => api.bindControl(el) },
    list: {
      role: 'listbox',
      present: state => state.open && !state.disabled,
      attrs: (_state, view) => ({ id: view.id('list') }),
      on: {
        // A press keeps the focus in the input (DS).
        mousedown: event => event.preventDefault(),
      },
      bind: (el, { api }) => api.bindList(el),
    },
    option: {
      role: 'option',
      focus: 'active-descendant',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        return {
          ...view.api.listbox.attrs(state, view),
          'aria-selected': valueTime(state.value) === view.props.value,
          'data-selected': valueTime(state.value) === view.props.value ? '' : undefined,
        };
      },
      on: {
        click: (event, ctx) => ctx.api.pick(ctx.props.value as ISOTime, event),
      },
      bind: (el, ctx) => ctx.api.listbox.bind(el, ctx),
    },
  },
});
