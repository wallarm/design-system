// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A date range typed in two segmented fields that share one root. The value is `[start, end]` as ISO
// dates (or dates and times), `null` until both ends are set.
//
// Modified: the range rules come from UI SDK's `date-picker-api.ts` (a range commits once both ends
// are set, a reversed one is invalid and not committed, one end alone is no value yet, `startName`
// / `endName`), with UI SDK's free-text inputs replaced by the `dateInput` segment model and
// binding; the segments of both ends form one focus order (react-aria's shared focus manager, recon
// date-range-input.md §0 item 4), a controlled `null` clears a partial range once focus has left
// (OB-R5), `clear()` focuses the first start segment (OB-R11), change details name the end that
// changed (`field`); the popover, calendar and presets are not ported (Calendar owns them).
import { announce } from '../../behaviors/platform/announce';
import { todayDate } from '../../date/format';
import { parseDate } from '../../date/parse';
import type { ISODate } from '../../date/plainDate';
import { compareTemporal } from '../../date/time';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import type { ChangeDetails } from '../../kernel/types';
import { dispatchChange } from '../../kernel/writeValue';
import { userLocale } from '../../text/locale';
import {
  type Buffer,
  constrainFields,
  type DateInputSegmentData,
  type EditableType,
  emptyFields,
  type Fields,
  type Format,
  fieldsOf,
  labelOf,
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
import { type DateInputOptions, describeValue, formatOf, layoutFor } from './dateInputPrimitive';
import {
  bindSegment,
  focusLast,
  type SegmentContext,
  type SegmentHandlers,
  segmentAttrs,
  segmentKeydown,
  segmentValueText,
} from './segmentBinding';

/**
 * Why the value wants to change. `item-press` is a time picked from a list beside a field.
 * @experimental
 */
export type DateRangeInputReason =
  | 'input-change'
  | 'step-key'
  | 'paste'
  | 'item-press'
  | 'clear-press'
  | 'reset'
  | 'imperative';

/**
 * A range as ISO dates, or dates and times: `[start, end]`, the start not after the end.
 * @stable
 */
export type DateRangeInputValue = [start: string, end: string];

/**
 * `field` is the end whose segment changed; `null` for a clear, a reset or an imperative change.
 * @stable
 */
export type DateRangeInputChangeDetails = ChangeDetails<DateRangeInputReason> & {
  field: 'start' | 'end' | null;
};

/** @stable */
export interface DateRangeInputOptions
  extends Omit<
    DateInputOptions,
    | 'kind'
    | 'value'
    | 'defaultValue'
    | 'onValueChange'
    | 'name'
    | 'min'
    | 'max'
    | 'unavailable'
    | 'invalid'
    | 'granularity'
  > {
  /** Invalid whatever the value; a reversed range is invalid too. */
  invalid?: boolean;
  /** The smallest unit shown in both ends. Default `'day'`. */
  granularity?: DateInputOptions['granularity'];
  /** The range, or `null` for none. Pass it to control the input. */
  value?: DateRangeInputValue | null;
  /** The range it starts with when uncontrolled, and goes back to when its form resets. */
  defaultValue?: DateRangeInputValue | null;
  /**
   * Once a segment is finished and both ends are complete and in order; again with `null` when a
   * complete range loses a segment. A reversed range is invalid and not emitted: the last valid
   * value stays. `details.cancel()` keeps the value.
   */
  onValueChange?: (value: DateRangeInputValue | null, details: DateRangeInputChangeDetails) => void;
  /** The name both ends submit under (two entries), unless `startName` / `endName` are set. */
  name?: string;
  /** The name the start submits under. */
  startName?: string;
  /** The name the end submits under. */
  endName?: string;
}

type RangeBuffer = (NonNullable<Buffer> & { end: boolean }) | null;

/** @stable */
export type DateRangeInputState = {
  /** The committed range, or `null` while either end is empty or partial; a reversed edit keeps the last one. */
  value: DateRangeInputValue | null;
  /** What the start segments hold while they differ from the value. */
  start: Fields;
  /** What the end segments hold while they differ from the value. */
  end: Fields;
  /** The value the fields were typed over; another value leaves them behind. */
  fieldsFor: string;
  /** The digits typed into a segment that may take another, and its end. */
  buffer: RangeBuffer;
  /** The focused segment, or `null`. */
  focused: { type: EditableType; end: boolean } | null;
  /** Focus is within the root. */
  editing: boolean;
  /** Today, read on connect; `null` before. */
  today: ISODate | null;
  /** The user's language, read on connect; `null` before. */
  userLocale: string | null;
  /** Both ends are complete and the start is after the end: invalid, not committed. */
  reversed: boolean;
  /** Some segment of either end holds something. */
  filled: boolean;
  /** Each end's own value once its fields are complete, whether or not the range is. */
  ends: { start: string | null; end: string | null };
  /** Each end's segments in the layout's order, with `segmentText` applied. */
  segments: { start: DateInputSegmentData[]; end: DateInputSegmentData[] };
  /** The hidden description's text, like `Selected Range: January 1, 2026 to January 16, 2026`. */
  description: string;
  format: Format;
  readOnly: boolean;
  disabled: boolean;
  invalid: boolean;
  required: boolean;
  name: string | undefined;
  startName: string | undefined;
  endName: string | undefined;
  form: string | undefined;
};

/** @stable */
export interface DateRangeInputApi {
  /** The committed range. */
  readonly value: DateRangeInputValue | null;
  /** Sets the range; false when either end isn't a value the input can show, it is reversed, or refused. */
  setValue(value: DateRangeInputValue | null, reason?: DateRangeInputReason): boolean;
  /** Empties both fields (a partial one too), emits `null` if there was a range, focuses the start. */
  clear(reason?: DateRangeInputReason): void;
  /** Focuses a segment of an end (the first one by default), or the first start segment. */
  focus(end?: boolean, type?: EditableType): void;
  /** Sets one end, as the time picked from a list beside its field; the range commits as typed. */
  setEnd(end: boolean, value: string | null, reason: DateRangeInputReason): void;
}

/** The api the slot handlers reach. */
export interface DateRangeInputInternals extends DateRangeInputApi {
  order(): HTMLElement[];
  bindRoot(el: HTMLElement): void;
  bindSegment(el: HTMLElement, type: EditableType, end: boolean): () => void;
  bindHidden(el: HTMLInputElement, end: boolean): () => void;
  focusSegment(type: EditableType, end: boolean): void;
  focusIn(): void;
  blur(event: FocusEvent, root: HTMLElement): void;
  press(event: MouseEvent, root: HTMLElement): void;
  keydown(event: KeyboardEvent, type: EditableType, end: boolean, el: HTMLElement): void;
}

type Options = DateRangeInputOptions;
type Settings = Pick<
  DateRangeInputState,
  | 'format'
  | 'readOnly'
  | 'disabled'
  | 'invalid'
  | 'required'
  | 'name'
  | 'startName'
  | 'endName'
  | 'form'
  | 'segments'
  | 'reversed'
  | 'filled'
  | 'ends'
  | 'description'
>;
type Side = 'start' | 'end';

const sideOf = (end: boolean | undefined): Side => (end ? 'end' : 'start');
const keyOf = (value: DateRangeInputValue | null) => (value ? value.join('/') : 'null');
const present = (flag: unknown) => (flag ? '' : undefined);

function normalizeRange(value: unknown, format: Format): DateRangeInputValue | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const start = normalizeValue(value[0], format);
  const end = normalizeValue(value[1], format);
  return start !== null && end !== null ? [start, end] : null;
}

const currentOf = (state: Pick<DateRangeInputState, 'value' | 'format'>) =>
  normalizeRange(state.value, state.format);
const typedOver = (state: DateRangeInputState) => state.fieldsFor === keyOf(currentOf(state));
/** What an end's segments hold: what was typed over the value, else the value's own fields. */
function shownFields(state: DateRangeInputState, side: Side): Fields {
  if (typedOver(state)) return state[side];
  const current = currentOf(state);
  return fieldsOf(current ? current[side === 'end' ? 1 : 0] : null, state.format);
}
const isFull = (fields: Fields, format: Format) =>
  typesOf(format).every(type => fields[type] !== null);
const isEmpty = (fields: Fields, format: Format) =>
  typesOf(format).every(type => fields[type] === null);

const derived = new WeakMap<object, WeakMap<object, Settings>>();

function settingsOf(options: Options, stored: DateRangeInputState): Settings {
  let byOptions = derived.get(stored);
  const hit = byOptions?.get(options);
  if (hit) return hit;
  const format = formatOf('date', options, stored.userLocale);
  const value = options.value !== undefined ? options.value : stored.value;
  const state = { ...stored, value, format };
  const current = currentOf(state);
  const typing = typedOver(state);
  const layout = layoutFor(options, format);
  const { segmentText } = options;
  const segmentsFor = (side: Side) => {
    const buffer =
      typing && state.buffer && sideOf(state.buffer.end) === side ? state.buffer : null;
    const segments = segmentsOf(format, shownFields(state, side), buffer, layout);
    return segmentText
      ? segments.map(segment => ({ ...segment, text: segmentText(segment) }))
      : segments;
  };
  const start = valueOfFields(shownFields(state, 'start'), format);
  const end = valueOfFields(shownFields(state, 'end'), format);
  const settings: Settings = {
    format,
    readOnly: options.readOnly ?? false,
    disabled: options.disabled ?? false,
    invalid: options.invalid ?? false,
    required: options.required ?? false,
    name: options.name,
    startName: options.startName,
    endName: options.endName,
    form: options.form,
    segments: { start: segmentsFor('start'), end: segmentsFor('end') },
    reversed: start !== null && end !== null && compareTemporal(start, end) > 0,
    ends: { start, end },
    filled:
      (typing && state.buffer !== null) ||
      !isEmpty(shownFields(state, 'start'), format) ||
      !isEmpty(shownFields(state, 'end'), format),
    // Behavior: react-aria useDateRangePicker description ("Selected Range: …", recon §2.1).
    description: current
      ? `Selected Range: ${describeValue(current[0], format)} to ${describeValue(current[1], format)}`
      : '',
  };
  if (!byOptions) {
    byOptions = new WeakMap();
    derived.set(stored, byOptions);
  }
  byOptions.set(options, settings);
  return settings;
}

const isInvalid = (state: DateRangeInputState) => state.invalid || state.reversed;

function segmentContext(
  state: DateRangeInputState,
  segment: DateInputSegmentData,
  end: boolean,
  describedBy: string,
): SegmentContext {
  const first = state.segments.start.find(item => item.editable);
  return {
    locale: state.format.locale,
    hourCycle: state.format.hourCycle,
    dayPeriod: shownFields(state, sideOf(end)).dayPeriod,
    readOnly: state.readOnly,
    disabled: state.disabled,
    invalid: isInvalid(state),
    required: state.required,
    describedBy: currentOf(state) === null ? undefined : describedBy,
    first: !end && first?.type === segment.type,
  };
}

const segmentKey = (type: EditableType, end: boolean) => `${sideOf(end)}:${type}`;

/**
 * Two segmented date fields under one root, with one focus order; `data-slot`s `date-range-input-*`.
 * @stable
 */
export const dateRangeInput = definePrimitive({
  name: 'date-range-input',
  state: (options: Options): DateRangeInputState => {
    const stored: DateRangeInputState = {
      value: options.value ?? options.defaultValue ?? null,
      start: emptyFields(),
      end: emptyFields(),
      fieldsFor: '',
      buffer: null,
      focused: null,
      editing: false,
      today: null,
      userLocale: null,
      reversed: false,
      filled: false,
      ends: { start: null, end: null },
      segments: { start: [], end: [] },
      description: '',
      format: formatOf('date', options, null),
      readOnly: false,
      disabled: false,
      invalid: false,
      required: false,
      name: undefined,
      startName: undefined,
      endName: undefined,
      form: undefined,
    };
    return { ...stored, ...settingsOf(options, stored) };
  },
  sync: (options, stored) => settingsOf(options, stored),
  controlled: ['value'],
  options: {
    granularity: 'string',
    hourCycle: 'number',
    locale: 'string',
    layout: 'value',
    segmentText: 'action',
    autoFocus: 'boolean',
    value: 'value',
  },
  api: (ctx): DateRangeInputInternals => {
    const { store, options } = ctx;
    const change = createChange(ctx);
    const segmentEls = new Map<string, HTMLElement>();
    const sides = new WeakMap<HTMLElement, Side>();
    // The hidden inputs that take part in the form.
    const hiddenEls: Partial<Record<Side, HTMLInputElement>> = {};
    const read = (): DateRangeInputState => ({
      ...store.get(),
      ...settingsOf(options(), store.get()),
    });
    const shape = () => read().format;
    const editable = () => !read().disabled && !read().readOnly;
    const order = () =>
      [...segmentEls.values()].sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );
    const neighbour = (type: EditableType, end: boolean, by: number) => {
      const list = order();
      const el = segmentEls.get(segmentKey(type, end));
      return el ? list[list.indexOf(el) + by] : undefined;
    };
    const emit = (
      next: DateRangeInputValue | null,
      reason: DateRangeInputReason,
      field: Side | null,
      event?: Event,
    ) => {
      const details = { reason, event, field };
      const done = change('value', next, details);
      // UI SDK b42cd13a: the form hears a user's change (a picked time, Clear, a typed edit; the
      // segments aren't inputs, so typing fires nothing of its own), not its own reset.
      if (done && reason !== 'reset') dispatchChange(hiddenEls.start ?? hiddenEls.end);
      return done;
    };

    // Both ends after an edit, and the range they make. A segment that may take another digit holds
    // its value back (one change for a typed year, OB-R2); an impossible day is held until blur.
    const commit = (
      start: Fields,
      end: Fields,
      buffer: RangeBuffer,
      reason: DateRangeInputReason,
      field: Side | null,
      event?: Event,
    ) => {
      const current = currentOf(read());
      const format = shape();
      if (buffer) {
        store.set({ start, end, buffer, fieldsFor: keyOf(current) });
        return;
      }
      const from = valueOfFields(start, format);
      const to = valueOfFields(end, format);
      if ((from === null && isFull(start, format)) || (to === null && isFull(end, format))) {
        store.set({ start, end, buffer: null, fieldsFor: keyOf(current) });
        return;
      }
      // Range rules: UI SDK date-picker-api.ts:254-290. Both ends set and in order commit; a
      // reversed range is invalid and emits nothing, the last valid value stays (OB-R1, recon
      // date-range-input.md B6); one end alone is no value yet.
      if (from !== null && to !== null && compareTemporal(from, to) > 0) {
        store.set({ start, end, buffer: null, fieldsFor: keyOf(current) });
        return;
      }
      const next: DateRangeInputValue | null = from !== null && to !== null ? [from, to] : null;
      if (keyOf(next) !== keyOf(current)) emit(next, reason, field, event);
      // A value the parent turned down (or a canceled change) leaves these fields behind.
      store.set({ start, end, buffer: null, fieldsFor: keyOf(next) });
    };
    const edit = (
      end: boolean,
      fields: Fields,
      buffer: RangeBuffer,
      reason: DateRangeInputReason,
      event?: Event,
    ) => {
      const state = read();
      const side = sideOf(end);
      commit(
        side === 'start' ? fields : shownFields(state, 'start'),
        side === 'end' ? fields : shownFields(state, 'end'),
        buffer,
        reason,
        side,
        event,
      );
    };
    /** Closes what's being typed, fitting an impossible day to its month (blur only). */
    const finish = (event: Event | undefined, constrain: boolean) => {
      const state = read();
      if (!typedOver(state)) {
        if (state.buffer) store.set({ buffer: null });
        return;
      }
      if (!state.buffer && !constrain) return;
      const at = state.buffer ?? state.focused;
      const fit = (fields: Fields) => (constrain ? constrainFields(fields) : fields);
      commit(
        fit(state.start),
        fit(state.end),
        null,
        'input-change',
        at ? sideOf(at.end) : null,
        event,
      );
    };
    const empty = () => ({ start: emptyFields(), end: emptyFields(), fieldsFor: '', buffer: null });
    const setValue = (
      value: DateRangeInputValue | null,
      reason: DateRangeInputReason,
      event?: Event,
    ) => {
      const next = value === null ? null : normalizeRange(value, shape());
      if (value !== null && (next === null || compareTemporal(next[0], next[1]) > 0)) return false;
      const accepted = keyOf(next) === keyOf(currentOf(read())) || emit(next, reason, null, event);
      store.set(empty());
      return accepted;
    };
    const setEnd = (
      end: boolean,
      value: string | null,
      reason: DateRangeInputReason,
      event?: Event,
    ) => {
      const format = shape();
      const next = value === null ? null : normalizeValue(value, format);
      if (value !== null && next === null) return;
      edit(end, fieldsOf(next, format), null, reason, event);
    };
    const typed = (end: boolean) => {
      const state = read();
      const buffer =
        typedOver(state) && state.buffer && state.buffer.end === end ? state.buffer : null;
      return { fields: shownFields(state, sideOf(end)), buffer };
    };
    const withEnd = (buffer: Buffer, end: boolean): RangeBuffer =>
      buffer ? { ...buffer, end } : null;

    const handlersFor = (end: boolean): SegmentHandlers => ({
      digit(type, digit, event) {
        if (!editable()) return;
        const { fields, buffer } = typed(end);
        const result = typeDigit(fields, buffer, type, digit, shape());
        edit(end, result.fields, withEnd(result.buffer, end), 'input-change', event);
        // Auto-advance crosses from the start's last segment into the end's first.
        if (result.done) neighbour(type, end, 1)?.focus({ preventScroll: true });
      },
      letter(type, letter, event) {
        if (!editable()) return;
        if (type !== 'dayPeriod') {
          finish(event, false);
          return;
        }
        const fields = typePeriod(typed(end).fields, letter, shape().locale);
        if (!fields) return;
        edit(end, fields, null, 'input-change', event);
        neighbour(type, end, 1)?.focus({ preventScroll: true });
      },
      remove(type, event) {
        if (!editable()) return;
        const { fields, buffer } = typed(end);
        const result = removeDigit(fields, buffer, type, shape());
        if (!result.empty) {
          edit(end, result.fields, withEnd(result.buffer, end), 'input-change', event);
        }
        // An empty segment, or AM/PM, hands focus back, across fields (end day → start year).
        if (result.empty || type === 'dayPeriod') {
          neighbour(type, end, -1)?.focus({ preventScroll: true });
        }
      },
      paste(text, event) {
        if (!editable()) return;
        const format = shape();
        let value = normalizeValue(text, format);
        if (value === null) {
          const date = parseDate(text, format.locale);
          if (date) value = normalizeValue(date, format);
        }
        if (value !== null) setEnd(end, value, 'paste', event);
      },
      order,
    });
    const handlers = { start: handlersFor(false), end: handlersFor(true) };

    const step =
      (end: boolean) => (type: EditableType, delta: number, event: Event, round?: boolean) => {
        const format = shape();
        // Read at the press: a tab left open past midnight starts from the new day.
        const from = startFields(options().today ?? todayDate(), format);
        edit(
          end,
          stepField(typed(end).fields, type, delta, format, from, round),
          null,
          'step-key',
          event,
        );
      };

    ctx.onConnect(() => {
      // Each change of the focused segment's value text is read out, as a spin button's.
      let last: { key: string; text: string } | null = null;
      return store.subscribe(() => {
        const state = read();
        const { focused } = state;
        const segment =
          focused && state.segments[sideOf(focused.end)].find(item => item.type === focused.type);
        if (!focused || !segment) {
          last = null;
          return;
        }
        const key = segmentKey(focused.type, focused.end);
        const text = segmentValueText(segment, segmentContext(state, segment, focused.end, ''));
        if (last?.key === key && last.text !== text) announce(text, { priority: 'assertive' });
        last = { key, text };
      });
    });

    return {
      order,
      get value() {
        return currentOf(read());
      },
      setValue: (value, reason = 'imperative') => setValue(value, reason),
      clear(reason = 'clear-press') {
        // Behavior: DS clears both fields, a partial one too; the lab keeps focus (OB-R11).
        if (currentOf(read()) !== null) emit(null, reason, null);
        store.set(empty());
        order()[0]?.focus();
      },
      focus(end, type) {
        if (type) segmentEls.get(segmentKey(type, end ?? false))?.focus();
        else
          order()
            .find(el => end === undefined || sides.get(el) === sideOf(end))
            ?.focus();
      },
      setEnd: (end, value, reason) => setEnd(end, value, reason),
      bindRoot(el) {
        store.set({ userLocale: userLocale() ?? null, today: todayDate() });
        if (options().autoFocus) queueMicrotask(() => el.isConnected && order()[0]?.focus());
      },
      bindSegment(el, type, end) {
        const key = segmentKey(type, end);
        segmentEls.set(key, el);
        sides.set(el, sideOf(end));
        const release = bindSegment(el, () => type, handlers[sideOf(end)]);
        return () => {
          release();
          if (segmentEls.get(key) === el) segmentEls.delete(key);
        };
      },
      bindHidden(el, end) {
        const side = sideOf(end);
        hiddenEls[side] = el;
        const unhold = () => {
          if (hiddenEls[side] === el) delete hiddenEls[side];
        };
        const { form } = el;
        // One listener per range: the start's hidden input resets both ends.
        if (!form || end) return unhold;
        const reset = (event: Event) => setValue(options().defaultValue ?? null, 'reset', event);
        form.addEventListener('reset', reset);
        return () => {
          unhold();
          form.removeEventListener('reset', reset);
        };
      },
      focusSegment(type, end) {
        const { buffer, focused } = store.get();
        if (buffer && (buffer.type !== type || buffer.end !== end)) finish(undefined, false);
        if (focused?.type !== type || focused.end !== end) store.set({ focused: { type, end } });
      },
      focusIn() {
        if (!store.get().editing) store.set({ editing: true });
      },
      blur(event, root) {
        const to = event.relatedTarget;
        if (to instanceof Node && root.contains(to)) return;
        finish(event, true);
        store.set({ focused: null, buffer: null, editing: false });
        // OB-R5: once focus has left, a controlled `null` clears a partial range the user left
        // behind (DS kept it, so a parent reset to `null` could not clear it).
        const state = read();
        const format = state.format;
        const partial = !isFull(state.start, format) || !isFull(state.end, format);
        if (options().value === null && state.fieldsFor === 'null' && partial) store.set(empty());
      },
      press(event, root) {
        // Behavior: react-aria useDatePickerGroup press (recon date-range-input.md §2.5).
        const target = event.target;
        if (event.button !== 0 || !editable()) return;
        if (order().some(el => target instanceof Node && el.contains(target))) return;
        event.preventDefault();
        focusLast(root, target);
      },
      keydown(event, type, end, el) {
        segmentKeydown(event, {
          type,
          el,
          editable: editable(),
          order: order(),
          step: step(end),
          toEnd: (at, edge, keyEvent) =>
            edit(end, stepToEnd(typed(end).fields, at, edge, shape()), null, 'step-key', keyEvent),
          pageStep: pageStepOf,
          commit: keyEvent => finish(keyEvent, false),
          form: store.get().form,
        });
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: DateRangeInputValue | null) => api.setValue(value, 'imperative'),
    },
  },
  slots: {
    root: {
      role: 'group',
      attrs: (state, view) => ({
        'data-disabled': present(state.disabled),
        'data-readonly': present(state.readOnly),
        'data-required': present(state.required),
        'data-invalid': present(isInvalid(state)),
        'data-empty': present(!state.filled),
        'aria-disabled': state.disabled ? 'true' : undefined,
        'aria-invalid': isInvalid(state) ? 'true' : undefined,
        'aria-describedby': currentOf(state) === null ? undefined : view.id('description'),
      }),
      on: {
        mousedown: (event, ctx) => ctx.api.press(event, ctx.el),
        focusin: (_event, ctx) => ctx.api.focusIn(),
        focusout: (event, ctx) => ctx.api.blur(event, ctx.el),
      },
      bind: (el, ctx) => ctx.api.bindRoot(el),
    },
    field: {
      role: 'presentation',
      props: slotProps<{ end?: boolean }>({ end: true }),
      attrs: (state, view) => ({
        'data-field-type': sideOf(view.props.end),
        // `"true"`, as DS: InputGroup's focus ring reads `[data-readonly=true]`.
        'data-readonly': state.readOnly ? 'true' : undefined,
        'aria-disabled': state.disabled ? 'true' : undefined,
        'aria-invalid': isInvalid(state) ? 'true' : undefined,
      }),
    },
    segment: {
      role: 'spinbutton',
      focus: state =>
        state.readOnly ? { none: 'A read-only segment leaves the Tab order.' } : 'native',
      props: slotProps<{ type: EditableType; end?: boolean }>({ type: true, end: true }),
      attrs: (state, view) => {
        const { type } = view.props;
        const end = view.props.end ?? false;
        const segment = state.segments[sideOf(end)].find(item => item.type === type);
        if (!segment) return { 'data-segment': type };
        return {
          ...segmentAttrs(segment, segmentContext(state, segment, end, view.id('description'))),
          'aria-label': `${labelOf(type, state.format.locale)}, ${end ? 'End date' : 'Start date'}`,
        };
      },
      on: {
        focus: (_event, ctx) => ctx.api.focusSegment(ctx.props.type, ctx.props.end ?? false),
        keydown: (event, ctx) =>
          ctx.api.keydown(event, ctx.props.type, ctx.props.end ?? false, ctx.el),
      },
      bind: (el, ctx) => ctx.api.bindSegment(el, ctx.props.type, ctx.props.end ?? false),
    },
    literal: {
      props: slotProps<{ index?: number; end?: boolean }>({ index: 'number', end: true }),
      attrs: () => ({ 'aria-hidden': 'true' }),
    },
    separator: {
      attrs: () => ({ 'aria-hidden': 'true' }),
    },
    clear: {
      typeOnButtonHost: true,
      present: state => !state.readOnly,
      attrs: state => ({
        type: 'button',
        'aria-label': 'Clear',
        disabled: !state.filled || state.disabled || undefined,
      }),
      press: ctx => ctx.api.clear(),
    },
    description: {
      present: state => currentOf(state) !== null,
      attrs: (_state, view) => ({ id: view.id('description'), hidden: true }),
    },
    'hidden-input': {
      props: slotProps<{ end?: boolean }>({ end: true }),
      attrs: (state, view) => {
        const end = view.props.end ?? false;
        return {
          type: 'hidden',
          name: (end ? state.endName : state.startName) ?? state.name,
          form: state.form,
          value: currentOf(state)?.[end ? 1 : 0] ?? '',
          disabled: state.disabled || undefined,
        };
      },
      bind: (el, ctx) =>
        el instanceof viewOf(el).HTMLInputElement
          ? ctx.api.bindHidden(el, ctx.props.end ?? false)
          : undefined,
    },
  },
});
