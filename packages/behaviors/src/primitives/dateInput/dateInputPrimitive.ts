// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A date, a date and time, or a time typed in segments. Values are ISO strings: `YYYY-MM-DD`,
// `YYYY-MM-DDTHH:mm[:ss]` and `HH:mm[:ss]`, `null` while empty or partly filled.
//
// Modified from UI SDK's `date-input-api.ts` / `date-input-parts.ts`: segments are contenteditable
// spans (`segmentBinding.ts`, the DS oracle's react-aria behavior) instead of an `<input>` each;
// the keys and emission follow the oracle (recon date-input.md §2): no separator advance, blur
// constrains an impossible day and emits; a locale read on connect (`userLocale`), `layout`,
// `segmentText`, `today`, `invalid`, `autoFocus`, a `literal` and a `description` slot, the
// `clear-press` / `item-press` reasons and value announcements are new; the controller, form
// internals, validity messages, `restore` and the pre-hydration `adopt` are not ported.
import { announce } from '../../behaviors/platform/announce';
import { todayDate } from '../../date/format';
import { parseDate } from '../../date/parse';
import type { ISODate } from '../../date/plainDate';
import { dateOf, type HourCycle, hourCycleOf, timeParts } from '../../date/time';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import type { ChangeDetails } from '../../kernel/types';
import { dispatchChange } from '../../kernel/writeValue';
import { userLocale } from '../../text/locale';
import {
  type Buffer,
  constrainFields,
  type DateInputGranularity,
  type DateInputSegmentData,
  type EditableType,
  emptyFields,
  type Fields,
  type Format,
  fieldsOf,
  isOutOfRange,
  type Kind,
  type LayoutItem,
  layoutOf,
  normalizeValue,
  pageStepOf,
  removeDigit,
  segmentsOf,
  startFields,
  stepField,
  stepToEnd,
  typeDigit,
  typePeriod,
  typesOf,
  valueOf as valueOfFields,
} from './dateInputModel';
import {
  bindSegment,
  focusLast,
  type SegmentContext,
  segmentAttrs,
  segmentKeydown,
  segmentValueText,
} from './segmentBinding';

/**
 * Why the value wants to change. `item-press` is a time picked from a list beside the field.
 * @experimental
 */
export type DateInputReason =
  | 'input-change'
  | 'step-key'
  | 'paste'
  | 'clear-press'
  | 'item-press'
  | 'reset'
  | 'imperative';

/** @stable */
export interface DateInputOptions {
  /** Set by the `dateInput` / `timeInput` factories. */
  kind?: Kind;
  /** An ISO date, date and time, or time; `null` for none. Pass it to control the input. */
  value?: string | null;
  /** The value it starts with when uncontrolled, and goes back to when its form resets. */
  defaultValue?: string | null;
  /**
   * Once a segment is finished and every segment holds something; again with `null` when a
   * segment of a value empties. `details.cancel()` keeps the value.
   */
  onValueChange?: (value: string | null, details: ChangeDetails<DateInputReason>) => void;
  /** The smallest unit shown. Default `'day'` for a date, `'minute'` for a time. */
  granularity?: DateInputGranularity;
  /** A 12 or 24 hour clock. Default: the locale's. */
  hourCycle?: HourCycle;
  /** The language of the order, literals, placeholders and names. Default: the user's, once connected (`'en-US'` before). */
  locale?: string;
  /** The segments' order and literals. Default: the locale's (`layoutOf`). */
  layout?: LayoutItem[] | ((types: EditableType[], format: Format) => LayoutItem[]);
  /** The text a segment shows, over the model's padded number or placeholder. */
  segmentText?: (segment: DateInputSegmentData) => string;
  /** The earliest value; a date alone takes the whole day. A value before it is invalid. */
  min?: string;
  /** The latest value; a date alone takes the whole day. A value after it is invalid. */
  max?: string;
  /** Dates that can't be chosen; a value on one is invalid. */
  unavailable?: (date: ISODate) => boolean;
  /** Where an empty segment's arrow key starts. Default: today, read at the press. */
  today?: ISODate;
  /** The name the ISO value submits under (a hidden input). */
  name?: string;
  /** The id of the form it belongs to, when it isn't inside it. */
  form?: string;
  /** Required in a form: `aria-required` on the segments and `data-required` on the root. */
  required?: boolean;
  /** Nothing changes the value, and the segments leave the Tab order. */
  readOnly?: boolean;
  /** Disables every segment and button. */
  disabled?: boolean;
  /** Invalid whatever the value; out of range is invalid too. */
  invalid?: boolean;
  /** Focuses the first segment once mounted. */
  autoFocus?: boolean;
}

/** @stable */
export type DateInputState = {
  /** The committed value, or `null` while empty or partly filled. */
  value: string | null;
  /** What the segments hold while they differ from the value (a half-typed date). */
  fields: Fields;
  /** The value the `fields` were typed over; another value leaves them behind. */
  fieldsFor: string;
  /** The digits typed into a segment that may take another. */
  buffer: Buffer;
  /** The focused segment, or `null`. */
  focused: EditableType | null;
  /** Today, read on connect; `null` before. */
  today: ISODate | null;
  /** The user's language, read on connect; `null` before. */
  userLocale: string | null;
  /** The value is before `min`, after `max` or on an unavailable date. */
  outOfRange: boolean;
  /** The segments in the layout's order, with `segmentText` applied. Render one part for each. */
  segments: DateInputSegmentData[];
  /** The hidden description's text, like `Selected Date: January 1, 2026`; empty without a value. */
  description: string;
  kind: Kind;
  format: Format;
  readOnly: boolean;
  disabled: boolean;
  invalid: boolean;
  required: boolean;
  name: string | undefined;
  form: string | undefined;
};

/** @stable */
export interface DateInputApi {
  /** The committed value. */
  readonly value: string | null;
  /** The segments as they stand now. */
  readonly segments: DateInputSegmentData[];
  /** Sets the value; false when it isn't one the input can show, or when refused. */
  setValue(value: string | null, reason?: DateInputReason): boolean;
  /** Empties every segment (a half-typed one too), emits `null` if there was a value, focuses the first. */
  clear(reason?: DateInputReason): void;
  /** Focuses a segment, or the first one. */
  focus(type?: EditableType): void;
}

/**
 * The api the slot handlers reach (the public `DateInputApi` plus their entry points); exported so
 * the parts' `controller` prop type can be named.
 * @experimental
 */
export interface DateInputInternals extends DateInputApi {
  segmentEls: Map<EditableType, HTMLElement>;
  order(): HTMLElement[];
  bindRoot(el: HTMLElement): void;
  bindSegment(el: HTMLElement, type: EditableType): () => void;
  bindHidden(el: HTMLInputElement): () => void;
  focusSegment(type: EditableType): void;
  blur(event: FocusEvent): void;
  press(event: MouseEvent, root: HTMLElement): void;
  keydown(event: KeyboardEvent, type: EditableType, el: HTMLElement): void;
}

type Options = DateInputOptions;
type Settings = Pick<
  DateInputState,
  | 'kind'
  | 'format'
  | 'readOnly'
  | 'disabled'
  | 'invalid'
  | 'required'
  | 'name'
  | 'form'
  | 'segments'
  | 'outOfRange'
  | 'description'
>;

const keyOf = (value: string | null) => String(value);
const present = (flag: unknown) => (flag ? '' : undefined);

/** The format a field shows: the options over the locale read on connect (`en-US` before). */
export function formatOf(
  kind: Kind,
  options: Pick<Options, 'locale' | 'granularity' | 'hourCycle'>,
  userLocale: string | null,
): Format {
  const locale = options.locale ?? userLocale ?? 'en-US';
  return {
    kind,
    granularity: options.granularity ?? (kind === 'date' ? 'day' : 'minute'),
    hourCycle: options.hourCycle ?? hourCycleOf(locale),
    locale,
  };
}

/** The value in the input's own shape. */
const currentOf = (state: Pick<DateInputState, 'value' | 'format'>) =>
  normalizeValue(state.value, state.format);
const editing = (state: DateInputState) => state.fieldsFor === keyOf(currentOf(state));
/** What the segments hold: what was typed over the value, else the value's own fields. */
const shownFields = (state: DateInputState) =>
  editing(state) ? state.fields : fieldsOf(currentOf(state), state.format);
const isPartial = (state: DateInputState) => {
  if (currentOf(state) !== null) return false;
  const fields = shownFields(state);
  return typesOf(state.format).some(type => fields[type] !== null);
};
/** No segment holds anything. */
const isEmpty = (state: DateInputState) => currentOf(state) === null && !isPartial(state);

/** The `layout` option resolved for a format, else the locale's. */
export function layoutFor(options: Pick<Options, 'layout'>, format: Format) {
  const { layout } = options;
  if (!layout) return layoutOf(format);
  return typeof layout === 'function' ? layout(typesOf(format), format) : layout;
}

const descriptionFormatters = new Map<string, Intl.DateTimeFormat>();

/** A value as words, like `January 1, 2026` or `10:30 PM`, for a hidden description. */
export function describeValue(value: string, format: Format): string {
  const date = format.kind === 'date' ? dateOf(value) : '2001-01-01';
  const time = timeParts(format.kind === 'time' ? value : value.slice(11));
  const options: Intl.DateTimeFormatOptions = {
    ...(format.kind === 'date' && { year: 'numeric', month: 'long', day: 'numeric' }),
    ...(time && {
      hour: 'numeric',
      minute: '2-digit',
      ...(format.granularity === 'second' && { second: '2-digit' }),
      hourCycle: format.hourCycle === 12 ? 'h12' : 'h23',
    }),
    timeZone: 'UTC',
  };
  const key = `${format.locale}|${JSON.stringify(options)}`;
  let formatter = descriptionFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(format.locale, options);
    descriptionFormatters.set(key, formatter);
  }
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  // An explicit UTC instant, built field by field so years below 100 stay themselves.
  const instant = new Date(0);
  instant.setUTCFullYear(year, month - 1, day);
  instant.setUTCHours(time?.hour ?? 0, time?.minute ?? 0, time?.second ?? 0, 0);
  return formatter.format(instant);
}

function descriptionOf(value: string | null, format: Format) {
  if (value === null) return '';
  // Behavior: react-aria useDateField description ("Selected Date: …", recon date-input.md §2.5).
  const label = format.kind === 'time' ? 'Selected Time' : 'Selected Date';
  return `${label}: ${describeValue(value, format)}`;
}

// What the options make of the stored fields, per stored state and options object: every part's
// snapshot reads it, and both stay the same object while nothing changed.
const derived = new WeakMap<object, WeakMap<object, Settings>>();

function settingsOf(kind: Kind, options: Options, stored: DateInputState): Settings {
  let byOptions = derived.get(stored);
  const hit = byOptions?.get(options);
  if (hit) return hit;
  const format = formatOf(kind, options, stored.userLocale);
  const value = options.value !== undefined ? options.value : stored.value;
  const state = { ...stored, value, format };
  const current = currentOf(state);
  const segments = segmentsOf(
    format,
    shownFields(state),
    editing(state) ? state.buffer : null,
    layoutFor(options, format),
  );
  const { segmentText } = options;
  const outOfRange =
    current !== null &&
    (isOutOfRange(current, options.min, options.max) ||
      (kind === 'date' && options.unavailable?.(dateOf(current)) === true));
  const settings: Settings = {
    kind,
    format,
    readOnly: options.readOnly ?? false,
    disabled: options.disabled ?? false,
    invalid: options.invalid ?? false,
    required: options.required ?? false,
    name: options.name,
    form: options.form,
    segments: segmentText
      ? segments.map(segment => ({ ...segment, text: segmentText(segment) }))
      : segments,
    outOfRange,
    description: descriptionOf(current, format),
  };
  if (!byOptions) {
    byOptions = new WeakMap();
    derived.set(stored, byOptions);
  }
  byOptions.set(options, settings);
  return settings;
}

const isInvalid = (state: DateInputState) => state.invalid || state.outOfRange;

function segmentContext(
  state: DateInputState,
  segment: DateInputSegmentData,
  describedBy: string,
): SegmentContext {
  const first = state.segments.find(item => item.editable);
  return {
    locale: state.format.locale,
    hourCycle: state.format.hourCycle,
    dayPeriod: shownFields(state).dayPeriod,
    readOnly: state.readOnly,
    disabled: state.disabled,
    invalid: isInvalid(state),
    required: state.required,
    describedBy: currentOf(state) === null ? undefined : describedBy,
    first: first?.type === segment.type,
  };
}

/*! @__NO_SIDE_EFFECTS__ */ function config(name: string, kind: Kind) {
  return definePrimitive({
    name,
    state: (options: Options): DateInputState => {
      const stored: DateInputState = {
        value: options.value ?? options.defaultValue ?? null,
        fields: emptyFields(),
        fieldsFor: '',
        buffer: null,
        focused: null,
        today: null,
        userLocale: null,
        kind,
        format: formatOf(kind, options, null),
        readOnly: false,
        disabled: false,
        invalid: false,
        required: false,
        name: undefined,
        form: undefined,
        segments: [],
        outOfRange: false,
        description: '',
      };
      return { ...stored, ...settingsOf(kind, options, stored) };
    },
    sync: (options, stored) => settingsOf(kind, options, stored),
    controlled: ['value'],
    options: {
      kind: 'string',
      granularity: 'string',
      hourCycle: 'number',
      locale: 'string',
      layout: 'value',
      segmentText: 'action',
      min: 'string',
      max: 'string',
      unavailable: 'action',
      autoFocus: 'boolean',
      value: 'string',
    },
    api: (ctx): DateInputInternals => {
      const { store, options } = ctx;
      const change = createChange(ctx);
      const segmentEls = new Map<EditableType, HTMLElement>();
      // After UI SDK 13a20b7f: the element that takes part in the form hears a user's change.
      let hiddenEl: HTMLInputElement | undefined;
      const formElement = () => hiddenEl;
      /** The state with this commit's options over it (the store holds them after `setOptions`). */
      const read = (): DateInputState => ({
        ...store.get(),
        ...settingsOf(kind, options(), store.get()),
      });
      const shape = () => read().format;
      const editable = () => !read().disabled && !read().readOnly;
      const order = () =>
        [...segmentEls.values()].sort((a, b) =>
          a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
        );
      const focusNext = (type: EditableType) => {
        const list = order();
        const el = segmentEls.get(type);
        const next = el ? list[list.indexOf(el) + 1] : undefined;
        next?.focus({ preventScroll: true });
        return next !== undefined;
      };

      // The fields after an edit, and the value they make. A segment that may take another digit
      // holds its value back, so typing a year reports 2026 once, not 2, 20 and 202 on the way.
      const edit = (fields: Fields, buffer: Buffer, reason: DateInputReason, event?: Event) => {
        const current = currentOf(read());
        if (buffer) {
          store.set({ fields, buffer, fieldsFor: keyOf(current) });
          return;
        }
        const next = valueOfFields(fields, shape());
        // A full but impossible date (Feb 31) is shown, not committed: blur constrains it
        // (spec §3.1, recon date-input.md §2.2 (c), rows P5/P7).
        if (next === null && typesOf(shape()).every(type => fields[type] !== null)) {
          store.set({ fields, buffer: null, fieldsFor: keyOf(current) });
          return;
        }
        const changed = next !== current && change('value', next, { reason, event });
        // A value the parent turned down (or a canceled change) leaves these fields behind.
        store.set({ fields, buffer: null, fieldsFor: keyOf(next) });
        if (changed) {
          dispatchChange(formElement());
        }
      };
      /** Closes what's being typed, fitting an impossible day to its month (blur only). */
      const finish = (event: Event | undefined, constrain: boolean) => {
        const state = read();
        if (!editing(state)) {
          if (state.buffer) store.set({ buffer: null });
          return;
        }
        if (!state.buffer && !constrain) return;
        const fields = constrain ? constrainFields(state.fields) : state.fields;
        edit(fields, null, 'input-change', event);
      };
      const setValue = (value: string | null, reason: DateInputReason, event?: Event) => {
        const next = value === null ? null : normalizeValue(value, shape());
        if (value !== null && next === null) return false;
        const same = next === currentOf(read());
        const changed = same || change('value', next, { reason, event });
        store.set({ fields: emptyFields(), fieldsFor: '', buffer: null });
        if (!same && changed && reason !== 'reset') {
          dispatchChange(formElement());
        }
        return changed;
      };
      const step = (type: EditableType, delta: number, event: Event, round?: boolean) => {
        const state = read();
        const format = shape();
        // Read at the press: a tab left open past midnight starts from the new day.
        const start = startFields(options().today ?? todayDate(), format);
        edit(
          stepField(shownFields(state), type, delta, format, start, round),
          null,
          'step-key',
          event,
        );
      };
      const typed = () => {
        const state = read();
        return { fields: shownFields(state), buffer: editing(state) ? state.buffer : null };
      };
      const handlers = {
        digit(type: EditableType, digit: string, event: Event) {
          if (!editable()) return;
          const { fields, buffer } = typed();
          const result = typeDigit(fields, buffer, type, digit, shape());
          edit(result.fields, result.buffer, 'input-change', event);
          if (result.done) focusNext(type);
        },
        letter(type: EditableType, letter: string, event: Event) {
          if (!editable()) return;
          if (type !== 'dayPeriod') {
            finish(event, false);
            return;
          }
          const fields = typePeriod(typed().fields, letter, shape().locale);
          if (!fields) return;
          edit(fields, null, 'input-change', event);
          focusNext(type);
        },
        remove(type: EditableType, event: Event) {
          if (!editable()) return;
          const { fields, buffer } = typed();
          const result = removeDigit(fields, buffer, type, shape());
          if (!result.empty) edit(result.fields, result.buffer, 'input-change', event);
          // An empty segment, or AM/PM (cleared in one press), hands focus back (react-aria parity).
          if (result.empty || type === 'dayPeriod') {
            const list = order();
            const el = segmentEls.get(type);
            if (el) list[list.indexOf(el) - 1]?.focus({ preventScroll: true });
          }
        },
        paste(text: string, event: Event) {
          if (!editable()) return;
          const format = shape();
          let value = normalizeValue(text, format);
          if (value === null && format.kind === 'date') {
            const date = parseDate(text, format.locale);
            if (date) value = normalizeValue(date, format);
          }
          if (value !== null) setValue(value, 'paste', event);
        },
        order,
      };

      ctx.onConnect(() => {
        // Each change of the focused segment's value text is read out, as a spin button's.
        let last: { type: EditableType; text: string } | null = null;
        return store.subscribe(() => {
          const state = read();
          const segment = state.segments.find(item => item.type === state.focused);
          if (!state.focused || !segment) {
            last = null;
            return;
          }
          const text = segmentValueText(segment, segmentContext(state, segment, ''));
          if (last?.type === state.focused && last.text !== text) {
            announce(text, { priority: 'assertive' });
          }
          last = { type: state.focused, text };
        });
      });

      return {
        segmentEls,
        order,
        get value() {
          return currentOf(read());
        },
        get segments() {
          return read().segments;
        },
        setValue: (value, reason = 'imperative') => setValue(value, reason),
        clear(reason = 'clear-press') {
          setValue(null, reason);
          order()[0]?.focus();
        },
        focus(type) {
          (type ? segmentEls.get(type) : order()[0])?.focus();
        },
        bindRoot(el) {
          store.set({ userLocale: userLocale() ?? null, today: todayDate() });
          if (options().autoFocus) queueMicrotask(() => el.isConnected && order()[0]?.focus());
        },
        bindSegment(el, type) {
          segmentEls.set(type, el);
          const release = bindSegment(el, () => type, handlers);
          return () => {
            release();
            if (segmentEls.get(type) === el) segmentEls.delete(type);
          };
        },
        bindHidden(el) {
          hiddenEl = el;
          const release = () => {
            if (hiddenEl === el) hiddenEl = undefined;
          };
          const { form } = el;
          if (!form) return release;
          const reset = (event: Event) => setValue(options().defaultValue ?? null, 'reset', event);
          form.addEventListener('reset', reset);
          return () => {
            release();
            form.removeEventListener('reset', reset);
          };
        },
        focusSegment(type) {
          const { buffer } = store.get();
          if (buffer && buffer.type !== type) finish(undefined, false);
          if (store.get().focused !== type) store.set({ focused: type });
        },
        blur(event) {
          // Focus on another segment keeps editing; on anything else (the Clear button too) it ends.
          const to = event.relatedTarget;
          if (to instanceof HTMLElement && order().includes(to)) return;
          finish(event, true);
          store.set({ focused: null, buffer: null });
        },
        press(event, root) {
          // Behavior: react-aria useDatePickerGroup press (recon date-input.md §2.4).
          const target = event.target;
          if (event.button !== 0 || !editable()) return;
          if (order().some(el => target instanceof Node && el.contains(target))) return;
          event.preventDefault();
          focusLast(root, target);
        },
        keydown(event, type, el) {
          segmentKeydown(event, {
            type,
            el,
            editable: editable(),
            order: order(),
            step,
            toEnd: (at, end, keyEvent) =>
              edit(stepToEnd(shownFields(read()), at, end, shape()), null, 'step-key', keyEvent),
            pageStep: pageStepOf,
            commit: keyEvent => finish(keyEvent, false),
            form: store.get().form,
          });
        },
      };
    },
    agent: {
      actions: { setValue: (api, value: string | null) => api.setValue(value, 'imperative') },
    },
    slots: {
      root: {
        role: 'group',
        attrs: (state, view) => ({
          'data-disabled': present(state.disabled),
          'data-readonly': present(state.readOnly),
          'data-required': present(state.required),
          'data-invalid': present(isInvalid(state)),
          'data-empty': present(isEmpty(state)),
          'aria-disabled': state.disabled ? 'true' : undefined,
          'aria-invalid': isInvalid(state) ? 'true' : undefined,
          'aria-describedby': currentOf(state) === null ? undefined : view.id('description'),
        }),
        on: {
          mousedown: (event, ctx) => ctx.api.press(event, ctx.el),
          focusout: (event, ctx) => ctx.api.blur(event),
        },
        bind: (el, ctx) => ctx.api.bindRoot(el),
      },
      segment: {
        role: 'spinbutton',
        focus: state =>
          state.readOnly ? { none: 'A read-only segment leaves the Tab order.' } : 'native',
        props: slotProps<{ type: EditableType }>({ type: true }),
        attrs: (state, view) => {
          const segment = state.segments.find(item => item.type === view.props.type);
          if (!segment) return { 'data-segment': view.props.type };
          return segmentAttrs(segment, segmentContext(state, segment, view.id('description')));
        },
        on: {
          focus: (_event, ctx) => ctx.api.focusSegment(ctx.props.type),
          keydown: (event, ctx) => ctx.api.keydown(event, ctx.props.type, ctx.el),
        },
        bind: (el, ctx) => ctx.api.bindSegment(el, ctx.props.type),
      },
      literal: {
        props: slotProps<{ index?: number }>({ index: 'number' }),
        attrs: () => ({ 'aria-hidden': 'true' }),
      },
      clear: {
        typeOnButtonHost: true,
        present: state => !state.readOnly,
        attrs: state => ({
          type: 'button',
          'aria-label': 'Clear',
          disabled: isEmpty(state) || state.disabled || undefined,
        }),
        press: ctx => ctx.api.clear(),
      },
      description: {
        present: state => currentOf(state) !== null,
        attrs: (_state, view) => ({ id: view.id('description'), hidden: true }),
      },
      'hidden-input': {
        attrs: state => ({
          type: 'hidden',
          name: state.name,
          form: state.form,
          value: currentOf(state) ?? '',
          disabled: state.disabled || undefined,
        }),
        bind: (el, ctx) =>
          el instanceof viewOf(el).HTMLInputElement ? ctx.api.bindHidden(el) : undefined,
      },
    },
  });
}

/**
 * A date, or a date and time, in segments; `data-slot`s `date-input-*`.
 * @stable
 */
export const dateInput = config('date-input', 'date');
/**
 * A time in segments; the same api as `dateInput`; `data-slot`s `time-input-*`.
 * @stable
 */
export const timeInput = config('time-input', 'time');
